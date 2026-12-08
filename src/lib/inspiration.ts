// Havi inspiráció a tervező elejére: milyen hónap jön, és miről szólhatnak a posztok.
// Minden hónapra 3 ötlet; a mozgó ünnepek dátumát évente kiszámolja.

export type Idea = { tag: string; title: string; text: string };
export type MonthInspiration = { mood: string; ideas: Idea[] };

const MONTHS = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];

// Húsvétvasárnap (Gauss–Meeus algoritmus)
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
function nthWeekday(y: number, m: number, weekday: number, n: number) {
  const d = new Date(y, m - 1, 1);
  return new Date(y, m - 1, 1 + ((weekday - d.getDay() + 7) % 7) + (n - 1) * 7);
}
function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}
const day = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}.`;
const fixed = (y: number, m: number, d: number) => day(new Date(y, m - 1, d));

export function monthInspiration(month: string): MonthInspiration {
  const [y, m] = month.split('-').map(Number);
  const ea = easter(y);
  const pentecost = addDays(ea, 49);

  const table: Record<number, MonthInspiration> = {
    1: {
      mood: 'Új év, új tervek. Az emberek ilyenkor fogékonyak az újrakezdésre, és sokan most döntenek az éves beszerzésekről.',
      ideas: [
        { tag: 'Évindító', title: 'Mi vár rátok idén?', text: 'Egy poszt arról, merre tartotok idén: új termék, szolgáltatás vagy cél. Jó nyitánya az évnek.' },
        { tag: 'Visszatekintés', title: 'A tavalyi év számokban', text: 'Hány vevő, projekt vagy kiszállítás volt? Pár kerek szám többet mond egy hosszú szövegnél.' },
        { tag: 'Ajánlat', title: 'Januári indulócsomag', text: 'A karácsony utáni csendesebb hetekben egy határidős kedvezmény gyorsabb döntést hoz.' },
      ],
    },
    2: {
      mood: 'Rövid, hideg hónap, a tavaszi szezon előszobája. Most érdemes felkészíteni a vevőket arra, ami tavasszal jön.',
      ideas: [
        { tag: `Ünnep · ${fixed(y, 2, 14)}`, title: 'Valentin-nap', text: 'Ajándékötlet, páros ajánlat, vagy egy kedves vevőtörténet. Nem kell mindenkinek romantikusnak lennie.' },
        { tag: 'Felkészülés', title: 'Mit intézz el még tavasz előtt?', text: 'Egy rövid lista arról, mit érdemes most elrendezni, hogy a szezonban ne legyen csúszás.' },
        { tag: 'Szakértelem', title: 'A leggyakoribb kérdés, amit kapunk', text: 'Egy vevői kérdés és a válaszotok egy rövid posztban vagy videóban. Bizalmat épít.' },
      ],
    },
    3: {
      mood: 'Tavaszkezdés: nő a vásárlási kedv, sok helyen most indul a szezon.',
      ideas: [
        { tag: `Ünnep · ${fixed(y, 3, 8)}`, title: 'Nőnap', text: 'Köszöntő a vevőknek, vagy bemutathatjátok a csapat hölgytagjait.' },
        { tag: `Ünnep · ${fixed(y, 3, 15)}`, title: 'Nemzeti ünnep', text: 'Elég egy egyszerű megemlékezés, plusz az ünnepi nyitvatartás vagy elérhetőség.' },
        { tag: 'Szezonnyitó', title: 'Indul a tavaszi szezon', text: 'Mi az újdonság idén? Új termék, szolgáltatás vagy egy tavaszi ajánlat.' },
      ],
    },
    4: {
      mood: 'Megérkezett a jó idő, az emberek kimozdulnak. Jó hónap a referenciák és a friss munkák bemutatására.',
      ideas: [
        { tag: `Ünnep · ${day(ea)}`, title: 'Húsvét', text: 'Ünnepi köszöntő, ünnepi nyitvatartás, vagy egy húsvéti ajánlat, ha illik hozzátok.' },
        { tag: `Nap · ${fixed(y, 4, 22)}`, title: 'A Föld napja', text: 'Mit tesztek a fenntarthatóságért? Ha van mit mutatni, ez a jó alkalom.' },
        { tag: 'Referencia', title: 'Egy friss munka előtte–utána', text: 'Egy elkészült projekt vagy elégedett vevő bemutatása többet ér bármilyen ígéretnél.' },
      ],
    },
    5: {
      mood: 'Ünnepekben gazdag hónap: anyák napja, ballagás, pünkösd. Sokan ajándékot és programot keresnek.',
      ideas: [
        { tag: `Ünnep · ${day(nthWeekday(y, 5, 0, 1))}`, title: 'Anyák napja', text: 'Ajándékötlet, köszöntő, vagy egy személyes történet a csapatból.' },
        { tag: 'Alkalom', title: 'Ballagási szezon', text: 'Ajándék, ünnepi asztalfoglalás vagy egy gratuláló poszt, ha passzol a profilotokhoz.' },
        { tag: `Ünnep · ${day(pentecost)}`, title: 'Pünkösd', text: 'Hosszú hétvége: érdemes előre jelezni a nyitvatartást vagy a kiszállítást.' },
      ],
    },
    6: {
      mood: 'Nyár eleje, vakáció előtti hajrá. Sokan még a nyár előtt szeretnének mindent elintézni.',
      ideas: [
        { tag: `Ünnep · ${day(nthWeekday(y, 6, 0, 3))}`, title: 'Apák napja', text: 'Ajándékötlet vagy köszöntő. Kevesebben kommunikálják, ezért jobban kitűnik.' },
        { tag: 'Határidő', title: 'Még a nyári szünet előtt', text: 'Mit érdemes most megrendelni vagy elintézni, hogy nyáron ne legyen fennakadás?' },
        { tag: 'Félév', title: 'Az első félév egy posztban', text: 'Mi sikerült idén eddig? Egy rövid összefoglaló, akár egy köszönettel a vevőknek.' },
      ],
    },
    7: {
      mood: 'Szabadságok ideje, lassabb tempó. A könnyedebb, emberközeli tartalmak most jobban működnek.',
      ideas: [
        { tag: 'Tájékoztatás', title: 'Nyári nyitvatartás és elérhetőség', text: 'Mikor vagytok elérhetők? Egy egyértelmű poszt sok kérdést megspórol.' },
        { tag: 'Csapat', title: 'Így telik nálunk a nyár', text: 'Csapatprogram, nyári pillanatok, kulisszák mögött. Közelebb hoz a vevőkhöz.' },
        { tag: 'Tipp', title: 'Nyári tipp a szakterületetekről', text: 'Egy hasznos tanács, amit a vevő azonnal alkalmazhat. Ezeket szívesen mentik el.' },
      ],
    },
    8: {
      mood: 'Nyár vége, újrakezdés előtti hetek. Az emberek fejben már az őszre készülnek.',
      ideas: [
        { tag: `Ünnep · ${fixed(y, 8, 20)}`, title: 'Államalapítás ünnepe', text: 'Ünnepi köszöntő és a hosszú hétvégés nyitvatartás.' },
        { tag: 'Szezon', title: 'Iskolakezdés és ősz', text: 'Mi változik ősszel? Új ajánlat, új szezon, vagy egy őszi felkészülési lista.' },
        { tag: 'Előkészítés', title: 'Őszi kampány előkészítése', text: 'Ha ősszel jön a csúcs, most érdemes elkezdeni beszélni róla.' },
      ],
    },
    9: {
      mood: 'Újrakezdés hónapja: visszatér a munka tempója, a döntéshozók ismét aktívak.',
      ideas: [
        { tag: 'Újdonság', title: 'Őszi újdonságok', text: 'Új termék, szolgáltatás vagy csapattag. Szeptemberben mindenki figyel az újra.' },
        { tag: 'Vélemény', title: 'Egy vevő mesél', text: 'Egy rövid idézet vagy videó egy elégedett vevőtől. A legerősebb bizalomépítő.' },
        { tag: 'Szakértelem', title: 'Hogyan dolgozunk?', text: 'A folyamatotok röviden, lépésről lépésre. Megmutatja, mire számíthat a vevő.' },
      ],
    },
    10: {
      mood: 'Az ősz csúcsa. Sokan most tervezik az év végét, és már a karácsonyi ajánlatokat keresik.',
      ideas: [
        { tag: `Ünnep · ${fixed(y, 10, 23)}`, title: 'Nemzeti ünnep', text: 'Megemlékezés és az ünnepi nyitvatartás.' },
        { tag: `Nap · ${fixed(y, 10, 31)}`, title: 'Halloween', text: 'Egy játékos poszt, ha illik a márkátokhoz. Ha nem, nyugodtan kihagyható.' },
        { tag: 'Előkészítés', title: 'Év végi ajánlatok és foglalások', text: 'Céges ajándék, év végi rendezvény, karácsonyi csomag: most kell elkezdeni róla beszélni.' },
      ],
    },
    11: {
      mood: 'A vásárlási szezon nyitánya: Black Friday és az első karácsonyi ajándékkeresések.',
      ideas: [
        { tag: `Akció · ${day(nthWeekday(y, 11, 5, 4))}`, title: 'Black Friday', text: 'Ha akcióztok, érdemes egy héttel előtte jelezni, és a napján emlékeztetni.' },
        { tag: `Nap · ${fixed(y, 11, 11)}`, title: 'Márton-nap', text: 'Libás menü, újbor, közösségi hangulat. Jól működik vendéglátásban és helyi márkáknál.' },
        { tag: 'Karácsony', title: 'Ajándékötletek a kínálatból', text: 'Egy válogatás arról, mit lehet tőletek ajándékba adni, akár ajándékutalvány formájában.' },
      ],
    },
    12: {
      mood: 'Ünnepi hónap, rövid határidőkkel. A köszönet és a visszatekintés most nagyon jól működik.',
      ideas: [
        { tag: `Ünnep · ${fixed(y, 12, 6)}`, title: 'Mikulás', text: 'Egy kis meglepetés vagy kedves poszt a vevőknek.' },
        { tag: 'Tájékoztatás', title: 'Ünnepi nyitvatartás és utolsó rendelési nap', text: 'Ezt mindenki keresi decemberben. Érdemes kétszer is kiposztolni.' },
        { tag: 'Köszönet', title: 'Az év egy posztban', text: 'Köszönet a vevőknek, a csapatnak, és egy kis kitekintés a következő évre.' },
      ],
    },
  };
  return table[m];
}
