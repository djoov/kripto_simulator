/** Entropi Shannon dalam bit per byte (0 sampai 8). */
export function entropi(bytes) {
    if (!bytes.length) return 0;
    const n = new Uint32Array(256);
    for (const b of bytes) n[b]++;
    let h = 0;
    for (const c of n) if (c) h -= (c / bytes.length) * Math.log2(c / bytes.length);
    return Math.abs(h);
}

export function dariBase64(b64) {
    const biner = atob(b64);
    return Uint8Array.from(biner, (c) => c.charCodeAt(0));
}

export function ukuran(b) {
    if (!b) return '0 B';
    const satuan = ['B', 'KB', 'MB'];
    const i = Math.min(2, Math.floor(Math.log2(b) / 10));
    return (b / 1024 ** i).toLocaleString('id-ID', { maximumFractionDigits: i ? 2 : 0 }) + ' ' + satuan[i];
}
