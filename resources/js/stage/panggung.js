/**
 * Panggung: satu renderer untuk semua adegan. Hanya menggambar saat ada yang berubah,
 * lalu menaruh hasilnya di atas warna kertas halaman.
 */
import {
    Color, GLSL3, HalfFloatType, Mesh, OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
    PMREMGenerator, Scene, ShaderMaterial, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const vert = 'out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const frag = /* glsl */ `
    precision highp float;
    in vec2 vUv;
    layout(location = 0) out vec4 warna;
    uniform sampler2D tC;
    uniform float uTarik;     // -1..1, lembar digeser saat ganti adegan
    uniform float uTepi;      // 1 = adegan memudar ke kertas di tepi atas dan bawah
    uniform vec3 uKertas;
    vec3 keSrgb(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    vec3 keLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
    void main() {
        vec2 uv = vUv + vec2(0.0, uTarik);
        vec4 c = uv.y < 0.0 || uv.y > 1.0 ? vec4(0.0) : texture(tC, uv);
        c *= mix(1.0, smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.8, vUv.y), uTepi);
        warna = vec4(keSrgb(c.rgb + keLinear(uKertas) * (1.0 - c.a)), 1.0);
    }
`;
const KERTAS = { putih: '#f4f6f5', gelap: '#1c1840' };

export class Panggung {
    constructor(canvas) {
        this.canvas = canvas;
        this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
        this.renderer.setClearColor(0x000000, 0);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = PCFShadowMap;
        this.renderer.localClippingEnabled = true;
        this.camera = new PerspectiveCamera(26, 1, 1, 400);
        this.target = new WebGLRenderTarget(4, 4, { samples: 4, type: HalfFloatType });

        const pantul = new PMREMGenerator(this.renderer), ruang = new RoomEnvironment();
        this.lingkungan = pantul.fromScene(ruang, 0.04);
        ruang.dispose();
        pantul.dispose();

        this.tarik = { value: 0 };
        this.tepi = { value: 0 };
        this.salin = new ShaderMaterial({
            glslVersion: GLSL3, depthTest: false, depthWrite: false, vertexShader: vert, fragmentShader: frag,
            uniforms: { tC: { value: this.target.texture }, uTarik: this.tarik, uTepi: this.tepi, uKertas: { value: new Color() } },
        });
        this.layar = new Scene();
        this.layar.add(new Mesh(new PlaneGeometry(2, 2), this.salin));
        this.kameraLayar = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

        this.adegan = null;
        this.pelat = { konstanta: true, key: true, counter: true, nonce: true, pesan: true };
        this.kotor = true;
        this.jalan = false;
        this.lalu = 0;
        this.kualitas = 1;
        this.lambat = 0;
        this.kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)');
        this.setGelap(false);

        this.pengamat = new ResizeObserver(() => this.ukur());
        this.pengamat.observe(canvas.parentElement);
        canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.jalan = false; });
        canvas.addEventListener('webglcontextrestored', () => this.minta());
        this.ukur();
    }

    ukur() {
        const { clientWidth: w, clientHeight: h } = this.canvas.parentElement;
        if (!w || !h) return;
        const dpr = Math.min(devicePixelRatio || 1, 2) * this.kualitas;
        this.renderer.setPixelRatio(dpr);
        this.renderer.setSize(w, h, false);
        this.target.setSize(Math.round(w * dpr), Math.round(h * dpr));
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.adegan?.kamera.muat(this.camera);
        this.minta();
    }

    setGelap(gelap) {
        this.gelap = gelap;
        this.salin.uniforms.uKertas.value.setStyle(gelap ? KERTAS.gelap : KERTAS.putih).convertLinearToSRGB();
        this.adegan?.tema(gelap);
        this.minta();
    }

    /** pelat: {konstanta, key, counter, nonce, pesan} bernilai boolean */
    setPelat(p) {
        this.pelat = { ...p };
        this.adegan?.setPelat?.(p);
        this.minta();
    }

    pasang(adegan) {
        this.adegan = adegan;
        adegan.panggung = this;
        adegan.scene.environment = this.lingkungan.texture;
        adegan.scene.environmentIntensity = 0.3;
        this.tepi.value = 0;
        adegan.tema(this.gelap);
        adegan.setPelat?.(this.pelat);
        adegan.masuk?.();
        this.ukur();
    }

    minta() {
        this.kotor = true;
        if (this.jalan) return;
        this.jalan = true;
        this.lalu = performance.now();
        requestAnimationFrame(this.putar);
    }

    putar = (t) => {
        if (!this.jalan) return;
        const dtAsli = (t - this.lalu) / 1000;
        this.lalu = t;
        // Laptop yang kewalahan mendapat resolusi lebih rendah, bukan animasi patah
        if (dtAsli > 0.034 && dtAsli < 0.4) this.lambat++; else this.lambat = Math.max(0, this.lambat - 0.5);
        if (this.lambat > 24 && this.kualitas > 0.55) {
            this.kualitas *= 0.8;
            this.lambat = 0;
            this.ukur();
        }
        const masih = this.adegan?.perbarui(Math.min(0.05, Math.max(0.001, dtAsli)), this.camera);
        if (this.kotor || masih) this.gambar();
        this.kotor = false;
        if (masih) requestAnimationFrame(this.putar);
        else this.jalan = false;
    };

    gambar() {
        if (!this.adegan) return;
        this.renderer.setRenderTarget(this.target);
        this.renderer.render(this.adegan.scene, this.camera);
        this.renderer.setRenderTarget(null);
        this.renderer.render(this.layar, this.kameraLayar);
    }

    /** PNG resolusi tinggi untuk naskah. */
    async foto(lebar = 2880) {
        const { clientWidth: w, clientHeight: h } = this.canvas.parentElement;
        const skala = Math.min(lebar, this.renderer.capabilities.maxTextureSize) / w;
        this.renderer.setPixelRatio(1);
        this.renderer.setSize(Math.round(w * skala), Math.round(h * skala), false);
        this.target.setSize(Math.round(w * skala), Math.round(h * skala));
        this.gambar();
        const blob = await new Promise((r) => this.canvas.toBlob(r, 'image/png'));
        this.ukur();
        return blob;
    }
}
