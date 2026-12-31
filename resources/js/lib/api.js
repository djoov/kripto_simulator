const csrf = () => document.querySelector('meta[name=csrf-token]').content;

async function baca(res) {
    let data;
    try { data = await res.json(); } catch { data = {}; }
    if (res.ok) return data;
    if (res.status === 419) throw new Error('Sesi halaman sudah kedaluwarsa. Muat ulang halaman, lalu coba lagi.');
    if (data.errors) throw new Error([...new Set(Object.values(data.errors).flat())].join(' '));
    if (res.status >= 500) {
        const e = new Error('Mesin kripto Python tidak menjawab. Jalankan uvicorn di port 8001, lalu coba lagi.');
        e.mesinMati = true;
        throw e;
    }
    throw new Error(data.message || 'Permintaan ditolak mesin.');
}

const kirim = (url, opsi) => fetch(url, opsi).catch(() => {
    const e = new Error('Server tidak bisa dihubungi. Periksa apakah php artisan serve masih berjalan.');
    e.mesinMati = true;
    throw e;
});

export const ambil = async (url) => baca(await kirim(url, { headers: { Accept: 'application/json' } }));

export const post = async (url, body) => {
    const form = body instanceof FormData;
    return baca(await kirim(url, {
        method: 'POST',
        headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf(), ...(form ? {} : { 'Content-Type': 'application/json' }) },
        body: form ? body : JSON.stringify(body),
    }));
};
