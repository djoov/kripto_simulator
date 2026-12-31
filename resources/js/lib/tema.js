/** Kertas putih atau gelap. Pilihan disimpan dengan kunci lama supaya preferensi pengguna tidak hilang. */
export const temaGelap = () => document.documentElement.dataset.kertas === 'gelap';

export function pasangTema(gelap) {
    document.documentElement.dataset.kertas = gelap ? 'gelap' : 'putih';
    try { localStorage.setItem('theme', gelap ? 'dark' : 'light'); } catch { /* mode privat */ }
}
