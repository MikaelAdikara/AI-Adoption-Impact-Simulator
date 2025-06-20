from flask import Flask, render_template, request, jsonify
from prediction_logic import predict_impact
import pandas as pd

# Inisialisasi aplikasi Flask
app = Flask(__name__)

# Route utama untuk menampilkan halaman web


@app.route('/')
def home():
    return render_template('index.html')

# Route untuk API prediksi


@app.route('/predict', methods=['POST'])
def predict():
    try:
        # Ambil data JSON yang dikirim dari frontend
        data = request.get_json()

        # Panggil fungsi prediksi dengan data dari form
        predictions_df = predict_impact(
            country=data['country'],
            industry=data['industry'],
            start_year=int(data['start_year']),
            end_year=int(data['end_year']),
            start_rate=float(data['start_rate']),
            end_rate=float(data['end_rate'])
        )

        # Ubah DataFrame hasil menjadi format JSON untuk dikirim kembali
        return jsonify(predictions_df.to_dict(orient='records'))

    except Exception as e:
        # Jika ada error, kirim pesan error
        return jsonify({'error': str(e)}), 400


# Jalankan server jika file ini dieksekusi langsung
if __name__ == '__main__':
    app.run(debug=True)
