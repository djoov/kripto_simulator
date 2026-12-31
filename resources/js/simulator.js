import { ambil, post } from './lib/api.js';
import { appendMessage, asalWord, buildTrace, popcount, toBin32, toHex8, utf8Hex } from './lib/trace.js';
import { ABJAD, eja, geser, nilaiBruteForce } from './lib/caesar.js';
import { dariBase64, entropi, ukuran } from './lib/bytes.js';
import { pasangTema, temaGelap } from './lib/tema.js';

const RFC = { key: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f', nonce: '000000090000004a00000000' };
const MAKS_BERKAS = 5 * 1024 * 1024;
const BIT_TARGET = { key: 256, nonce: 96, counter: 32 };
const NAMA_OP = { ADD: 'Tambah', XOR: 'XOR', ROT: 'Putar kiri' };
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

// Objek three.js dan data besar disimpan di luar state Alpine supaya tidak dibungkus Proxy
// mesin: 16 rotor, beda: dua mesin untuk avalanche, cincin: cakram Caesar, muka: pita berkas
let panggung = null, mesin = null, beda = null, cincin = null, muka = null, frames = [], aval = null, isiBerkas = null;

/** Satu batang timeline: berapa word (dari 16) yang sudah memuat tiap tinta, ditumpuk. */
function batang(tinta) {
    let naik = 0;
    const lapis = ['konstanta', 'key', 'counter', 'nonce', 'pesan'].map((nama, k) => {
        const dari = naik;
        naik += tinta.filter((t) => (t >> k) & 1).length;
        return [nama, dari, naik];
    });
    return `height:${(naik / 80) * 100}%;background:linear-gradient(to top,${lapis.map(([nama, a, b]) => `var(--${nama}) ${(a / naik) * 100}% ${(b / naik) * 100}%`).join(',')})`;
}

export function simulator(url) {
    return {
        algo: 'chacha', mode: 'enkripsi', sibuk: false, galat: null, mesin: 'periksa',
        gelap: temaGelap(), webgl: true, siap: false,

        pesan: 'Serang benteng besok pagi', sandi: '', key: RFC.key, nonce: RFC.nonce, counter: 1,
        hasil: null, disalin: null,

        // Pemutar
        i: 0, jumlah: 0, main: false, laju: 'cepat', pelat: { konstanta: true, key: true, counter: true, nonce: true, pesan: true },
        sorot: -1, pilih: -1, pandang: 'miring',

        // Avalanche
        target: 'key', bit: 0, avalSiap: false, a: 0, batangAval: [], batangTinta: [],

        // Berkas
        arah: 'enkripsi', berkas: null, seret: false, hasilBerkas: null, sisi: 'asal', entropiAsal: 0, entropiHasil: 0,

        // Caesar
        geseran: 3, langkah: [], posisi: -1, tebakan: null, barisTebak: [],

        /* ---------- siklus hidup ---------- */

        async init() {
            this.$watch('geseran', (n) => {
                if (!Number.isInteger(n) || n < 0 || n > 25) return;
                cincin?.setGeser(n);
                if (this.algo === 'caesar' && this.mode !== 'tebak') this.bersihkanHasil();
            });
            this.$watch('i', () => this.gambarFrame());
            addEventListener('keydown', (e) => this.tombol(e));
            this.$watch('pesan', () => { if (!this.sibuk) this.bersihkanHasil(); });
            // Anak elemen (x-ref) baru terdaftar setelah tick berikutnya
            await this.$nextTick();
            await this.bukaPanggung();
            await this.muatContoh();
        },

        async bukaPanggung() {
            const kanvas = this.$refs.kanvas;
            try {
                const [{ Panggung }, { RotorScene }, { BedaScene }, { CakramScene }, { PitaScene }, { fontSiap }] = await Promise.all([
                    import('./stage/panggung.js'), import('./stage/rotor-scene.js'), import('./stage/beda-scene.js'),
                    import('./stage/cakram-scene.js'), import('./stage/pita-scene.js'), import('./stage/benda.js'),
                ]);
                await fontSiap();
                panggung = new Panggung(kanvas);
                mesin = new RotorScene();
                beda = new BedaScene();
                cincin = new CakramScene({ saatGeser: (n) => { this.geseran = n; } });
                muka = new PitaScene();
                panggung.setGelap(this.gelap);
                panggung.pasang(mesin);
                this.pasangPenunjuk(kanvas);
            } catch (e) {
                console.warn('Panggung 3D tidak tersedia, memakai tabel state.', e);
                panggung = mesin = beda = cincin = muka = null;
                this.webgl = false;
            }
        },

        /** Papan langsung terisi state nyata dari mesin, memakai key dan nonce contoh RFC 8439. */
        async muatContoh() {
            try {
                const d = await post(url.encrypt, { plaintext: this.pesan, key: this.key, nonce: this.nonce, counter: this.counter, show_rounds: true });
                this.mesin = 'hidup';
                this.pasangTrace(d.round_logs, utf8Hex(this.pesan), d.ciphertext_hex, 'enkripsi');
                mesin?.isi();
                mesin?.tampil(frames[0], null, 'lompat');
            } catch (e) {
                this.mesin = 'mati';
                this.galat = e.message;
            }
            this.siap = true;
        },

        pasangPenunjuk(kanvas) {
            let awal = null, geserKamera = false;
            const kameraNow = () => panggung.adegan.kamera;
            kanvas.addEventListener('pointerdown', (e) => {
                kanvas.setPointerCapture(e.pointerId);
                awal = { x: e.clientX, y: e.clientY };
                geserKamera = !(panggung.adegan === cincin && cincin.pegang(e, kanvas, panggung.camera));
                if (!geserKamera) this.hentikanLangkah();
            });
            kanvas.addEventListener('pointermove', (e) => {
                if (awal && geserKamera) {
                    const dx = e.clientX - awal.x, dy = e.clientY - awal.y;
                    if (awal.gerak || Math.hypot(dx, dy) > 4) {
                        awal = { x: e.clientX, y: e.clientY, gerak: true };
                        kameraNow().geser(dx, e.pointerType === 'touch' ? 0 : dy);
                        this.pandang = 'bebas';
                        panggung.minta();
                    }
                } else if (awal) cincin.tarik(e, kanvas, panggung.camera);
                else if (panggung.adegan.tunjuk) {
                    this.sorot = panggung.adegan.tunjuk(e, kanvas, panggung.camera);
                    panggung.adegan.setSorot(this.sorot);
                }
            });
            const lepas = (e) => {
                if (awal && geserKamera && !awal.gerak && panggung.adegan.tunjuk) {
                    const w = panggung.adegan.tunjuk(e, kanvas, panggung.camera);
                    this.pilih = this.pilih === w ? -1 : w;
                    panggung.adegan.setPilih(this.pilih);
                }
                cincin?.lepasGenggam();
                awal = null;
            };
            kanvas.addEventListener('pointerup', lepas);
            kanvas.addEventListener('pointercancel', lepas);
            kanvas.addEventListener('pointerleave', () => { if (!awal) { this.sorot = -1; panggung.adegan.setSorot?.(-1); } });
        },

        /* ---------- navigasi ---------- */

        pilihAlgo(a) {
            if (this.algo === a) return;
            this.algo = a;
            this.gantiMode('enkripsi');
        },

        async gantiMode(m) {
            this.jeda();
            this.hentikanLangkah();
            this.mode = m;
            this.galat = null;
            this.hasil = null;
            this.tebakan = null;
            this.barisTebak = [];
            this.langkah = [];
            this.posisi = -1;
            this.avalSiap = false;
            const tuju = this.algo === 'caesar' ? cincin : m === 'berkas' ? muka : m === 'avalanche' ? beda : mesin;
            await this.gantiAdegan(tuju);
            this.pilih = this.sorot = -1;
            tuju?.setPilih?.(-1);
            if (frames.length) this.i = 0;
            if (tuju && tuju === mesin && frames.length) mesin.tampil(frames[0], null, 'lompat');
            if (tuju && tuju === beda && frames.length) {
                beda.setNama('Input asli', 'Input beda 1 bit');
                beda.tampil(frames[0].state, frames[0].state);
            }
            if (tuju === cincin) { cincin?.setAktif(-1); cincin?.setGeser(this.geseran); }
            if (tuju === muka && this.berkas && isiBerkas) muka?.tampil(isiBerkas.asal, this.arah === 'enkripsi');
        },

        /** Lembar lama ditarik ke atas, lembar baru masuk dari bawah. */
        async gantiAdegan(tuju) {
            if (!panggung || panggung.adegan === tuju) return;
            const u = panggung.tarik;
            const jalan = (dari, ke, ms) => new Promise((ok) => {
                const t0 = performance.now();
                const maju = (t) => {
                    const p = Math.min(1, (t - t0) / ms), e = ke === 0 ? 1 - (1 - p) ** 4 : p ** 3;
                    u.value = dari + (ke - dari) * e;
                    panggung.minta();
                    p < 1 ? requestAnimationFrame(maju) : ok();
                };
                requestAnimationFrame(maju);
            });
            const kaku = panggung.kurangiGerak.matches;
            if (!kaku) await jalan(0, -1, 170);
            panggung.pasang(tuju);
            this.pandang = 'miring';
            tuju.kamera.pandang('miring');
            if (!kaku) await jalan(1, 0, 380);
            u.value = 0;
            panggung.minta();
        },

        get modes() {
            return this.algo === 'chacha'
                ? [['enkripsi', 'Enkripsi'], ['dekripsi', 'Dekripsi'], ['avalanche', 'Avalanche'], ['berkas', 'Berkas']]
                : [['enkripsi', 'Enkripsi'], ['dekripsi', 'Dekripsi'], ['ejaan', 'Ejaan'], ['tebak', 'Tebak kunci']];
        },

        get aksi() {
            if (this.sibuk) return 'Memproses…';
            if (this.algo === 'chacha') {
                return { enkripsi: 'Enkripsi pesan', dekripsi: 'Dekripsi sandi', avalanche: `Balik bit ${this.bit}`, berkas: this.arah === 'enkripsi' ? 'Enkripsi berkas' : 'Dekripsi berkas' }[this.mode];
            }
            return { enkripsi: 'Enkripsi pesan', dekripsi: 'Dekripsi sandi', ejaan: 'Eja per huruf', tebak: 'Coba 26 geseran' }[this.mode];
        },

        /* ---------- menjalankan ---------- */

        periksa() {
            const c = Number(this.counter);
            if (this.algo === 'chacha') {
                if (this.key && !/^[0-9a-f]{64}$/i.test(this.key.trim())) return `Key harus 64 karakter hex, sekarang ${this.key.trim().length}.`;
                if (this.nonce && !/^[0-9a-f]{24}$/i.test(this.nonce.trim())) return `Nonce harus 24 karakter hex, sekarang ${this.nonce.trim().length}.`;
                if (!Number.isInteger(c) || c < 0 || c > 4294967295) return 'Counter harus bilangan bulat 0 sampai 4294967295.';
                if (this.mode === 'enkripsi' && !this.pesan) return 'Tulis pesan yang mau dienkripsi.';
                if (this.mode === 'dekripsi' || (this.mode === 'berkas' && this.arah === 'dekripsi')) {
                    if (!this.key || !this.nonce) return 'Dekripsi butuh key dan nonce yang sama dengan saat enkripsi.';
                }
                if (this.mode === 'dekripsi' && !/^([0-9a-f]{2})+$/i.test(this.sandi.replace(/\s+/g, ''))) return 'Ciphertext harus berupa hex dengan jumlah karakter genap.';
                if (this.mode === 'avalanche' && (!Number.isInteger(this.bit) || this.bit < 0 || this.bit >= BIT_TARGET[this.target])) return `Nomor bit harus 0 sampai ${BIT_TARGET[this.target] - 1}.`;
                if (this.mode === 'berkas' && !this.berkas) return 'Pilih berkas dulu.';
            } else {
                if (['enkripsi', 'ejaan'].includes(this.mode) && !this.pesan) return 'Tulis pesan yang mau diproses.';
                if (['dekripsi', 'tebak'].includes(this.mode) && !this.sandi) return 'Tempel teks sandi yang mau dibuka.';
                if (this.mode !== 'tebak' && (!Number.isInteger(this.geseran) || this.geseran < 0 || this.geseran > 25)) return 'Geseran harus 0 sampai 25.';
            }
            return null;
        },

        async jalankan() {
            if (this.sibuk) return;
            this.jeda();
            this.hentikanLangkah();
            this.galat = this.periksa();
            if (this.galat) return;
            this.sibuk = true;
            this.bersihkanHasil();
            // Di ponsel panggung ada di atas formulir
            if (innerWidth <= 860) document.querySelector('.panggung').scrollIntoView({ behavior: panggung?.kurangiGerak.matches ? 'auto' : 'smooth' });
            try {
                await this[{ chacha: 'chacha', caesar: 'caesar' }[this.algo] + this.mode[0].toUpperCase() + this.mode.slice(1)]();
                this.mesin = 'hidup';
            } catch (e) {
                this.galat = e.message;
                if (e.mesinMati) this.mesin = 'mati';
            } finally {
                this.sibuk = false;
            }
        },

        bersihkanHasil() {
            this.hasil = null;
            this.langkah = [];
            this.posisi = -1;
            this.tebakan = null;
            this.barisTebak = [];
            cincin?.setAktif(-1);
        },

        rahasia() {
            return { key: this.key.trim() || null, nonce: this.nonce.trim() || null, counter: Number(this.counter) };
        },

        async chachaEnkripsi() {
            const d = await post(url.encrypt, { plaintext: this.pesan, ...this.rahasia(), show_rounds: true });
            this.key = d.key_hex;
            this.nonce = d.nonce_hex;
            this.hasil = { judul: 'Ciphertext', teks: d.ciphertext_hex, byte: d.ciphertext_length, mono: true };
            this.pasangTrace(d.round_logs, utf8Hex(this.pesan), d.ciphertext_hex, 'enkripsi');
            this.putarDariAwal();
        },

        async chachaDekripsi() {
            const ct = this.sandi.replace(/\s+/g, '').toLowerCase();
            const d = await post(url.decrypt, { ciphertext_hex: ct, ...this.rahasia(), show_rounds: true });
            this.hasil = { judul: 'Plaintext', teks: d.plaintext, byte: d.plaintext_hex.length / 2 };
            this.pasangTrace(d.round_logs, ct, d.plaintext_hex, 'dekripsi');
            this.putarDariAwal();
        },

        pasangTrace(log, masuk, keluar, arah) {
            frames = appendMessage(buildTrace(log), masuk, keluar, arah);
            this.jumlah = frames.length;
            this.batangTinta = Array.from({ length: 83 }, (_, n) => batang(frames[n > 80 ? n + 880 : n * 12].tinta));
            this.i = 0;
            mesin?.pasangPesan(frames[961], frames[962]);
        },

        putarDariAwal() {
            this.laju = this.laju === 'op' ? 'op' : 'cepat';
            this.i = 0;
            mesin?.tampil(frames[0], null, 'lompat');
            if (panggung?.kurangiGerak.matches) this.i = this.jumlah - 1;
            else this.putar();
        },

        async chachaAvalanche() {
            aval = await post(url.avalanche, { target: this.target, bit: this.bit, ...this.rahasia() });
            this.key = aval.key_a_hex;
            this.nonce = aval.nonce_a_hex;
            this.batangAval = aval.steps.map((s) => s.total_diff_bits);
            this.a = 0;
            this.avalSiap = true;
            beda?.setNama(`${this.target} asli`, `${this.target}, bit ${this.bit} dibalik`);
            this.keAval(0);
            if (panggung?.kurangiGerak.matches) this.keAval(aval.steps.length - 1);
            else this.putar();
        },

        async chachaBerkas() {
            const f = new FormData();
            f.append('file', this.berkas);
            const r = this.rahasia();
            f.append('counter', r.counter);
            if (r.key) f.append('key', r.key);
            if (r.nonce) f.append('nonce', r.nonce);
            const d = await post(this.arah === 'enkripsi' ? url.encryptFile : url.decryptFile, f);
            if (d.key_hex) { this.key = d.key_hex; this.nonce = d.nonce_hex; }
            isiBerkas.hasil = dariBase64(d.file_base64);
            isiBerkas.nama = d.result_filename;
            this.entropiHasil = entropi(isiBerkas.hasil);
            this.hasilBerkas = { nama: d.result_filename, ukuran: ukuran(isiBerkas.hasil.length) };
            this.lihatSisi('hasil');
        },

        /* ---------- pemutar ---------- */

        get avalAktif() { return this.mode === 'avalanche' && this.avalSiap; },
        get punyaTimeline() { return this.algo === 'chacha' && this.mode !== 'berkas' && this.jumlah > 0 && (this.mode !== 'avalanche' || this.avalSiap); },
        get frame() { return this.jumlah ? frames[this.i] : null; },

        gambarFrame() {
            if (!mesin || panggung.adegan !== mesin || !frames.length) return;
            const f = frames[this.i], sebelum = frames[Math.max(0, this.i - 1)];
            const cara = !this.main ? (this.satuOp ? 'op' : 'lompat') : this.laju === 'op' ? 'op' : 'cepat';
            mesin.tampil(f, sebelum, cara, this.main ? 0.95 : 1.15, this.main ? this.sela : 999);
        },

        async putar() {
            if (this.main) { this.jeda(); return; }
            this.main = true;
            const sesi = this.sesi = Symbol('putar');
            const jalan = () => this.main && this.sesi === sesi;
            if (this.avalAktif) {
                if (this.a >= this.batangAval.length - 1) this.keAval(0);
                await tidur(500);
                while (jalan() && this.a < this.batangAval.length - 1) {
                    this.keAval(this.a + 1);
                    await tidur(this.a < 12 ? 260 : 110);
                }
            } else {
                if (this.i >= this.jumlah - 1) this.i = 0;
                await tidur(450);
                while (jalan() && this.i < this.jumlah - 1) {
                    // Operasi pertama tiap quarter round menunggu empat rodanya maju dulu
                    if (this.laju === 'op') { this.i++; const f = frames[this.i]; await tidur(f.kind === 'pesan' ? 3600 : f.micro === 0 ? 1700 : 1080); continue; }
                    const qr = Math.floor((this.i + 11) / 12);
                    this.sela = this.laju === 'pelan' ? 520 : qr < 8 ? 260 : 62;
                    this.i = this.i >= 961 ? 962 : qr >= 80 ? 961 : (qr + 1) * 12;
                    // Ronde pertama pelan supaya penyebaran sumbernya sempat terlihat
                    await tidur(this.i === 962 ? 3600 : this.i === 961 ? 1300 : this.sela);
                }
            }
            if (this.sesi === sesi) this.main = false;
        },

        jeda() { this.main = false; this.sesi = null; },

        lompat(i) { this.jeda(); this.satuOp = false; this.i = Math.max(0, Math.min(this.jumlah - 1, i)); },

        /** Maju atau mundur satu operasi ARX. Maju dianimasikan. */
        async langkahOp(d) {
            this.jeda();
            if (this.avalAktif) { this.keAval(this.a + d); return; }
            const ke = this.i + d;
            if (ke < 0 || ke > this.jumlah - 1) return;
            this.satuOp = d > 0;
            this.i = ke;
            await this.$nextTick();
            this.satuOp = false;
        },

        langkahQr(d) {
            if (this.avalAktif) { this.jeda(); this.keAval(this.a + d * 4); return; }
            // Dari tengah quarter round, maju berarti menyelesaikannya dulu
            const qr = this.i > 960 ? this.i - 880 : d > 0 ? Math.floor(this.i / 12) : Math.ceil(this.i / 12);
            const ke = qr + d;
            this.lompat(ke > 80 ? 961 + (ke - 81) : ke * 12);
        },

        keAval(n) {
            const lama = this.a, s = aval.steps[this.a = Math.max(0, Math.min(this.batangAval.length - 1, n))];
            const word = (l) => l.map((h) => parseInt(h, 16));
            // Maju satu langkah berarti satu quarter round selesai, jadi rodanya ikut berputar
            beda?.tampil(word(s.words_a), word(s.words_b), this.a === lama + 1 && this.a <= 80 ? this.a - 1 : -1);
        },

        tombol(e) {
            if (e.target.closest('input, textarea, select, button, a, [role=slider]') && !(e.target.closest('[role=slider]') && e.key.startsWith('Arrow'))) return;
            if (!this.punyaTimeline || e.ctrlKey || e.metaKey || e.altKey) return;
            const aksi = {
                ' ': () => this.putar(), ArrowRight: () => (e.shiftKey ? this.langkahQr(1) : this.langkahOp(1)),
                ArrowLeft: () => (e.shiftKey ? this.langkahQr(-1) : this.langkahOp(-1)),
                Home: () => (this.avalAktif ? this.keAval(0) : this.lompat(0)),
                End: () => (this.avalAktif ? this.keAval(81) : this.lompat(this.jumlah - 1)),
            }[e.key];
            if (aksi) { e.preventDefault(); aksi(); }
        },

        /** Posisi strip kontrol 0..82: awal, 80 quarter round, keystream, pesan. */
        get posStrip() {
            if (this.avalAktif) return this.a;
            return this.i > 960 ? this.i - 880 : Math.ceil(this.i / 12);
        },

        klikStrip(e) {
            const r = this.$refs.strip.getBoundingClientRect();
            const n = this.avalAktif ? 82 : 83;
            const s = Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)));
            if (this.avalAktif) { this.jeda(); this.keAval(s); } else this.lompat(s > 80 ? s + 880 : s * 12);
        },

        get strip() { return Array.from({ length: this.avalAktif ? 82 : 83 }, (_, n) => n); },

        kelasStrip(n) {
            return { lewat: n <= this.posStrip, kini: n === this.posStrip, ronde: n % 4 === 1 };
        },

        /* ---------- keterangan ---------- */

        get letak() {
            if (this.avalAktif) return this.a === 0 ? 'State awal' : this.a === 81 ? 'Keystream' : `Ronde ${aval.steps[this.a].round} dari 20`;
            const f = this.frame;
            if (!f) return '';
            return { awal: 'State awal', akhir: 'Keystream', pesan: f.arah === 'dekripsi' ? 'Plaintext' : 'Ciphertext' }[f.kind] ?? `Ronde ${f.round} dari 20`;
        },

        get rincian() {
            const jenis = (r) => (r % 2 ? 'kolom' : 'diagonal');
            if (this.avalAktif) {
                const s = aval.steps[this.a];
                return this.a === 0 || this.a === 81 ? '' : `${jenis(s.round)}, ${s.label.replace('After ', '')}`;
            }
            const f = this.frame;
            if (f?.kind !== 'op') return '';
            return `${jenis(f.round)}, QR(${Object.values(f.indices).join(', ')})`;
        },

        get uraian() {
            if (this.avalAktif) {
                const s = aval.steps[this.a], kena = s.diff_bits.filter(Boolean).length;
                const p = ((s.total_diff_bits / 512) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 });
                if (this.a === 0) return `Kedua mesin hanya berbeda 1 pasak, di roda ${s.diff_bits.findIndex(Boolean)}. Pasak pink menandai bit yang tidak sama.`;
                if (this.a === 81) return `Dari 1 bit menjadi ${s.total_diff_bits} bit, atau ${p}% dari 512. Cincin pink yang terisi setengah berarti separuh bit word itu berbeda.`;
                return kena < 16
                    ? `Perbedaan baru sampai ke ${kena} dari 16 word. Satu quarter round hanya menyentuh 4 roda sekaligus.`
                    : `Semua 16 word sudah terkena, ${p}% bit berbeda. Titik idealnya 50%, seperti melempar koin untuk tiap bit.`;
            }
            const f = this.frame;
            if (!f) return '';
            if (f.kind === 'awal') return 'Enam belas roda, 32 pasak di tiap roda. Pasak yang keluar adalah bit\u00a01. Cincin warnanya menunjukkan asal isinya, dan saat ini belum ada yang tercampur.';
            if (f.kind === 'akhir') return 'State hasil 20 ronde ditambah state awal. Penjumlahan ini membuat pengacakan tidak bisa diputar balik. Inilah 64 byte keystream.';
            if (f.kind === 'pesan') {
                return f.arah === 'dekripsi'
                    ? `${f.bytes} byte sandi di-XOR dengan keystream yang sama, kolom demi kolom. Kuncinya saling meniadakan dan pesannya terbaca lagi.`
                    : `${f.bytes} byte ${f.bytes === 64 ? 'pertama ' : ''}pesan di-XOR dengan keystream. Baca per kolom: kalau kedua pita sama, hasilnya 0. Kalau berbeda, hasilnya 1 dan pitanya dilubangi.`;
            }
            const n = f.tinta.filter((t) => (t & 15) === 15).length;
            const campur = n === 16 ? 'Tiap word kini memuat keempat sumber.' : `${n} dari 16 word sudah memuat keempat sumber.`;
            if (f.op === 'ADD') return `Pasak word ${f.source} dijumlahkan ke word ${f.target}. Simpanannya merambat dari bit 0 ke bit 31, dan sisa di ujungnya dibuang. ${campur}`;
            if (f.op === 'XOR') return `Pasak word ${f.source} ditekan ke word ${f.target}. Setiap pasak yang keluar membalik pasak di bawahnya. ${campur}`;
            return `Roda word ${f.target} diputar ${f.shift} gigi ke kiri. Tidak ada pasak yang berubah, hanya tempatnya.`;
        },

        get op() {
            const f = this.avalAktif ? null : this.frame;
            if (f?.kind !== 'op') return null;
            const nama = 'abcd'[Object.values(f.indices).indexOf(f.target)];
            const sumber = f.source !== null ? 'abcd'[Object.values(f.indices).indexOf(f.source)] : null;
            return {
                nama: NAMA_OP[f.op], ke: f.micro + 1,
                rumus: f.op === 'ADD' ? `${nama} += ${sumber}` : f.op === 'XOR' ? `${nama} ^= ${sumber}` : `${nama} <<<= ${f.shift}`,
                baris: [
                    [`${nama} [${f.target}]`, toBin32(f.sebelum), toHex8(f.sebelum)],
                    ...(f.operand !== null ? [[`${sumber} [${f.source}]`, toBin32(f.operand), toHex8(f.operand)]] : []),
                    ['hasil', toBin32(f.sesudah), toHex8(f.sesudah)],
                ],
            };
        },

        /** Isi tabel state dari frame yang sama dengan mesin 3D. */
        get sel() {
            if (this.algo !== 'chacha' || !this.jumlah) return [];
            const f = this.frame, s = this.avalAktif ? aval.steps[this.a] : null;
            return Array.from({ length: 16 }, (_, w) => ({
                w, asal: asalWord(w),
                hex: s ? s.words_a[w].replace('0x', '') : toHex8(f.state[w]),
                beda: s ? s.diff_bits[w] : null,
                target: f?.kind === 'op' && !s && f.target === w,
                sumber: f?.kind === 'op' && !s && f.source === w,
                tinta: s ? [] : ['konstanta', 'key', 'counter', 'nonce', 'pesan'].filter((_, k) => (f.tinta[w] >> k) & 1),
            }));
        },

        get rincianWord() {
            const w = this.pilih >= 0 ? this.pilih : this.sorot;
            if (w < 0 || !this.sel[w]) return null;
            const c = this.sel[w];
            return `Word ${w} (asal ${c.asal}): ${c.hex}, ${popcount(parseInt(c.hex, 16))} dari 32 bit bernilai 1.`;
        },

        get petunjukBit() {
            const b = Number.isInteger(this.bit) ? this.bit : 0;
            const w = this.target === 'counter' ? 12 : (this.target === 'key' ? 4 : 13) + Math.floor(b / 32);
            return `Pilih 0 sampai ${BIT_TARGET[this.target] - 1}. Bit ${b} berada di word ${w}.`;
        },

        /* ---------- Caesar ---------- */

        async caesarEnkripsi() {
            const d = await post(url.caesarEncrypt, { plaintext: this.pesan, shift: this.geseran, show_steps: true });
            this.hasil = { judul: 'Teks sandi', teks: d.ciphertext, byte: null };
            this.jalankanLangkah(eja(this.pesan, this.geseran));
        },

        async caesarDekripsi() {
            const d = await post(url.caesarDecrypt, { ciphertext: this.sandi, shift: this.geseran, show_steps: true });
            this.hasil = { judul: 'Pesan asli', teks: d.plaintext, byte: null };
            // Cincin selalu menunjukkan asli di luar, sandi di dalam
            this.jalankanLangkah(eja(d.plaintext, this.geseran));
        },

        async caesarEjaan() {
            const d = await post(url.caesarEncrypt, { plaintext: this.pesan, shift: this.geseran });
            this.hasil = { judul: 'Teks sandi', teks: d.ciphertext, byte: null };
            this.jalankanLangkah(eja(this.pesan, this.geseran), 650);
        },

        async jalankanLangkah(baris, ms = 330) {
            this.langkah = baris;
            const sesi = this.sesiLangkah = Symbol('langkah');
            if (panggung?.kurangiGerak.matches) { this.posisi = baris.length; return; }
            const jeda = Math.max(45, Math.min(ms, 14000 / baris.length));
            for (let n = 0; n < baris.length; n++) {
                if (this.sesiLangkah !== sesi) return;
                this.posisi = n;
                if (baris[n].huruf) {
                    cincin?.setAktif(ABJAD.indexOf(baris[n].asal.toUpperCase()));
                    this.$nextTick(() => this.$refs.eja?.querySelector('.kini')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
                    await tidur(jeda);
                }
            }
            if (this.sesiLangkah !== sesi) return;
            this.posisi = baris.length;
            await tidur(400);
            if (this.sesiLangkah === sesi) cincin?.setAktif(-1);
        },

        hentikanLangkah() {
            this.sesiLangkah = null;
            if (this.langkah.length) this.posisi = this.langkah.length;
            cincin?.setAktif(-1);
        },

        tunjukHuruf(n) {
            if (this.posisi < this.langkah.length || !this.langkah[n].huruf) return;
            cincin?.setAktif(ABJAD.indexOf(this.langkah[n].asal.toUpperCase()));
        },

        async caesarTebak() {
            const d = await post(url.caesarBrute, { ciphertext: this.sandi });
            const nilai = nilaiBruteForce(d.results);
            const sesi = this.sesiLangkah = Symbol('tebak');
            const kaku = panggung?.kurangiGerak.matches;
            for (const b of nilai.baris) {
                if (this.sesiLangkah !== sesi) return;
                this.barisTebak.push(b);
                cincin?.setGeser(b.shift);
                this.$nextTick(() => { const l = this.$refs.tebak; if (l) l.scrollTop = l.scrollHeight; });
                if (!kaku) await tidur(105);
            }
            this.tebakan = { ...nilai.terbaik, yakin: nilai.yakin };
            this.geseran = nilai.terbaik.shift;
            cincin?.setGeser(nilai.terbaik.shift);
            this.$nextTick(() => this.$refs.tebak?.querySelector('.juara')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
        },

        abjad: [...ABJAD],
        hurufGeser(h) { return geser(h, this.geseran || 0); },
        setGeseran(n) { this.geseran = ((n % 26) + 26) % 26; },

        /* ---------- berkas ---------- */

        async pasangBerkas(f) {
            if (!f) return;
            if (f.size > MAKS_BERKAS) { this.galat = `Berkas ${ukuran(f.size)} terlalu besar. Batasnya 5 MB.`; return; }
            if (!f.size) { this.galat = 'Berkas ini kosong.'; return; }
            this.galat = null;
            this.berkas = f;
            this.hasilBerkas = null;
            isiBerkas = { asal: new Uint8Array(await f.arrayBuffer()), hasil: null };
            this.entropiAsal = entropi(isiBerkas.asal);
            this.sisi = 'asal';
            muka?.tampil(isiBerkas.asal, this.arah === 'enkripsi');
        },

        lihatSisi(s) {
            this.sisi = s;
            muka?.tampil(isiBerkas[s], (s === 'asal') === (this.arah === 'enkripsi'));
        },

        get namaBerkas() { return this.berkas ? `${this.berkas.name} (${ukuran(this.berkas.size)})` : ''; },
        desimal: (n) => n.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),

        unduhBerkas() { this.unduh(new Blob([isiBerkas.hasil]), isiBerkas.nama); },

        unduh(blob, nama) {
            const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: nama });
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        },

        /* ---------- alat ---------- */

        async acak() {
            try {
                const d = await ambil(url.keygen);
                this.key = d.key_hex;
                this.nonce = d.nonce_hex;
                this.galat = null;
                this.mesin = 'hidup';
            } catch (e) { this.galat = e.message; this.mesin = 'mati'; }
        },

        contohRfc() { this.key = RFC.key; this.nonce = RFC.nonce; this.counter = 1; },

        balikkan() {
            const teks = this.hasil.teks, ke = this.mode === 'dekripsi' ? 'enkripsi' : 'dekripsi';
            this.gantiMode(ke);
            if (ke === 'dekripsi') this.sandi = teks; else this.pesan = teks;
        },

        async salin(teks, apa) {
            try {
                await navigator.clipboard.writeText(teks);
                this.disalin = apa;
                setTimeout(() => { this.disalin = null; }, 1600);
            } catch { this.galat = 'Browser menolak akses papan klip. Blok teksnya, lalu tekan Ctrl+C.'; }
        },

        setPandang(p) { this.pandang = p; panggung?.adegan.kamera.pandang(p); panggung?.minta(); },
        togglePelat(p) { this.pelat[p] = !this.pelat[p]; panggung?.setPelat(this.pelat); },
        toggleTema() { this.gelap = !this.gelap; pasangTema(this.gelap); panggung?.setGelap(this.gelap); },

        async foto() {
            const blob = await panggung.foto();
            const bagian = [this.algo === 'chacha' ? 'chacha20' : 'caesar', this.mode, this.algo === 'chacha' && this.mode !== 'berkas' ? this.letak.toLowerCase().replace(/\s+/g, '-') : null];
            this.unduh(blob, `nakamotox-${bagian.filter(Boolean).join('-')}.png`);
        },
    };
}
