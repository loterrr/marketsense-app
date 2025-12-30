import numpy as np
from sklearn.linear_model import LinearRegression

def predict_demand(sales_history: list):
    # Prepare data for training
    # X = Month numbers (1, 2, 3...)
    # y = Sales figures
    X = np.array(range(1, len(sales_history) + 1)).reshape(-1, 1)
    y = np.array(sales_history)

    # Train a simple Linear Regression model instantly
    model = LinearRegression()
    model.fit(X, y)

    # Predict the next month (e.g., if we have 6 months of data, predict month 7)
    next_month = np.array([[len(sales_history) + 1]])
    prediction = model.predict(next_month)

    # Calculate trend (slope)
    trend = "Upward" if model.coef_[0] > 0 else "Downward"

    return {
        "next_month_prediction": int(prediction[0]),
        "trend": trend,
        "growth_rate": f"{model.coef_[0]:.2f} units/month"
    }