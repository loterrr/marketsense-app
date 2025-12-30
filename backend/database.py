import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# 1. Get the Database URL from the environment (Cloud)
#    If not found, fall back to your local MySQL (Localhost)
DATABASE_URL = os.getenv("DATABASE_URL", "mysql+mysqlconnector://root:rootpassword@localhost:3307/marketsense_db")

# 2. Fix for Render's Postgres URL (Render uses 'postgres://' but SQLAlchemy needs 'postgresql://')
if DATABASE_URL and DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

# 3. Create the Engine
engine = create_engine(DATABASE_URL)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# --- TABLE DEFINITIONS (Keep these!) ---
from sqlalchemy import Column, Integer, String, Float, Text, JSON

class SentimentRecord(Base):
    __tablename__ = "sentiment_history"
    id = Column(Integer, primary_key=True, index=True)
    keyword = Column(String(255))
    text_content = Column(Text)
    sentiment_score = Column(Float)
    sentiment_label = Column(String(50))

class ForecastRecord(Base):
    __tablename__ = "forecast_history"
    id = Column(Integer, primary_key=True, index=True)
    product_name = Column(String(255))
    input_history = Column(JSON)
    predicted_value = Column(Integer)
    trend = Column(String(50))