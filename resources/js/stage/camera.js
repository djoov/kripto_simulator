import { Raycaster, Plane, Vector2, Vector3 } from 'three';

const v = new Vector3();

/**
 * Kamera orbit terbatas yang selalu memuat seluruh papan, apa pun rasio layarnya.
 * Sudut diputar dengan menyeret; halaman tetap bisa digulir di layar sentuh.
 */
export class Kamera {
    constructor({ miring = 0.72, putar = 0 } = {}) {
        this.awal = { miring, putar };
        this.kini = { miring, putar };
        this.tuju = { miring, putar };
        this.sudut = Array.from({ length: 8 }, () => new Vector3());
        this.sasaran = new Vector3();
    }

    papan(x, y, z) {
        this.bingkai([-x, x, 0, y, -z, z], true);
    }

    /** Kotak [x0, x1, y0, y1, z0, z1] yang harus terlihat utuh. Kamera berpindah halus kecuali langsung. */
    bingkai(kotak, langsung = false) {
        this.tujuKotak = kotak;
        if (langsung || !this.kotak) { this.kotak = kotak.slice(); this.susun(); }
    }

    susun() {
        const k = this.kotak;
        this.sudut.forEach((s, i) => s.set(k[i & 1], k[2 + ((i >> 1) & 1)], k[4 + (i >> 2)]));
    }

    pandang(nama) {
        Object.assign(this.tuju, nama === 'atas' ? { miring: 0.001, putar: 0 } : this.awal);
    }

    geser(dx, dy) {
        this.tuju.putar = Math.max(-0.65, Math.min(0.65, this.tuju.putar - dx * 0.005));
        this.tuju.miring = Math.max(0.001, Math.min(1.12, this.tuju.miring - dy * 0.004));
    }

    perbarui(dt, camera, langsung) {
        const k = langsung ? 1 : 1 - Math.exp(-dt * 7);
        let sisa = 0;
        for (const s of ['miring', 'putar']) {
            const d = this.tuju[s] - this.kini[s];
            this.kini[s] = Math.abs(d) < 0.0005 ? this.tuju[s] : this.kini[s] + d * k;
            sisa += Math.abs(this.tuju[s] - this.kini[s]);
        }
        const kk = langsung ? 1 : 1 - Math.exp(-dt * 5.5);
        let pindah = false;
        this.kotak.forEach((n, i) => {
            const d = this.tujuKotak[i] - n;
            if (Math.abs(d) < 0.004) this.kotak[i] = this.tujuKotak[i];
            else { this.kotak[i] += d * kk; pindah = true; }
        });
        if (pindah) this.susun();
        this.muat(camera);
        return sisa > 0 || pindah;
    }

    letak(camera, jarak) {
        const { miring: m, putar: p } = this.kini;
        camera.up.set(0, m < 0.05 ? 0 : 1, m < 0.05 ? -1 : 0);
        camera.position.set(Math.sin(m) * Math.sin(p), Math.cos(m), Math.sin(m) * Math.cos(p)).multiplyScalar(jarak).add(this.sasaran);
        camera.lookAt(this.sasaran);
        camera.updateMatrixWorld();
    }

    batas(camera) {
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        for (const c of this.sudut) {
            v.copy(c).project(camera);
            x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
        }
        return { x0, x1, y0, y1 };
    }

    muat(camera) {
        const q = this.kotak;
        this.sasaran.set((q[0] + q[1]) / 2, (q[2] + q[3]) / 2, (q[4] + q[5]) / 2);
        let jarak = 80;
        for (let i = 0; i < 6; i++) {
            this.letak(camera, jarak);
            const b = this.batas(camera);
            jarak *= Math.max((b.x1 - b.x0) / 1.93, (b.y1 - b.y0) / 1.93);
            this.letak(camera, jarak);
            const c = this.batas(camera);
            const t = Math.tan((camera.fov * Math.PI) / 360) * jarak;
            v.set(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(((c.x0 + c.x1) / 2) * t * camera.aspect);
            this.sasaran.add(v);
            v.set(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(((c.y0 + c.y1) / 2) * t);
            this.sasaran.add(v);
        }
        this.letak(camera, jarak);
    }
}

const sinar = new Raycaster();
const lantai = new Plane(new Vector3(0, 1, 0), 0);
const ndc = new Vector2();

/** Titik di bidang papan yang ditunjuk kursor, atau null. */
export function titikPapan(e, canvas, camera, y = 0.6) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    sinar.setFromCamera(ndc, camera);
    lantai.constant = -y;
    return sinar.ray.intersectPlane(lantai, new Vector3());
}
