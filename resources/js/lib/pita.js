/** Isi tiga pita di mesin rotor. Setiap kolom satu byte: masuk XOR kunci = keluar. */

/** Byte ke-j dari word little-endian (RFC 8439 2.4). */
export const byteDari = (words, j) => (words[j >> 2] >>> ((j % 4) * 8)) & 255;

const cetak = (b) => (b === 32 ? ' ' : b > 32 && b < 127 ? String.fromCharCode(b) : null);

/**
 * keystream: 16 word frame akhir, pesan: frame jenis 'pesan'.
 * huruf bernilai null jika byte itu tidak punya bentuk cetak; tampilkan hex-nya.
 */
export function kolomPita(keystream, pesan) {
    const dekripsi = pesan.arah === 'dekripsi';
    return Array.from({ length: pesan.bytes }, (_, j) => {
        const masuk = byteDari(pesan.pesan, j), kunci = byteDari(keystream, j), keluar = byteDari(pesan.state, j);
        return { masuk, kunci, keluar, hurufMasuk: dekripsi ? null : cetak(masuk), hurufKeluar: dekripsi ? cetak(keluar) : null };
    });
}

/** Bit yang menerima simpanan (carry) saat a + b dihitung modulo 2^32. */
export const simpanan = (a, b) => (a ^ b ^ ((a + b) >>> 0)) >>> 0;

export const MAKS_BYTE = 1024;

/** Tata letak pita berkas: baris dan kolom yang paling pas dengan layar lebar. tinggi = tinggi satu baris dalam lebar kolom. */
export function susunPita(n) {
    const tinggi = 9.6, byte = Math.max(1, Math.min(MAKS_BYTE, n));
    return [16, 32, 64, 128].map((kolom) => ({ kolom, baris: Math.ceil(byte / kolom), tinggi }))
        .reduce((a, b) => (Math.abs(b.kolom / (b.baris * tinggi) - 1.7) < Math.abs(a.kolom / (a.baris * tinggi) - 1.7) ? b : a));
}
