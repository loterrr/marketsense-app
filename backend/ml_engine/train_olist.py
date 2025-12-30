import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
import joblib
import os

print("Loading Olist Dataset...")
base_path = os.path.join(os.path.dirname(__file__), "../dataset")
orders_path = os.path.join(base_path, "olist_orders_dataset.csv")
items_path = os.path.join(base_path, "olist_order_items_dataset.csv")
products_path = os.path.join(base_path, "olist_products_dataset.csv")

# 1. Load DataFrames
df_orders = pd.read_csv(orders_path)
df_items = pd.read_csv(items_path)
# We need product names to know the category
try:
    df_products = pd.read_csv(products_path)
except:
    print("Warning: products file not found, downloading minimal mapping...")
    # Fallback if product file missing (optional)

# 2. Merge Data to link Orders -> Items -> Product Categories
print("Merging data...")
df_merged = df_orders.merge(df_items, on='order_id')
df_merged = df_merged.merge(df_products, on='product_id')

# Convert dates
df_merged['order_purchase_timestamp'] = pd.to_datetime(df_merged['order_purchase_timestamp'])
df_merged['date'] = df_merged['order_purchase_timestamp'].dt.date

# 3. Get Top 5 Categories (to keep it simple for now)
top_categories = df_merged['product_category_name'].value_counts().head(5).index.tolist()
print(f"Top Categories: {top_categories}")

models = {}
history_data = {}

for category in top_categories:
    print(f"Training model for: {category}...")
    
    # Filter data for this category
    cat_data = df_merged[df_merged['product_category_name'] == category]
    
    # Group by date
    daily_sales = cat_data.groupby('date').size().reset_index(name='order_count')
    daily_sales = daily_sales.sort_values('date')
    
    # Fill missing dates with 0 (important for accurate trends)
    idx = pd.date_range(daily_sales['date'].min(), daily_sales['date'].max())
    daily_sales.set_index('date', inplace=True)
    daily_sales = daily_sales.reindex(idx, fill_value=0).reset_index().rename(columns={'index': 'date'})
    
    # Save history for frontend
    # Convert dates to string so JSON can serialize them
    daily_sales['date_str'] = daily_sales['date'].astype(str)
    history_data[category] = daily_sales[['date_str', 'order_count']].tail(365).to_dict(orient='records')

    # Train Model
    daily_sales['day_index'] = np.arange(len(daily_sales))
    X = daily_sales[['day_index']]
    y = daily_sales['order_count']
    
    model = LinearRegression()
    model.fit(X, y)
    models[category] = model

# 4. Save Everything
print("Saving models and data...")
joblib.dump(models, os.path.join(os.path.dirname(__file__), "olist_category_models.pkl"))
joblib.dump(history_data, os.path.join(os.path.dirname(__file__), "olist_category_history.pkl"))
joblib.dump(top_categories, os.path.join(os.path.dirname(__file__), "olist_categories_list.pkl"))

print("✅ Success! Category-specific training complete.")