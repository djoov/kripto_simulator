@extends('layouts.cetak')

@section('judul', 'Sejarah: dari Caesar ke ChaCha20')
@section('deskripsi', 'Bagaimana sandi 26 kunci milik Julius Caesar berubah menjadi ChaCha20 yang menjaga koneksi internet hari ini.')
@section('kelas', 'hal-sejarah')
@section('skrip')
    @vite('resources/js/learn.js')
@endsection

@section('isi')
<header class="lintas">
    <a class="nama" href="{{ route('simulator.index') }}" data-teks="NakamotoX">NakamotoX</a>
    <a href="{{ route('simulator.index') }}">Buka simulator</a>
</header>

<main>
    <div class="cerita" data-encrypt="{{ route('chacha20.encrypt') }}">
        <div class="naskah">
            <section class="babak" data-babak="buka">
                <h1>Dari 26 kunci ke 2<sup>256</sup> kunci</h1>
                <p>Orang sudah menyembunyikan pesan sejak zaman legiun Romawi. Yang berubah adalah seberapa sulit membukanya tanpa izin.</p>
            </section>
            <section class="babak" data-babak="caesar">
                <h2>58 SM, Caesar menggeser tiga huruf</h2>
                <p>Kurir militer bisa tertangkap kapan saja. Julius Caesar mengganti setiap huruf pesannya dengan huruf yang letaknya tiga langkah di depannya. A menjadi D, B menjadi E, dan seterusnya.</p>
                <p>Waktu itu cukup. Sedikit orang bisa membaca, dan lebih sedikit lagi yang terpikir untuk menggeser abjad kembali.</p>
            </section>
            <section class="babak panjang" data-babak="tebak">
                <div>
                    <h2>Kelemahannya, kuncinya cuma 26</h2>
                    <p>Gulir terus dan Anda sudah mencoba semuanya. Cara ini disebut brute force. Komputer menyelesaikannya sebelum Anda sempat berkedip.</p>
                    <p class="penanda"><b id="geser">0</b> dari 26 geseran dicoba</p>
                    <p class="penanda" id="contoh"></p>
                </div>
            </section>
            <section class="babak" data-babak="chacha">
                <h2>2008, ChaCha20 memakai 256 bit</h2>
                <p>Daniel J. Bernstein merancang ChaCha20 supaya cepat di perangkat lunak biasa, tanpa chip khusus dan tanpa tabel substitusi.</p>
                <p>Bayangkan 16 roda dengan 32 pasak, 512 bit seluruhnya. Cincin kuning berisi konstanta, biru key, hijau counter, pink nonce. Pasak yang keluar bernilai 1.</p>
            </section>
            <section class="babak panjang" data-babak="arx">
                <div>
                    <h2>Tambah, putar, XOR. Ulangi 20 ronde</h2>
                    <p>Bayangkan kubus Rubik. Gerakannya hanya tiga, tetapi setelah cukup banyak putaran tidak ada warna yang masih di tempatnya.</p>
                    <p>Gulir untuk memutar rondenya. Setiap warna baru di cincin sebuah roda berarti isinya sudah dipengaruhi satu sumber lagi.</p>
                    <p class="penanda">Ronde <b id="ronde">0</b> dari 20, <b id="penuh">0</b> dari 16 roda memuat keempat sumber</p>
                </div>
            </section>
            <section class="babak" data-babak="pesan">
                <h2>Pesannya baru masuk di akhir</h2>
                <p>Hasil pengacakan disebut keystream. Pesan Anda, di sini berwarna oranye, di-XOR dengannya kolom demi kolom. Pita paling bawah adalah ciphertext.</p>
                <p>Penerima dengan key, nonce, dan counter yang sama membuat keystream yang sama, lalu XOR sekali lagi.</p>
            </section>
        </div>
        <div class="kanvas"><canvas id="kanvas" role="img" aria-label="Ilustrasi yang mengikuti cerita: cakram sandi Caesar, lalu mesin 16 rotor ChaCha20"></canvas></div>
    </div>

    <section class="pakai">
        <h2>Kemungkinan besar Anda memakainya hari ini</h2>
        <dl>
            <div><dt>TLS 1.3</dt><dd>ChaCha20-Poly1305 adalah salah satu cipher suite TLS 1.3, protokol di balik alamat https. <a href="https://www.rfc-editor.org/rfc/rfc8446#section-9.1">RFC 8446</a></dd></div>
            <div><dt>WireGuard</dt><dd>Protokol VPN ini hanya memakai ChaCha20-Poly1305 untuk mengenkripsi paketnya. <a href="https://www.wireguard.com/protocol/">Protokol WireGuard</a></dd></div>
            <div><dt>Ponsel murah</dt><dd>Pada 2014 Google melaporkan ChaCha20-Poly1305 tiga kali lebih cepat dari AES-GCM di perangkat tanpa akselerasi AES. Di prosesor yang punya akselerasi itu, AES biasanya yang menang. <a href="https://security.googleblog.com/2014/04/speeding-up-and-strengthening-https.html">Google Security Blog</a></dd></div>
        </dl>
    </section>

    <section class="tutup">
        <h2>Sekarang acak pesan Anda sendiri</h2>
        <a href="{{ route('simulator.index') }}">Buka simulator</a>
    </section>
</main>
@endsection
