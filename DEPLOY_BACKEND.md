# Panduan Deploy Backend 24 Jam (Cloud Run / Render / VPS)

Agar **https://kartunstudio-projectnew.web.app** bisa langsung memanggil **Gemini Omni 1.2 Flash** dan **FFmpeg Render Worker** dari HP Android tanpa menyalakan laptop, pilih salah satu cara berikut:

---

## Cara 1: Render.com (Paling Mudah — Tanpa Install CLI, Langsung dari GitHub)
1. Buka https://dashboard.render.com dan login dengan GitHub.
2. Klik **New + → Blueprint** (atau **Web Service**), lalu pilih repository **`hardadinuraziz/projectnew`**.
3. Render otomatis membaca file [`render.yaml`](./render.yaml) (menggunakan `backend/Dockerfile` dengan FFmpeg sudah terpasang).
4. Isi Environment Variable **`GEMINI_API_KEY`** (dari https://aistudio.google.com/apikey), lalu klik **Deploy**.
5. Setelah live (misal `https://kartunstudio-backend.onrender.com`), buka **https://kartunstudio-projectnew.web.app** di HP Android → masuk **Pengaturan → Akses & Keamanan** → tempel URL tersebut di kolom **Koneksi Backend** → klik **Cek Koneksi**.

---

## Cara 2: Google Cloud Run (Satu Domain dengan Firebase Hosting `web.app`)
1. Pastikan Google Cloud CLI (`gcloud`) terpasang dan billing aktif pada project `kpj-gudang-2026`.
2. Jalankan:
   ```bash
   export GEMINI_API_KEY="isi_api_key_anda"
   chmod +x deploy-cloudrun.sh
   ./deploy-cloudrun.sh kpj-gudang-2026 asia-southeast1
   ```
3. Aktifkan proxy `/api/**` dan `/renders/**` di Firebase Hosting:
   ```bash
   cp firebase.cloudrun.json firebase.json
   npx -y firebase-tools@latest deploy --only hosting --project kpj-gudang-2026
   ```
4. Selesai! Sekarang `https://kartunstudio-projectnew.web.app` langsung terhubung 24 jam ke backend Cloud Run pada domain yang sama.

---

## Cara 3: VPS Sendiri (Docker Compose)
```bash
git clone https://github.com/hardadinuraziz/projectnew.git
cd projectnew
cp .env.example .env
# Edit .env dan isi GEMINI_API_KEY
docker compose up -d
```
