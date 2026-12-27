import type { Stop } from "./mobility";

// A platform can carry several track numbers. Match the observed OSM
// feature and track list, and keep signed floors separate from graph levels.
type Guide = Pick<
  Stop,
  "ref" | "name" | "keywords" | "note" | "guide" | "signed"
>;
const platforms = new Map<string, Guide>();
function register(
  guide: string,
  targets: [string, string][],
  name: string,
  keywords: string,
  note = "Check the departure board",
  signed?: string,
) {
  for (const [id, ref] of targets)
    platforms.set(id, { ref, name, keywords, note, guide, signed });
}
const jr = (id: number) =>
  `https://www.jreast.co.jp/estation/stations/${id}.html`;
const metro = (station: string) =>
  `https://www.tokyometro.jp/station/${station}/index.html`;
const tokyu =
  "https://www.tokyu.co.jp/railway/station_map/pdf/ty01-shibuya_2.pdf";
const keio =
  "https://www.keio.co.jp/assets/pdf/global/routes/stations/shibuya/k55_shibuya.pdf";

register(
  jr(808),
  [["relation/18546084", "1;2"]],
  "JR Yamanote",
  "山手線 新宿 品川",
  "1 toward Shinjuku · 2 toward Shinagawa",
);
register(
  jr(808),
  [["relation/18546085", "3;4"]],
  "JR Saikyo · Shonan-Shinjuku",
  "埼京線 湘南新宿ライン 大宮 横浜",
  "3 northbound · 4 southbound",
);
register(
  metro("shibuya"),
  [["way/759134298", "1;2"]],
  "Tokyo Metro Ginza",
  "銀座線 浅草",
  "Toward Asakusa",
);
register(
  keio,
  [
    ["way/1349961222", "1;2"],
    ["way/1349961223", ""],
  ],
  "Keio Inokashira",
  "京王 井の頭線 吉祥寺",
);
register(
  tokyu,
  [
    ["way/664527469", "1"],
    ["way/664527472", "2"],
  ],
  "Den-en-toshi · Hanzomon",
  "田園都市線 半蔵門線 東急 東京メトロ",
  "Follow the B3F platform signs",
  "B3F",
);
register(
  tokyu,
  [
    ["way/664521490", "3"],
    ["way/664521491", "4"],
    ["way/664411290", "5"],
    ["way/664411289", "6"],
  ],
  "Toyoko · Fukutoshin",
  "東横線 副都心線 東急 東京メトロ",
  "Follow the B5F platform signs",
  "B5F",
);

const tokyo = jr(1039);
register(
  tokyo,
  [["relation/12550238", "1;2"]],
  "JR Chuo",
  "中央線 中央本線 高尾",
  "Toward Takao",
);
register(
  tokyo,
  [["relation/12550237", "3;4"]],
  "JR Keihin-Tohoku · Yamanote",
  "京浜東北線 山手線 大宮 上野",
  "3 toward Omiya · 4 toward Ueno",
);
register(
  tokyo,
  [["relation/12550236", "5;6"]],
  "JR Yamanote · Keihin-Tohoku",
  "山手線 京浜東北線 品川 大船",
  "5 toward Shinagawa · 6 toward Ofuna",
);
register(
  tokyo,
  [["relation/12545520", "7;8"]],
  "JR Ueno-Tokyo · Tokaido",
  "上野東京ライン 東海道線 宇都宮 高崎 常磐線",
);
register(
  tokyo,
  [["relation/12199800", "9;10"]],
  "JR Tokaido",
  "東海道本線 東海道線",
);
register(
  tokyo,
  [
    ["relation/12199803", "14;15"],
    ["relation/12199804", "16;17"],
    ["relation/12199805", "18;19"],
  ],
  "Tokaido · Sanyo Shinkansen",
  "東海道新幹線 山陽新幹線",
);
register(
  tokyo,
  [
    ["relation/12437450", "20;21"],
    ["relation/12437449", "22;23"],
  ],
  "JR East Shinkansen",
  "東北新幹線 山形新幹線 秋田新幹線 北海道新幹線 上越新幹線 北陸新幹線",
  "Tohoku, Yamagata, Akita, Hokkaido, Joetsu and Hokuriku services",
);
register(
  tokyo,
  [
    ["way/682970623", "京葉1;京葉2"],
    ["way/682970624", "京葉3;京葉4"],
  ],
  "JR Keiyo",
  "京葉線 舞浜 蘇我",
  "Underground · Maihama and Soga services",
);
register(
  tokyo,
  [
    ["way/759433000", "総武1;総武2"],
    ["way/759432999", "総武3;総武4"],
  ],
  "JR Sobu · Yokosuka",
  "総武線 横須賀線 成田空港",
  "Underground · Includes Narita Airport services",
);
register(
  metro("tokyo"),
  [["relation/12200185", "1;2"]],
  "Tokyo Metro Marunouchi",
  "丸ノ内線 東京メトロ",
);

const shinjuku = jr(866);
register(
  shinjuku,
  [
    ["way/155285254", "1;2"],
    ["way/155285270", "3;4"],
  ],
  "JR Saikyo · Shonan-Shinjuku",
  "埼京線 湘南新宿ライン",
);
register(
  shinjuku,
  [["way/155269858", "5;6"]],
  "Narita Express · Tobu limited express",
  "成田エクスプレス 東武 特急 成田空港",
);
register(
  shinjuku,
  [["way/155285271", "7;8"]],
  "JR Chuo Rapid",
  "中央線 快速 東京",
  "Toward Tokyo",
);
register(
  shinjuku,
  [["way/155285277", "9;10"]],
  "JR Chuo limited express",
  "中央本線 特急",
);
register(
  shinjuku,
  [["way/155285257", "11;12"]],
  "JR Chuo Rapid",
  "中央線 快速 高尾",
  "Toward Takao",
);
register(
  shinjuku,
  [["relation/17810304", "13;14"]],
  "JR Chuo-Sobu · Yamanote",
  "総武線 中央線 山手線 千葉 渋谷 品川",
  "13 toward Chiba · 14 toward Shibuya and Shinagawa",
);
register(
  shinjuku,
  [["relation/17794739", "15;16"]],
  "JR Yamanote · Chuo-Sobu",
  "山手線 中央線 総武線 池袋 三鷹",
  "15 toward Ikebukuro · 16 toward Mitaka",
);
register(
  metro("shinjuku"),
  [["way/499250663", "1;2"]],
  "Tokyo Metro Marunouchi",
  "丸ノ内線 東京メトロ",
);
register(
  "https://www.odakyu.jp/station/shinjuku/",
  [
    ["way/481041360", "2;3"],
    ["way/481041361", "4;5"],
    ["way/481041362", "6"],
    ["way/497641329", "7"],
    ["way/497641330", "8;9"],
    ["way/497641328", "10"],
  ],
  "Odakyu Odawara",
  "小田急 小田原線",
);
register(
  "https://www.keio.co.jp/train/station/ko01_shinjuku/",
  [
    ["way/673390873", "1;2"],
    ["way/673390871", "3"],
    ["way/673390872", ""],
  ],
  "Keio Line",
  "京王線",
);
register(
  "https://www.kotsu.metro.tokyo.jp/subway/stations/shinjuku.html",
  [["way/670952109", "4;5"]],
  "Keio New Line · Toei Shinjuku",
  "京王新線 都営新宿線",
);
register(
  "https://www.kotsu.metro.tokyo.jp/subway/stations/shinjuku.html",
  [["way/670950120", "6;7"]],
  "Toei Oedo",
  "大江戸線 都営",
);

// Neighbouring station platforms use stop-area membership. Some carry
// contradictory operator tags, so prefer the line guide for these entries.
const toei = (station: string) =>
  `https://www.kotsu.metro.tokyo.jp/subway/stations/${station}.html`;
register(
  toei("otemachi"),
  [
    ["way/661299594", "1"],
    ["way/661299595", "2"],
  ],
  "Otemachi · Toei Mita",
  "大手町 三田線",
);
register(
  metro("otemachi"),
  [
    ["way/661300620", "3"],
    ["way/661300621", "4"],
  ],
  "Otemachi · Metro Tozai",
  "大手町 東西線",
);
register(
  metro("nijubashimae"),
  [["way/663031656", "1;2"]],
  "Nijubashimae · Chiyoda",
  "二重橋前 千代田線",
);
register(
  metro("shinjuku-sanchome"),
  [
    ["way/670711179", "1"],
    ["way/670711178", "2"],
  ],
  "Shinjuku-sanchome · Marunouchi",
  "新宿三丁目 丸ノ内線",
);
register(
  metro("shinjuku-sanchome"),
  [
    ["way/670712982", "3"],
    ["way/670712981", "4"],
  ],
  "Shinjuku-sanchome · Fukutoshin",
  "新宿三丁目 副都心線",
);
register(
  toei("shinjuku-sanchome"),
  [
    ["way/670713242", "1"],
    ["way/670713241", "2"],
  ],
  "Shinjuku-sanchome · Toei Shinjuku",
  "新宿三丁目 都営新宿線",
);
register(
  toei("shinjuku-nishiguchi"),
  [["way/499267879", ""]],
  "Shinjuku-nishiguchi · Toei Oedo",
  "新宿西口 都営大江戸線",
);

export function platformGuide(stop: Stop): Stop {
  const match = platforms.get(stop.id);
  if (stop.kind !== "platform" || !match || match.ref !== stop.ref) return stop;
  return {
    ...stop,
    ...match,
    operator: undefined,
    signed: match.signed ?? stop.signed,
  };
}
