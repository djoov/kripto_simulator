# 🔐 NakamotoX: Mesin X-Ray Kriptografi

> Simulator edukasional terpadu untuk algoritma kriptografi, dibangun sebagai proyek mata kuliah Kriptografi.

Aplikasi web *Single Page Application* (SPA) berbasis arsitektur **microservices** yang memungkinkan pengguna mengenkripsi dan mendekripsi pesan menggunakan algoritma kriptografi. Berbeda dengan alat enkripsi biasa, NakamotoX bertindak sebagai **"Mesin X-Ray"** yang dilengkapi visualisasi *step-by-step* operasi bitwise internal algoritma untuk keperluan pembelajaran yang sangat mendalam dan transparan.

## ✨ Fitur Utama

- **Panggung 3D (three.js)**: enkripsi dan dekripsi ChaCha20 ditampilkan sebagai mesin sandi dengan 16 roda (word) dan 32 pasak per roda (bit). Roda berputar untuk rotasi, pasak ditekan untuk XOR dan penjumlahan, lalu pesan di-XOR dengan keystream pada tiga pita berlubang. Cincin warna di tiap roda menunjukkan sumber yang sudah memengaruhinya (konstanta, key, counter, nonce). Semua nilainya berasal dari log mesin Python, bukan animasi karangan.
- **ChaCha20**: implementasi murni Python sesuai [RFC 8439](https://datatracker.ietf.org/doc/html/rfc8439), tanpa library kriptografi eksternal.
  - Enkripsi dan dekripsi teks, dengan 960 operasi ARX yang bisa diputar satu per satu.
  - Avalanche: dua mesin berdampingan dengan input beda satu bit, pasak yang berbeda ditandai di setiap quarter round.
  - Enkripsi dan dekripsi berkas, ditampilkan sebagai pita berlubang, lengkap dengan entropi sebelum dan sesudah.
- **Caesar**: cakram sandi yang bisa diputar, ejaan NATO, dan tebak kunci lewat 26 geseran dengan penilaian bahasa Indonesia dan Inggris.
- **Sejarah** (`/learn`): cerita dari Caesar ke ChaCha20 yang mengikuti guliran halaman.
- **Siap untuk naskah dan proyektor**: unduh gambar panggung beresolusi tinggi, kertas putih atau gelap, dan tabel state yang tetap berfungsi tanpa WebGL.

## 🏗️ Arsitektur

```
┌──────────────────────────────┐
│      Browser (Frontend)      │
│  Alpine.js + three.js (Vite) │
└──────────────┬───────────────┘
               │ HTTP :8000
┌──────────────▼───────────────┐
│       Laravel 12 (PHP)       │
│  Validation + SPA Controller │
│         API Gateway          │
└──────────────┬───────────────┘
               │ HTTP :8001 (internal)
┌──────────────▼───────────────┐
│        Python FastAPI        │
│  ChaCha20 & Caesar Engine    │
│     Pure Implementation      │
└──────────────────────────────┘
```

| Layer | Teknologi | Fungsi |
|-------|-----------|--------|
| Frontend | Alpine.js, three.js, CSS, Vite | Kendali simulator, panggung 3D mesin rotor, pemutar quarter round, tabel state. |
| API Gateway | Laravel 12, PHP 8.3 | Validasi input tingkat lanjut, routing terpadu, error handling. |
| Crypto Engine | Python 3.11, FastAPI | Eksekusi algoritma inti ChaCha20 & Caesar Cipher (pure, no external crypto libs). |

## 📋 Prerequisites

- **PHP** ≥ 8.3
- **Composer** ≥ 2.x
- **Python** ≥ 3.11
- **Node.js** ≥ 22 dan **pnpm** (npm juga bisa)

## 🚀 Cara Menjalankan (Lokal)

### 1. Clone & Install Dependencies

```bash
# Clone repo
git clone https://github.com/djoov/kripto_simulator.git
cd kripto-simulator

# Install PHP dependencies
composer install

# Copy environment file
cp .env.example .env
php artisan key:generate

# Pasang dan bangun frontend (wajib, hasilnya ada di public/build)
pnpm install
pnpm build
```

Saat mengubah tampilan, jalankan `pnpm dev` di terminal terpisah supaya perubahan langsung terlihat. Kalau memakai Docker Compose, tetap jalankan `pnpm build` di komputer Anda karena folder proyek dipasang langsung ke kontainer.

### 2. Konfigurasi Database (Lokal)

Buat file SQLite kosong untuk memenuhi requirement Laravel:

```bash
# Windows
type nul > database/database.sqlite

# Linux / Mac
touch database/database.sqlite
```

### 3. Install Python Dependencies

```bash
cd chacha20-api
pip install fastapi uvicorn pydantic
```

### 4. Jalankan (Membutuhkan 2 Terminal)

```bash
# Terminal 1 — Python Crypto Engine
cd chacha20-api
python -m uvicorn main:app --host 127.0.0.1 --port 8001

# Terminal 2 — Laravel Web Server
cd kripto-simulator
php artisan serve --port=8000
```

### 5. Buka Browser

Akses aplikasi di: **`http://127.0.0.1:8000`**

## 📡 API Endpoints (Python Backend)

| Method | Endpoint | Fungsi |
|--------|----------|--------|
| `GET` | `/chacha20/keygen` | Generate key 256-bit + nonce 96-bit |
| `POST` | `/chacha20/encrypt` | Enkripsi plaintext → ciphertext |
| `POST` | `/chacha20/decrypt` | Dekripsi ciphertext → plaintext |
| `POST` | `/chacha20/steps` | Visualisasi state matrix (20 ronde + ARX tracking) |
| `POST` | `/chacha20/encrypt-file` | Enkripsi file binary |
| `POST` | `/chacha20/decrypt-file` | Dekripsi file binary |
| `POST` | `/caesar/encrypt` | Enkripsi substitusi Caesar |
| `POST` | `/caesar/decrypt` | Dekripsi substitusi Caesar |
| `POST` | `/caesar/brute-force`| Menguji ke-26 kemungkinan shift |

## 📂 Struktur Proyek

```
kripto-simulator/
├── app/
│   ├── Http/
│   │   ├── Controllers/
│   │   │   ├── SimulatorController.php  # Menangani load halaman SPA utama
│   │   │   ├── ChaCha20Controller.php   # Gateway API ChaCha20
│   │   │   └── CaesarController.php     # Gateway API Caesar
│   │   └── Requests/
│   │       └── ... (Form Validation)
│   ├── Services/
│   │   ├── ChaCha20Service.php          # HTTP client ke microservice Python
│   │   └── CaesarService.php
│
├── chacha20-api/                        # Python microservice (Core Crypto)
│   ├── chacha20.py                      # Implementasi murni ChaCha20
│   ├── caesar.py                        # Implementasi murni Caesar
│   ├── main.py                          # FastAPI endpoints router
│   └── test_*.py                        # Unit tests
│
├── resources/views/simulator/
│   ├── index.blade.php                  # Halaman simulator
│   └── learn.blade.php                  # Halaman sejarah
├── resources/js/
│   ├── simulator.js                     # Kendali halaman (Alpine)
│   ├── learn.js                         # Kendali cerita di /learn
│   ├── lib/                             # Logika murni: trace, pita, caesar, bytes, api
│   └── stage/                           # Panggung three.js: renderer dan adegan (rotor-scene.js untuk mesin rotor)
├── resources/css/app.css                # Warna sumber data, huruf, tata letak
├── tests/js/                            # Tes logika frontend (pnpm test)
│
├── routes/web.php                       # Definisi route Laravel
└── README.md                            # File ini
```

## ✅ Menjalankan Tes

```bash
php artisan test                         # Laravel
pnpm test                                # logika frontend
cd chacha20-api && python -m pytest      # mesin kripto
```

## 🔬 Tentang Algoritma

### ChaCha20
ChaCha20 adalah **stream cipher** yang dirancang oleh Daniel J. Bernstein. Sangat cepat di perangkat mobile tanpa perlu akselerasi hardware. Digunakan secara luas di TLS 1.3, WireGuard VPN, dan Google Chrome. Mengandalkan operasi ARX (Addition, Rotation, XOR) pada State Matrix 4x4.

### Caesar Cipher
Salah satu teknik enkripsi tertua yang diketahui, digunakan oleh Julius Caesar untuk mengirim pesan rahasia militer. Merupakan algoritma *substitution cipher* di mana setiap huruf digeser sejumlah posisi tertentu di dalam alfabet. Mudah diretas di era modern menggunakan *Brute Force*.

## 📄 Lisensi

Proyek ini dibuat untuk keperluan akademis mata kuliah Kriptografi.
