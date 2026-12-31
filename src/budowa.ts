import * as THREE from "three";
import opisOkolicy from "../model/okolica/okolica.json";
import ortofotomapaUrl from "../model/okolica/ortofotomapa.jpg";
import terenUrl from "../model/okolica/teren.bin?url";
import plikDrzew from "../model/okolica/drzewa.json";
import plikBudynkow from "../model/okolica/budynki.json";
import { bryla, type Punkt3 } from "./bryla";
import type { Budynek } from "./budynki";
import { dojazd } from "./dojazd";
import { drzewaPozaBudynkami, drzewaPozaDojazdem, drzewaPozaDomem, drzewaPozaPasemPrzyLesie, type Drzewo } from "./drzewa";
import { przeszkodaSkrzydla } from "./drzwi";
import type { DrzwiModelu } from "./drzwiNaScenie";
import type { Obraz } from "./obraz";
import { okolica, wysokoscTerenu, type Punkt2180 } from "./okolica";
import { oswietlWnetrza, uniformyWnetrz, type LampaWnetrza } from "./oswietlenie";
import type { Parametry } from "./parametry";
import { parter } from "./parter";
import { poddasze } from "./poddasze";
import { posadowienie } from "./posadowienie";
import { zbudujDom } from "./scena/dom";
import { wczytajModele } from "./scena/modele";
import { nawierzchnia, prostopadloscian } from "./scena/siatki";
import { scenaOkolicy } from "./scenaOkolicy";
import { geografia } from "./slonce";
import { opisDomu, stopyNaStart, swiatSpaceru } from "./spacer";
import { swiatloWnetrz } from "./swiatloWnetrz";
import { zdjete, type Przekroj } from "./tryby";
import { widokStartowy } from "./widok";
import { materialyElementow } from "./wyglad";
import { wystroj } from "./wystroj";

/**
 * Buduje Model z parametrów razem z Okolicą i dodaje go do sceny `obraz`. `otwarcie(i)` to obecne otwarcie drzwi `i`
 * (od 0 do 1), żeby skrzydło zasłaniało przejście w Spacerze tylko w swoim obecnym położeniu.
 * Rzuca błąd z opisem, gdy Modelu nie da się zbudować.
 */
export async function zbudujModel(obraz: Obraz, parametry: Parametry, otwarcie: (i: number) => number) {
  const { scena, renderer, anizotropia } = obraz;
  const material = materialyElementow(parametry.wyglad, Math.min(4, anizotropia));
  // Abażury świecą po zmroku: mają własną kopię materiału, żeby nie świeciło nic, co dzieli z nimi wygląd.
  material.abazur = material.abazur.clone();
  material.led = material.led.clone();
  const { okucia, modeleWystroju, rozmiaryModeli } = await wczytajModele(parametry);
  const b = bryla(parametry);
  const wn = parter(parametry, b);
  const pd = poddasze(parametry, b);
  const ws = wystroj(parametry, rozmiaryModeli);
  const zbudowany = zbudujDom(b, wn, pd, ws, { material, okucia, modeleWystroju });
  const dom = zbudowany.dom;
  scena.add(dom);
  const drzwi: DrzwiModelu = {
    skrzydla: [...wn.drzwi, ...pd.drzwi],
    obiekty: zbudowany.drzwi.map((d) => d.obiekt),
    siatki: zbudowany.drzwi.map((d) => d.siatka),
    dom,
  };
  // Teren Okolicy ze statycznych plików skryptu danych, w układzie domu.
  const [terenBin, ortofotomapa] = await Promise.all([
    fetch(terenUrl).then((odpowiedz) => {
      if (!odpowiedz.ok) throw new Error(`Brak pliku terenu (${odpowiedz.status}).`);
      return odpowiedz.arrayBuffer();
    }),
    new THREE.TextureLoader().loadAsync(ortofotomapaUrl).catch(() => {
      throw new Error("Nie udało się wczytać ortofotomapy.");
    }),
  ]);
  ortofotomapa.anisotropy = anizotropia;
  const o = okolica(opisOkolicy, new Float32Array(terenBin));
  const d = posadowienie(parametry, b, o);
  const budynki = plikBudynkow as Budynek[];
  const drzewa = drzewaPozaPasemPrzyLesie(
    drzewaPozaDojazdem(
      drzewaPozaDomem(drzewaPozaBudynkami(plikDrzew as Drzewo[], budynki), d.obrysy, parametry.posadowienie.buforDrzew),
      parametry.dojazd,
    ),
    o.granica,
    parametry.drzewaPrzyLesie,
  );
  scena.add(scenaOkolicy(o, d, ortofotomapa, drzewa, budynki, parametry.budynkiWKolorze));
  scena.add(nawierzchnia(dojazd(parametry.dojazd, o, d), material.dojazd));
  // W Spacerze chodzi się po terenie z wyrównaniem pod domem, po tarasach, po parterze (wchodzi się przez otwory z przejściem), schodami na poddasze i w granicach Okolicy, ale nie przez ściany i budynki.
  const domSpaceru = opisDomu(parametry, b, wn, pd, ws);
  const { zachod, poludnie, wschod, polnoc } = o.zasieg;
  const swiat = swiatSpaceru({
    teren: (x, z) => wysokoscTerenu(o, d.doSwiata([x, z]), d.teren) - d.poziomZero,
    obszar: ([[zachod, poludnie], [wschod, poludnie], [wschod, polnoc], [zachod, polnoc]] as Punkt2180[]).map(d.zeSwiata),
    przeszkody: [...domSpaceru.przeszkody, ...budynki.map((budynek) => budynek.obrys.map(d.zeSwiata))],
    podesty: domSpaceru.podesty,
    stropy: domSpaceru.stropy,
    skosy: domSpaceru.skosy,
    // Skrzydło zasłania przejście tylko w swoim obecnym położeniu.
    ruchome: () => domSpaceru.drzwi.map((s, i) => przeszkodaSkrzydla(s, otwarcie(i))),
  });
  // Strona otwiera się w Orbicie z Widoku startowego, czyli z narożnika wschodniego Działki.
  const start = widokStartowy(parametry.widokStartowy, o, d);
  const wejscie = parametry.otwory.find((otwor) => otwor.nazwa === parametry.parter.przedWejsciem.otwor)!;
  if (!stopyNaStart(swiat, start.miejsce[0], start.miejsce[2])) {
    throw new Error("W Widoku startowym nie da się stanąć w Spacerze; przesuń go w parametrach widokStartowy.");
  }
  // Cokół od wyrównanego terenu do ±0,00 pod całym obrysem domu.
  const { dlugosc, szerokosc } = parametry.obrys;
  dom.add(prostopadloscian([-dlugosc / 2, b.teren, -szerokosc / 2], [dlugosc / 2, 0, szerokosc / 2], material.cokol));
  // Wnętrza oświetla światło nieba z okien ich pomieszczeń, a nie równe światło nieba sceny.
  const sw = swiatloWnetrz(parametry, b);
  // Lampy z Wystroju oświetlają po zmroku tylko swoje pomieszczenie, bez cieni.
  const lampy = [
    ...[...ws.parter, ...ws.poddasze].flatMap((e): LampaWnetrza[] => (e.swiatlo ? [{ punkt: e.swiatlo, pomieszczenie: sw.pomieszczenieW(e.swiatlo) }] : [])),
    ...wn.swiatla.map((punkt): LampaWnetrza => ({ punkt, pomieszczenie: sw.pomieszczenieW(punkt) })),
  ];
  const wnetrza = uniformyWnetrz(sw, lampy.filter((l) => l.pomieszczenie >= 0));
  /** Część światła nieba sceny, która dociera do zamkniętych pomieszczeń (zobacz `uniformyWnetrz`). */
  const otoczenieWnetrz = wnetrza.uOtoczenieWnetrz.value;
  const materialyDomu = new Set<THREE.MeshStandardMaterial>();
  dom.traverse((obiekt) => {
    if (obiekt instanceof THREE.Mesh && obiekt.material instanceof THREE.MeshStandardMaterial) materialyDomu.add(obiekt.material);
  });
  for (const m of materialyDomu) oswietlWnetrza(m, wnetrza);
  // Przekrój „Parter” ścina ściany domu nad podłogą poddasza, także w cieniach; teren i Okolica zostają.
  // Bez cięcia płaszczyzna leży wysoko nad domem.
  const ciecie = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e5);
  renderer.localClippingEnabled = true;
  dom.traverse((obiekt) => {
    if (obiekt instanceof THREE.Mesh) Object.assign(obiekt.material as THREE.Material, { clippingPlanes: [ciecie], clipShadows: true });
  });
  // Cienie rzuca i przyjmuje wszystko poza pasem granicy Działki, który jest tylko oznaczeniem.
  // Szyby ich nie rzucają, żeby słońce wpadało przez okna do wnętrz.
  scena.traverse((obiekt) => {
    if (obiekt instanceof THREE.Mesh && !(obiekt.material instanceof THREE.MeshBasicMaterial)) {
      obiekt.receiveShadow = true;
      obiekt.castShadow = !(obiekt.material as THREE.Material).transparent;
    }
  });

  return {
    material,
    drzwi,
    swiat,
    start,
    obrysZWejsciem: { obrys: parametry.obrys, wejscie: wejscie.sciana },
    poziomPoddasza: pd.poziom,
    wnetrza,
    /** Położenie geograficzne środka domu dla Słońca i obrót domu. */
    geo: geografia(d.doSwiata([0, 0])),
    obrot: parametry.posadowienie.obrot,
    /** Pomieszczenie, w którym jest punkt (−1 poza wnętrzem). */
    pomieszczenieW: (punkt: Punkt3) => sw.pomieszczenieW(punkt),
    /** Zdejmuje dach i poddasze według Przekroju; zdjęte części nie rzucają cieni. */
    pokazPrzekroj(p: Przekroj) {
      const z = zdjete(p, pd.poziom);
      zbudowany.dach.visible = !z.dach;
      zbudowany.poddasze.visible = !z.poddasze;
      ciecie.constant = Math.min(z.ponad, 1e5);
      // Bez dachu pomieszczenia są otwarte od góry, więc oświetla je całe niebo, a nie tylko okna.
      wnetrza.uOtoczenieWnetrz.value = z.dach ? 1 : otoczenieWnetrz;
      obraz.odswiezCienie();
    },
  };
}

export type Model = Awaited<ReturnType<typeof zbudujModel>>;
