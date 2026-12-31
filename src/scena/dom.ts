import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Bryla, Okladzina, OknoDachoweBryly, OtworBryly, ScianaBryly } from "../bryla";
import type { SkrzydloDrzwi } from "../drzwi";
import { SCIANY, type ElementDomu } from "../parametry";
import type { CzescWnetrza, Parter } from "../parter";
import type { Poddasze } from "../poddasze";
import { ramaOkna, skrzydloDrzwi, skrzydloOkna, type Okucie, type Profil } from "../stolarka";
import type { Taras } from "../tarasy";
import type { ElementWystroju, Wystroj } from "../wystroj";
import { belka, geometriaCzesci, plyta, prostopadloscian, przesunProfil, rura, siatka, siatkaProfilu, stopien } from "./siatki";

/** Materiały elementów i wczytane gotowe modele (ADR 0002), z których powstają części domu. */
export interface ZasobySceny {
  material: Record<ElementDomu, THREE.Material>;
  /** Gotowe modele okuć, skalowane tylko proporcjonalnie. */
  okucia: Record<Okucie["model"], THREE.Object3D>;
  /** Gotowe modele Wystroju, ze środkiem podstawy w początku układu. */
  modeleWystroju: Map<string, THREE.Object3D>;
}

/** Funkcje budujące części domu z danych geometrii, z materiałami i modelami z `zasoby`. */
export function budowniczyDomu({ material, okucia, modeleWystroju }: ZasobySceny) {
  /** Podest, stopnie i zadaszenie tarasu. */
  function taras(t: Taras): THREE.Group {
    const grupa = new THREE.Group();
    grupa.add(prostopadloscian(t.podest.od, t.podest.do, material.podesty, t.deskiWzdluz));
    for (const s of t.stopnie) grupa.add(prostopadloscian(s.od, s.do, material.podesty, t.deskiWzdluz));
    const z = t.zadaszenie;
    if (z) {
      for (const [przekroj, mat] of [
        [z.dach.blacha, material.dachTarasu],
        [z.dach.deskowanie, material.podbitka],
      ] as const) {
        const ksztalt = new THREE.Shape(przekroj.map(([x, y]) => new THREE.Vector2(x, y)));
        const warstwa = new THREE.Mesh(
          new THREE.ExtrudeGeometry(ksztalt, { depth: z.dach.doZ - z.dach.odZ, bevelEnabled: false }),
          mat,
        );
        warstwa.position.z = z.dach.odZ;
        grupa.add(warstwa);
      }
      for (const s of z.slupy) grupa.add(prostopadloscian(s.od, s.do, material.slupy));
      for (const element of [z.belkaPrzyScianie, ...z.krokwie, z.oczep, ...z.zastrzaly]) grupa.add(belka(element, material.slupy));
      for (const r of [z.rynna, z.ruraSpustowa]) grupa.add(rura(r, material.rynny));
    }
    return grupa;
  }

  /** Ściana z otworami jako grupa w układzie (u, v, w) lica; w niej też okładzina i stolarka otworów. */
  function sciana(s: ScianaBryly, otwory: OtworBryly[], okladziny: Okladzina[]): THREE.Group {
    const grupa = new THREE.Group();
    grupa.add(plyta(s.obrys, s.otwory, s.grubosc, material.sciany));
    for (const o of okladziny) {
      // Deska na licu zewnętrznym, od strony na zewnątrz ściany.
      const deska = plyta(o.obrys, o.otwory, o.grubosc, material.okladzina);
      deska.position.z = s.licoZewnetrzne === 0 ? -o.grubosc : s.licoZewnetrzne;
      grupa.add(deska);
    }

    const [kx, kz] = s.kierunek;
    grupa.matrixAutoUpdate = false;
    grupa.matrix.makeBasis(new THREE.Vector3(kx, 0, kz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-kz, 0, kx));
    grupa.matrix.setPosition(...s.poczatek);

    // Stolarka osadzona 12 cm za licem zewnętrznym; jej układ ma z w stronę wnętrza.
    const doWnetrza = s.licoZewnetrzne === 0 ? 1 : -1;
    const w = s.licoZewnetrzne + doWnetrza * 0.12;
    for (const o of otwory) {
      const [u0, v0] = o.prostokat.od;
      const [u1, v1] = o.prostokat.do;
      const stolarka = new THREE.Group();
      stolarka.position.set(u0, v0, w);
      stolarka.scale.z = doWnetrza;
      const czesci: Profil[] = ramaOkna(u1 - u0, v1 - v0);
      const okuciaOkna: Okucie[] = [];
      // W przejściu stoi skrzydło albo tafla przesuwna, które rysuje się osobno, bo się ruszają (zobacz `obiektDrzwi`).
      const [p0, p1] = o.przejscie?.zakres ?? [u1, u1];
      for (const [a, b] of ([[u0, p0], [p1, u1]] as const).filter(([a, b]) => b - a > 1e-6)) {
        // Część stała przeszklenia albo okno: skrzydło z szybą, w części stałej obok przejścia bez klamki.
        const skrzydlo = skrzydloOkna(b - a, v1 - v0);
        czesci.push(...skrzydlo.czesci.map((c) => przesunProfil(c, a - u0)));
        if (!o.przejscie) okuciaOkna.push(...skrzydlo.okucia);
      }
      // Słupek między częścią stałą a przejściem.
      for (const u of [p0, p1].filter((u) => u > u0 + 1e-6 && u < u1 - 1e-6)) {
        czesci.push(...ramaOkna(0.07, v1 - v0).slice(0, 1).map((c) => przesunProfil(c, u - u0 - 0.035)));
      }
      for (const c of czesci) stolarka.add(siatkaProfilu(c, c.element === "szyby" ? material.szyby : material.stolarka));
      // Klamka okienna: dźwignia w dół.
      for (const k of okuciaOkna) stolarka.add(okucie(k, Math.PI / 2));
      grupa.add(stolarka);
    }
    return grupa;
  }

  function czescWnetrza(c: CzescWnetrza): THREE.Mesh {
    return new THREE.Mesh(geometriaCzesci(c), material[c.element]);
  }

  /** Części wnętrza scalone w jedną siatkę na materiał: meble z setek części (kuchnia) rysują się kilkoma wywołaniami. */
  function scaloneCzesci(czesci: CzescWnetrza[]): THREE.Group {
    const wedlugElementu = new Map<ElementDomu, THREE.BufferGeometry[]>();
    for (const c of czesci) {
      const lista = wedlugElementu.get(c.element) ?? [];
      // Zaokrąglone części nie mają indeksu wierzchołków, a scala się tylko geometrie jednego rodzaju.
      const g = geometriaCzesci(c);
      lista.push(g.index ? g.toNonIndexed() : g);
      wedlugElementu.set(c.element, lista);
    }
    const grupa = new THREE.Group();
    for (const [element, geometrie] of wedlugElementu) {
      grupa.add(new THREE.Mesh(mergeGeometries(geometrie), material[element]));
      for (const g of geometrie) g.dispose();
    }
    return grupa;
  }

  /**
   * Okucie w układzie elementu stolarki: klamka z rozetą na licu `strona`, dźwignią obróconą o `obrot` (0 to w stronę
   * zawiasów, czyli −x); zawias z osią pionową.
   */
  function okucie(o: Okucie, obrot = 0): THREE.Object3D {
    const model = okucia[o.model].clone();
    model.position.set(...o.polozenie);
    if (o.model === "klamka") {
      // Model klamki odchodzi od lica wzdłuż +z; na licu −z obraca się o 180° wokół osi y (dźwignia dalej ku zawiasom: lustro w x).
      if (o.strona < 0) model.scale.set(1, 1, -1);
      model.rotation.z = obrot;
    }
    return model;
  }

  /**
   * Wystrój kondygnacji: bryły z kodu, książki jako jedna siatka z kopiami (każda z kolorem grzbietu)
   * i kopie gotowych modeli przeskalowane proporcjonalnie.
   */
  function wystrojKondygnacji(elementy: ElementWystroju[]): THREE.Group {
    const grupa = new THREE.Group();
    for (const e of elementy) {
      for (const c of e.czesci) grupa.add(czescWnetrza(c));
      if (e.model) {
        const model = modeleWystroju.get(e.model.nazwa)!.clone();
        model.position.set(...e.model.polozenie);
        model.scale.setScalar(e.model.skala);
        model.rotation.y = e.model.obrot;
        grupa.add(model);
      }
    }
    const ksiazki = elementy.flatMap((e) => e.ksiazki);
    if (ksiazki.length) {
      const siatka = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.7 }), ksiazki.length);
      const macierz = new THREE.Matrix4();
      const kolor = new THREE.Color();
      for (const [i, { od, do: d, kolor: grzbiet }] of ksiazki.entries()) {
        macierz.makeScale(d[0] - od[0], d[1] - od[1], d[2] - od[2]).setPosition((od[0] + d[0]) / 2, (od[1] + d[1]) / 2, (od[2] + d[2]) / 2);
        siatka.setMatrixAt(i, macierz);
        siatka.setColorAt(i, kolor.set(grzbiet));
      }
      grupa.add(siatka);
    }
    return grupa;
  }

  /** Okno dachowe: ościeżnica i skrzydło z szybą, przez którą (z otworem w połaci) wpada światło na poddasze. */
  function oknoDachowe(o: OknoDachoweBryly): THREE.Group {
    const grupa = new THREE.Group();
    // Układ stolarki: x wzdłuż szerokości, y wzdłuż spadku (z grupy), z w dół połaci, w stronę wnętrza.
    const stolarka = new THREE.Group();
    stolarka.matrixAutoUpdate = false;
    stolarka.matrix.makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0));
    stolarka.matrix.setPosition(-o.szerokosc / 2, 0.04, -o.dlugosc / 2);
    for (const c of [...ramaOkna(o.szerokosc, o.dlugosc), ...skrzydloOkna(o.szerokosc, o.dlugosc).czesci]) {
      stolarka.add(siatkaProfilu(c, c.element === "szyby" ? material.szyby : material.stolarka));
    }
    grupa.add(stolarka);
    grupa.position.set(...o.srodek);
    // Na połaci północnej spadek opada ku −z, na południowej ku +z.
    grupa.rotation.x = (o.strona * o.nachylenie * Math.PI) / 180;
    return grupa;
  }

  /** Wnętrza parteru: ściany działowe z ościeżnicami i skrzydłami drzwi, podłoga, strop, schody, meble i schodek przed wejściem. */
  function wnetrza(w: Parter): THREE.Group {
    const grupa = new THREE.Group();
    for (const s of w.scianyDzialowe) grupa.add(sciana(s, [], []));
    for (const o of w.oscieznice) grupa.add(siatkaProfilu({ ...o, faza: 0.004, element: "stolarka" }, material.meble));
    grupa.add(prostopadloscian(w.podloga.od, w.podloga.do, material.podloga, "x"));
    for (const s of w.schody) grupa.add(stopien(s, material.podloga));
    grupa.add(scaloneCzesci(w.meble.flatMap((m) => m.czesci)));
    for (const p of w.posadzki) for (const c of p.czesci) grupa.add(czescWnetrza(c));
    for (const s of w.przedWejsciem) grupa.add(prostopadloscian(s.od, s.do, material.cokol));
    for (const r of w.rury) grupa.add(rura(r, material.akcenty));
    return grupa;
  }

  /** Wnętrza poddasza: ściany działowe pod skosy, drzwi, podłoga, meble i barierka przy schodach. */
  function wnetrzaPoddasza(w: Poddasze): THREE.Group {
    const grupa = new THREE.Group();
    for (const s of w.scianyDzialowe) grupa.add(sciana(s, [], []));
    for (const o of w.oscieznice) grupa.add(siatkaProfilu({ ...o, faza: 0.004, element: "stolarka" }, material.meble));
    for (const s of w.podloga) grupa.add(prostopadloscian(s.od, s.do, material.podloga, "x"));
    grupa.add(scaloneCzesci(w.meble.flatMap((m) => m.czesci)));
    for (const p of w.posadzki) for (const c of p.czesci) grupa.add(czescWnetrza(c));
    for (const b of w.barierki) grupa.add(prostopadloscian(b.od, b.do, material.meble));
    return grupa;
  }

  /** Skosy poddasza od spodu dachu: obicie z desek, krokwie, jętki i tynk nad ściankami kolankowymi. */
  function skosy(w: Poddasze): THREE.Group {
    const grupa = new THREE.Group();
    for (const k of w.kliny) grupa.add(siatka(k, material.sciany));
    for (const pas of w.obicie) grupa.add(siatka(pas, material.obicieSkosow));
    for (const belkaDachu of [...w.krokwie, ...w.jetki]) grupa.add(belka(belkaDachu, material.krokwie));
    return grupa;
  }

  /**
   * Skrzydło drzwi jako obiekt, który się rusza: obrotowe obraca się wokół osi zawiasu, a przesuwne przesuwa.
   * Zwraca obiekt do ruszania i siatkę do wskazywania kursorem.
   */
  function obiektDrzwi(s: SkrzydloDrzwi): { obiekt: THREE.Object3D; siatka: THREE.Object3D } {
    const obiekt = new THREE.Group();
    const { od, do: d } = s.zamkniete;
    const [dx, dz] = [d[0] - od[0], d[2] - od[2]];
    const wzdluzX = dx >= dz;
    // Skrzydło w układzie stolarki: x od krawędzi z zawiasami (u drzwi przesuwnych: od strony, w którą odjeżdża),
    // y w górę, z przez grubość skrzydła.
    const [poczatekX, poczatekZ] =
      s.ruch.rodzaj === "obrot" ? s.ruch.zawias : wzdluzX ? [s.ruch.przesuniecie[0] > 0 ? d[0] : od[0], od[2]] : [od[0], s.ruch.przesuniecie[1] > 0 ? d[2] : od[2]];
    const srodek = [(od[0] + d[0]) / 2, (od[2] + d[2]) / 2];
    const znak = (a: number) => (a >= 0 ? 1 : -1);
    const osX = wzdluzX ? new THREE.Vector3(znak(srodek[0]! - poczatekX), 0, 0) : new THREE.Vector3(0, 0, znak(srodek[1]! - poczatekZ));
    const osZ = wzdluzX ? new THREE.Vector3(0, 0, znak(srodek[1]! - poczatekZ)) : new THREE.Vector3(znak(srodek[0]! - poczatekX), 0, 0);
    const siatka = new THREE.Group();
    siatka.matrixAutoUpdate = false;
    siatka.matrix.makeBasis(osX, new THREE.Vector3(0, 1, 0), osZ);
    siatka.matrix.setPosition(poczatekX, od[1], poczatekZ);
    const [szerokosc, grubosc] = wzdluzX ? [dx, dz] : [dz, dx];
    const szklane = s.element === "szyby";
    const { czesci, okucia: okuciaSkrzydla } = skrzydloDrzwi(szerokosc, d[1] - od[1], grubosc, szklane ? "szklane" : "pelne");
    const rama = szklane ? material.stolarka : material[s.element];
    for (const c of czesci) siatka.add(siatkaProfilu(c, c.element === "szyby" ? material.szyby : rama));
    for (const o of okuciaSkrzydla) if (o.model === "klamka" || s.ruch.rodzaj === "obrot") siatka.add(okucie(o));
    if (s.ruch.rodzaj === "obrot") {
      const [x, z] = s.ruch.zawias;
      obiekt.position.set(x, 0, z);
      siatka.matrix.setPosition(0, od[1], 0);
    }
    obiekt.add(siatka);
    return { obiekt, siatka };
  }

  return { taras, sciana, czescWnetrza, scaloneCzesci, okucie, wystrojKondygnacji, oknoDachowe, wnetrza, wnetrzaPoddasza, skosy, obiektDrzwi };
}

/**
 * Dom z bryły, wnętrz i Wystroju: `dach` i `poddasze` to grupy, które zdejmuje Przekrój (obie są w `dom`),
 * a `drzwi` to ruchome skrzydła w kolejności drzwi parteru, potem poddasza.
 */
export function zbudujDom(b: Bryla, wn: Parter, pd: Poddasze, ws: Wystroj, zasoby: ZasobySceny) {
  const { material } = zasoby;
  const { taras, sciana, wystrojKondygnacji, oknoDachowe, wnetrza, wnetrzaPoddasza, skosy, obiektDrzwi } = budowniczyDomu(zasoby);
  const [dom, dach, poddasze] = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
  for (const nazwa of SCIANY) {
    dom.add(
      sciana(
        b.sciany[nazwa],
        b.otwory.filter((o) => o.sciana === nazwa),
        b.okladziny.filter((o) => o.sciana === nazwa),
      ),
    );
  }
  for (const pas of b.polacieZOtworami) dach.add(siatka(pas, material.dach));
  for (const podbitka of b.podbitki) dach.add(siatka(podbitka, material.podbitka));
  for (const r of [...b.rynny, ...b.rurySpustowe]) dach.add(rura(r, material.rynny));
  for (const o of b.oknaDachowe) dach.add(oknoDachowe(o));
  // Komin: ceglany nad spodem połaci, a we wnętrzach otynkowany trzon należy do swojej kondygnacji w Przekroju.
  dach.add(siatka(b.trzonKomina.nadDachem, material.komin));
  dom.add(prostopadloscian(b.trzonKomina.parter.od, b.trzonKomina.parter.do, material.sciany));
  poddasze.add(siatka(b.trzonKomina.poddasze, material.sciany));
  for (const element of b.wiazary) dach.add(belka(element, material.wiazar));
  for (const t of b.tarasy) dom.add(taras(t));
  dom.add(wnetrza(wn));
  poddasze.add(wnetrzaPoddasza(pd));
  dom.add(wystrojKondygnacji(ws.parter));
  poddasze.add(wystrojKondygnacji(ws.poddasze));
  for (const s of wn.strop) poddasze.add(prostopadloscian(s.od, s.do, material.sciany));
  // Ścianka między biegami schodów sięga od parteru do wierzchu barierki na poddaszu; ścina ją Przekrój „Parter”.
  dom.add(prostopadloscian(pd.sciankaSchodow.od, pd.sciankaSchodow.do, material.sciany));
  dach.add(skosy(pd));
  dom.add(dach, poddasze);
  const drzwi = [...wn.drzwi, ...pd.drzwi].map(obiektDrzwi);
  for (const [i, { obiekt }] of drzwi.entries()) (i < wn.drzwi.length ? dom : poddasze).add(obiekt);
  return { dom, dach, poddasze, drzwi };
}
