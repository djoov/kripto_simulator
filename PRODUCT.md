# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Laravel 13 (gateway, Blade) + Alpine.js + Vite; mesin kripto Python FastAPI di `chacha20-api/`.

## Users
Utama: mahasiswa informatika dan dosen mata kuliah Kriptografi di Indonesia. Situasi utama (dikonfirmasi): demo di depan kelas lewat proyektor, dan bahan paper SINTA 4 (tangkapan layar masuk ke naskah). Sekunder: mahasiswa yang membukanya sendiri di laptop.

## Product Purpose
NakamotoX membuka isi algoritma yang biasanya hanya terlihat sebagai masukan dan keluaran. Penonton melihat blok ChaCha20 512 bit yang nyata diacak operasi demi operasi, lalu paham mengapa hasilnya tampak acak. Berhasil bila orang yang belum tahu ChaCha20 bisa menjelaskan quarter round dan efek longsoran setelah demo.

## Positioning
Setiap gambar dibuat dari log mesin ChaCha20 yang ditulis dari nol sesuai RFC 8439: 80 quarter round, 960 operasi mikro ARX, dan 512 bit state yang sebenarnya. Tidak ada data hiasan.

## Capabilities (semua wajib dipertahankan, dikonfirmasi)
- ChaCha20: enkripsi teks, dekripsi, visualisasi per quarter round dan per operasi ARX, eksperimen avalanche (balik 1 bit key/nonce/counter), enkripsi dan dekripsi file sampai 5 MB.
- Caesar: enkripsi, dekripsi, langkah substitusi, roda pergeseran, ejaan NATO, brute force 26 geseran dengan skor frekuensi.
- Halaman `/learn`: sejarah dari Caesar ke ChaCha20.
- Pembangkit key dan nonce acak, status mesin, salin hasil, mode terang dan gelap.

## Constraints
- Kontrak endpoint Laravel dan FastAPI tidak berubah.
- Data visual harus sama persis dengan keluaran mesin.
- Istilah teknis RFC 8439 dipertahankan: state, quarter round, column round, diagonal round, keystream, nonce, counter.
- Bahasa antarmuka: Indonesia.
- Harus lancar di laptop biasa, tetap berfungsi tanpa WebGL, dan menghormati prefers-reduced-motion.

## Failure conditions (dikonfirmasi)
- Klise hacker neon: layar hitam, hijau Matrix, terminal palsu, garis menyala.
- Efek 3D yang tidak menjelaskan algoritma.
- Kaku seperti slide kuliah, atau tidak menarik.

## Evidence
- Draf paper: `DRAFT_PAPER_SINTA4.md`. Evaluasi pengguna belum ada; jangan mengarang angkanya.
