import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTrace, appendMessage, wordsFromHex, utf8Hex, toHex8, popcount } from '../../resources/js/lib/trace.js';
import { geser, eja, nilaiBruteForce, ABJAD } from '../../resources/js/lib/caesar.js';
import { entropi, ukuran } from '../../resources/js/lib/bytes.js';

const log = JSON.parse(readFileSync(new URL('./fixtures/rfc8439-encrypt.json', import.meta.url)));
const PESAN = 'Halo dari NakamotoX';

test('trace berisi 962 frame dan berakhir di keystream RFC 8439 2.3.2', () => {
    const f = buildTrace(log.round_logs);
    assert.equal(f.length, 962);
    assert.deepEqual(Array.from(f.at(-1).state, toHex8), [
        'e4e7f110', '15593bd1', '1fdd0f50', 'c47120a3', 'c7f4d1c7', '0368c033', '9aaa2204', '4e6cd4c3',
        '466482d2', '09aa9f07', '05d7c214', 'a2028bd9', 'd19c12b5', 'b94e16de', 'e883d0cb', '4e3c50a2',
    ]);
});

test('setiap operasi mengubah tepat satu word dan nilainya benar', () => {
    const f = buildTrace(log.round_logs);
    for (let i = 1; i <= 960; i++) {
        const { op, target, source, shift, sebelum, operand, sesudah, state } = f[i];
        const prev = f[i - 1].state;
        state.forEach((w, k) => k !== target && assert.equal(w, prev[k]));
        assert.equal(prev[target], sebelum);
        if (source !== null) assert.equal(prev[source], operand);
        const benar = op === 'ADD' ? sebelum + operand : op === 'XOR' ? sebelum ^ operand : (sebelum << shift) | (sebelum >>> (32 - shift));
        assert.equal(sesudah, benar >>> 0);
    }
});

test('tinta menyebar ke semua word paling lambat setelah ronde 2', () => {
    const f = buildTrace(log.round_logs);
    assert.deepEqual([...f[0].tinta], [1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 4, 8, 8, 8]);
    assert.ok(f[48].tinta.some((t) => t !== 15), 'ronde 1 belum merata');
    assert.ok(f[96].tinta.every((t) => (t & 11) === 11), 'konstanta, key, nonce merata');
    assert.ok(f[144].tinta.every((t) => t === 15));
});

test('frame pesan memakai urutan little-endian dan cocok dengan ciphertext mesin', () => {
    const f = appendMessage(buildTrace(log.round_logs), utf8Hex(PESAN), log.ciphertext_hex, 'enkripsi');
    const akhir = f.at(-1);
    assert.equal(akhir.bytes, 19);
    assert.equal(toHex8(akhir.state[0]), '8b8b9058');
    assert.equal(akhir.state[15], f.at(-2).state[15], 'word tanpa pesan tidak berubah');
    assert.throws(() => appendMessage(buildTrace(log.round_logs), utf8Hex(PESAN), 'ff' + log.ciphertext_hex.slice(2), 'enkripsi'));
});

test('wordsFromHex menangani lebih dari satu blok', () => {
    assert.equal(wordsFromHex('01020304'.repeat(40)).bytes, 64);
    assert.equal(toHex8(wordsFromHex('01020304').words[0]), '04030201');
    assert.equal(popcount(0xffffffff), 32);
});

test('Caesar: geser, balik, dan ejaan', () => {
    assert.equal([...'Halo Jovi 7!'].map((c) => geser(c, 3)).join(''), 'Kdor Mryl 7!');
    assert.equal([...ABJAD].map((c) => geser(geser(c, 11), -11)).join(''), ABJAD);
    const [z, spasi] = eja('z ', 3);
    assert.deepEqual([z.hasil, z.ejaAsal, z.ejaHasil, z.rumus], ['c', 'Zulu', 'Charlie', '(25 + 3) mod 26 = 2']);
    assert.equal(spasi.huruf, false);
});

test('brute force menebak geseran benar untuk teks Indonesia dan Inggris', () => {
    const teks = [
        'Serang benteng besok pagi jam lima', 'Pesan ini sangat rahasia', 'Kriptografi adalah seni menyembunyikan pesan',
        'Halo dunia, apa kabar?', 'Jangan percaya siapa pun', 'Kita bertemu di stasiun Manggarai',
        'Attack the castle at dawn', 'The quick brown fox jumps over the lazy dog', 'Meet me after the show',
    ];
    for (const t of teks) for (const k of [0, 3, 13, 25]) {
        const c = [...t].map((x) => geser(x, k)).join('');
        const kandidat = Array.from({ length: 26 }, (_, s) => ({ shift: s, plaintext: [...c].map((x) => geser(x, -s)).join('') }));
        assert.equal(nilaiBruteForce(kandidat).terbaik.shift, k, `${t} / ${k}`);
    }
});

test('entropi dan ukuran', () => {
    assert.equal(entropi(new Uint8Array(100)), 0);
    assert.equal(entropi(Uint8Array.from({ length: 256 }, (_, i) => i)), 8);
    assert.equal(ukuran(1536), '1,5 KB');
});

test('pita: setiap kolom memenuhi masuk XOR keystream = keluar, untuk enkripsi dan dekripsi', async () => {
    const { kolomPita, simpanan } = await import('../../resources/js/lib/pita.js');
    const { buildTrace, appendMessage, utf8Hex } = await import('../../resources/js/lib/trace.js');
    const { readFileSync } = await import('node:fs');
    const d = JSON.parse(readFileSync(new URL('./fixtures/rfc8439-encrypt.json', import.meta.url)));
    const pesan = 'Serang é 64!';
    const masuk = utf8Hex(pesan);
    const kunci = buildTrace(d.round_logs).at(-1);
    const byte = (j) => (kunci.state[j >> 2] >>> ((j % 4) * 8)) & 255;
    const keluar = masuk.match(/../g).map((h, j) => (parseInt(h, 16) ^ byte(j)).toString(16).padStart(2, '0')).join('');

    const maju = appendMessage(buildTrace(d.round_logs), masuk, keluar, 'enkripsi');
    const a = kolomPita(maju[961].state, maju[962]);
    assert.equal(a.length, masuk.length / 2);
    assert.ok(a.every((k) => (k.masuk ^ k.kunci) === k.keluar));
    assert.equal(a.map((k) => k.keluar.toString(16).padStart(2, '0')).join(''), keluar);
    assert.equal(a[0].hurufMasuk, 'S');
    assert.equal(a[7].hurufMasuk, null);                       // byte pertama dari é
    assert.ok(a.every((k) => k.hurufKeluar === null));

    const balik = appendMessage(buildTrace(d.round_logs), keluar, masuk, 'dekripsi');
    const b = kolomPita(balik[961].state, balik[962]);
    assert.equal(b.map((k) => k.keluar.toString(16).padStart(2, '0')).join(''), masuk);
    assert.equal(b[0].hurufKeluar, 'S');

    for (const f of maju.filter((x) => x.op === 'ADD').slice(0, 60)) {
        const c = simpanan(f.sebelum, f.operand);
        assert.equal((f.sebelum ^ f.operand ^ c) >>> 0, f.sesudah);
        assert.equal(c & 1, 0);                                // bit 0 tidak pernah menerima simpanan
    }
});

test('pita berkas selalu memuat semua byte sampai batasnya', async () => {
    const { MAKS_BYTE, susunPita } = await import('../../resources/js/lib/pita.js');
    for (const n of [1, 15, 16, 17, 200, 511, 1024, 5_000_000]) {
        const t = susunPita(n), muat = Math.min(n, MAKS_BYTE);
        assert.ok(t.kolom * t.baris >= muat && t.kolom * (t.baris - 1) < muat, `n=${n}`);
    }
    assert.deepEqual([susunPita(1024).kolom, susunPita(1024).baris], [128, 8]);
});
