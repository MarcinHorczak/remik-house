import * as THREE from "three";
import { FullScreenQuad, Pass } from "three/addons/postprocessing/Pass.js";
import type { Przyciemnienie } from "./jakosc";

/** Promień w metrach, w jakim sąsiednie powierzchnie przyciemniają narożnik, styk ze stropem albo miejsce pod meblem. */
const PROMIEN = 0.6;
/** Siła przyciemnienia: 0 wyłącza je, 1 to pełne zaciemnienie zupełnie zamkniętego kąta. */
const SILA = 0.9;
/** Liczba próbek na piksel przy pełnym i tanim przyciemnieniu. */
const PROBKI: Record<Exclude<Przyciemnienie, "brak">, number> = { pelne: 16, tanie: 8 };

/**
 * Przyciemnienie narożników w przestrzeni ekranu (ambient occlusion): z bufora głębi liczy, jak bardzo otoczenie
 * zasłania każdy piksel, rozmywa wynik z poszanowaniem krawędzi i mnoży przez niego obraz. Tanie przyciemnienie
 * liczy się w połowie rozdzielczości i z mniejszą liczbą próbek, a „brak” wyłącza przejście.
 */
export class PrzyciemnienieNaroznikow extends Pass {
  private readonly cel = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, depthBuffer: false });
  private readonly liczenie: THREE.ShaderMaterial;
  private readonly laczenie: THREE.ShaderMaterial;
  private readonly kwad = new FullScreenQuad();
  private tryb: Przyciemnienie;
  private rozmiar = new THREE.Vector2(1, 1);

  constructor(
    private readonly kamera: THREE.PerspectiveCamera,
    tryb: Przyciemnienie,
  ) {
    super();
    this.tryb = tryb;
    this.liczenie = new THREE.ShaderMaterial({
      uniforms: {
        tGlebia: { value: null },
        uRzutowanie: { value: new THREE.Matrix4() },
        uOdwrotneRzutowanie: { value: new THREE.Matrix4() },
        uRozmiar: { value: new THREE.Vector2() },
        uPromien: { value: PROMIEN },
        uSila: { value: SILA },
      },
      vertexShader: WIERZCHOLKI,
      fragmentShader: "",
    });
    this.laczenie = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        tPrzyciemnienie: { value: null },
        tGlebia: { value: null },
        uOdwrotneRzutowanie: { value: new THREE.Matrix4() },
        uTekselPrzyciemnienia: { value: new THREE.Vector2() },
      },
      vertexShader: WIERZCHOLKI,
      fragmentShader: LACZENIE,
    });
    this.ustaw(tryb);
  }

  /** Obecne ustawienie przyciemnienia. */
  get ustawione(): Przyciemnienie {
    return this.tryb;
  }

  ustaw(tryb: Przyciemnienie) {
    this.tryb = tryb;
    this.enabled = tryb !== "brak";
    if (tryb !== "brak") {
      this.liczenie.fragmentShader = LICZENIE(PROBKI[tryb]);
      this.liczenie.needsUpdate = true;
    }
    this.setSize(this.rozmiar.x, this.rozmiar.y);
  }

  override setSize(szerokosc: number, wysokosc: number) {
    this.rozmiar.set(szerokosc, wysokosc);
    const skala = this.tryb === "tanie" ? 0.5 : 1;
    const [w, h] = [Math.max(1, Math.round(szerokosc * skala)), Math.max(1, Math.round(wysokosc * skala))];
    this.cel.setSize(w, h);
    this.liczenie.uniforms.uRozmiar!.value.set(w, h);
    this.laczenie.uniforms.uTekselPrzyciemnienia!.value.set(1 / w, 1 / h);
  }

  override render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    const glebia = readBuffer.depthTexture;
    this.liczenie.uniforms.tGlebia!.value = glebia;
    this.liczenie.uniforms.uRzutowanie!.value.copy(this.kamera.projectionMatrix);
    this.liczenie.uniforms.uOdwrotneRzutowanie!.value.copy(this.kamera.projectionMatrixInverse);
    this.kwad.material = this.liczenie;
    renderer.setRenderTarget(this.cel);
    this.kwad.render(renderer);

    this.laczenie.uniforms.tDiffuse!.value = readBuffer.texture;
    this.laczenie.uniforms.tPrzyciemnienie!.value = this.cel.texture;
    this.laczenie.uniforms.tGlebia!.value = glebia;
    this.laczenie.uniforms.uOdwrotneRzutowanie!.value.copy(this.kamera.projectionMatrixInverse);
    this.kwad.material = this.laczenie;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.kwad.render(renderer);
  }

  override dispose() {
    this.cel.dispose();
    this.liczenie.dispose();
    this.laczenie.dispose();
    this.kwad.dispose();
  }
}

const WIERZCHOLKI = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const POZYCJA = /* glsl */ `
vec3 pozycja(vec2 uv) {
  float z = texture2D(tGlebia, uv).x;
  vec4 p = uOdwrotneRzutowanie * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}`;

/** Alchemy AO: suma max(0, v·n − β) / (v·v + ε) po próbkach w spirali wokół piksela, z losowym obrotem spirali. */
const LICZENIE = (probki: number) => /* glsl */ `
uniform sampler2D tGlebia;
uniform mat4 uRzutowanie;
uniform mat4 uOdwrotneRzutowanie;
uniform vec2 uRozmiar;
uniform float uPromien;
uniform float uSila;
varying vec2 vUv;
${POZYCJA}
void main() {
  float z = texture2D(tGlebia, vUv).x;
  if (z >= 1.0) { gl_FragColor = vec4(1.0); return; }
  vec3 p = pozycja(vUv);
  // Normalna z sąsiednich pikseli, z bliższego sąsiada w każdym kierunku, żeby nie łączyć dwóch powierzchni na krawędzi.
  vec2 t = 1.0 / uRozmiar;
  vec3 px0 = pozycja(vUv - vec2(t.x, 0.0)), px1 = pozycja(vUv + vec2(t.x, 0.0));
  vec3 py0 = pozycja(vUv - vec2(0.0, t.y)), py1 = pozycja(vUv + vec2(0.0, t.y));
  vec3 dx = abs(px1.z - p.z) < abs(p.z - px0.z) ? px1 - p : p - px0;
  vec3 dy = abs(py1.z - p.z) < abs(p.z - py0.z) ? py1 - p : p - py0;
  vec3 n = normalize(cross(dx, dy));
  if (dot(n, p) > 0.0) n = -n;
  float promienPx = min(uPromien * uRzutowanie[1][1] * 0.5 * uRozmiar.y / -p.z, 120.0);
  if (promienPx < 1.0) { gl_FragColor = vec4(1.0); return; }
  float obrot = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float suma = 0.0;
  for (int i = 0; i < ${probki}; i++) {
    float u = (float(i) + 0.5) / ${probki}.0;
    float kat = u * 6.2831853 * 7.0 + obrot;
    vec2 uv = vUv + u * promienPx * vec2(cos(kat), sin(kat)) / uRozmiar;
    vec3 v = pozycja(uv) - p;
    float vv = dot(v, v);
    float zanik = max(0.0, 1.0 - vv / (uPromien * uPromien));
    suma += max(0.0, dot(v, n) + p.z * 0.002) / (vv + 0.01) * zanik;
  }
  float ao = max(0.0, 1.0 - 2.0 * uSila * suma / ${probki}.0 * uPromien * 0.5);
  gl_FragColor = vec4(vec3(ao), 1.0);
}`;

/** Rozmycie przyciemnienia 4 × 4 z wagami zależnymi od głębi i pomnożenie przez nie obrazu. */
const LACZENIE = /* glsl */ `
uniform sampler2D tDiffuse;
uniform sampler2D tPrzyciemnienie;
uniform sampler2D tGlebia;
uniform mat4 uOdwrotneRzutowanie;
uniform vec2 uTekselPrzyciemnienia;
varying vec2 vUv;
${POZYCJA}
void main() {
  vec4 kolor = texture2D(tDiffuse, vUv);
  float z = pozycja(vUv).z;
  float suma = 0.0, wagi = 0.0;
  for (int i = -2; i < 2; i++) {
    for (int j = -2; j < 2; j++) {
      vec2 uv = vUv + (vec2(float(i), float(j)) + 0.5) * uTekselPrzyciemnienia;
      float waga = 1.0 / (1e-3 + abs(pozycja(uv).z - z) * 20.0 / max(1.0, -z));
      suma += texture2D(tPrzyciemnienie, uv).r * waga;
      wagi += waga;
    }
  }
  gl_FragColor = vec4(kolor.rgb * (suma / wagi), kolor.a);
}`;
