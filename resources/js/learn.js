import '../css/app.css';
import { post } from './lib/api.js';
import { appendMessage, buildTrace, utf8Hex } from './lib/trace.js';
import { geser } from './lib/caesar.js';
import { temaGelap } from './lib/tema.js';

const KEY = '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f';
const NONCE = '000000090000004a00000000';
const PESAN = 'Serang benteng besok pagi';
const SANDI = [...'Serang benteng'].map((c) => geser(c, 3)).join('');

const el = (id) => document.getElementById(id);
const babak = [...document.querySelectorAll('[data-babak]')];
let panggung, cincin, mesin, frames = [], kini = null, posisi = -1;

/** Babak yang sedang dibaca, dan seberapa jauh (0..1) halaman melewatinya. */
function baca() {
    // Di ponsel kanvas menutup bagian atas layar, jadi garis bacanya lebih rendah
    const garis = innerHeight * (innerWidth <= 860 ? 0.72 : 0.5);
    const b = babak.findLast((s) => s.getBoundingClientRect().top <= garis) ?? babak[0];
    const r = b.getBoundingClientRect();
    return { nama: b.dataset.babak, maju: Math.max(0, Math.min(1, (garis - r.top) / (r.height - innerHeight * 0.45))) };
}

function pasang(adegan) {
    if (panggung && adegan && panggung.adegan !== adegan) panggung.pasang(adegan);
}

function perbarui() {
    const { nama, maju } = baca();
    const baru = nama !== kini;
    kini = nama;

    if (nama === 'tebak') {
        const n = Math.min(25, Math.floor(maju * 26));
        el('geser').textContent = n + 1;
        el('contoh').textContent = [...SANDI].map((c) => geser(c, -n)).join('');
        pasang(cincin);
        cincin?.setAktif(-1);
        cincin?.setGeser(n);
        return;
    }
    if (nama === 'buka' || nama === 'caesar') {
        if (!baru) return;
        pasang(cincin);
        cincin?.setGeser(nama === 'buka' ? 0 : 3);
        cincin?.setAktif(nama === 'buka' ? -1 : 0);
        return;
    }
    if (!frames.length) return;
    pasang(mesin);
    const ke = nama === 'chacha' ? 0 : nama === 'arx' ? Math.round(maju * 80) * 12 : 962;
    if (ke === posisi && !baru) return;
    const f = frames[ke];
    if (nama === 'chacha' && baru && posisi < 1) mesin?.isi();
    if (nama === 'pesan' && baru) mesin?.tampil(f, frames[961], 'op');
    // Rodanya hanya ikut berputar saat digulir maju
    else if (ke !== posisi || baru) mesin?.tampil(f, null, ke > posisi ? 'cepat' : 'lompat', 1, 100);
    posisi = ke;
    if (nama === 'arx') {
        el('ronde').textContent = Math.ceil(ke / 48);
        el('penuh').textContent = f.tinta.filter((t) => (t & 15) === 15).length;
    }
}

async function mulai() {
    const data = post(document.querySelector('.cerita').dataset.encrypt, { plaintext: PESAN, key: KEY, nonce: NONCE, counter: 1, show_rounds: true })
        .then((d) => { frames = appendMessage(buildTrace(d.round_logs), utf8Hex(PESAN), d.ciphertext_hex, 'enkripsi'); })
        .catch((e) => console.warn('Mesin ChaCha20 tidak bisa dimuat:', e.message));
    try {
        const [{ Panggung }, { CakramScene }, { RotorScene }, { fontSiap }] = await Promise.all([
            import('./stage/panggung.js'), import('./stage/cakram-scene.js'), import('./stage/rotor-scene.js'), import('./stage/benda.js'),
        ]);
        await fontSiap();
        panggung = new Panggung(el('kanvas'));
        panggung.setGelap(temaGelap());
        cincin = new CakramScene();
        mesin = new RotorScene();
        pasang(cincin);
    } catch (e) {
        console.warn('Ilustrasi 3D tidak tersedia.', e);
        el('kanvas').parentElement.hidden = true;
    }
    perbarui();
    addEventListener('scroll', perbarui, { passive: true });
    addEventListener('resize', perbarui);
    await data;
    if (frames.length) mesin?.pasangPesan(frames[961], frames[962]);
    kini = null;
    perbarui();
}
mulai();
