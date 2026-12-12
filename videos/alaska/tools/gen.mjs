// Why On Maps — "Why did Russia sell Alaska?" — Three.js globe (GeoGlobeTales v2 look).
// Imagery: NASA GIBS Blue Marble (public domain) + EOX Sentinel-2 cloudless 2016 (CC BY 4.0). Everything else coded.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { feature, mesh } from "topojson-client";
import { chibi, flagChar, OL } from "./chars.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const nm = (p) => path.join(here, "node_modules", p);
const r1 = (v) => Math.round(v * 1000) / 1000;

// ---------------- words / captions
const words = JSON.parse(fs.readFileSync(path.join(root, "assets/audio/vo.words.json"), "utf8"));
const toks = fs.readFileSync(path.join(root, "script.txt"), "utf8").trim().split(/\s+/);
const VO_END = words[words.length - 1][1];
const DUR = +(VO_END + 0.9).toFixed(2);
const w = (i) => words[i][0];
const caps = []; let cur = [];
toks.forEach((t, i) => { cur.push(i); const brk = /[.,?:…!]$/.test(t) || cur.length >= 3; if (brk || i === toks.length - 1) { caps.push(cur); cur = []; } });
const capHTML = caps.map((c, k) => {
  const s = words[c[0]][0], e = k < caps.length - 1 ? words[caps[k + 1][0]][0] : DUR;
  const txt = c.map((i) => toks[i]).join(" ").replace(/[,:.]$/, "").replace(/…/g, "");
  return `<div class="cap" id="cap${k}" data-s="${s}" data-e="${e.toFixed(2)}">${txt}</div>`;
}).join("\n");

// ---------------- geodata
const wa = JSON.parse(fs.readFileSync(nm("world-atlas/countries-10m.json"), "utf8"));
const countries = feature(wa, wa.objects.countries).features;
const us = JSON.parse(fs.readFileSync(nm("us-atlas/states-10m.json"), "utf8"));
const states = feature(us, us.objects.states).features;
const polysOf = (geom, keep = () => true) => {
  const P = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  return P.filter((p) => keep(p[0])).map((p) => p.map((ring) => ring.map(([a, b]) => [r1(a), r1(b)])));
};
const bboxIn = (w0, e0, s0, n0) => (ring) => ring.every(([a, b]) => a >= w0 && a <= e0 && b >= s0 && b <= n0);
const C = (id) => countries.find((f) => f.id === id).geometry;
const conus = bboxIn(-126, -65, 24, 50);
const USA = states.filter((f) => !["02", "15", "72", "60", "66", "69", "78"].includes(f.id)).flatMap((f) => polysOf(f.geometry, conus));
const stateLines = mesh(us, us.objects.states, (a, b) => a !== b).coordinates.filter((l) => l.every(([a, b]) => a > -126 && a < -65 && b > 24 && b < 50)).map((l) => l.map(([a, b]) => [r1(a), r1(b)]));
const AK = polysOf(states.find((f) => f.id === "02").geometry, (r) => r.every(([a]) => a < 0));
const TX = polysOf(states.find((f) => f.id === "48").geometry);
const RUS = polysOf(C("643"), (r) => r.some(([a]) => a > 0) && r.every(([a]) => a > 0 || a <= -179.99) && !r.every(([a, b]) => a < 23 && b < 56)).map((p) => p.map((ring) => ring.map(([a, b]) => [a <= -179.99 ? 180 : a, b]))); // without Kaliningrad
const RUSE = polysOf(C("643"), (r) => r.every(([a, b]) => a < 0) && !r.every(([a, b]) => a > -169.2 && a < -168.8 && b > 65.6 && b < 66));
const CAN = polysOf(C("124"));
const GBR = polysOf(C("826"), bboxIn(-9, 3, 49, 61));
const FRA = polysOf(C("250"), bboxIn(-6, 10, 41, 52));
const DP = JSON.parse(fs.readFileSync(path.join(root, "assets/map/dio_poly.json"), "utf8"));
const BIGD = [[DP.big]], LITD = [[DP.little]];
// Texas copies laid over Alaska ("more than twice the size")
const txCopy = (cx, cy) => TX.map((p) => p.map((ring) => ring.map(([a, b]) => [r1(cx + (a + 99.3) * Math.cos(31.3 * Math.PI / 180) / Math.cos(cy * Math.PI / 180)), r1(cy + (b - 31.3))])));
const TXA = txCopy(-158.5, 65.2), TXB = txCopy(-147.5, 61.4);

const BLUE = "#2f5fc4", ORANGE = "#e8741f", GREEN = "#3fae4a", GOLD = "#e0a526", RED = "#c8453a";
const regions = [
  { id: "usa", color: BLUE, polys: USA, lines: stateLines, px: 2600, z: 1 },
  { id: "can", color: RED, polys: CAN, px: 2600, z: 1 },
  { id: "rus", color: GOLD, polys: RUS, px: 2600, z: 1 },
  { id: "ruse", color: GOLD, polys: RUSE, px: 1400, z: 1 },
  { id: "gbr", color: RED, polys: GBR, px: 900, z: 1 },
  { id: "fra", color: RED, polys: FRA, px: 900, z: 1 },
  { id: "tx", color: "#5d8dff", polys: TX, px: 900, z: 2 },
  { id: "ak_o", color: ORANGE, polys: AK, px: 2400, z: 3 },
  { id: "ak_g", color: GOLD, polys: AK, px: 2400, z: 4 },
  { id: "ak_b", color: BLUE, polys: AK, px: 2400, z: 5 },
  { id: "ak_c", color: "#8fe0ff", polys: AK, px: 2400, z: 6, alpha: .9 },
  { id: "txa", color: "#8fe0ff", polys: TXA, px: 1200, z: 7, alpha: .85 },
  { id: "txb", color: "#8fe0ff", polys: TXB, px: 1200, z: 7, alpha: .85 },
  { id: "bigd", color: GOLD, polys: BIGD, px: 900, maxppd: 3000, z: .02 },
  { id: "litd", color: BLUE, polys: LITD, px: 900, maxppd: 3000, z: .02 },
];

// ---------------- animation keys (pure functions of t, evaluated in the engine)
const anim = {}; const last = {};
const kf = (key, t, v, d = .4, e = "io") => { (anim[key] = anim[key] || [[0, 0]]); anim[key].push([+t.toFixed(3), last[key] ?? 0], [+(t + d).toFixed(3), v, e]); last[key] = v; };
const on = (k, t, d) => kf(k, t, 1, d ?? .45);
const off = (k, t, d) => kf(k, t, 0, d ?? .35);
const fadeArc = (id, t, v = 0, d = .3) => { const k = "ao:" + id; if (!anim[k]) { anim[k] = [[0, 1]]; last[k] = 1; } kf(k, t, v, d); };
const blink = (k, t, n = 3, lo = .35) => { for (let i = 0; i < n; i++) { kf(k, t + i * .36, lo, .18); kf(k, t + i * .36 + .18, 1, .18); } };

// ---------------- camera keys [t, lon, lat, alt, heading, tilt]
const DIO = [-169.008, 65.776];
const CAM = [
  [0, -140, 50, 3.1, 0, 0], [1.3, -148, 59, 1.3, 0, 8], [2.6, -151, 61.5, .85, 0, 16], [3.3, -151.2, 61.7, .82, -2, 17],
  [4.4, -131, 52, 2.0, -25, 4], [7.5, -132, 52.5, 2.05, -27, 4],
  [8.5, -173, 62, .95, 0, 12], [10.1, -172, 62.6, 1.0, 0, 12],
  [11.3, -176, 46, 3.0, 0, 0], [14.9, -171, 47.5, 3.1, 0, 0],
  [16.0, -154, 58.6, .55, 0, 18], [18.7, -153.4, 58.9, .53, -2, 20],
  [19.6, -151.5, 59.6, .5, 0, 20], [21.5, -151.2, 59.8, .48, -3, 21],
  [22.7, 92, 60, 3.0, 0, 0], [23.6, 84, 58, 2.9, 0, 0],
  [24.7, 17, 48, 1.7, 0, 8], [28.2, 16, 48.5, 1.75, 0, 8],
  [29.5, -121, 58, 1.45, 0, 8], [30.7, -122, 58.5, 1.48, 0, 8],
  [31.7, -150, 61.5, .55, 0, 18], [33.1, -149.6, 61.7, .53, -3, 20],
  [34.3, -117, 50, 1.6, 0, 6], [36.8, -114.5, 49, 1.66, 0, 6], [39.3, -113, 48.5, 1.7, 0, 6],
  [40.2, -150.5, 61.8, .5, 0, 20], [42.4, -150.1, 61.9, .48, 3, 22],
  [47.2, -139, 57, 1.1, 0, 12], [51.1, -141, 58, 1.15, 0, 12],
  [52.2, -133, 55, 1.5, -20, 6], [54.6, -134, 55.5, 1.55, -22, 6],
  [55.7, -149, 69.6, .45, 0, 20], [58.8, -148.6, 69.9, .43, -3, 22],
  [59.9, -151.5, 63.4, .6, 0, 18], [62.8, -151, 63.6, .58, 3, 18],
  [63.9, -171.5, 64.6, .75, 0, 14], [66.6, -170.2, 65.3, .62, 0, 16],
  [67.8, -169.2, 65.65, .15, 0, 20], [69.0, DIO[0], DIO[1] - .01, .025, 0, 22], [70.4, DIO[0], DIO[1] - .004, .0095, 0, 24], [74.2, DIO[0], DIO[1], .0085, -4, 26],
  [75.8, -164, 64.6, .85, 0, 10], [77.4, -165, 65, .9, 0, 10],
  [78.7, DIO[0], DIO[1] - .004, .012, 0, 24], [DUR, DIO[0], DIO[1], .0105, 3, 26],
];
const CAM2 = [[0, 101, 33, 1.15, 0, 6], [DUR, 100, 32.5, 1.08, 0, 6]];

// ---------------- labels
const L = (id, text, lon, lat, h, o = {}) => ({ id, text, lon, lat, h, ...o });
const HAND = { font: "italic 700 {s}px PFI", color: "#ffe14a" };
const labels = [
  L("ak", "Alaska", -152.5, 64.9, .95),
  L("tx", "Texas", -99.5, 31.2, 2.6),
  L("rus", "Russia", 171, 66.2, 1.6),
  L("y1741", "1741", -178, 37, 6.0),
  L("ak2", "Alaska", -152, 64.6, 4.0),
  L("china", "China", 99, 37.5, 2.2),
  L("y1860", "1860s", -148.5, 58.0, .8),
  L("rusw", "Russia", 95, 62, 5.0),
  L("y1856", "1856", 16, 52.8, 2.3),
  L("crim", "Crimea", 34.2, 44.2, 1.1),
  L("can", "British Canada", -112, 63.5, 1.9),
  L("usa", "United States", -108, 44.5, 2.1),
  L("y1867", "1867", -127, 45.5, 2.4),
  L("y1890", "1890s", -150, 52.5, 1.5),
  L("y1959", "1959", -142, 51.5, 2.2),
  L("y1968", "1968", -148.7, 71.55, .5),
  L("prud", "Prudhoe Bay", -148.4, 70.12, .3),
  L("bs", "Bering Strait", -169, 66.9, .55),
  L("dl", "Date Line", -168.972, 65.797, .009, HAND),
  L("rusd", "Russia", -169.056, 65.734, .007),
  L("usd", "USA", -168.924, 65.733, .007),
  L("ak3", "Alaska", -154, 64.3, 1.3),
  L("rus3", "Russia", 174.5, 66.6, 1.3),
];
const arcs = [
  { id: "exp", from: [158.65, 53.0], to: [-144.5, 59.9], width: .009, lift: .35 },
  { id: "chn", from: [-152.4, 57.8], to: [113.3, 23.1], width: .0025, lift: .3 },
  { id: "dc", from: [-77.03, 38.9], to: [-135.3, 57.05], width: .006, lift: .35 },
  { id: "g1", from: [-122.3, 47.6], to: [-135.3, 59.45], width: .0035, lift: .45 },
  { id: "g2", from: [-122.3, 47.6], to: [-165.4, 64.5], width: .0035, lift: .35 },
  { id: "dln", from: [-168.972, 65.81], to: [-168.972, 65.72], width: .000012, lift: 0, color: "#ffffff" },
  { id: "dlw", from: [-168.972, 70], to: [-168.972, 61], width: .0022, lift: 0, color: "#ffffff" },
];

// ================= SHOTS (keys)
// S0 — dive to Alaska, 2 cents an acre
kf("clouds", 0, .7, .01); kf("clouds", 1.1, 0, .5);
on("r:ak_o", 1.5, .6); on("l:ak", 2.3); off("l:ak", 3.4);
// S1 — twice the size of Texas
on("r:tx", w(20) - .25); on("l:tx", w(20) - .1);
on("r:txa", w(21) - .05); on("r:txb", w(22) - .1); off("l:tx", 7.4); off("r:tx", 7.5); off("r:txa", 7.4); off("r:txb", 7.4);
// S2 — Russia sell it?
on("r:ruse", w(31) - .3); on("r:rus", w(31) - .3); on("l:rus", w(31) - .1); off("l:rus", 10.2);
// S3 — 1741, Russian expedition
on("l:y1741", w(43) - .1); off("l:y1741", 14.9);
kf("a:exp", w(46) - .2, 1, 1.0); on("l:ak2", w(49) - .1); on("r:ak_g", w(49) - .1); fadeArc("exp", 14.8, 0, .3); off("l:ak2", 15.0);
// S4 — sea otters, fur to China (split)
kf("a:chn", w(57) - .3, 1, 1.0); kf("split", w(57) - .2, 1, .4); on("l:china", w(62) - .2); off("l:china", w(63) + .2); kf("split", w(63) - .1, 0, .4); fadeArc("chn", w(63) + .2, 0, .3);
// S5 — 1860s otters gone
on("l:y1860", w(66) - .1); off("l:y1860", 21.4);
// S6 — Russia's bigger problem
on("l:rusw", w(73) - .1); blink("r:rus", w(76), 2, .5); off("l:rusw", 23.7);
// S7 — 1856 Crimean War
on("l:y1856", w(79) - .1); on("l:crim", w(83) - .1); on("r:gbr", w(86) - .15); on("r:fra", w(88) - .15); off("l:y1856", 28.2); off("l:crim", 28.2);
// S8 — British Canada next door
on("r:can", w(94) - .2); on("l:can", w(95) - .2); off("l:can", 30.9);
// S10 — sold to Britain's rival
on("r:usa", w(107) - .1); on("l:usa", w(108) - .1); off("l:usa", 36.6);
// S11 — 1867, paid 7.2 million
on("l:y1867", w(110) - .1); kf("a:dc", w(112) - .2, 1, 1.1); on("r:ak_b", w(118) - .1); off("r:ak_g", w(118) + .4, .3); off("l:y1867", 39.3); fadeArc("dc", 39.3, 0, .3);
// S14 — gold rushes
on("l:y1890", w(143) - .1); kf("a:g1", w(148) - .3, 1, .9); kf("a:g2", w(149) - .1, 1, 1.0); off("l:y1890", 51.1); fadeArc("g1", 51.1, 0, .3); fadeArc("g2", 51.1, 0, .3);
// S15 — 1959 49th state
on("l:y1959", w(154) - .1); on("r:ak_c", w(158) - .1, .25); blink("r:ak_c", w(158) + .2, 2, .3); off("r:ak_c", w(159) + .3); off("l:y1959", 54.7);
// S16 — 1968 oil
on("l:y1968", w(162) - .1); on("l:prud", w(171) - .3); off("l:y1968", 58.8); off("l:prud", 58.8);
// S18 — still neighbors
on("l:bs", w(196) - .2); off("l:bs", 67.95, .25);
// S19/S20 — Diomedes, date line
on("r:bigd", w(208) - .15); on("l:rusd", w(208) - .05); on("r:litd", w(211) - .15); on("l:usd", w(211) - .05);
kf("a:dln", w(214) - .25, 1, .8); on("l:dl", w(215) + .1); off("l:dl", 74.6); off("l:rusd", 74.6); off("l:usd", 74.6);
// S21 — pull back: sold for two cents... window... one day behind
kf("a:dlw", 75.0, 1, .8); on("l:ak3", w(222) - .1); on("l:rus3", w(220) - .1); off("l:ak3", 77.6); off("l:rus3", 77.6); fadeArc("dlw", 77.8, 0, .4);
on("l:rusd", 78.8); on("l:usd", 78.9);
Object.values(anim).forEach((k) => k.sort((a, b) => a[0] - b[0]));

const EP = { patches: [], regions, labels, arcs, cam: CAM, cam2: CAM2, anim, fov: 34, space: "#0a1828",
  clouds: { lon: -150, lat: 59.5, dlon: 18, dlat: 9, r0: .1, r1: .8, size: .075, n: 18 } };
const META = JSON.parse(fs.readFileSync(path.join(root, "assets/map/meta.json"), "utf8"));
for (const k of ["world", "amer", "eur", "asia", "chuk", "alaska", "bering", "diosea", "dio"]) EP.patches.push({ src: `assets/map/${k}.${k === "dio" ? "png" : "jpg"}`, ...META[k], feather: k === "dio" ? 0.001 : .05 });

// ================= DOM overlays
const pic = {
  coin: `<circle r="42" fill="#f2b632" stroke="#b07a00" stroke-width="6"/><circle r="30" fill="none" stroke="#b07a00" stroke-width="3"/><text x="0" y="20" text-anchor="middle" font-family="IN" font-weight="700" font-size="54" fill="#7a4f00">¢</text>`,
  gold: `<path d="M-40 22 L-30 -6 L-8 -14 L4 4 L-6 24 Z" fill="#f2b632" stroke="#8a5a00" stroke-width="4"/><path d="M-4 24 L8 -2 L30 -12 L42 10 L30 26 Z" fill="#ffd34d" stroke="#8a5a00" stroke-width="4"/><path d="M-20 -12 L-8 -38 L14 -36 L18 -12 L0 -4 Z" fill="#ffc72e" stroke="#8a5a00" stroke-width="4"/><path d="M-14 -30 l6 -2 M20 -2 l6 0" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  oil: `<path d="M0 -46 Q-34 -2 -34 16 Q-34 46 0 46 Q34 46 34 16 Q34 -2 0 -46 Z" fill="#1d1d24"/><path d="M-16 10 Q-16 28 -2 32" fill="none" stroke="#6e6e80" stroke-width="7" stroke-linecap="round"/>`,
  fish: `<path d="M-42 0 Q-14 -32 20 -10 L44 -28 L38 0 L44 28 L20 10 Q-14 32 -42 0 Z" fill="#3c8fd6" stroke="#1d4f86" stroke-width="5" stroke-linejoin="round"/><circle cx="-22" cy="-4" r="5" fill="#1a1a1a"/><path d="M-4 -12 Q2 0 -4 12" fill="none" stroke="#1d4f86" stroke-width="4"/>`,
  otter: `<circle cx="-30" cy="-34" r="12" fill="#7a5232" stroke="#3a2614" stroke-width="4"/><circle cx="30" cy="-34" r="12" fill="#7a5232" stroke="#3a2614" stroke-width="4"/><ellipse cx="0" cy="0" rx="44" ry="40" fill="#8a5d38" stroke="#3a2614" stroke-width="5"/><ellipse cx="0" cy="12" rx="30" ry="24" fill="#e6cfae"/><circle cx="-16" cy="-8" r="6" fill="#1a1a1a"/><circle cx="16" cy="-8" r="6" fill="#1a1a1a"/><ellipse cx="0" cy="6" rx="9" ry="6" fill="#1a1a1a"/><path d="M-24 14 H-44 M-24 20 H-42 M24 14 H44 M24 20 H42" stroke="#3a2614" stroke-width="2.5"/>`,
  swords: `<g stroke="#2b2b2b" stroke-width="4"><path d="M-36 -40 L28 24" stroke="#dfe6ee" stroke-width="10" stroke-linecap="round"/><path d="M36 -40 L-28 24" stroke="#dfe6ee" stroke-width="10" stroke-linecap="round"/></g><path d="M18 30 L38 10 M-18 30 L-38 10" stroke="#e9c46a" stroke-width="9" stroke-linecap="round"/><path d="M30 34 L40 44 M-30 34 L-40 44" stroke="#7a5530" stroke-width="10" stroke-linecap="round"/>`,
  shield: `<path d="M0 -46 L38 -32 Q38 22 0 46 Q-38 22 -38 -32 Z" fill="#d6d9de" stroke="#2b2b2b" stroke-width="5"/><path d="M0 -34 L26 -24 Q26 14 0 32 Q-26 14 -26 -24 Z" fill="#0039a6"/><path d="M-26 -6 H26" stroke="#fff" stroke-width="8"/>`,
  bill: `<rect x="-46" y="-26" width="92" height="52" rx="6" fill="#cfe8c4" stroke="#3c7a3c" stroke-width="5"/><circle r="15" fill="none" stroke="#3c7a3c" stroke-width="4"/><text x="0" y="9" text-anchor="middle" font-family="IN" font-weight="700" font-size="24" fill="#3c7a3c">$</text><path d="M-38 -16 h10 M28 16 h10" stroke="#3c7a3c" stroke-width="4"/>`,
  check: `<rect x="-48" y="-28" width="96" height="56" rx="5" fill="#f5f1e4" stroke="#2b2b2b" stroke-width="4"/><path d="M-36 -12 H6 M-36 2 H-6" stroke="#8a8f98" stroke-width="5"/><text x="26" y="8" text-anchor="middle" font-family="IN" font-weight="700" font-size="30" fill="#2f8f3a">$</text><path d="M-36 16 Q-26 8 -16 16 T4 16" fill="none" stroke="#2f5fc4" stroke-width="4"/>`,
  derrick: `<path d="M-30 44 L0 -46 L30 44" fill="none" stroke="#2b2b2b" stroke-width="7" stroke-linejoin="round"/><path d="M-20 14 H20 M-12 -12 H12 M-24 30 L16 -2 M24 30 L-16 -2" stroke="#2b2b2b" stroke-width="5"/><rect x="-40" y="40" width="80" height="8" rx="3" fill="#2b2b2b"/><path d="M0 -52 Q-10 -38 -10 -32 Q-10 -24 0 -24 Q10 -24 10 -32 Q10 -38 0 -52 Z" fill="#1d1d24"/>`,
  window: `<rect x="-42" y="-44" width="84" height="88" rx="5" fill="#9fd6f5" stroke="#6b4226" stroke-width="8"/><path d="M0 -44 V44 M-42 0 H42" stroke="#6b4226" stroke-width="7"/><path d="M-42 -44 Q-20 -10 -40 40 L-42 40 Z M42 -44 Q20 -10 40 40 L42 40 Z" fill="#d6283b" opacity=".9"/>`,
};
const person = (c = "#fff") => `<circle cx="0" cy="-30" r="11" fill="${c}"/><path d="M-14 -16 Q0 -20 14 -16 L16 8 L9 8 L8 30 L-8 30 L-9 8 L-16 8 Z" fill="${c}"/>`;
const svgWrap = (inner, s = 1, vb = "-60 -60 120 120", size = 120) => `<svg width="${size * s}" height="${size * s}" viewBox="${vb}" style="overflow:visible">${inner}</svg>`;
const anc = (id, lon, lat, inner, o = {}) => `<div class="anc" id="${id}" data-lon="${lon}" data-lat="${lat}"${o.h ? ` data-h="${o.h}"` : ""}${o.view ? ` data-view="${o.view}"` : ""}${o.arc ? ` data-arc="${o.arc}" data-arcu="${o.arcu}"` : ""}>${inner}</div>`;
const badge = (id, p, dx = 0, dy = 0, size = 150) => `<div class="bd" id="${id}" style="left:${dx - size / 2}px;top:${dy - size / 2}px;width:${size}px;height:${size}px">${svgWrap(p, size / 150 * 1.1, "-60 -60 120 120", 120)}</div>`;
const stamp = (id, ok, dx, dy, size = 150) => `<div class="st" id="${id}" style="left:${dx - size / 2}px;top:${dy - size / 2}px;width:${size}px;height:${size}px">${svgWrap(ok
  ? `<circle r="52" fill="#2fb34a" stroke="#fff" stroke-width="7"/><path d="M-24 2 L-6 20 L26 -16" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`
  : `<circle r="52" fill="#e5322d" stroke="#fff" stroke-width="7"/><path d="M-20 -20 L20 20 M20 -20 L-20 20" stroke="#fff" stroke-width="12" stroke-linecap="round"/>`, size / 150 * 1.1, "-60 -60 120 120", 120)}</div>`;
const pill = (id, txt, dx, dy, bg = "#d8322f") => `<div class="pill" id="${id}" style="left:${dx}px;top:${dy}px;background:${bg}">${txt}</div>`;
const qm = (id, dx, dy, s) => `<div class="qm" id="${id}" style="left:${dx}px;top:${dy}px;font-size:${s}px">?</div>`;
const peep = (id, dx, dy, s = 1, c = "#fff") => `<div class="pp" id="${id}" style="left:${dx - 30 * s}px;top:${dy - 70 * s}px">${svgWrap(person(c), s * .5, "-60 -60 120 120", 120)}</div>`;
const charSvg = (inner, s, w0 = 360, h0 = 460, ox = 180, oy = 420) => `<svg class="cs" width="${w0 * s}" height="${h0 * s}" viewBox="${-ox} ${-oy} ${w0} ${h0}" style="left:${-ox * s}px;top:${-oy * s}px;overflow:visible">${inner}</svg>`;
const at = (x, y, inner) => `<div style="position:absolute;left:${x}px;top:${y}px">${inner}</div>`;

const RUSS = { coat: "#7a3b2a", hat: "ushanka", hidden: true, pants: "#5a4a3a", trim: "#e9c46a" };
const crowdPts = [[-70, -20], [-35, -40], [0, -20], [35, -42], [70, -18], [-52, 22], [-17, 4], [18, 24], [52, 2]];
const overlays = [
  // S0/S1 — Alaska
  anc("A_ak", -151, 63.2, [
    badge("bdCoin", pic.coin, 0, -330), pill("pillAcre", "2¢ an acre", -120, 120, "#2b2b2b"),
  ].join("")),
  anc("A_ak1", -150, 64.5, [badge("bdGold", pic.gold, -170, -190, 130), badge("bdOil", pic.oil, 0, -250, 130), badge("bdFish", pic.fish, 170, -190, 130)].join("")),
  // S2 — question marks over the Bering
  anc("A_q", -165, 63.5, [[-130, -140, 110], [0, -230, 150], [140, -150, 120]].map(([x, y, s], i) => qm("q" + i, x, y, s)).join("")),
  // S3 — Russian flag lands on Alaska
  anc("A_rflag", -146, 61.6, charSvg(flagChar("fRU", "rus"), .55)),
  // S4 — hunters + otter
  anc("A_hunt", -153.6, 58.4, [at(-110, 40, charSvg(chibi("hu0", { ...RUSS, propR: "rifle" }), .5)), at(60, 60, charSvg(chibi("hu1", { ...RUSS, coat: "#5a3a26", propL: "knife" }), .5)),
    badge("bdOtter", pic.otter, -20, -270, 150), stamp("stOtter", false, 60, -210, 100)].join("")),
  anc("A_china", 98, 31.5, badge("bdFort", pic.coin, 0, -150, 120) + pill("pillFort", "$$$", -50, -60, "#2b2b2b"), { view: 2 }),
  // S6–S7 — Crimea
  anc("A_crim", 34.2, 45.2, badge("bdSw", pic.swords, 0, -170) + stamp("stSw", false, 70, -110, 110)),
  anc("A_gb", -2.5, 53.5, charSvg(flagChar("fGB", "gbr"), .62)),
  anc("A_fr", 2.5, 46.6, charSvg(flagChar("fFR", "fra"), .62)),
  // S8 — Canada
  anc("A_can", -118, 55, charSvg(flagChar("fGB2", "gbr"), .7)),
  // S9 — couldn't defend
  anc("A_def", -150.5, 61.2, [at(-40, 60, charSvg(chibi("rs0", { coat: "#2e5d3a", hat: "shako", hatColor: "#1e3b26", hidden: true, pants: "#e9e2cf", propR: "rifle" }), .5)),
    badge("bdSh", pic.shield, 110, -200, 140), stamp("stSh", false, 165, -145, 100)].join("")),
  // S10–S11 — US, 7.2 million
  anc("A_us", -109, 31, charSvg(flagChar("fUS", "usa"), .8)),
  anc("A_pay", -110, 47, badge("bdBill", pic.bill, 0, -130, 140) + pill("pillPay", "$7,200,000", -130, -30, "#d8322f")),
  // S12 — Americans: wait, that was the deal?
  anc("A_wait", -150.3, 61.5, [-160, 0, 160].map((x, i) => at(x, i === 1 ? 30 : 0, charSvg(chibi("am" + i, { coat: ["#1e3b6e", "#3a3a44", "#6b2a2a"][i], hat: ["tophat", "cap", "cowboy"][i], hair: "brown", hidden: true, pants: "#e9e2cf" }), .6))).join("")),
  // S14 — gold rush
  anc("A_rush", -140, 61.5, [at(-90, 20, charSvg(chibi("mi0", { coat: "#8a5a2a", hat: "explorer", hidden: true, pants: "#3d5a80", propR: "pick" }), .42)), at(80, 40, charSvg(chibi("mi1", { coat: "#3d5a80", hat: "straw", hidden: true, pants: "#8a6440", propL: "pan" }), .42)),
    badge("bdNug", pic.gold, 0, -280, 140)].join("")),
  anc("A_crowd", -133.5, 57.3, crowdPts.map(([x, y], i) => peep("ppR" + i, x * 1.5, y * 1.3, 1.5)).join("")),
  // S15 — 49th state
  anc("A_akflag", -150, 64, charSvg(flagChar("fAK", "ak"), .8) + pill("pill49", "49th state", -110, 30, "#2b2b2b")),
  // S16 — oil
  anc("A_oil", -148.4, 70.25, badge("bdDer", pic.derrick, -90, 170, 150) + badge("bdOil2", pic.oil, 90, 170, 120) + pill("pill1", "#1 in North America", -205, 280, "#d8322f")),
  // S17 — oil money check
  anc("A_div", -150, 64, [...crowdPts.map(([x, y], i) => peep("ppD" + i, x * 1.9, y * 1.6 + 40, 2.0)), badge("bdChk", pic.check, 0, -300, 150), stamp("stChk", true, 70, -240, 100)].join("")),
  // S20/S21 — Diomedes
  anc("A_gap", -168.972, 65.752, pill("pillGap", "&lt; 3 miles", -110, 60, "#2b2b2b")),
  anc("A_win", -169.05, 65.79, badge("bdWin", pic.window, -40, -160, 140)),
  anc("A_day", -168.972, 65.765, pill("pillSun", "Sunday", -330, -80, "#d8322f") + pill("pillSat", "Saturday", 40, -190, BLUE)),
].join("\n");

const flatFlag = (kind, x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">${flagChar("ff" + kind, kind).replace('opacity="0"', 'opacity="1"').replace(/<rect x="-7" y="-330"[^>]*\/><circle[^>]*\/>/, "").replace(/<g id="ff\w+-ey"[\s\S]*?<\/g>\s*<g transform[\s\S]*?<\/g>\s*<g id="ff\w+-aR"[\s\S]*?<\/g>/, "")}</g>`;
// ---------------- scene 1: blueprint "Seward's Folly"
const iceSvg = `<g id="ice"><rect x="-150" y="-170" width="300" height="340" rx="26" fill="#dff4ff" stroke="#fff" stroke-width="8"/><rect x="-150" y="-170" width="300" height="110" rx="26" fill="#bfe6fb"/><path d="M-150 -60 H150" stroke="#7fb8d8" stroke-width="8"/><rect x="100" y="-140" width="16" height="56" rx="8" fill="#7fb8d8"/><rect x="100" y="-30" width="16" height="90" rx="8" fill="#7fb8d8"/>
 <path d="M-110 110 L-80 60 L-50 110 Z M-20 120 L10 70 L40 120 Z" fill="#fff"/><text x="0" y="40" text-anchor="middle" font-family="IN" font-weight="700" font-size="54" fill="#2a74c9">ICEBOX</text></g>`;
const bpSvg = `<svg width="1080" height="1920" viewBox="0 0 1080 1920"><defs>
 <radialGradient id="bpg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#2a74c9"/><stop offset="1" stop-color="#0f3c7c"/></radialGradient>
 <pattern id="grid" width="54" height="54" patternUnits="userSpaceOnUse"><path d="M54 0 H0 V54" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2"/></pattern></defs>
<g id="bpcam" transform="translate(0,0) scale(1)">
 <rect x="-60" y="-60" width="1200" height="2040" fill="url(#bpg)"/><rect x="-60" y="-60" width="1200" height="2040" fill="url(#grid)"/>
 <g id="ttl" opacity="0"><text x="540" y="300" text-anchor="middle" font-family="IN" font-weight="700" font-size="92" fill="#fff">SEWARD'S FOLLY</text></g>
 <g id="bx1" opacity="0"><rect x="150" y="360" width="300" height="86" rx="8" fill="#f08a24" stroke="#fff" stroke-width="4"/><text x="300" y="418" text-anchor="middle" font-family="IN" font-weight="700" font-size="46" fill="#fff">1867</text></g>
 <g id="bx2" opacity="0"><rect x="630" y="360" width="300" height="86" rx="8" fill="#f08a24" stroke="#fff" stroke-width="4"/><text x="780" y="418" text-anchor="middle" font-family="IN" font-weight="700" font-size="46" fill="#fff">$7.2M</text></g>
 <g transform="translate(540,760) scale(1.3)"><g id="iceS" transform="translate(0,0) scale(1)" opacity="0">${iceSvg}</g></g>
 <g id="stF" opacity="0" transform="translate(720,560)"><g id="stFs" transform="translate(0,0) scale(1)"><circle r="62" fill="#e5322d" stroke="#fff" stroke-width="8"/><path d="M-24 -24 L24 24 M24 -24 L-24 24" stroke="#fff" stroke-width="14" stroke-linecap="round"/></g></g>
 <g transform="translate(250,1270) scale(1.0)">${chibi("sw", { coat: "#1b1b1f", hair: "grey", hidden: true, pants: "#3a3a44", propL: "scroll", collar: true, trim: "#e9e9e9" })}</g>
 <text id="swn" x="250" y="1320" text-anchor="middle" font-family="IN" font-weight="700" font-size="40" fill="#ffd23a" opacity="0">W. H. SEWARD</text>
 ${[0, 1, 2].map((i) => `<g transform="translate(${640 + i * 150},${1250 - (i === 1 ? 30 : 0)}) scale(.62)">${chibi("lf" + i, { coat: ["#1e3b6e", "#6b2a2a", "#3a3a44"][i], hat: ["tophat", "cowboy", "cap"][i], hair: "brown", hidden: true, pants: "#e9e2cf" })}</g>`).join("")}
</g></svg>`;

// ---------------- scene 2: still neighbours (diagonal split)
const nb = (id, x, o) => `<g id="${id}w" transform="translate(${x},1290) scale(1.0)">${chibi(id, o)}</g>`;
const nbSvg = `<svg width="1080" height="1920" viewBox="0 0 1080 1920"><defs><clipPath id="cL"><path d="M-100 -100 H640 L440 2020 H-100 Z"/></clipPath><clipPath id="cR"><path d="M640 -100 H1200 V2020 H440 Z"/></clipPath></defs>
<g id="ncam" transform="translate(0,0) scale(1)">
 <g clip-path="url(#cL)"><rect x="-100" y="-100" width="1300" height="2200" fill="#f3d9b8"/><rect x="-100" y="1290" width="1300" height="800" fill="#c99a6b"/>${flatFlag("rus", 90, 700, 1.05)}<text x="270" y="560" text-anchor="middle" font-family="EBG" font-weight="700" font-size="80" fill="#5a3b1c">Russia</text>${nb("nR", 270, { ...RUSS, hidden: false })}</g>
 <g clip-path="url(#cR)"><rect x="-100" y="-100" width="1300" height="2200" fill="#cfe3f5"/><rect x="-100" y="1290" width="1300" height="800" fill="#8fa9c4"/>${flatFlag("usa", 700, 700, 1.05)}<text x="820" y="560" text-anchor="middle" font-family="EBG" font-weight="700" font-size="80" fill="#1d3557">USA</text>${nb("nU", 800, { coat: "#1e3b6e", hat: "cap", hair: "brown", pants: "#e9e2cf" })}</g>
 <path d="M640 -100 L440 2020" stroke="#fff" stroke-width="12"/>
</g></svg>`;

// ================= GSAP timeline (DOM only)
const css = `
@font-face { font-family: IN; src: url(assets/fonts/Inter-700.woff2); font-weight: 700; }
@font-face { font-family: EBG; src: url(assets/fonts/EBGaramond-700.woff2); font-weight: 700; }
@font-face { font-family: PFI; src: url(assets/fonts/PlayfairDisplay-700-italic.woff2); font-style: italic; font-weight: 400 900; }
html, body { margin: 0; background: #0a1828; }
#root { position: relative; width: 1080px; height: 1920px; overflow: hidden; background: #0a1828; }
#gl { position: absolute; inset: 0; width: 1080px; height: 1920px; }
#ovl { position: absolute; inset: 0; }
.anc { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.anc > * { position: absolute; }
.bd { border-radius: 50%; background: #f1e9d8; box-shadow: 0 10px 24px rgba(0,0,0,.45), inset 0 -6px 0 rgba(0,0,0,.08); display: flex; align-items: center; justify-content: center; opacity: 0; }
.st { opacity: 0; filter: drop-shadow(0 8px 14px rgba(0,0,0,.4)); display: flex; align-items: center; justify-content: center; }
.pill { position: absolute; padding: 10px 22px; border-radius: 16px; color: #fff; font: 700 40px IN; white-space: nowrap; border: 4px solid #fff; box-shadow: 0 8px 20px rgba(0,0,0,.45); opacity: 0; }
.qm { position: absolute; color: #fff; font: 700 1em IN; text-shadow: 0 8px 18px rgba(0,0,0,.6); opacity: 0; transform-origin: 50% 80%; }
.pp { opacity: 0; filter: drop-shadow(0 6px 10px rgba(0,0,0,.5)); }
.cs { position: absolute; filter: drop-shadow(0 10px 14px rgba(0,0,0,.45)); }
.scene { position: absolute; inset: 0; clip-path: circle(0% at 50% 45%); }
.scene svg { position: absolute; left: 0; top: 0; }
.cap { position: absolute; left: 60px; right: 60px; top: 1352px; text-align: center; color: #fff; font: 700 46px IN; letter-spacing: .2px; text-shadow: 0 3px 10px rgba(0,0,0,.75), 0 0 2px rgba(0,0,0,.6); opacity: 0; }
#shake { position: absolute; inset: 0; }
`;
const helpers = fs.readFileSync(path.join(here, "helpers.js"), "utf8");
const js = `
${helpers}
// S0 — 2 cents an acre
pop("#bdCoin", w(9) - .1); pop("#pillAcre", w(10)); out("#bdCoin", 3.35); out("#pillAcre", 3.35);
// S1 — gold, oil, fish
pop("#bdGold", w(24) - .1); pop("#bdOil", w(25) - .1); pop("#bdFish", w(27) - .1);
out("#bdGold", 7.45); out("#bdOil", 7.5); out("#bdFish", 7.55);
// S2 — question marks
[0, 1, 2].forEach((i) => pop("#q" + i, w(35) - .2 + i * .12, { origin: "50% 80%" }));
[0, 1, 2].forEach((i) => tl.to("#q" + i, { rotation: i % 2 ? 10 : -10, duration: .3, repeat: 1, yoyo: true, ease: "sine.inOut" }, w(35) + .3 + i * .1));
[0, 1, 2].forEach((i) => out("#q" + i, 10.2));
// S3 — Russian flag plants on Alaska
flagIn("fRU", w(48) - .1); flagWave("fRU", w(48), 14.9); flagBlinks("fRU", w(48), 14.9); mouth("fRU", 0, 0); talk("fRU", w(48) + .3, .6); flagArm("fRU", w(49), 2); out("#fRU", 14.9);
// S4 — hunters, otter, fortune in China
["hu0", "hu1"].forEach((c, k) => { chIn(c, w(50) - .2 + k * .15); blinks(c, w(50), 18.7, k * .4); breathe(c, w(50) + .4, 18.7, 3, 1 + k * .1); });
mouth("hu0", 1, w(50)); talk("hu0", w(50), .6); rot("hu1", "aL", 120, w(53), .3, "back.out(2)"); rot("hu1", "aL", 0, w(56), .3);
pop("#bdOtter", w(53) - .1); out("#bdOtter", w(57) - .25); ["hu0", "hu1"].forEach((c) => out("#" + c, w(57) - .25));
pop("#bdFort", w(60) - .1); pop("#pillFort", w(60) + .1); out("#bdFort", w(63) - .1); out("#pillFort", w(63) - .1);
// S5 — otters gone
pop("#bdOtter", w(68) - .1); pop("#stOtter", w(71) - .05, { from: 2.2, d: .25 }); shake(w(71) + .2); out("#bdOtter", 21.45); out("#stOtter", 21.45);
// S7 — Crimean War lost, Britain & France
pop("#bdSw", w(83) - .1); pop("#stSw", w(81) + .9, { from: 2.2, d: .25 }); shake(w(81) + 1.15);
flagIn("fGB", w(86) - .2); flagIn("fFR", w(88) - .2); mouth("fGB", 0, 0); mouth("fFR", 0, 0);
flagWave("fGB", w(86), 28.2); flagWave("fFR", w(88), 28.2); flagBlinks("fGB", w(86), 28.2); flagBlinks("fFR", w(88), 28.2); flagArm("fGB", w(87), 3); flagArm("fFR", w(89), 2);
out("#bdSw", 28.15); out("#stSw", 28.15); out("#fGB", 28.2); out("#fFR", 28.2);
// S8 — British Canada
flagIn("fGB2", w(94) - .1); flagWave("fGB2", w(94), 30.9); flagBlinks("fGB2", w(94), 30.9); mouth("fGB2", 0, 0); talk("fGB2", w(95), .5); out("#fGB2", 30.9);
// S9 — couldn't defend Alaska
chIn("rs0", w(96) - .2); blinks("rs0", w(96), 33.1); breathe("rs0", w(96) + .3, 33.1, 3, 1); mouth("rs0", 2, w(99)); look("rs0", w(99), -8); shakeHead("rs0", w(100) + .1, 2);
pop("#bdSh", w(100) - .2); pop("#stSh", w(101) - .05, { from: 2.2, d: .25 }); shake(w(101) + .2);
out("#rs0", 33.15); out("#bdSh", 33.15); out("#stSh", 33.15);
// S10–S11 — Britain's rival, 7.2 million
flagIn("fUS", w(108) - .15); flagWave("fUS", w(108), 39.3); flagBlinks("fUS", w(108), 39.3); mouth("fUS", 0, 0); talk("fUS", w(113), .7); flagArm("fUS", w(113), 3);
pop("#bdBill", w(116) - .15); pop("#pillPay", w(117) - .05); out("#bdBill", 39.3); out("#pillPay", 39.3); out("#fUS", 39.3);
// S12 — Wait, that was the deal? Well, sort of.
[0, 1, 2].forEach((k) => { chIn("am" + k, w(119) - .25 + k * .12); blinks("am" + k, w(119), 42.4, k * .5); breathe("am" + k, w(119) + .4, w(124), 3, 1 + k * .1); });
[0, 1, 2].forEach((k) => { mouth("am" + k, 3, w(119) + k * .05); look("am" + k, w(119) + .05, k === 0 ? 10 : k === 2 ? -10 : 0); up("am" + k, w(119), .15, -14, 0, "power2.out"); up("am" + k, w(119) + .15, .3, 0, 0, "bounce.out"); });
[0, 1, 2].forEach((k) => { mouth("am" + k, 2, w(124)); rot("am" + k, "aL", 120, w(124), .25, "back.out(2)"); rot("am" + k, "aR", -120, w(124), .25, "back.out(2)"); rot("am" + k, "aL", 0, w(126) + .2, .3); rot("am" + k, "aR", 0, w(126) + .2, .3); look("am" + k, w(124), 0); });
[0, 1, 2].forEach((k) => out("#am" + k, 42.5));
// Scene 1 — Seward's Folly
sceneIn("#sc1", w(127) - .25); drift("#bpcam", w(127) - .25, w(141) + .4, "translate(-30,-40) scale(1.05)");
fade("#bx1", w(127) + .2, 1, .3); fade("#bx2", w(127) + .35, 1, .3);
[0, 1, 2].forEach((k) => { chIn("lf" + k, w(128) - .1 + k * .12); blinks("lf" + k, w(128), w(141), k * .4); mouth("lf" + k, 1, w(129)); });
[0, 1, 2].forEach((k) => { for (let x = w(129); x < w(134); x += .3) { up("lf" + k, x + k * .05, .15, -12, k % 2 ? 3 : -3, "sine.out"); up("lf" + k, x + .15 + k * .05, .15, 0, 0, "sine.in"); } rot("lf" + k, "aR", -40, w(129), .2); rot("lf" + k, "aR", 0, w(134), .3); });
[0, 1, 2].forEach((k) => talk("lf" + k, w(129), 1.3, 0));
show("#iceS", w(131) - .1); A("#iceS", w(131) - .1, .01, "translate(0,0) scale(0.3)", "none"); A("#iceS", w(131) - .08, .4, "translate(0,0) scale(1)", "back.out(2)");
fade("#ttl", w(134) - .1, 1, .25); tl.from("#ttl", { y: 30, duration: .3 }, w(134) - .1);
show("#stF", w(135)); A("#stFs", w(135), .01, "translate(0,0) scale(2.2)", "none"); A("#stFs", w(135) + .02, .25, "translate(0,0) scale(1)", "power3.in"); shake(w(135) + .25);
chIn("sw", w(137) - .1); fade("#swn", w(138), 1, .3); blinks("sw", w(138), w(141) + .3); mouth("sw", 0, w(137)); rot("sw", "aR", -110, w(140), .3, "back.out(2)"); mouth("sw", 1, w(140)); talk("sw", w(140), .4);
sceneOut("#sc1", w(141) + .35);
// S14 — gold rush
["mi0", "mi1"].forEach((c, k) => { chIn(c, w(146) - .2 + k * .15); blinks(c, w(146), 51.1, k * .5); }); breathe("mi0", w(146) + .3, 51.1, 3, 1);
rot("mi0", "aR", -60, w(147), .2); rot("mi0", "aR", 0, w(147) + .2, .2); rot("mi0", "aR", -60, w(148), .2); rot("mi0", "aR", 0, w(148) + .2, .2); mouth("mi1", 1, w(146)); cheer("mi1", w(147), 1.2);
pop("#bdNug", w(146) - .1);
${crowdPts.map((_, i) => `pop("#ppR${i}", w(149) - .1 + ${i} * .05, { origin: "50% 100%" });`).join(" ")}
["mi0", "mi1"].forEach((c) => out("#" + c, 51.1)); out("#bdNug", 51.1); ${crowdPts.map((_, i) => `out("#ppR${i}", 51.0);`).join(" ")}
// S15 — 49th state
flagIn("fAK", w(157) - .2); flagWave("fAK", w(157), 54.7); flagBlinks("fAK", w(157), 54.7); mouth("fAK", 0, 0); talk("fAK", w(158), .5); flagArm("fAK", w(158), 3); pop("#pill49", w(158)); out("#fAK", 54.7); out("#pill49", 54.7);
// S16 — oil field
pop("#bdDer", w(164) - .15); pop("#bdOil2", w(165) - .1); pop("#pill1", w(168) - .1); out("#bdDer", 58.8); out("#bdOil2", 58.8); out("#pill1", 58.8);
// S17 — oil money for every Alaskan
${crowdPts.map((_, i) => `pop("#ppD${i}", w(177) - .2 + ${i} * .05, { origin: "50% 100%" });`).join(" ")}
pop("#bdChk", w(180) - .1); pop("#stChk", w(182) - .1, { from: 2, d: .22 });
${crowdPts.map((_, i) => `out("#ppD${i}", 62.85);`).join(" ")} out("#bdChk", 62.85); out("#stChk", 62.85);
// Scene 2 — still neighbours
sceneIn("#sc2", w(188) - .3); drift("#ncam", w(188) - .3, w(193) + .6, "translate(-20,-30) scale(1.04)");
["nR", "nU"].forEach((c, i) => { blinks(c, w(188) - .3, w(193) + .6, i * .3); mouth(c, 0, w(188)); });
wave("nR", "aR", w(190) - .1, 3); wave("nU", "aL", w(190) + .1, 3); mouth("nR", 1, w(192)); talk("nR", w(192), .5); mouth("nU", 1, w(193)); talk("nU", w(193), .4);
sceneOut("#sc2", w(193) + .55);
// S19 — less than three miles
pop("#pillGap", w(203) - .1); out("#pillGap", 70.6);
// S21 — window, one day behind
pop("#bdWin", w(235) - .3); out("#bdWin", w(236) + .2);
pop("#pillSun", w(237) - .1); pop("#pillSat", w(238) - .05);
`;

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=1080, height=1920">
<script src="assets/vendor/gsap.min.js"></script>
<script type="importmap">{ "imports": { "three": "./assets/vendor/three/build/three.module.js" } }</script>
<style>${css}</style></head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
  <div id="shake">
    <canvas id="gl" width="1080" height="1920"></canvas>
    <div id="ovl">
${overlays}
    </div>
  </div>
  <div class="scene" id="sc1">${bpSvg}</div>
  <div class="scene" id="sc2">${nbSvg}</div>
${capHTML}
  <audio id="mix" class="clip" data-start="0" data-duration="${DUR}" src="assets/audio/mix.wav"></audio>
</div>
<script>
window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady["globe"] = new Promise((r) => (window.__globeReady = r));
const W = ${JSON.stringify(words.map((x) => x[0]))};
const w = (i) => W[i];
const D = ${DUR};
const tl = gsap.timeline({ paused: true });
${js}
flush();
document.querySelectorAll(".cap").forEach((c) => { const s = +c.dataset.s, e = +c.dataset.e; tl.set(c, { opacity: 1 }, s); tl.set(c, { opacity: 0 }, e - 0.02); });
tl.set({}, {}, D);
window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
</script>
<script type="module">
import { createGlobe } from "./assets/globe.js";
const EP = ${JSON.stringify(EP)};
await Promise.all([document.fonts.load("700 40px EBG"), document.fonts.load("italic 700 40px PFI"), document.fonts.load("700 40px IN")]);
const G = await createGlobe({ canvas: document.getElementById("gl"), EP });
window.__globe = G;
window.addEventListener("hf-seek", (e) => G.renderAt(e.detail.time));
G.renderAt(window.__hfThreeTime || 0);
window.__globeReady();
</script>
</body></html>`;
fs.writeFileSync(path.join(root, "index.html"), html);
const camT = [1.3, 3.4, 7.6, 10.2, 15.0, 18.8, 21.6, 23.7, 28.4, 30.8, 33.2, 39.4, 47.0, 51.2, 54.8, 58.9, 62.9, 66.7, 74.3, 77.5];
fs.writeFileSync(path.join(here, "camtimes.json"), JSON.stringify(camT));
console.log("ok dur", DUR, "caps", caps.length, "html KB", (html.length / 1024) | 0);
