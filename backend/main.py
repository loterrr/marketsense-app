import os
import joblib
import pandas as pd
import numpy as np
from fastapi import FastAPI, UploadFile, File, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
from sqlalchemy.orm import Session
from io import StringIO

# Import AI & DB tools
from ml_engine.sentiment import analyze_sentiment
from ml_engine.forecasting import predict_demand
from database import engine, Base, SessionLocal, SentimentRecord, ForecastRecord

# Create Tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="MarketSense AI Platform")

app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try: yield db
    finally: db.close()

# --- HELPER: SMART COLUMN DETECTION ---
def detect_columns(df):
    # 1. Find Date Column
    date_col = None
    for col in df.columns:
        if 'date' in col.lower() or 'time' in col.lower() or 'day' in col.lower():
            date_col = col
            break
    
    # 2. Find Value Column (Sales/Amount/Qty)
    value_col = None
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    # Prioritize columns with 'sales', 'amount', 'revenue'
    for col in numeric_cols:
        if 'sales' in col.lower() or 'amount' in col.lower() or 'qty' in col.lower():
            value_col = col
            break
    if not value_col and numeric_cols:
        value_col = numeric_cols[-1] # Fallback: last numeric col

    return date_col, value_col

# --- HELPER: ANOMALY DETECTION LOGIC ---
def detect_anomalies(df, value_col):
    # Calculate Mean and Standard Deviation
    mean = df[value_col].mean()
    std = df[value_col].std()
    
    # Define "Normal" Range (2 Standard Deviations)
    threshold = 2 * std
    upper_limit = mean + threshold
    lower_limit = mean - threshold
    
    # Find outliers
    anomalies = df[(df[value_col] > upper_limit) | (df[value_col] < lower_limit)].copy()
    
    return anomalies, upper_limit, lower_limit

# --- API ENDPOINTS ---

@app.post("/analyze-trend")
def get_trend_sentiment(keyword: str, sample_text: str, db: Session = Depends(get_db)):
    result = analyze_sentiment(sample_text)
    new_record = SentimentRecord(
        keyword=keyword, text_content=sample_text,
        sentiment_score=result['score'], sentiment_label=result['label']
    )
    db.add(new_record); db.commit()
    return result

@app.get("/history")
def get_history(db: Session = Depends(get_db)):
    return {
        "recent_sentiment": db.query(SentimentRecord).order_by(SentimentRecord.id.desc()).limit(5).all()
    }

@app.post("/upload-analyze")
async def analyze_uploaded_file(file: UploadFile = File(...)):
    try:
        # 1. Read & Parse
        contents = await file.read()
        s = str(contents, 'utf-8')
        df = pd.read_csv(StringIO(s))

        # 2. Detect Columns
        date_col, val_col = detect_columns(df)
        if not date_col or not val_col:
            return {"status": "error", "message": f"Could not auto-detect columns. Found: {df.columns.tolist()}"}

        # 3. Clean Data
        df[date_col] = pd.to_datetime(df[date_col], errors='coerce')
        df = df.dropna(subset=[date_col])
        df = df.sort_values(date_col)
        
        # Aggregate daily
        df_daily = df.groupby(df[date_col].dt.date)[val_col].sum().reset_index()
        df_daily.columns = ['date', 'value']

        # 4. RUN ANOMALY DETECTION
        anomalies_df, upper, lower = detect_anomalies(df_daily, 'value')
        
        # Convert anomalies to list for frontend
        anomalies_list = []
        if not anomalies_df.empty:
            anomalies_df['date'] = anomalies_df['date'].astype(str)
            anomalies_list = anomalies_df.to_dict(orient='records')

        # 5. Train Forecast Model (Simple Regression)
        df_daily['day_index'] = np.arange(len(df_daily))
        from sklearn.linear_model import LinearRegression
        model = LinearRegression()
        model.fit(df_daily[['day_index']], df_daily['value'])
        
        trend_slope = model.coef_[0]
        next_day = np.array([[len(df_daily) + 1]])
        prediction = model.predict(next_day)[0]
        trend_label = "Upward" if trend_slope > 0 else "Downward"

        return {
            "status": "success",
            "filename": file.filename,
            "trend": trend_label,
            "growth_rate": float(trend_slope),
            "next_period_forecast": float(prediction),
            "history": df_daily.tail(100).to_dict(orient='records'),
            "anomalies": anomalies_list,
            "thresholds": {"upper": float(upper), "lower": float(lower)}
        }

    except Exception as e:
        return {"status": "error", "message": str(e)}