from textblob import TextBlob

def analyze_sentiment(text: str):
    analysis = TextBlob(text)
    return {
        "score": analysis.sentiment.polarity,
        "label": "Positive" if analysis.sentiment.polarity > 0 else "Negative"
    }