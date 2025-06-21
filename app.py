# File: app.py

from flask import Flask, render_template, request, jsonify
# Impor pandas untuk mengambil daftar unik
import pandas as pd
from prediction_logic import predict_impact, df_kb # Impor juga df_kb

app = Flask(__name__)

@app.route('/')
def home():
    # Kirim daftar negara unik ke template saat pertama kali dimuat
    countries = sorted(df_kb['Country'].unique())
    return render_template('index.html', countries=countries)

# --- ENDPOINT API BARU ---
@app.route('/get_industries/<country>')
def get_industries(country):
    """Memberikan daftar industri yang valid untuk negara yang dipilih."""
    if country == "Global": # Jika ada opsi global
        industries = sorted(df_kb['Industry'].unique())
    else:
        industries = sorted(df_kb[df_kb['Country'] == country]['Industry'].unique())
    return jsonify(industries)
# --- AKHIR ENDPOINT API BARU ---

@app.route('/predict', methods=['POST'])
def predict():
    # ... (kode ini tidak perlu diubah sama sekali) ...
    try:
        data = request.get_json()
        predictions_df = predict_impact(
            country=data['country'], industry=data['industry'],
            start_year=int(data['start_year']), end_year=int(data['end_year']),
            start_rate=float(data['start_rate']), end_rate=float(data['end_rate'])
        )
        return jsonify(predictions_df.to_dict(orient='records'))
    except Exception as e:
        return jsonify({'error': str(e)}), 400

if __name__ == '__main__':
    app.run(debug=True)