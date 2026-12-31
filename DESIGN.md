---
name: NakamotoX
description: Simulator kripto berupa mesin sandi rotor, satu warna untuk satu sumber data.
colors:
  konstanta: "#ffd400"
  key: "#1674e0"
  counter: "#00a663"
  nonce: "#ff4d9d"
  pesan: "#ff6420"
  teks: "#241d52"
  kertas: "#f4f6f5"
  kertas-gelap: "#1c1840"
  isian: "#ffffff"
  galat: "#a3123f"
typography:
  display:
    fontFamily: "Bagel Fat One, sans-serif"
    fontSize: "clamp(2.8rem, 5.2vw, 4.8rem)"
    fontWeight: 400
    lineHeight: 0.96
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Bagel Fat One, sans-serif"
    fontSize: "clamp(1.7rem, 2.5vw, 2.5rem)"
    fontWeight: 400
    lineHeight: 1.04
  body:
    fontFamily: "Familjen Grotesk Variable, sans-serif"
    fontSize: "1.06rem"
    fontWeight: 400
    lineHeight: 1.42
  data:
    fontFamily: "Martian Mono Variable, monospace"
    fontSize: "0.74rem"
    fontWeight: 400
    lineHeight: 1.6
components:
  tombol-utama:
    backgroundColor: "{colors.teks}"
    textColor: "{colors.isian}"
    padding: "0.75rem 1rem"
  isian:
    backgroundColor: "{colors.isian}"
    textColor: "{colors.teks}"
    padding: "0.5rem 0.6rem"
---

# Design System: NakamotoX

## Overview

**Creative North Star: "Mesin Sandi Rotor"**

ChaCha20 digambarkan sebagai mesin sandi: 16 roda untuk 16 word, 32 pasak per roda untuk 32 bit. Mesin memegang perhatian, sedangkan kontrol tinggal di kolom berwarna kertas yang tenang.

Yang ditolak: terminal hitam-hijau ala hacker, efek yang tidak menjelaskan apa pun, halaman akademis yang kaku, dan hiasan yang ikut berteriak di sekitar mesin.

**Key Characteristics:**
- Benda padat dan matte di atas kertas terang atau indigo gelap, tanpa kartu dan tanpa kaca.
- Setiap gerakan adalah operasi: roda berputar untuk rotasi, pasak ditekan untuk XOR dan penjumlahan.
- Satu keluarga benda untuk semua mode: roda berpasak, pita berlubang, kepala baca, dan cakram huruf.

## Colors

Lima tinta spot yang selalu berarti sumber data, ditambah indigo untuk teks dan bayangan.

### Primary
- **Kuning Konstanta** (#ffd400): word 0 sampai 3 dan penanda pilihan aktif.

### Secondary
- **Biru Key** (#1674e0): word 4 sampai 11, huruf asli di cakram Caesar.
- **Hijau Counter** (#00a663): word 12.
- **Pink Nonce** (#ff4d9d): word 13 sampai 15, bit yang berbeda di avalanche, huruf sandi Caesar.
- **Oranye Pesan** (#ff6420): isi asli yang bisa dibaca, baik pesan maupun berkas. Hasil enkripsi selalu di pita putih.

### Neutral
- **Indigo Bayang** (#241d52): teks, garis, bayangan, tombol utama.
- **Kertas** (#f4f6f5) dan **Kertas Gelap** (#1c1840): latar.

### Named Rules
**The One Ink Rule.** Satu warna, satu arti di dalam satu adegan. Di mesin ChaCha20, biru selalu key.

**The Source Ring Rule.** Cincin di tiap roda dibagi rata menurut sumber yang sudah memengaruhi word itu. Pasaknya selalu berwarna gading, karena satu bit tidak bisa diklaim milik satu sumber.

## Typography

**Display:** Bagel Fat One. **Body:** Familjen Grotesk. **Data:** Martian Mono.

### Hierarchy
- **Display** (400, clamp(2.8rem, 5.2vw, 4.8rem), 0.96): judul halaman sejarah.
- **Headline** (400, clamp(1.7rem, 2.5vw, 2.5rem), 1.04): nama dan satu angka besar per layar. Judul di simulator memakai Familjen Grotesk 700.
- **Body** (400, 1.06rem, 1.42, maksimal 56ch): narasi langkah.
- **Data** (400, 0.74rem, 1.6): hex, biner, rumus. Berat 800 dipakai untuk huruf cetak Caesar.

### Named Rules
**The Legible Letter Rule.** Huruf yang harus dibaca satu per satu memakai Martian Mono. B dan E di Bagel Fat One mirip 8 dan &.

## Layout

Kolom kerja 23.5rem di kiri, panggung mengisi sisanya setinggi layar: narasi, kanvas, lalu timeline. Di bawah 860px panggung pindah ke atas formulir. Halaman sejarah memakai teks 27rem di samping kanvas yang menempel. Titik ubah: 1400px, 1180px, 860px, dan tinggi 780px.

## Elevation & Depth

Tidak ada box-shadow. Kedalaman hanya ada di panggung 3D, dari satu cahaya kiri atas dengan bayangan lembut. Roda yang tidak bekerja terbenam ke panel.

## Shapes

Sudut persegi, garis 1.5 sampai 2px warna teks. Lingkaran penuh untuk penanda tinta, tombol putar, dan tombol ikon.

## Components

- **Tombol utama:** blok indigo dengan teks putih, Familjen 700. Saat ditekan mengecil ke 0.975. Di kertas gelap warnanya dibalik.
- **Pilihan teks:** mode, kecepatan, dan pandangan ditandai garis bawah, bukan pil. Mode aktif bergaris kuning.
- **Isian:** putih, garis 1.5px, berubah biru saat disorot kursor.
- **Sumber data:** lingkaran penuh berarti tampil, lingkaran kosong dan nama tercoret berarti disembunyikan.
- **Strip penyebaran:** 83 batang, tiap lapis menunjukkan berapa dari 16 word yang sudah memuat tinta itu. Mode avalanche menggantinya dengan jumlah bit berbeda dan garis 256 bit.
- **Mesin rotor:** `resources/js/stage/rotor-scene.js`, rodanya dari `benda.js`. Bit tertinggi ada di penunjuk atas, urut searah jarum jam.
- **Tiga pita:** pesan, keystream, dan hasil sejajar per byte. Oranye selalu berarti pesan asli.
- **Dua mesin avalanche:** pasak berbeda berwarna pink di kedua mesin, cincin roda terisi sebanyak bagian bit yang berbeda.
- **Pita berkas:** satu kolom satu byte, kepala baca menyapu dan menukar isi lama dengan isi baru.
- **Cakram Caesar:** huruf selalu tegak, jembatan kuning menghubungkan huruf asli dengan sandinya.

## Do's and Don'ts

### Do:
- **Do** ambil setiap nilai di panggung dari log mesin Python.
- **Do** sediakan tabel state untuk setiap mesin 3D dan langsung tampilkan hasil akhir saat prefers-reduced-motion aktif.
- **Do** render hanya saat ada yang berubah.

### Don't:
- **Don't** memakai warna sumber data sebagai hiasan di dekat mesin.
- **Don't** menambah kartu, kaca, gradien teks, bayangan keras, emoji, atau label kecil di atas judul.
- **Don't** menambah gerakan yang tidak menunjukkan operasi atau perpindahan adegan.
