@extends('layouts.cetak')

@section('judul', 'NakamotoX: simulator ChaCha20 dan Caesar')
@section('deskripsi', 'Lihat ChaCha20 bekerja sebagai mesin sandi 16 rotor dan cakram Caesar berputar satu langkah demi satu langkah.')
@section('kelas', 'hal-simulator')
@section('skrip')
    @vite('resources/js/app.js')
@endsection

@section('isi')
@php
$url = [
    'keygen' => route('chacha20.keygen'), 'encrypt' => route('chacha20.encrypt'), 'decrypt' => route('chacha20.decrypt'),
    'avalanche' => route('chacha20.avalanche'), 'encryptFile' => route('chacha20.encrypt-file'), 'decryptFile' => route('chacha20.decrypt-file'),
    'caesarEncrypt' => route('caesar.encrypt'), 'caesarDecrypt' => route('caesar.decrypt'), 'caesarBrute' => route('caesar.brute-force'),
];
@endphp
<div class="meja" x-data="simulator(@js($url))" x-cloak>

    {{-- Kolom kerja --}}
    <div class="kolom">
        <header class="kop">
            <h1 class="nama" data-teks="NakamotoX">NakamotoX</h1>
        </header>

        <div class="algo" role="group" aria-label="Algoritma">
            <button type="button" @click="pilihAlgo('chacha')" :aria-pressed="algo === 'chacha'">ChaCha20</button>
            <button type="button" @click="pilihAlgo('caesar')" :aria-pressed="algo === 'caesar'">Caesar</button>
        </div>

        <div class="mode" role="group" aria-label="Mode">
            <template x-for="[id, label] in modes" :key="id">
                <button type="button" @click="gantiMode(id)" :aria-pressed="mode === id" x-text="label"></button>
            </template>
        </div>

        <form class="isian" @submit.prevent="jalankan()" novalidate>
            <div class="medan" x-show="['enkripsi', 'ejaan'].includes(mode)">
                <label for="pesan">Pesan</label>
                <textarea id="pesan" rows="3" maxlength="10000" x-model="pesan" @keydown.ctrl.enter.prevent="jalankan()"></textarea>
            </div>

            <div class="medan" x-show="['dekripsi', 'tebak'].includes(mode)">
                <label for="sandi" x-text="algo === 'chacha' ? 'Ciphertext (hex)' : 'Teks sandi'"></label>
                <textarea id="sandi" rows="3" maxlength="20000" x-model="sandi" spellcheck="false" :class="algo === 'chacha' && 'data'" :placeholder="algo === 'chacha' ? '58908b8b…' : 'Vhudqj ehqwhqj'" @keydown.ctrl.enter.prevent="jalankan()"></textarea>
            </div>

            <template x-if="algo === 'chacha' && mode === 'avalanche'">
                <div class="medan">
                    <fieldset class="pilihan">
                        <legend>Bit yang dibalik ada di</legend>
                        <template x-for="t in ['key', 'nonce', 'counter']" :key="t">
                            <label><input type="radio" name="target" :value="t" x-model="target" @change="bit = 0"><span x-text="t"></span></label>
                        </template>
                    </fieldset>
                    <label for="bit">Nomor bit</label>
                    <input id="bit" type="number" min="0" x-model.number="bit" class="data" aria-describedby="bit-bantu">
                    <p class="bantu" id="bit-bantu" x-text="petunjukBit"></p>
                </div>
            </template>

            <template x-if="algo === 'chacha' && mode === 'berkas'">
                <div class="medan">
                    <fieldset class="pilihan">
                        <legend>Arah</legend>
                        <label><input type="radio" name="arah" value="enkripsi" x-model="arah"><span>enkripsi</span></label>
                        <label><input type="radio" name="arah" value="dekripsi" x-model="arah"><span>dekripsi</span></label>
                    </fieldset>
                    <label class="jatuh" :class="seret && 'seret'" @dragover.prevent="seret = true" @dragleave="seret = false" @drop.prevent="seret = false; pasangBerkas($event.dataTransfer.files[0])">
                        <input type="file" class="sr" @change="pasangBerkas($event.target.files[0]); $event.target.value = ''">
                        <x-ikon nama="berkas" />
                        <span x-text="namaBerkas || 'Pilih atau jatuhkan berkas, maksimal 5 MB'"></span>
                    </label>
                </div>
            </template>

            <div x-show="algo === 'chacha'" class="rahasia">
                <div class="medan">
                    <div class="medan-atas">
                        <label for="key"><i class="tinta key"></i>Key</label>
                        <span class="mini">
                            <button type="button" @click="contohRfc()" title="Key dan nonce contoh dari RFC 8439">Contoh RFC</button>
                            <button type="button" @click="acak()"><x-ikon nama="acak" />Acak</button>
                        </span>
                    </div>
                    <textarea id="key" rows="2" x-model="key" class="data" spellcheck="false" autocomplete="off" placeholder="Kosongkan untuk key acak"></textarea>
                </div>
                <div class="dua">
                    <div class="medan">
                        <label for="nonce"><i class="tinta nonce"></i>Nonce</label>
                        <input id="nonce" x-model="nonce" class="data" spellcheck="false" autocomplete="off" placeholder="Kosongkan untuk acak">
                    </div>
                    <div class="medan">
                        <label for="counter"><i class="tinta counter"></i>Counter</label>
                        <input id="counter" type="number" min="0" max="4294967295" x-model.number="counter" class="data">
                    </div>
                </div>
            </div>

            <div class="medan" x-show="algo === 'caesar' && mode !== 'tebak'">
                <label for="geseran">Geseran</label>
                <div class="hitung">
                    <button type="button" @click="setGeseran(geseran - 1)" aria-label="Kurangi geseran"><x-ikon nama="kurang" /></button>
                    <input id="geseran" type="number" min="0" max="25" x-model.number="geseran">
                    <button type="button" @click="setGeseran(geseran + 1)" aria-label="Tambah geseran"><x-ikon nama="tambah" /></button>
                </div>
            </div>

            <button type="submit" class="utama" :disabled="sibuk" x-text="aksi"></button>
        </form>

        <p class="galat" role="alert" x-show="galat"><x-ikon nama="galat" /><span x-text="galat"></span></p>

        <template x-if="hasil">
            <section class="hasil" aria-live="polite">
                <div class="medan-atas">
                    <h2 x-text="hasil.judul"></h2>
                    <span class="mini">
                        <button type="button" @click="salin(hasil.teks, 'hasil')" x-text="disalin === 'hasil' ? 'Tersalin' : 'Salin'"></button>
                        <button type="button" @click="balikkan()" x-text="mode === 'dekripsi' ? 'Enkripsi lagi' : 'Dekripsi ini'"></button>
                    </span>
                </div>
                <output :class="hasil.mono && 'data'" x-text="hasil.teks"></output>
                <p class="bantu" x-show="hasil.byte" x-text="`${hasil.byte} byte${hasil.byte > 64 ? '. Mesin menampilkan blok pertama, 64 byte.' : ''}`"></p>
            </section>
        </template>

        <template x-if="hasilBerkas && mode === 'berkas'">
            <section class="hasil">
                <h2>Berkas jadi</h2>
                <output x-text="`${hasilBerkas.nama} (${hasilBerkas.ukuran})`"></output>
                <button type="button" class="kedua" @click="unduhBerkas()"><x-ikon nama="foto" />Unduh berkas</button>
                <p class="bantu">Simpan key, nonce, dan counter. Tanpa ketiganya berkas tidak bisa dibuka lagi.</p>
            </section>
        </template>

        <nav class="kop-aksi" aria-label="Halaman">
            <a href="{{ route('simulator.learn') }}">Sejarah</a>
            <button type="button" class="tombol-ikon" @click="toggleTema()" :aria-pressed="gelap" aria-label="Kertas gelap" title="Ganti warna kertas"><x-ikon nama="kertas" /></button>
        </nav>
    </div>

    {{-- Panggung --}}
    <main class="panggung" :class="[algo, mode]">
        <div class="narasi">
            <template x-if="algo === 'chacha' && mode !== 'berkas' && !(mode === 'avalanche' && !avalSiap)">
                <div class="narasi-isi">
                    <div class="kisah">
                        <h2><span x-text="letak"></span> <small x-text="rincian"></small></h2>
                        <p :aria-live="main ? 'off' : 'polite'" x-text="uraian"></p>
                    </div>
                    <template x-if="op">
                        <dl class="hitungan">
                            <div class="rumus"><dt x-text="op.nama"></dt><dd x-text="op.rumus"></dd></div>
                            <template x-for="(b, n) in op.baris" :key="n">
                                <div><dt x-text="b[0]"></dt><dd><span class="biner" x-text="b[1].replace(/(.{8})(?=.)/g, '$1 ')"></span><b x-text="b[2]"></b></dd></div>
                            </template>
                        </dl>
                    </template>
                    <template x-if="avalAktif">
                        <p class="angka"><b x-text="batangAval[a]"></b> dari 512 bit berbeda</p>
                    </template>
                </div>
            </template>
            <template x-if="mode === 'avalanche' && !avalSiap">
                <div class="kisah">
                    <h2>Satu bit dibalik</h2>
                    <p>Mesin menjalankan ChaCha20 dua kali dengan input yang hanya beda 1 bit. Pasak berwarna pink menandai setiap bit yang hasilnya berbeda.</p>
                </div>
            </template>
            <template x-if="mode === 'berkas'">
                <div class="narasi-isi">
                    <div class="kisah">
                        <h2 x-text="!berkas ? 'Isi berkas jadi pita berlubang' : sisi === 'hasil' ? 'Setelah diproses' : 'Sebelum diproses'"></h2>
                        <p x-show="!berkas">Setiap kolom adalah satu byte, delapan titiknya delapan bit. Berkas biasa punya pola yang berulang. Berkas terenkripsi seharusnya terlihat acak.</p>
                        <p x-show="berkas">Pita menampilkan sampai 1.024 byte pertama. Angka entropi dihitung dari seluruh berkas, dan makin dekat ke 8 bit per byte makin acak.</p>
                    </div>
                    <div class="sisi" role="group" aria-label="Isi yang ditampilkan" x-show="berkas">
                        <button type="button" @click="lihatSisi('asal')" :aria-pressed="sisi === 'asal'">Sebelum <b x-text="desimal(entropiAsal)"></b></button>
                        <button type="button" @click="lihatSisi('hasil')" :aria-pressed="sisi === 'hasil'" :disabled="!hasilBerkas">Sesudah <b x-text="hasilBerkas ? desimal(entropiHasil) : 'belum ada'"></b></button>
                    </div>
                </div>
            </template>
            <template x-if="algo === 'caesar'">
                <div class="kisah">
                    <h2 x-text="{ enkripsi: 'Luar asli, dalam sandi', dekripsi: 'Dalam sandi, luar asli', ejaan: 'Dieja seperti lewat radio', tebak: 'Hanya ada 26 kunci' }[mode]"></h2>
                    <p x-text="{
                        enkripsi: `Cakram dalam diputar ${geseran} huruf. Seret cakramnya, atau baca pasangan huruf yang berhadapan.`,
                        dekripsi: `Cari huruf sandi di cakram dalam, lalu baca huruf asli tepat di luarnya. Putarannya ${geseran} huruf.`,
                        ejaan: 'Setiap huruf dibaca dengan ejaan NATO supaya tidak tertukar saat didiktekan.',
                        tebak: 'Coba semuanya, lalu cari yang paling mirip bahasa Indonesia atau Inggris. Itu sebabnya sandi ini tidak lagi aman.',
                    }[mode]"></p>
                </div>
            </template>
        </div>

        <div class="lembar">
            <div class="kanvas" x-show="webgl && pandang !== 'tabel'">
                <canvas x-ref="kanvas" role="img" :aria-label="algo === 'caesar' ? `Cakram sandi Caesar dengan geseran ${geseran}` : mode === 'berkas' ? 'Pita berlubang berisi byte berkas' : `${mode === 'avalanche' ? 'Dua mesin sandi 16 rotor' : 'Mesin sandi 16 rotor'}, ${letak}. Nilai lengkap ada di tabel state.`"></canvas>
            </div>

            <template x-if="algo === 'chacha' && mode !== 'berkas' && sel.length">
                <table class="tabel" :class="(webgl && pandang !== 'tabel') && 'sr'">
                    <caption class="sr" x-text="`State, ${letak}`"></caption>
                    <tbody>
                        <template x-for="r in 4" :key="r">
                            <tr>
                                <template x-for="c in sel.slice(r * 4 - 4, r * 4)" :key="c.w">
                                    <td :class="{ target: c.target, sumber: c.sumber, beda: c.beda }">
                                        <span class="no" x-text="c.w"></span>
                                        <b x-text="c.hex"></b>
                                        <span class="asal" x-show="c.beda === null"><template x-for="t in c.tinta" :key="t"><i class="tinta" :class="t" :title="t"></i></template></span>
                                        <span class="asal" x-show="c.beda !== null" x-text="`${c.beda} bit beda`"></span>
                                    </td>
                                </template>
                            </tr>
                        </template>
                    </tbody>
                </table>
            </template>

            <template x-if="algo === 'caesar' && langkah.length">
                <ol class="eja" :class="mode === 'ejaan' && 'nato'" x-ref="eja">
                    <template x-for="(h, n) in langkah" :key="n">
                        <li :class="{ kini: n === posisi, nanti: n > posisi, bukan: !h.huruf }" @pointerenter="tunjukHuruf(n)">
                            <span class="dari" x-text="h.asal === ' ' && mode === 'ejaan' ? 'spasi' : h.asal"></span>
                            <template x-if="h.huruf"><span class="ke" x-text="h.hasil"></span></template>
                            <template x-if="h.huruf && mode === 'ejaan'"><span class="kata"><span x-text="h.ejaAsal"></span><span x-text="h.ejaHasil"></span></span></template>
                        </li>
                    </template>
                </ol>
            </template>

            <template x-if="mode === 'tebak' && barisTebak.length">
                <ol class="tebakan" x-ref="tebak" tabindex="0" aria-label="Hasil 26 geseran">
                    <template x-for="b in barisTebak" :key="b.shift">
                        <li :class="tebakan?.shift === b.shift && 'juara'">
                            <span class="no" x-text="b.shift"></span>
                            <span class="isi" x-text="b.teks"></span>
                            <span class="vonis" x-show="tebakan?.shift === b.shift" x-text="tebakan?.yakin ? `Paling mirip bahasa ${tebakan.bahasa}` : 'Tebakan lemah, teksnya terlalu pendek'"></span>
                        </li>
                    </template>
                </ol>
            </template>
        </div>

        <div class="kaki">
            <div class="baris">
                <div class="pelat" role="group" aria-label="Sumber data" x-show="algo === 'chacha' && ['enkripsi', 'dekripsi'].includes(mode)">
                    <template x-for="p in ['konstanta', 'key', 'counter', 'nonce', 'pesan']" :key="p">
                        <button type="button" @click="togglePelat(p)" :aria-pressed="pelat[p]" :title="pelat[p] ? `Sembunyikan warna ${p}` : `Tampilkan warna ${p}`"><i class="tinta" :class="p"></i><span x-text="p"></span></button>
                    </template>
                </div>
                <p class="bantu" x-show="avalAktif">Garis putus-putus: 256 bit, setengah dari state.</p>
                <div class="alat" x-show="webgl" role="group" aria-label="Pandangan">
                    <button type="button" @click="setPandang('miring')" :aria-pressed="pandang === 'miring'">Miring</button>
                    <button type="button" @click="setPandang('atas')" :aria-pressed="pandang === 'atas'">Atas</button>
                    <button type="button" x-show="algo === 'chacha' && mode !== 'berkas'" @click="pandang = 'tabel'" :aria-pressed="pandang === 'tabel'">Tabel</button>
                    <button type="button" x-show="pandang !== 'tabel'" @click="foto()"><x-ikon nama="foto" />PNG</button>
                </div>
            </div>

            <div class="pemutar" x-show="punyaTimeline">
                <div class="strip" x-ref="strip" :class="avalAktif && 'grafik'" role="slider" tabindex="0" aria-label="Posisi proses" aria-valuemin="0" :aria-valuemax="strip.length - 1" :aria-valuenow="posStrip" :aria-valuetext="letak + ' ' + rincian"
                     @pointerdown="$el.setPointerCapture($event.pointerId); klikStrip($event)" @pointermove="$event.buttons && klikStrip($event)">
                    <template x-for="n in strip" :key="n">
                        <i :class="kelasStrip(n)" :style="avalAktif ? `height:${Math.max(3, batangAval[n] / 512 * 100).toFixed(1)}%` : batangTinta[n]"></i>
                    </template>
                </div>
                <div class="kendali">
                    <button type="button" class="tombol-ikon" @click="langkahQr(-1)" aria-label="Mundur satu quarter round" title="Mundur satu quarter round (Shift + panah kiri)"><x-ikon nama="mundurBanyak" /></button>
                    <button type="button" class="tombol-ikon" @click="langkahOp(-1)" aria-label="Mundur satu langkah" title="Mundur satu langkah (panah kiri)"><x-ikon nama="mundur" /></button>
                    <button type="button" class="putar" @click="putar()" :aria-label="main ? 'Jeda' : 'Putar'" title="Putar atau jeda (spasi)">
                        <span x-show="!main"><x-ikon nama="main" /></span><span x-show="main"><x-ikon nama="jeda" /></span>
                    </button>
                    <button type="button" class="tombol-ikon" @click="langkahOp(1)" aria-label="Maju satu langkah" title="Maju satu langkah (panah kanan)"><x-ikon nama="maju" /></button>
                    <button type="button" class="tombol-ikon" @click="langkahQr(1)" aria-label="Maju satu quarter round" title="Maju satu quarter round (Shift + panah kanan)"><x-ikon nama="majuBanyak" /></button>
                    <div class="laju" role="group" aria-label="Kecepatan putar" x-show="!avalAktif">
                        <button type="button" @click="laju = 'op'" :aria-pressed="laju === 'op'">Per operasi</button>
                        <button type="button" @click="laju = 'pelan'" :aria-pressed="laju === 'pelan'">Pelan</button>
                        <button type="button" @click="laju = 'cepat'" :aria-pressed="laju === 'cepat'">Cepat</button>
                    </div>
                    <span class="hitung-op" x-text="rincianWord ?? (!avalAktif && i > 0 && i < 961 ? `operasi ${i} dari 960` : '')"></span>
                </div>
            </div>

            <div class="abjad" x-show="algo === 'caesar'">
                <template x-for="h in abjad" :key="h"><span><b x-text="h"></b><b x-text="hurufGeser(h)"></b></span></template>
            </div>
        </div>
    </main>
</div>
<noscript><p class="tanpa-js">Simulator ini butuh JavaScript. Aktifkan JavaScript di browser, lalu muat ulang halaman.</p></noscript>
@endsection
