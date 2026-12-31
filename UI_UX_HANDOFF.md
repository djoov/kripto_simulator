# Dokumen Laporan UI/UX: Kripto Simulator (NakaMotoX V2)

Dokumen ini adalah cetak biru (blueprint) sekaligus **Laporan Akhir Proses UI/UX** untuk proyek Kripto Simulator. Dokumen ini merangkum seluruh metodologi desain yang diterapkan oleh tim UI/UX, mulai dari riset awal hingga kolaborasi intensif dengan tim *Engineering* (Algoritma ChaCha20 dan Caesar Cipher).

Gunakan dokumen ini sebagai acuan utama saat mempresentasikan hasil kerja di depan dosen penguji.

---

## BAB 1: Pendekatan Metodologi (Design Thinking)

Kami menggunakan kerangka kerja **Design Thinking** untuk memastikan bahwa antarmuka yang dibuat tidak hanya indah secara visual, tetapi juga memecahkan masalah kognitif nyata yang dialami oleh pengguna saat belajar kriptografi.

### 1. Empathize (Empati)
*   **Masalah Pengguna:** Belajar kriptografi modern (seperti ChaCha20) sangat mengintimidasi. Pengguna kebingungan melihat matriks 4x4 penuh dengan angka *hexadecimal* yang berubah-ubah.
*   **Aktivitas:** Tim UI/UX melakukan wawancara dan observasi dengan tim *engineering* (Tim ChaCha20 & Caesar) untuk memahami secara mendalam bagaimana algoritma tersebut bekerja di belakang layar (seperti apa itu operasi ARX, apa itu *Nonce*, dan bagaimana *Brute Force* bekerja).

### 2. Define (Definisi Masalah)
*   **Pain Points Utama:**
    1.  Tampilan simulator kriptografi yang ada di pasaran (seperti CyberChef) terlalu padat dan tidak ramah pemula.
    2.  *Cognitive Overload*: Terlalu banyak kolom dan informasi membuat mata lelah.
    3.  *Motoric Load* (Hukum Fitts): Pengguna harus *scroll* bolak-balik dari atas ke bawah hanya untuk melihat hasil enkripsi.
*   **Goals:** Menyederhanakan UI menjadi bentuk *SaaS Dashboard* yang elegan, *accessible*, dan *educational*.

### 3. Ideate (Gagasan Desain)
*   **Transisi Gaya (V1 ke V2):** Kami membuang konsep awal *Glassmorphism/Neon Hacker* karena dinilai terlalu mendistraksi dan melanggar prinsip aksesibilitas (kontras warna yang buruk).
*   **Gagasan Terpilih:** Mengadopsi gaya **Modern SaaS Dashboard** (Flat/Solid UI) dengan palet warna *Deep Navy* dan *Electric Indigo* untuk memberikan kesan keamanan siber yang profesional tingkat *Enterprise*.
*   **Layouting:** Mengubah layout pipa 3-kolom menjadi **2-Kolom (F-Pattern)** agar lebih natural dipindai oleh mata manusia.

### 4. Prototype (Pembuatan Purwarupa)
*   Desain diwujudkan menggunakan variabel CSS (Design Tokens) yang konsisten.
*   Memilih kombinasi tipografi khusus: **Inter** (untuk bacaan UI yang ramah disleksia) dan **JetBrains Mono** (untuk angka kriptografi, agar angka `0` dan huruf `O` tidak tertukar—*Error Prevention*).
*   Membangun fitur *Sticky Column* pada panel hasil (*Output*) agar tetap berada di layar saat pengguna menggulir halaman.

### 5. Test (Pengujian & Iterasi)
*   Melakukan evaluasi heuristik pada purwarupa.
*   **Iterasi Temuan:** Ditemukan *bug* warna teks putih-di-atas-putih pada mode terang (*Light Mode*). Tim UI/UX langsung melakukan perbaikan warna latar menjadi *Solid Primary* untuk menjamin visibilitas. Menambahkan tombol "Salin" (*Copy*) cepat di setiap hasil untuk meningkatkan kemudahan penggunaan (*Usability*).

---

## BAB 2: Kolaborasi Tim (UI/UX + Engineering)

Keberhasilan NakaMotoX adalah hasil dari sinkronisasi mulus antara desainer dan insinyur kriptografi:

1.  **Sinergi dengan Tim ChaCha20 (V2 Enhancements):**
    *   Tim ChaCha20 memberikan struktur *state matrix* 16 kata (RFC 8439) dan detail operasi ARX (Addition, Rotation, XOR).
    *   *Sumbangsih UI/UX:* Menerjemahkan rumus matematika tersebut menjadi "Visualizer Modal" interaktif bergaya *Premium Glassmorphism*. Kami menggunakan *visual cue* (kotak melompat dan menyala terang saat diproses) dan panel narasi langkah-demi-langkah agar matriks tersebut tidak terlihat seperti tabel angka mati.
    *   **Penerapan IMK (Hukum Fitts & Ergonomi):** Kami mendesain agar kolom kiri (Matriks Visualizer) bersifat *Sticky* (menempel di layar) saat pengguna menggulir panel penjelasan ARX di sebelah kanan. Hal ini memastikan pengguna tidak perlu bolak-balik men-*scroll* ke atas dan ke bawah secara melelahkan hanya untuk mencocokkan nilai variabel dengan visual matriksnya.
2.  **Sinergi dengan Tim Caesar Cipher (V2 Enhancements):**
    *   Tim Caesar membutuhkan antarmuka edukatif yang lebih mendalam untuk menunjukkan proses substitusi huruf, sejarah metode sandi, dan simulasi serangan *Brute Force*.
    *   *Sumbangsih UI/UX:* Kami merombak total antarmuka Caesar Cipher dengan menerapkan prinsip-prinsip Interaksi Manusia dan Komputer (IMK) secara ketat:
        *   **Ejaan Fonetik (Spelling):** Untuk menghindari ambiguitas pembacaan sandi, kami menambahkan fitur terjemahan fonetik NATO. Secara visual, desain menggunakan pendekatan *Premium Glassmorphism* (efek kaca buram transparan dengan bayangan jatuh). Prinsip *Immediate Feedback* diterapkan melalui *micro-animations*—ketika elemen disorot (*hover*), kartu akan "melompat" keluar ke layar, memastikan pengguna tahu elemen mana yang sedang mereka perhatikan.
        *   **Visualisasi Transform (Caesar Wheel & Slider):** Menerapkan prinsip *Natural Mapping* (Pemetaan Natural). Kami menciptakan roda Caesar SVG interaktif yang berpendar (*glowing*) dan tabel geser (*Sliding Alphabet*) taktil yang terasa seperti tuts *keyboard*. Setiap interaksi langsung memunculkan rumus pergeseran `(x + shift) mod 26` dengan ukuran tipografi besar. Pemilihan gradasi warna *teal-to-indigo* dirancang khusus untuk memandu mata (*Visual Hierarchy*) dari teks asli ke teks tersandi tanpa menimbulkan kebingungan.
        *   **Simulasi Brute Force & Frequency Analysis:** Mengubah log statis menjadi antarmuka *Hacker Terminal* dinamis. Berpegang pada prinsip *Contextual & Authentic UX*, terminal *Brute Force* ini **sengaja dikunci dalam palet warna gelap pekat (Dark Theme)**, bahkan ketika antarmuka utama beralih ke Mode Terang (*Light Mode*). Hal ini membangun suasana imersif. Untuk memangkas *Cognitive Load* (Beban Kognitif) secara drastis, tim UX mengusulkan fitur penganalisa frekuensi bahasa otomatis yang langsung memberi lencana `◀ BEST` pada teks hasil tebakan paling akurat, sehingga mata pengguna tidak perlu membaca 26 kalimat tak bermakna satu per satu.

## BAB 3: First Time User Experience (FTUE) & Onboarding

Dalam interaksi awal pengguna, keadaan layar kosong (*Empty State*) adalah impresi pertama yang sangat krusial.

*   **Pencegahan "Cold Start":** Tampilan awal tidak dibiarkan kosong, melainkan diisi dengan *Pulsating SVG Icon* (Ikon berdetak halus) yang menarik perhatian mata, serta tipografi *Gradient Text* ukuran besar.
*   **Dynamic Feedback:** Teks instruksi dirancang *Stateful* (berubah dinamis). Jika pengguna memilih ChaCha20, layar menyapa "Siap Mengeksekusi ChaCha20". Jika diubah ke Caesar, ia akan menyesuaikan menjadi "Siap Memutar Roda Caesar". Ini memberikan kepastian (*System Status Visibility*) kepada pengguna bahwa sistem mengetahui pilihan mereka sebelum eksekusi dilakukan.

---

## BAB 4: Sistem Desain (Design Tokens)

Jika proyek ini akan dikembangkan lebih lanjut di Figma, ikuti aturan token berikut:

### A. Tipografi (Typography)
*   **UI Text:** `Inter` (Sans-serif). Clean & accessible.
*   **Crypto/Code Text:** `JetBrains Mono` (Monospace). Wajib digunakan pada input/output kunci, nonce, matriks, dan terminal.

### B. Palet Warna (Color Palette) - Dark Mode
*   **Background Base:** `#0F172A` (Deep Navy / Slate 900)
*   **Card / Glass Background:** `#1E293B` (Slate 800)
*   **Primary / Accent Color:** `#6366F1` (Electric Indigo) - Digunakan untuk tombol utama dan *highlight* matriks.
*   **Text Main:** `#F8FAFC` (Slate 50)
*   **Borders:** `#334155` (Slate 700)

### C. Palet Warna (Color Palette) - Light Mode
*   **Background Base:** `#F8FAFC` (Sangat terang, ramah silau matahari)
*   **Card Background:** `#FFFFFF` (Putih Solid dengan *drop shadow* tipis)
*   **Primary / Accent Color:** `#6366F1` (Tetap Indigo untuk konsistensi *brand*)
*   **Text Main:** `#0F172A` (Biru tua pekat / hampir hitam)
*   **Borders:** `#E2E8F0` (Abu-abu terang)

### D. Layout (Tata Letak)
*   **Sistem Grid:** 2 Kolom asimetris (`1.2fr` : `1fr`).
*   **Alur Pengguna (F-Pattern):**
    *   *Kiri Atas:* Input Data (Teks/File)
    *   *Kiri Bawah:* Konfigurasi Engine & Tombol Eksekusi
    *   *Kanan (Sticky):* Output Hasil & Terminal. (Harus mengikuti kursor saat *scroll* turun).

---
*Laporan ini disusun oleh Tim UI/UX sebagai bukti penerapan Prinsip Interaksi Manusia dan Komputer (IMK) dalam rekayasa perangkat lunak.*
