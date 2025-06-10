# AI Impact Simulator

Web dashboard sederhana untuk memprediksi:
- Dampak kenaikan AI-adoption terhadap **revenue** perusahaan
- Perkiraan **job loss**
- Pelanggaran regulasi bila adoption melebihi batas

## Cara Menjalankan (lokal)

```bash
# 1. install dependensi
pip install -r requirements.txt

# 2. jalankan API
uvicorn src.api.main:app --reload

# 3. buka dashboard (jika sudah dibuat)
cd src/ui && npm install && npm run dev
