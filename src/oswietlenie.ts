import * as THREE from "three";
import { PODZIAL_OKNA, type SwiatloWnetrz } from "./swiatloWnetrz";
import type { Punkt3 } from "./bryla";

/**
 * Wspólne uniformy oświetlenia wnętrz: pudła pomieszczeń i okna jako źródła światła nieba (zobacz `swiatloWnetrz`).
 * Te same obiekty dostają wszystkie materiały domu, więc zmiana wartości zmienia je naraz.
 */
export interface UniformyWnetrz {
  /** Kolor i jasność nieba (jak w świetle nieba sceny), z którym okna świecą do wnętrz. */
  uNiebo: { value: THREE.Color };
  /** Jaka część światła nieba sceny dociera wewnątrz pomieszczeń bez okien w zasięgu (odbicia, rozproszenie). */
  uOtoczenieWnetrz: { value: number };
  /** Wzmocnienie światła z okien za odbicia od ścian, podłogi i sufitu. */
  uWzmocnienieOkien: { value: number };
  uPudla: { value: THREE.Vector4[] };
  uOkna: { value: THREE.Vector4[] };
  /** Żarówki lamp z Wystroju: położenie i indeks pomieszczenia, które oświetlają (tylko je, więc światło nie przechodzi przez ściany). */
  uLampy: { value: THREE.Vector4[] };
  /** Ciepły kolor lamp pomnożony przez ich jasność (0 w dzień, zobacz `oswietlenie` w slonce.ts). */
  uSwiatloLamp: { value: THREE.Color };
}

/** Żarówka lampy z Wystroju w pomieszczeniu o indeksie `pomieszczenie` (zobacz `SwiatloWnetrz.pomieszczenieW`). */
export interface LampaWnetrza {
  punkt: Punkt3;
  pomieszczenie: number;
}

/** Kolor światła lamp (ciepła biel, ok. 2700 K) i jego moc przy pełnej jasności. */
export const KOLOR_LAMP = new THREE.Color(1, 0.72, 0.42);
export const MOC_LAMP = 1.6;

export function uniformyWnetrz(sw: SwiatloWnetrz, lampy: LampaWnetrza[] = []): UniformyWnetrz {
  const pudla = sw.pomieszczenia.flatMap((pom, i) =>
    pom.pudla.flatMap(({ od, do: d }) => [new THREE.Vector4(...od, i), new THREE.Vector4(...d, 0)]),
  );
  const okna = sw.okna.flatMap((o) => [
    new THREE.Vector4(...o.srodek, o.pomieszczenie),
    new THREE.Vector4(...o.normalna, 0),
    new THREE.Vector4(...o.boki[0], 0),
    new THREE.Vector4(...o.boki[1], 0),
  ]);
  return {
    uNiebo: { value: new THREE.Color(1, 1, 1) },
    uOtoczenieWnetrz: { value: 0.3 },
    uWzmocnienieOkien: { value: 3.5 },
    // Pusta tablica uniformu nie przechodzi do shadera; zawsze jest co najmniej jeden element.
    uPudla: { value: pudla.length ? pudla : [new THREE.Vector4(), new THREE.Vector4()] },
    uOkna: { value: okna.length ? okna : [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
    // Bez lamp jedna żarówka w pomieszczeniu −1, którego nie ma, żeby tablica nie była pusta.
    uLampy: { value: lampy.length ? lampy.map((l) => new THREE.Vector4(...l.punkt, l.pomieszczenie)) : [new THREE.Vector4(0, 0, 0, -1)] },
    uSwiatloLamp: { value: new THREE.Color(0, 0, 0) },
  };
}

/**
 * Wnętrza oświetla w shaderze światło nieba wpadające przez okna tego samego pomieszczenia (zamiast równego światła
 * nieba sceny), więc ściana przy oknie jest jaśniejsza niż w głębi, a narożniki różnią się od siebie.
 * Na zewnątrz, w ścianach i stropach materiał świeci jak dotąd.
 */
export function oswietlWnetrza(material: THREE.MeshStandardMaterial, u: UniformyWnetrz) {
  const liczbaPudel = u.uPudla.value.length / 2;
  const liczbaOkien = u.uOkna.value.length / 4;
  const liczbaLamp = u.uLampy.value.length;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPozycjaWnetrza;")
      .replace(
        "#include <fog_vertex>",
        `#include <fog_vertex>
        #ifdef USE_INSTANCING
          vPozycjaWnetrza = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vPozycjaWnetrza = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${GLSL(liczbaPudel, liczbaOkien, liczbaLamp)}`)
      .replace(
        "#include <lights_fragment_begin>",
        `#include <lights_fragment_begin>
        {
          int pomieszczenieWn = pomieszczenieWnetrza(vPozycjaWnetrza);
          if (pomieszczenieWn >= 0) {
            vec3 normalnaWn = inverseTransformDirection(normal, viewMatrix);
            irradiance = irradiance * uOtoczenieWnetrz
              + uNiebo * uWzmocnienieOkien * swiatloOkien(vPozycjaWnetrza, normalnaWn, float(pomieszczenieWn))
              + uSwiatloLamp * swiatloLamp(vPozycjaWnetrza, normalnaWn, float(pomieszczenieWn));
          }
        }`,
      );
  };
  material.customProgramCacheKey = () => `wnetrza-${liczbaPudel}-${liczbaOkien}-${liczbaLamp}`;
  material.needsUpdate = true;
}

/** Ten sam wzór co `zOkna` w swiatloWnetrz.ts. */
const GLSL = (liczbaPudel: number, liczbaOkien: number, liczbaLamp: number) => `
varying vec3 vPozycjaWnetrza;
uniform vec3 uNiebo;
uniform float uOtoczenieWnetrz;
uniform float uWzmocnienieOkien;
uniform vec4 uPudla[${2 * liczbaPudel}];
uniform vec4 uOkna[${4 * liczbaOkien}];
uniform vec4 uLampy[${liczbaLamp}];
uniform vec3 uSwiatloLamp;

/** Światło żarówek w tym samym pomieszczeniu: maleje z kwadratem odległości (złagodzone tuż przy lampie) i z kątem padania. */
float swiatloLamp(vec3 p, vec3 n, float pomieszczenie) {
  float suma = 0.0;
  for (int i = 0; i < ${liczbaLamp}; i++) {
    vec4 l = uLampy[i];
    if (abs(l.w - pomieszczenie) > 0.5) continue;
    vec3 v = l.xyz - p;
    float d2 = dot(v, v);
    suma += max(0.0, dot(n, v) * inversesqrt(d2 + 1e-6)) / (d2 + 0.3);
  }
  return suma;
}

int pomieszczenieWnetrza(vec3 p) {
  for (int i = 0; i < ${liczbaPudel}; i++) {
    vec4 od = uPudla[2 * i];
    vec4 d = uPudla[2 * i + 1];
    if (all(greaterThanEqual(p, od.xyz)) && all(lessThanEqual(p, d.xyz))) return int(od.w + 0.5);
  }
  return -1;
}

float swiatloOkien(vec3 p, vec3 n, float pomieszczenie) {
  float suma = 0.0;
  const float PODZIAL = ${PODZIAL_OKNA.toFixed(1)};
  for (int i = 0; i < ${liczbaOkien}; i++) {
    vec4 srodek = uOkna[4 * i];
    if (abs(srodek.w - pomieszczenie) > 0.5) continue;
    vec3 no = uOkna[4 * i + 1].xyz;
    vec3 a = uOkna[4 * i + 2].xyz;
    vec3 c = uOkna[4 * i + 3].xyz;
    float pole = length(cross(a, c)) / (PODZIAL * PODZIAL);
    for (int s = 0; s < ${PODZIAL_OKNA}; s++) {
      for (int r = 0; r < ${PODZIAL_OKNA}; r++) {
        vec3 q = srodek.xyz + a * ((float(s) + 0.5) / PODZIAL - 0.5) + c * ((float(r) + 0.5) / PODZIAL - 0.5);
        vec3 v = q - p;
        float d2 = dot(v, v);
        float dl = sqrt(d2) + 1e-6;
        float padanie = max(0.0, dot(n, v) / dl);
        float wyjscie = max(0.0, -dot(no, v) / dl);
        suma += padanie * wyjscie * pole / (PI * d2 + pole);
      }
    }
  }
  return suma;
}
`;
