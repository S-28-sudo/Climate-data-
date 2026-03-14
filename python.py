import os
import pandas as pd
from flask import Flask, render_template, request, jsonify # type: ignore

app = Flask(__name__)
UPLOAD_FOLDER = 'data'
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Ensure data folder exists
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

# Default dataset path
DATA_PATH = os.path.join(UPLOAD_FOLDER, 'sample_data.csv')

def load_data():
    if os.path.exists(DATA_PATH):
        df = pd.read_csv(DATA_PATH)
        # Ensure date is in proper format
        df['Date'] = pd.to_datetime(df['Date'])
        return df
    return pd.DataFrame()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400
    if file and file.filename.endswith('.csv'):
        file.save(DATA_PATH)
        return jsonify({"message": "File uploaded successfully"}), 200
    return jsonify({"error": "Invalid file format"}), 400

@app.route('/api/data', methods=['GET'])
def get_data():
    df = load_data()
    if df.empty:
        return jsonify([])
    
    # Sort by date for the time series
    df = df.sort_values(by='Date')
    
    # Convert dataframe to JSON
    # We convert datetime to string for JSON serialization
    df['Date'] = df['Date'].dt.strftime('%Y-%m-%d')
    return df.to_json(orient='records')

if __name__ == '__main__':
    app.run(debug=True)