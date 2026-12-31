import { Mesh, Plane, Scene, Vector3 } from 'three';
import { Kamera } from './camera.js';
import { bahan, bahanPita, bentukKepala, buatMeja, halus, palet, studio, Tulisan } from './benda.js';
import { MAKS_BYTE, susunPita } from '../lib/pita.js';

const LEBAR = 44;

/** Berkas sebagai pita berlubang: satu kolom satu byte, delapan lubang untuk delapan bit. */
export class PitaScene {
    constructor() {
        this.scene = new Scene();
        this.kamera = new Kamera({ miring: 0.5 });
        this.lantai = studio(this.scene);
        // Isi lama hanya tampak di kanan kepala, isi baru hanya di kirinya
        this.potong = [new Plane(new Vector3(1, 0, 0), 0), new Plane(new Vector3(-1, 0, 0), 0)];
        this.kepala = new Mesh(undefined, bahan(0.5));
        this.kepala.castShadow = true;
        this.scene.add(this.kepala);
        this.lembar = [null, null];
        this.u = 1;
        this.w = palet(false);
        this.susun(susunPita(MAKS_BYTE));
        this.lembar[1] = this.buat(new Uint8Array(0), true);
        this.kini = { bytes: new Uint8Array(0), asli: true };
        this.letakKepala(0);
    }

    tema(gelap) {
        this.w = palet(gelap);
        this.meja.material.color.copy(this.w.roda);
        this.kepala.material.color.copy(this.w.kepala);
        this.lantai.material.opacity = gelap ? 0.4 : 0.2;
        this.lembar.forEach((l) => l?.bahan.color.copy(this.w.kertas));
        this.panggung?.minta();
    }

    /** Ukuran meja dan kepala mengikuti jumlah baris pita. */
    susun(tata) {
        this.tata = tata;
        this.pas = LEBAR / tata.kolom;
        this.dalam = tata.baris * tata.tinggi * this.pas;
        if (this.meja) { this.scene.remove(this.meja); this.meja.geometry.dispose(); this.meja.material.dispose(); }
        this.meja = buatMeja(LEBAR + 1.6, this.dalam + 1.2);
        this.meja.material.color.copy(this.w.roda);
        this.scene.add(this.meja);
        this.kepala.geometry.dispose();
        this.kepala.geometry = bentukKepala(1.1, this.dalam + 1.4);
        this.kamera.bingkai([-LEBAR / 2 - 1, LEBAR / 2 + 2.6, 0, 0.8, -this.dalam / 2 - 1, this.dalam / 2 + 1], !this.panggung);
    }

    buat(bytes, asli) {
        const { kolom, baris, tinggi } = this.tata, ppu = Math.min(48, 2048 / LEBAR);
        const l = new Tulisan(LEBAR, this.dalam, ppu, bahanPita());
        l.tulis('isi', (x, W, H) => {
            const u = W / kolom;
            for (let b = 0; b < baris; b++) {
                x.fillStyle = asli ? '#ffcfb0' : '#ffffff';
                x.fillRect(0, (b * tinggi + 0.45) * u, W, (tinggi - 0.9) * u);
            }
            x.fillStyle = asli ? '#c43a00' : '#241d52';
            x.beginPath();
            for (let j = 0; j < Math.min(bytes.length, MAKS_BYTE); j++) {
                const cx = ((j % kolom) + 0.5) * u, atas = Math.floor(j / kolom) * tinggi + 1.35;
                for (let i = 0; i < 8; i++) {
                    if (!((bytes[j] >> (7 - i)) & 1)) continue;
                    const cy = (atas + i * 0.92) * u;
                    x.moveTo(cx + u * 0.37, cy);
                    x.arc(cx, cy, u * 0.37, 0, Math.PI * 2);
                }
            }
            x.fill();
        });
        l.bahan.color.copy(this.w.kertas);
        l.mesh.position.y = 0.16;
        l.mesh.castShadow = l.mesh.receiveShadow = true;
        this.scene.add(l.mesh);
        return l;
    }

    buang(l) {
        if (!l) return;
        this.scene.remove(l.mesh);
        l.tekstur.dispose(); l.bahan.dispose(); l.mesh.geometry.dispose();
    }

    /** Kepala menyapu dari kiri ke kanan dan menukar isi lama dengan isi baru. asli: pesan yang bisa dibaca. */
    tampil(bytes, asli) {
        const tata = susunPita(Math.min(bytes.length, MAKS_BYTE)), lama = this.kini;
        const beda = tata.kolom !== this.tata.kolom || tata.baris !== this.tata.baris;
        this.lembar.forEach((l) => this.buang(l));
        if (beda) this.susun(tata);
        this.lembar = [this.buat(beda ? new Uint8Array(0) : lama.bytes, beda ? asli : lama.asli), this.buat(bytes, asli)];
        this.lembar.forEach((l, i) => { l.bahan.clippingPlanes = [this.potong[i]]; l.bahan.clipShadows = true; });
        this.kini = { bytes, asli };
        this.u = this.panggung?.kurangiGerak.matches ? 1 : 0;
        this.letakKepala(this.u);
        this.panggung?.minta();
    }

    letakKepala(u) {
        const x = -LEBAR / 2 + u * (LEBAR + 1.5);
        this.kepala.position.set(x, 0.2, 0);
        this.potong[0].constant = -x;
        this.potong[1].constant = x;
    }

    perbarui(dt, camera) {
        const sisa = this.kamera.perbarui(dt, camera, this.panggung.kurangiGerak.matches);
        if (this.u >= 1) return sisa;
        this.u = Math.min(1, this.u + dt / 1.7);
        this.letakKepala(halus(this.u));
        return sisa || this.u < 1;
    }
}
