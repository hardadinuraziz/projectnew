# KartunStudio — Command Center v6 & Paket Serah Terima Developer Final

Implementasi lengkap **KartunStudio Command Center v6** beserta spesifikasi backend, skema database Supabase + RLS, Docker Compose, dan ekspor alur kerja n8n sesuai dokumen *Paket Serah Terima Developer Final*.

## Alur Produksi Harian (6 Tahap)
`Ide → Antrean → Cek Suara → Preview & Edit → Jeda Batal 3 Menit → Tayang → Kompilasi & Evaluasi 48 Jam`

## Fitur & 6 Delta Teknis Terimplementasi
1. **Grace Period 3 Menit**: `POST /api/episodes/:id/approve` (`APPROVED_GRACE` + `grace_until` UTC) & pembatalan atomik `POST /api/episodes/:id/cancel-grace` (`CANCELLED_GRACE`).
2. **Cakupan Versi Aset (`apply_scope`)**: Pilihan `new_only` (default) atau `pending_drafts`; episode `PUBLISHED`, `SCHEDULED`, dan `APPROVED_GRACE` tetap terkunci ke versi lama.
3. **Blokir Content ID (`blocked_cid = true`)**: Diblokir di UI sekaligus ditolak langsung oleh guard worker render/mix.
4. **Retry Granular**: `retry_thumbnail`, `retry_playlist`, dan `set_private` (50 unit API) terpisah dari re-upload video penuh (1.600 unit).
5. **Instruksi → Bank Aset (Idempoten per `job_id`)**: Otomatis mencatat `episode_id ↔ asset_id`, menaikkan `usage_count` & `cooldown`, serta membuat entri `AUTO_DRAFT` / `WISHLIST` untuk aset baru.
6. **Audit & Staging Reset**: `audit_logs` terstruktur (`actor`, `source`, `channel_id`, `ts`) + endpoint reset/seed khusus `staging` yang dinonaktifkan di `production`.

## Struktur Proyek
- `public/` — Web App Command Center v6 (HTML/CSS/JS, siap deploy ke Firebase Hosting).
- `database/schema.sql` — Skema PostgreSQL Supabase, enum state machine, dan kebijakan RLS per `channel_id`.
- `backend/server.js` — Reference Express API untuk seluruh 6 kontrak Delta.
- `docker-compose.yml` — Orkestrasi Redis, n8n, API, Light I/O Worker, dan Render Worker (`concurrency=1`).
- `.env.example` — Template variabel lingkungan.
- `n8n/kartunstudio_pipeline_workflow.json` — Ekspor workflow pipeline n8n.
- `firebase.json` — Konfigurasi Firebase Hosting.

## Menjalankan Secara Lokal
```bash
# Jalankan Command Center via Firebase Hosting Emulator
npx -y firebase-tools@latest emulators:start --only hosting

# Atau jalankan Reference Backend API
cd backend && npm install && npm start
```
