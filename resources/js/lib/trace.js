/**
 * Mengubah round_logs dari mesin ChaCha20 menjadi deretan frame yang bisa diputar.
 * Tidak ada nilai yang dihitung ulang di sini: setiap state berasal dari log mesin.
 */

export const TINTA = { konstanta: 1, key: 2, counter: 4, nonce: 8, pesan: 16 };

const hex = (s) => parseInt(s, 16) >>> 0;

export function asalWord(i) {
    if (i < 4) return 'konstanta';
    if (i < 12) return 'key';
    return i === 12 ? 'counter' : 'nonce';
}

export function tintaAwal() {
    return Uint8Array.from({ length: 16 }, (_, i) => TINTA[asalWord(i)]);
}

const wordsOf = (entry) =>
    Uint32Array.from(entry.state_words ?? entry.state_matrix.flat(), hex);

/**
 * frame 0        : state awal
 * frame 1..960   : satu operasi ARX per frame (80 quarter round x 12)
 * frame 961      : state akhir (ditambah state awal) = keystream
 */
export function buildTrace(logs) {
    const awal = wordsOf(logs[0]);
    const frames = [{ kind: 'awal', qr: -1, micro: -1, round: 0, state: awal, tinta: tintaAwal() }];
    let state = awal;
    let tinta = frames[0].tinta;
    let qr = 0;

    for (const entry of logs) {
        if (entry.type !== 'quarter_round_detail') continue;
        entry.arx_micro_steps.forEach((m, micro) => {
            state = state.slice();
            state[m.target_idx] = hex(m.result_hex);
            if (m.op !== 'ROT') {
                tinta = tinta.slice();
                tinta[m.target_idx] |= tinta[m.source_idx];
            }
            frames.push({
                kind: 'op', qr, micro, round: entry.round, indices: entry.indices,
                op: m.op, target: m.target_idx, source: m.source_idx ?? null, shift: m.shift ?? 0,
                sebelum: hex(m.operand1_hex),
                operand: m.operand2_hex ? hex(m.operand2_hex) : null,
                sesudah: hex(m.result_hex),
                state, tinta,
            });
        });
        const harusnya = wordsOf(entry);
        if (harusnya.some((w, i) => w !== state[i])) {
            throw new Error(`Log mesin tidak konsisten di quarter round ${qr + 1}`);
        }
        qr++;
    }

    frames.push({
        kind: 'akhir', qr, micro: -1, round: 21,
        state: wordsOf(logs[logs.length - 1]),
        tinta: tinta.map((t, i) => t | frames[0].tinta[i]),
    });
    return frames;
}

/** Blok pertama data sebagai word little-endian, sama seperti keystream diserialkan (RFC 8439 2.4). */
export function wordsFromHex(dataHex) {
    const words = new Uint32Array(16);
    const mask = new Uint32Array(16);
    const n = Math.min(64, dataHex.length / 2);
    for (let j = 0; j < n; j++) {
        const geser = (j % 4) * 8;
        words[j >> 2] |= parseInt(dataHex.substr(j * 2, 2), 16) << geser;
        mask[j >> 2] |= 0xff << geser;
    }
    return { words, mask, bytes: n };
}

/** Tambahkan frame terakhir: pesan di-XOR dengan keystream. */
export function appendMessage(frames, masukHex, keluarHex, arah) {
    const ks = frames[frames.length - 1];
    const masuk = wordsFromHex(masukHex);
    const keluar = wordsFromHex(keluarHex);
    const state = ks.state.map((w, i) => ((w & ~masuk.mask[i]) | keluar.words[i]) >>> 0);
    for (let i = 0; i < 16; i++) {
        if (((ks.state[i] ^ masuk.words[i]) & masuk.mask[i]) !== (keluar.words[i] | 0)) {
            throw new Error('Keystream dan hasil mesin tidak cocok.');
        }
    }
    frames.push({
        kind: 'pesan', qr: 80, micro: -1, round: 22, state, arah,
        pesan: masuk.words, mask: masuk.mask, bytes: masuk.bytes,
        tinta: ks.tinta.map((t, i) => (masuk.mask[i] ? (arah === 'dekripsi' ? TINTA.pesan : t | TINTA.pesan) : t)),
    });
    return frames;
}

export const toHex8 = (w) => (w >>> 0).toString(16).padStart(8, '0');
export const toBin32 = (w) => (w >>> 0).toString(2).padStart(32, '0');
export const utf8Hex = (s) => Array.from(new TextEncoder().encode(s), (b) => b.toString(16).padStart(2, '0')).join('');

/** Jumlah bit tersulut, dipakai untuk memeriksa jarak Hamming. */
export function popcount(w) {
    let n = 0;
    for (w >>>= 0; w; w &= w - 1) n++;
    return n;
}
