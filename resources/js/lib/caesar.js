export const ABJAD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const NATO = Object.fromEntries(
    ('Alpha Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliet Kilo Lima Mike November Oscar Papa '
        + 'Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu')
        .split(' ').map((w) => [w[0], w]),
);

export const indeks = (ch) => ABJAD.indexOf(ch.toUpperCase());

export function geser(ch, n) {
    const i = indeks(ch);
    if (i < 0 || ch.length !== 1) return ch;
    const hasil = ABJAD[(((i + n) % 26) + 26) % 26];
    return ch === ch.toUpperCase() ? hasil : hasil.toLowerCase();
}

export function eja(teks, n) {
    return Array.from(teks, (asal) => {
        const i = indeks(asal);
        const hasil = geser(asal, n);
        const huruf = asal.length === 1 && i >= 0;
        return {
            asal, hasil, huruf,
            ejaAsal: huruf ? NATO[asal.toUpperCase()] : null,
            ejaHasil: huruf ? NATO[hasil.toUpperCase()] : null,
            rumus: huruf ? `(${i} + ${n}) mod 26 = ${(i + n) % 26}` : null,
        };
    });
}

// Persentase kemunculan huruf, perkiraan umum untuk tiap bahasa. Urutan A..Z.
const BAHASA = {
    Indonesia: {
        freq: [20.4, 2.6, 0.8, 5.0, 8.3, 0.2, 3.7, 2.7, 8.0, 1.0, 5.1, 3.3, 4.2, 9.3, 1.9, 2.6, 0.01, 4.6, 4.1, 5.6, 5.1, 0.2, 0.5, 0.03, 1.5, 0.05],
        kata: 'yang dan di ini itu dengan untuk tidak dari ke pada saya aku kamu kita ada akan adalah oleh juga jangan besok serang pesan rahasia halo jam'.split(' '),
    },
    Inggris: {
        freq: [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, 0.2, 0.8, 4.0, 2.4, 6.7, 7.5, 1.9, 0.1, 6.0, 6.3, 9.1, 2.8, 1.0, 2.4, 0.2, 2.0, 0.1],
        kata: 'the and is in it to of for on that this with are was be as at or an have not you he she we they hello world secret attack'.split(' '),
    },
};

/** Skor kemiripan dengan bahasa Indonesia atau Inggris. Makin besar makin mirip. */
export function skorTeks(teks) {
    const huruf = teks.toUpperCase().replace(/[^A-Z]/g, '');
    if (!huruf) return { skor: 0, bahasa: null };
    const hitung = new Array(26).fill(0);
    for (const ch of huruf) hitung[ch.charCodeAt(0) - 65]++;
    const token = teks.toLowerCase().match(/[a-z]+/g) ?? [];

    let terbaik = { skor: -Infinity, bahasa: null };
    for (const [bahasa, { freq, kata }] of Object.entries(BAHASA)) {
        const jarak = freq.reduce((s, f, i) => s + Math.abs((hitung[i] / huruf.length) * 100 - f), 0);
        const kenal = token.filter((t) => kata.includes(t)).length;
        const skor = 200 - jarak + (kenal / token.length) * 120;
        if (skor > terbaik.skor) terbaik = { skor, bahasa };
    }
    return terbaik;
}

/** hasil: [{shift, plaintext}] dari mesin. Mengembalikan daftar berskor dan tebakan terbaik. */
export function nilaiBruteForce(hasil) {
    const baris = hasil.map((r) => ({ shift: r.shift, teks: r.plaintext, ...skorTeks(r.plaintext) }));
    const urut = [...baris].sort((a, b) => b.skor - a.skor);
    return { baris, terbaik: urut[0], yakin: urut[0].skor - urut[1].skor > 15 };
}
