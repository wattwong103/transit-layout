import type { Point, Stop } from "./mobility";

export const tokyu =
  "https://transfer.navitime.biz/tokyubus/pc/diagram/BusAboardMap?stCode=00240084";
export const keio =
  "https://transfer.navitime.biz/bus-navi/pc/diagram/BusAboardMap?stCode=00018469";
const toei = "https://www.kotsu.metro.tokyo.jp/bus/noriba/shibuya.html";
const yaesu = "https://bt-tokyoyaesu.com/en/floormap-en/";
const jr = "https://www.jrbuskanto.co.jp/jwp/bus_stop/tokyo";
export const markBays =
  "https://transfer.navitime.biz/tokyubus/pc/diagram/BusAboardMap?stCode=00240143";
export const markTerminal = "node/2619511165";

// Selected destinations in operator guides, checked December 2026. Require
// the OSM stop ID and bay number together to guard against renumbering.
type Boarding = [
  bay: string,
  side: string,
  guide: string,
  destinations: string,
  japanese: string,
];
const shibuya: Record<string, Boarding> = {
  "node/3157120118": ["0", "West", keio, "Asagaya", "阿佐ヶ谷"],
  "node/10648289049": ["1", "West", keio, "Shinjuku West", "新宿駅西口"],
  "node/2855021443": ["2", "West", keio, "Sasazuka / Ohara", "笹塚 大原"],
  "node/2850364795": [
    "3",
    "West",
    "https://transfer.navitime.biz/odakyubus/pc/diagram/BusAboardMap?stCode=00070333",
    "Chofu / Umegaoka / Kyodo",
    "調布駅南口 梅ヶ丘駅 経堂駅",
  ],
  "node/12538875588": [
    "29",
    "Hachiko",
    "https://shibu-cul.jp/access",
    "Owada cultural center shuttle",
    "大和田シャトル 文化総合センター大和田",
  ],
  "node/2850364794": ["4", "West", tokyu, "Seijogakuen-mae", "成城学園前"],
  "node/2676511815": [
    "5",
    "West",
    tokyu,
    "Sangenjaya / Yoga / Soshigaya",
    "三軒茶屋 用賀 祖師ヶ谷大蔵",
  ],
  "node/2676653653": ["6", "West", tokyu, "Daikanyama loop", "代官山"],
  "node/2676653659": ["7", "West", tokyu, "Shimouma loop", "下馬"],
  "node/2676653679": ["8", "West", tokyu, "Tsurumaki", "弦巻"],
  "node/12538875589": [
    "22",
    "West",
    tokyu,
    "Toritsu-daigaku / Den-en-chofu",
    "都立大学 田園調布",
  ],
  "node/2766661959": ["23", "West", tokyu, "Seta / Todoroki", "瀬田 等々力"],
  "node/12538875591": [
    "25",
    "West",
    keio,
    "Nakano via Hatagaya",
    "中野 幡ヶ谷",
  ],
  "node/12538875592": [
    "26",
    "West",
    keio,
    "Nakano via Nakano-sakaue",
    "中野 中野坂上",
  ],
  "node/2539625510": [
    "30",
    "Hachiko",
    tokyu,
    "Ebisu / Daikanyama",
    "恵比寿 代官山",
  ],
  "node/1014528914": ["31", "West", tokyu, "Mishuku / Nozawa", "三宿 野沢"],
  "node/2676653649": [
    "32",
    "West",
    tokyu,
    "Wakabayashi / Awashima",
    "若林 淡島",
  ],
  "node/2869832746": [
    "33",
    "West",
    tokyu,
    "Naka-meguro / Osaki / Oimachi",
    "中目黒 大崎 大井町",
  ],
  "node/2676653644": [
    "41",
    "West",
    tokyu,
    "Takatsu / Setagaya Civic Hall",
    "高津 世田谷区民会館",
  ],
  "node/1681663773": [
    "51",
    "East",
    toei,
    "Shimbashi via Ark Hills / Roppongi Hills",
    "新橋 六本木ヒルズ アークヒルズ",
  ],
  "node/3155292286": ["52", "East", tokyu, "Senzoku / Shimizu", "洗足 清水"],
  "node/2574081226": ["53", "East", tokyu, "Gotanda / Shimizu", "五反田 清水"],
  "node/2710121306": [
    "54",
    "East",
    toei,
    "Red Cross Medical Center",
    "日赤医療センター",
  ],
  "node/2674504693": ["56", "East", toei, "Tamachi", "田町"],
  "node/1681663646": [
    "58",
    "East",
    toei,
    "Shimbashi via Akabanebashi",
    "新橋 赤羽橋",
  ],
  "node/3558103144": [
    "59",
    "East",
    toei,
    "Shimbashi via Kamiyacho",
    "新橋 神谷町",
  ],
  "node/2232061781": [
    "71",
    "East",
    toei,
    "Ikebukuro Sunshine City",
    "池袋サンシャインシティ",
  ],
  "node/2232061780": [
    "72",
    "East",
    toei,
    "Waseda University",
    "早大正門 早稲田",
  ],
  "node/2643741060": [
    "85",
    "West",
    tokyu,
    "Shibuya Ward Office / Yoyogi",
    "渋谷区役所 代々木",
  ],
};
// North stays at the top so adjacent rows of bays do not project onto one
// another. Allow a label margin and leave room for the trip card below.
export function bayCamera(
  points: Point[],
  width: number,
  height: number,
  plan: boolean,
) {
  const xs = points.map((p) => p[0]),
    zs = points.map((p) => p[1]);
  const dx = Math.max(...xs) - Math.min(...xs),
    dz = Math.max(...zs) - Math.min(...zs);
  const scale = Math.min(width / (dx + 22), (height * 0.54) / (dz + 18));
  const slope = plan ? 0.00012 : 0.8;
  const tilt = 1 / Math.hypot(1, slope);
  return {
    scale,
    slope,
    tilt,
    x: Math.min(...xs) + dx / 2,
    z: Math.min(...zs) + dz / 2 + (height * 0.06) / (scale * tilt),
  };
}

export function terminalGroup(stops: Stop[], selected: Stop | null) {
  if (!selected?.terminal) return [];
  return [
    selected,
    ...stops.filter(
      (s) => s.id !== selected.id && s.terminal === selected.terminal,
    ),
  ];
}

export function boardingGuide(stop: Stop): Stop {
  if (stop.dropOff)
    return {
      ...stop,
      keywords: "降車専用 drop off",
      note: "Mapped for alighting · Check before boarding",
    };
  if (stop.kind === "coach") {
    if (stop.id === markTerminal && !stop.ref)
      return {
        ...stop,
        name: "Mark City",
        ref: "91;92",
        keywords:
          "草津 温泉 軽井沢 富士急ハイランド 河口湖 富士山駅 木更津 羽田空港 成田空港 Karuizawa Fuji-Q Mt Fuji",
        routes: "91 Kusatsu / Kawaguchiko · 92 Haneda / Narita / Kisarazu",
        note: "5F terminal pin only · Check ticket and departure board",
        guide: markBays,
        signed: "5F",
      };
    if (stop.ja === "東京駅八重洲口" && /^[1-9]$/.test(stop.ref))
      return { ...stop, note: "JR coaches · Yaesu South Gate", guide: jr };
    if (
      stop.ja === "バスタ新宿" &&
      /^(A[1-3]|B[4-6]|C[7-9]|D1[0-2])$/.test(stop.ref) &&
      stop.levels.length === 1 &&
      stop.levels[0] === 3
    )
      return {
        ...stop,
        name: "Busta Shinjuku",
        terminal: "busta",
        signed: "4F",
        keywords: "JR New South Gate 新南改札 Expressway Bus Terminal",
        note: "Departures · Check board",
        guide: "https://shinjuku-busterminal.co.jp/en/floormap/4f.html",
      };
    const terminal = /^バスターミナル東京八重洲 地下([AB])$/.exec(stop.ja)?.[1];
    if (
      terminal &&
      (terminal === "A" ? /^A0[1-7]$/ : /^B1[1-6]$/).test(stop.ref)
    )
      return {
        ...stop,
        ...(stop.levels.length === 1 &&
        stop.levels[0] === (terminal === "A" ? -1 : -2)
          ? {
              terminal: terminal === "A" ? "yaesuA" : "yaesuB",
              signed: terminal === "A" ? "B1F" : "B2F",
              keywords:
                terminal === "A"
                  ? "Tofrom Yaesu トフロムヤエス Yaechika"
                  : "Tokyo Midtown Yaesu 東京ミッドタウン八重洲 Yaechika",
            }
          : {}),
        note: `Underground ${terminal} · Check the board in Terminal ${terminal}`,
        guide: yaesu,
      };
  }
  if (stop.kind !== "bus") return stop;
  if (stop.id === "node/2232061779" && stop.ja === "渋谷駅西口" && !stop.ref)
    return {
      ...stop,
      name: "Shibuya West · Toei",
      destination: "Ikebukuro Sunshine City / Waseda University",
      keywords: "池袋サンシャインシティ 早大正門",
      note: "West · Star on the Toei map · Confirm direction",
      guide: toei,
    };
  const bay = shibuya[stop.id];
  if (!bay || bay[0] !== stop.ref) {
    if (stop.ja === "渋谷駅" && !stop.routes)
      return { ...stop, note: "Boarding unconfirmed · Check signs" };
    return stop;
  }
  const [, side, guide, destination, keywords] = bay;
  return {
    ...stop,
    guide,
    keywords,
    destination,
    note: side + " · Confirm departure",
    routes: stop.ref === "33" ? "渋41 / 渋42" : stop.routes,
  };
}
