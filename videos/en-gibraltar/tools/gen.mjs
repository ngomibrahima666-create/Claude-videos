// Why On Maps — "Is Gibraltar British or Spanish?" — Three.js globe (GeoGlobeTales v2 look).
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
const polysOf = (geom, keep = () => true) => {
  const P = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  return P.filter((p) => keep(p[0])).map((p) => p.map((ring) => ring.map(([a, b]) => [r1(a), r1(b)])));
};
const bboxIn = (w0, e0, s0, n0) => (ring) => ring.every(([a, b]) => a >= w0 && a <= e0 && b >= s0 && b <= n0);
const C = (id) => countries.find((f) => f.id === id).geometry;
const ESP = polysOf(C("724"), bboxIn(-10, 4.5, 35.8, 44));
const GBR = polysOf(C("826"), bboxIn(-9, 2.5, 49.8, 61));
const LOC = JSON.parse(fs.readFileSync(path.join(root, "assets/map/local.json"), "utf8"));
const SH = (r) => r.map(([a, b]) => [a, +(b - .0017).toFixed(5)]); // regions sit ~1 km above ground: shift south so they register at ~11° tilt
const GIBP = [[SH(LOC.gib)]], ESPL = LOC.esp.map((r) => [SH(r)]);

const BLUE = "#2f5fc4", ORANGE = "#e8741f", GOLD = "#e0a526", RED = "#e5322d";
const regions = [
  { id: "espW", color: GOLD, polys: ESP, px: 2400, z: 1 },
  { id: "gbW", color: BLUE, polys: GBR, px: 2000, z: 1.01 },
  { id: "espL", color: GOLD, polys: ESPL, px: 2400, maxppd: 8000, z: 1.04 },
  { id: "gib", color: ORANGE, polys: GIBP, px: 1400, maxppd: 30000, z: 1.05 },
];

// ---------------- animation keys (pure functions of t, evaluated in the engine)
const anim = {}; const last = {};
const kf = (key, t, v, d = .4, e = "io") => { const v0 = key.startsWith("ao:") ? 1 : 0; (anim[key] = anim[key] || [[0, v0]]); anim[key].push([+t.toFixed(3), last[key] ?? v0], [+(t + d).toFixed(3), v, e]); last[key] = v; }; // arc opacity (ao:) starts at 1
const on = (k, t, d) => kf(k, t, 1, d ?? .45);
const off = (k, t, d) => kf(k, t, 0, d ?? .35);
const blink = (k, t, n = 3, lo = .35) => { for (let i = 0; i < n; i++) { kf(k, t + i * .36, lo, .18); kf(k, t + i * .36 + .18, 1, .18); } };

// ---------------- camera keys [t, lon, lat, alt, heading, tilt]
const G = [-5.3505, 36.127]; // camera target for the whole Rock (south of centre: tilt 11)
const FR = [-5.3485, 36.146]; // frontier / runway close shot
const CAM = [
  [0, -16, 30, 3.1, 0, 0], [1.3, -8, 35, 1.0, 0, 8], [2.6, ...G, .0068, 0, 11],
  [5.4, G[0], G[1] + .001, .0064, -3, 11], [7.4, G[0], G[1] + .002, .0064, 0, 11],
  [8.2, -5.352, 36.139, .0095, 0, 11], [9.9, -5.352, 36.141, .0098, 2, 11],
  [10.8, -4, 42.6, 1.32, 0, 4], [14.6, -5, 42.0, 1.22, 0, 4],
  [15.6, -5.62, 35.93, .075, 0, 10], [18.4, -5.52, 35.97, .066, 2, 10],
  [22.7, ...G, .0068, 0, 11], [25.2, G[0], G[1] + .001, .0064, 3, 11], [27.0, G[0], G[1] + .001, .0066, -2, 11],
  [33.7, G[0], G[1] + .002, .0068, 2, 11],
  [38.1, ...G, .0075, 0, 11], [44.2, G[0], G[1] + .001, .007, -3, 11],
  [45.2, ...FR, .0048, 0, 11], [49.3, FR[0], FR[1] + .0005, .0046, 3, 11],
  [50.6, ...G, .016, 0, 11],
  [51.3, G[0], G[1] - .001, .0085, 0, 11], [57.2, G[0], G[1] + .001, .008, -2, 11],
  [58.2, -1, 45.5, 1.15, 0, 4], [60.9, -.5, 46, 1.1, 0, 4], [61.6, -5.4, 36.4, .32, 0, 6],
  [62.3, -5.349, 36.148, .0072, 0, 11], [68.2, -5.349, 36.149, .0068, -3, 11],
  [69.4, ...G, .0075, 0, 11], [DUR, G[0], G[1] + .001, .0071, 2, 11],
];
const CAM2 = [[0, -.68, 51.25, .26, 0, 6], [DUR, -.68, 51.32, .245, -2, 6]];

// ---------------- labels
const L = (id, text, lon, lat, h, o = {}) => ({ id, text, lon, lat, h, ...o });
const HAND = { font: "italic 700 {s}px PFI", color: "#ffe14a" };
const labels = [
  L("gib", "Gibraltar", -5.3505, 36.1045, .0075),
  L("esp", "Spain", -5.36, 36.166, .009),
  L("spW", "Spain", -3.9, 39.6, 1.0),
  L("ukW", "United Kingdom", -2.2, 54.4, .8),
  L("gbW", "Gibraltar", -1.4, 35.7, 1.0, HAND),
  L("y1704", "1704", -15.5, 41.5, 2.3),
  L("str", "Strait of Gibraltar", -5.75, 35.78, .06, { ...HAND, rot: -3 }),
  L("gib2", "Gibraltar", -5.3505, 36.1045, .0075),
  L("lon", "London", -.13, 51.3, .2),
  L("lonE", "London", -.13, 52.4, 1.05),
  L("bru", "Brussels", 4.9, 51.9, 1.05),
  L("gibE", "Gibraltar", -5.35, 34.9, 1.05),
  L("esp2", "Spain", -5.3545, 36.1655, .007),
  L("gibF", "Gibraltar", -5.3505, 36.1035, .009),
];
const BY = 36.1545 - .0055; // frontier line (arcs sit ~3 km up: shifted south to register at 11° tilt)
const RY = 36.1517 - .0055; // runway
const GW = [-5.3505, 36.137]; // Gibraltar point for the wide arcs
const arcs = [
  { id: "lg", from: [-.13, 51.5], to: GW, width: .0022, lift: .12, color: "#ffffff" },
  { id: "md", from: [-3.70, 40.42], to: GW, width: .0022, lift: .1, color: "#ffd23a" },
  { id: "sh1", from: [-6.6, 35.93], to: [-5.375, 36.125], width: .00012, lift: .02, color: "#ffffff" },
  { id: "sh2", from: [-6.55, 35.83], to: [-5.372, 36.11], width: .00012, lift: .02, color: "#ffffff" },
  { id: "brd", from: [-5.3535, BY], to: [-5.3375, BY], width: .000022, lift: 0, color: "#ffffff" },
  { id: "brdR", from: [-5.3535, BY], to: [-5.3375, BY], width: .00003, lift: 0, color: RED },
  { id: "rw", from: [-5.3605, RY], to: [-5.3392, RY], width: .000018, lift: 0, color: "#ffffff" },
  { id: "road", from: [-5.3468, 36.1585 - .0055], to: [-5.3478, 36.1455 - .0055], width: .000013, lift: 0, color: "#ffd23a" },
  { id: "lb", from: [-.13, 51.5], to: [4.35, 50.85], width: .0022, lift: .25, color: "#ffffff" },
  { id: "bg", from: [4.35, 50.85], to: GW, width: .0022, lift: .15, color: "#ffd23a" },
  ...[-5.3508, -5.3458, -5.3408].map((x, i) => ({ id: "wk" + i, from: [x, 36.1625 - .0055], to: [x - .001, 36.142 - .0055], width: .00002, lift: .05, color: "#ffffff" })),
];

// ================= SHOTS (keys)
// S0 — dive to the Rock; pound / phone box / passport; British citizens
kf("clouds", 0, .7, .01); kf("clouds", 1.1, 0, .5);
on("r:gib", 1.5, .6); on("l:gib", 2.3);
// S1 — only land border is with Spain
on("r:espL", w(26) - .3); kf("a:brd", w(29) - .1, 1, .8, "lin"); on("l:esp", w(33) - .3);
off("l:gib", 9.9); off("l:esp", 9.9); kf("ao:brd", 9.9, 0, .3);
// S2 — British… or Spanish?
on("r:espW", 10.5); on("r:gbW", 10.5); on("l:gbW", 10.9);
on("l:ukW", w(37) - .3); kf("a:lg", w(37) - .2, 1, .8, "out");
on("l:spW", w(39) - .3); kf("a:md", w(39) - .2, 1, .6, "out");
kf("ao:lg", 12.5, 0, .35); kf("ao:md", 12.5, 0, .35); off("l:ukW", 12.5); off("l:spW", 12.5); off("l:gbW", 12.5);
// S3 — 1704
on("l:y1704", w(46) - .15); off("l:y1704", 14.8); off("r:espW", 14.9); off("r:gbW", 14.9); off("r:espL", 13.0);
// S4 — war over the throne; British & Dutch ships capture the Rock
on("l:str", 15.9); off("l:str", 18.6);
kf("a:sh1", w(54) - .1, 1, 1.2, "lin"); kf("a:sh2", w(56) - .1, 1, 1.0, "lin");
kf("sp1", w(54) - .1, 1, 1.2, "lin"); kf("sp2", w(56) - .1, 1, 1.0, "lin");
kf("ao:sh1", 18.6, 0, .3); kf("ao:sh2", 18.6, 0, .3);
blink("r:gib", w(60) - .1, 2);
// S6 — Wait, that was the deal?
on("l:gib", 22.9); off("l:gib", 27.0);
// S7 — vote 1967
on("r:espL", w(87)); on("l:gib", w(88)); on("l:esp", w(88)); off("l:esp", 33.6); off("l:gib", 33.6); off("r:espL", 33.6);
// S9 — tiny
on("l:gib", 38.3); blink("r:gib", w(123) - .1, 3); off("l:gib", 44.5);
// S10 — runway crosses the road
on("r:espL", 44.9); on("l:esp2", 45.4);
kf("a:rw", w(137) - .1, 1, .7, "lin"); kf("a:road", w(141) - .15, 1, .6, "lin");
kf("cr", w(146) - .25, .36, .8, "out"); kf("r:gib", 44.9, .3, .4); kf("r:gib", 49.7, 1, .4); kf("pl", w(149) - .1, 1, 1.15, "io"); kf("cr", 49.25, 1, .6, "io");
kf("ao:rw", 49.6, 0, .3); kf("ao:road", 49.6, 0, .3); off("l:esp2", 49.6); off("r:espL", 50.0);
// S12 — split: London | Gibraltar (2016)
on("r:gbW", 50.8); kf("split", 51.05, 1, .4); on("l:gib2", 51.3); on("l:lon", 51.4);
kf("split", 57.1, 0, .4); off("l:gib2", 57.2); off("l:lon", 57.0);
// S13 — new deal London ↔ Brussels
on("r:espW", 57.7); on("l:lonE", 58.2); on("l:gibE", 58.4); on("l:bru", w(183) - .3);
kf("a:lb", w(181) - .2, 1, .7, "out"); kf("a:bg", w(184) - .3, 1, .6, "out");
kf("ao:lb", 61.4, 0, .3); kf("ao:bg", 61.4, 0, .3); off("l:lonE", 61.3); off("l:bru", 61.3); off("l:gibE", 61.3); off("r:espW", 61.6); off("r:gbW", 61.6);
on("r:espL", 61.8); kf("a:brdR", 61.7, 1, .5, "lin"); blink("r:espL", 62.3, 1); kf("ao:brdR", w(188) + .15, 0, .5); kf("a:brd", 62.0, 1, .01); kf("ao:brd", 62.0, 1, .01);
// S14 — 15,000 workers
on("l:esp2", 63.4); off("l:esp2", 68.3);
[0, 1, 2].forEach((i) => kf("wu" + i, w(191) - .2 + i * .7, 1, 2.6, "io"));
// S15 — proudly British, gate open
off("r:espL", 68.6); kf("ao:brd", 68.4, 0, .3); on("l:gibF", w(204) - .2);
Object.values(anim).forEach((k) => k.sort((a, b) => a[0] - b[0]));

const EP = { patches: [], regions, labels, arcs, cam: CAM, cam2: CAM2, anim, fov: 34, space: "#0a1828", splitC: .06,
  clouds: { lon: -7, lat: 37.5, dlon: 14, dlat: 10, r0: .1, r1: .8, size: .075, n: 18 } };
const META = JSON.parse(fs.readFileSync(path.join(root, "assets/map/meta.json"), "utf8"));
for (const k of ["world", "eur", "iber", "strait", "gib"]) EP.patches.push({ src: `assets/map/${k}.jpg`, ...META[k], feather: k === "gib" ? .03 : .05 });

// ================= DOM overlays
const pic = {
  pound: `<circle r="46" fill="#e9b63a" stroke="#8a6414" stroke-width="5"/><circle r="36" fill="none" stroke="#c4902a" stroke-width="3"/><text x="0" y="23" text-anchor="middle" font-family="IN" font-weight="700" font-size="64" fill="#fff">£</text>`,
  phone: `<path d="M-26 -38 Q0 -56 26 -38 Z" fill="#d8232a" stroke="#2b2b2b" stroke-width="4" stroke-linejoin="round"/><rect x="-26" y="-40" width="52" height="88" rx="4" fill="#d8232a" stroke="#2b2b2b" stroke-width="4"/><rect x="-19" y="-33" width="38" height="8" fill="#1b1b1f"/><g fill="#cfe8f7" stroke="#2b2b2b" stroke-width="2">${[0, 1, 2].map((r) => [0, 1].map((c) => `<rect x="${-17 + c * 18}" y="${-20 + r * 18}" width="16" height="15"/>`).join("")).join("")}</g><rect x="-26" y="38" width="52" height="10" fill="#b51d23" stroke="#2b2b2b" stroke-width="3"/>`,
  passport: `<rect x="-30" y="-42" width="60" height="84" rx="7" fill="#1f3c88"/><circle cx="0" cy="-6" r="16" fill="none" stroke="#e9c46a" stroke-width="4"/><path d="M-16 -6 H16 M0 -22 Q-9 -6 0 10 Q9 -6 0 -22" fill="none" stroke="#e9c46a" stroke-width="3"/><rect x="-14" y="22" width="28" height="5" fill="#e9c46a"/>`,
  ballot: `<rect x="-42" y="-6" width="84" height="50" rx="5" fill="#f4f4f4" stroke="#2b2b2b" stroke-width="5"/><rect x="-24" y="-8" width="48" height="7" fill="#2b2b2b"/><rect x="-18" y="-48" width="36" height="44" rx="3" fill="#fff" stroke="#2b2b2b" stroke-width="4"/><path d="M-8 -28 L-2 -20 L10 -36" fill="none" stroke="#2b7de1" stroke-width="5" stroke-linecap="round"/><rect x="-42" y="20" width="84" height="8" fill="#2b7de1"/>`,
  crown: `<path d="M-42 18 L-46 -24 L-21 -2 L0 -36 L21 -2 L46 -24 L42 18 Z" fill="#f2c230" stroke="#2b2b2b" stroke-width="5" stroke-linejoin="round"/><rect x="-44" y="16" width="88" height="16" rx="3" fill="#f2c230" stroke="#2b2b2b" stroke-width="5"/><circle cx="0" cy="24" r="5" fill="#e5322d"/><circle cx="-24" cy="24" r="4" fill="#2b7de1"/><circle cx="24" cy="24" r="4" fill="#2b7de1"/>`,
  ship: `<path d="M-46 14 L46 14 L32 36 L-34 36 Z" fill="#7a5530" stroke="#2b2b2b" stroke-width="5" stroke-linejoin="round"/><path d="M0 14 V-46" stroke="#2b2b2b" stroke-width="5"/><path d="M4 -42 Q34 -18 4 6 Z" fill="#fbf6ea" stroke="#2b2b2b" stroke-width="4"/><path d="M-4 -34 Q-30 -12 -4 8 Z" fill="#fbf6ea" stroke="#2b2b2b" stroke-width="4"/>`,
  plane: `<g transform="rotate(90)"><path d="M0 -50 Q7 -44 7 -30 L7 -8 L46 14 L46 22 L7 12 L6 34 L18 44 L18 50 L0 45 L-18 50 L-18 44 L-6 34 L-7 12 L-46 22 L-46 14 L-7 -8 L-7 -30 Q-7 -44 0 -50 Z" fill="#f4f4f4" stroke="#2b2b2b" stroke-width="4" stroke-linejoin="round"/></g>`,
  car: `<path d="M-48 8 L-40 -14 Q-36 -24 -24 -24 L22 -24 Q34 -24 40 -12 L48 8 Z" fill="#e5322d" stroke="#2b2b2b" stroke-width="5" stroke-linejoin="round"/><rect x="-52" y="4" width="104" height="22" rx="8" fill="#e5322d" stroke="#2b2b2b" stroke-width="5"/><path d="M-30 -18 L-26 -2 L-4 -2 L-4 -18 Z M4 -18 L4 -2 L30 -2 L24 -18 Z" fill="#9fd3f5" stroke="#2b2b2b" stroke-width="3"/><circle cx="-28" cy="28" r="11" fill="#2b2b2b"/><circle cx="28" cy="28" r="11" fill="#2b2b2b"/>`,
  stop: `<path d="M-17 -42 L17 -42 L42 -17 L42 17 L17 42 L-17 42 L-42 17 L-42 -17 Z" fill="#d8322f" stroke="#fff" stroke-width="5"/><text x="0" y="12" text-anchor="middle" font-family="IN" font-weight="700" font-size="30" fill="#fff">STOP</text>`,
  swords: `<g stroke="#2b2b2b" stroke-width="4"><g transform="rotate(40)"><rect x="-5" y="-50" width="10" height="70" rx="3" fill="#dfe6ee"/><rect x="-18" y="18" width="36" height="9" rx="4" fill="#e9c46a"/><rect x="-5" y="27" width="10" height="20" fill="#7a5530"/></g><g transform="rotate(-40)"><rect x="-5" y="-50" width="10" height="70" rx="3" fill="#dfe6ee"/><rect x="-18" y="18" width="36" height="9" rx="4" fill="#e9c46a"/><rect x="-5" y="27" width="10" height="20" fill="#7a5530"/></g></g>`,
  eu: `<circle r="48" fill="#1f3c99"/>${[...Array(12)].map((_, i) => { const a = i * Math.PI / 6; return `<text x="${(30 * Math.sin(a)).toFixed(1)}" y="${(-30 * Math.cos(a) + 6).toFixed(1)}" text-anchor="middle" font-family="IN" font-weight="700" font-size="18" fill="#ffd23a">★</text>`; }).join("")}`,
  gate: `<rect x="-44" y="-10" width="10" height="46" fill="#5b6573" stroke="#2b2b2b" stroke-width="3"/><g transform="rotate(-62,-39,-6)"><rect x="-39" y="-12" width="88" height="13" rx="5" fill="#fff" stroke="#2b2b2b" stroke-width="3"/>${[0, 1, 2].map((i) => `<rect x="${-26 + i * 26}" y="-12" width="12" height="13" fill="#e5322d"/>`).join("")}</g><path d="M-50 36 H50" stroke="#2b2b2b" stroke-width="5"/>`,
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
const ring = (id, r, col = ORANGE) => `<div class="ring" id="${id}" style="left:${-r}px;top:${-r}px;width:${2 * r - 12}px;height:${2 * r - 12}px;border-color:${col}"></div>`;
const charSvg = (inner, s, w0 = 360, h0 = 460, ox = 180, oy = 420) => `<svg class="cs" width="${w0 * s}" height="${h0 * s}" viewBox="${-ox} ${-oy} ${w0} ${h0}" style="left:${-ox * s}px;top:${-oy * s}px;overflow:visible">${inner}</svg>`;
const avatar = (id, p, col, sz = 110) => `<div class="av" id="${id}" style="left:${-sz / 2}px;top:${-sz}px">${svgWrap(`<circle r="54" fill="${col}" stroke="#fff" stroke-width="7"/><g transform="scale(.85)">${p}</g>`, 1, "-60 -60 120 120", sz)}</div>`;

const crowdPts = [[-70, -20], [-35, -40], [0, -20], [35, -42], [70, -18], [-52, 22], [-17, 4], [18, 24], [52, 2]];
const overlays = [
  anc("A_gib", -5.3505, 36.133, [
    badge("bdPnd", pic.pound, -210, -300), badge("bdPho", pic.phone, 0, -390), badge("bdPas", pic.passport, 210, -300),
    ...[[-90, 0], [0, -20], [90, 0]].map(([x, y], i) => peep("ppA" + i, x, y, 1.3)), stamp("stCit", true, 110, -150, 100),
    badge("bdVote", pic.ballot, 0, -470),
    pill("pv1", "12,138", -300, -250, "#2f5fc4"), stamp("stV1", true, -150, -130, 90),
    pill("pv2", "44", 120, -250, "#c8961e"), stamp("stV2", false, 200, -130, 90),
    ...crowdPts.map(([x, y], i) => peep("ppB" + i, x * 1.7, y * 1.5 + 60, 1.8)),
    pill("pillKm", "6.8 km²", -250, -260, "#2b2b2b"), pill("pillPop", "&lt; 40,000", 30, -260),
    ring("rgG", 80), ring("rgG2", 80),
  ].join("")),
  anc("A_gw", -5.35, 36.14, [ring("rgW", 40), ...[[-150, -140, 110], [0, -210, 150], [150, -140, 120]].map(([x, y, s], i) => qm("q" + i, x, y, s))].join("")),
  anc("A_war", -5.9, 36.25, badge("bdCrown", pic.crown, -90, -80, 150) + badge("bdSw", pic.swords, 90, -80, 150)),
  anc("A_sp1", -6.6, 35.93, avatar("avS1", pic.ship, "#c8102e"), { arc: "sh1", arcu: "sp1" }),
  anc("A_sp2", -6.55, 35.83, avatar("avS2", pic.ship, "#f08a24"), { arc: "sh2", arcu: "sp2" }),
  anc("A_rock", -5.3505, 36.13, ring("rgR", 70)),
  anc("A_duo", -5.351, 36.137, [-120, 120].map((x, i) => `<div style="position:absolute;left:${x}px;top:0px">${charSvg(chibi("dp" + i, { coat: i ? "#2f5fb3" : "#b5322a", hat: "tophat", trim: "#f1d27a", hidden: true, pants: "#ece6d6", collar: true }), .5)}</div>`).join("")),
  anc("A_es", -5.347, 36.162, charSvg(flagChar("fES", "esp"), .85)),
  anc("A_cr", -5.3468, 36.1585, avatar("avCr", pic.car, ORANGE, 96), { arc: "road", arcu: "cr" }),
  anc("A_pl", -5.3605, RY, avatar("avPl", pic.plane, "#2f5fc4", 110), { arc: "rw", arcu: "pl" }),
  anc("A_stp", -5.3474, 36.153, badge("bdStop", pic.stop, 150, -120, 120)),
  anc("A_l16", -.13, 51.5, pill("p16", "2016", -60, -330, "#2b2b2b") + pill("pLeave", "LEAVE", -80, -220, RED), { view: "2" }),
  anc("A_g16", -5.3505, 36.133, badge("bdEU", pic.eu, -170, -380, 130) + pill("pStay", "STAY", -95, -250, "#2f5fc4") + pill("p96", "96%", -70, -150, "#2b2b2b")),
  anc("A_eur", -2.5, 47.0, pill("pJul", "July 2026", -130, -40, "#2b2b2b")),
  anc("A_bru", 4.35, 50.85, badge("bdEU2", pic.eu, 0, 100, 120)),
  anc("A_fr", -5.346, 36.1545, badge("bdPas2", pic.passport, -170, -150, 120) + stamp("stChk", false, -110, -95, 85) + stamp("stOk", true, -110, -95, 85)),
  ...[0, 1, 2].map((i) => anc("A_wk" + i, -5.3505 + i * .003, 36.157, avatar("avW" + i, person("#2b2b2b"), ["#2fb34a", "#e0a526", "#2f5fc4"][i], 74), { arc: "wk" + i, arcu: "wu" + i })),
  anc("A_wp", -5.345, 36.16, pill("pW", "15,000 / day", -150, -260, "#2b2b2b")),
  anc("A_gbf", -5.3505, 36.122, charSvg(flagChar("fGBf", "gbr"), .95)),
  anc("A_gate", -5.346, 36.1545, badge("bdGate", pic.gate, -230, -170, 130) + stamp("stGate", true, -170, -110, 85)),
].join("\n");

const flatFlag = (kind, x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">${flagChar("ff" + kind + x, kind).replace('opacity="0"', 'opacity="1"').replace(/<rect x="-7" y="-330"[^>]*\/><circle[^>]*\/>/, "").replace(/<g id="ff\w+-ey"[\s\S]*?<\/g>\s*<g transform[\s\S]*?<\/g>\s*<g id="ff\w+-aR"[\s\S]*?<\/g>/, "")}</g>`;
// ---------------- scene 1: parchment — 1713 Treaty of Utrecht, "forever"
const dip = (id, x, o) => `<g id="${id}w" transform="translate(${x},1330) scale(.95)">${chibi(id, o)}</g>`;
const trSvg = `<svg width="1080" height="1920" viewBox="0 0 1080 1920"><defs>
 <radialGradient id="pg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#f7e8c4"/><stop offset="1" stop-color="#d8b77e"/></radialGradient></defs>
<g id="trcam" transform="translate(0,0) scale(1)">
 <rect x="-60" y="-60" width="1200" height="2040" fill="url(#pg)"/>
 <rect x="40" y="40" width="1000" height="1840" fill="none" stroke="#8a5a2b" stroke-width="6" stroke-opacity=".5"/><rect x="62" y="62" width="956" height="1796" fill="none" stroke="#8a5a2b" stroke-width="2" stroke-opacity=".5"/>
 <g transform="translate(540,262)"><g id="trY" opacity="0" transform="scale(.3)"><text x="0" y="68" text-anchor="middle" font-family="EBG" font-weight="700" font-size="200" fill="#5a3b1c">1713</text></g></g>
 <g transform="translate(540,635)"><g id="trDoc" opacity="0" transform="scale(.3)"><g transform="translate(-540,-635)"><rect x="290" y="420" width="500" height="430" rx="8" fill="#fbf3dc" stroke="#5a3b1c" stroke-width="6"/>
  <text x="540" y="500" text-anchor="middle" font-family="EBG" font-weight="700" font-size="48" fill="#5a3b1c">TREATY OF</text>
  <text x="540" y="560" text-anchor="middle" font-family="EBG" font-weight="700" font-size="60" fill="#5a3b1c">UTRECHT</text>
  ${[0, 1, 2, 3, 4].map((i) => `<path d="M340 ${620 + i * 36} H${740 - (i % 2) * 70}" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round" opacity=".55"/>`).join("")}
  <path d="M600 810 q20 -30 40 0 t40 0" fill="none" stroke="#1f3c88" stroke-width="5"/></g></g></g>
 <g id="trL">${flatFlag("esp", 60, 1010, .85)}<text x="160" y="950" text-anchor="middle" font-family="IN" font-weight="700" font-size="44" fill="#5a3b1c">SPAIN</text></g>
 <g id="trR">${flatFlag("gbr", 790, 1010, .85)}<text x="900" y="950" text-anchor="middle" font-family="IN" font-weight="700" font-size="44" fill="#5a3b1c">BRITAIN</text></g>
 <rect x="-60" y="1330" width="1200" height="700" fill="#b8925a"/>
 ${dip("dES", 330, { coat: "#b5322a", trim: "#f1d27a", hat: "tricorn", propL: "quill", pants: "#ece6d6", collar: true })}
 ${dip("dGB", 750, { coat: "#c8102e", trim: "#f1d27a", hat: "wig", propR: "scroll", pants: "#ece6d6", collar: true })}
 <g id="trRock" transform="translate(440,1262)"><g id="trRockS" transform="translate(0,0) scale(.85)"><path d="M-70 30 L-40 -30 L-10 -60 L20 -40 L60 -10 L80 30 Z" fill="#9a8f80" stroke="#5a3b1c" stroke-width="6" stroke-linejoin="round"/><path d="M-40 -30 L-10 -60 L-2 -20 Z" fill="#6e8b4e"/></g></g>
 <g id="stF" opacity="0" transform="translate(540,1600) rotate(-8)"><g id="stFs" transform="translate(0,0) scale(1)"><rect x="-230" y="-70" width="460" height="140" rx="16" fill="none" stroke="#c8102e" stroke-width="12"/><text x="0" y="30" text-anchor="middle" font-family="IN" font-weight="700" font-size="92" fill="#c8102e">FOREVER</text></g></g>
</g></svg>`;

// ---------------- scene 2: blueprint — 1969, Madrid closes the border
const bpSvg = `<svg width="1080" height="1920" viewBox="0 0 1080 1920"><defs>
 <radialGradient id="bpg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#2a74c9"/><stop offset="1" stop-color="#0f3c7c"/></radialGradient>
 <pattern id="grid" width="54" height="54" patternUnits="userSpaceOnUse"><path d="M54 0 H0 V54" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2"/></pattern></defs>
<g id="bpcam" transform="translate(0,0) scale(1)">
 <rect x="-60" y="-60" width="1200" height="2040" fill="url(#bpg)"/><rect x="-60" y="-60" width="1200" height="2040" fill="url(#grid)"/>
 <g transform="translate(540,232)"><g id="bpY" opacity="0" transform="scale(.3)"><text x="0" y="68" text-anchor="middle" font-family="IN" font-weight="700" font-size="190" fill="#ffd23a">1969</text></g></g>
 <g id="bpL">${flatFlag("esp", 90, 770, 1.05)}<text x="195" y="660" text-anchor="middle" font-family="IN" font-weight="700" font-size="46" fill="#fff">SPAIN</text></g>
 <g id="bpR">${flatFlag("gbr", 770, 770, 1.05)}<text x="875" y="660" text-anchor="middle" font-family="IN" font-weight="700" font-size="46" fill="#fff">GIBRALTAR</text></g>
 <rect x="-60" y="1070" width="1200" height="120" fill="#ffffff" fill-opacity=".1"/><path d="M-60 1130 H1140" stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-dasharray="40 30"/>
 <path d="M540 900 V1250" stroke="#fff" stroke-width="5" stroke-dasharray="16 12" opacity=".6"/>
 <rect x="510" y="930" width="60" height="200" rx="8" fill="#f08a24" stroke="#fff" stroke-width="5"/>
 <g id="bpGate" transform="rotate(-80,540,960)"><rect x="540" y="944" width="330" height="32" rx="12" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>${[0, 1, 2, 3].map((i) => `<rect x="${580 + i * 75}" y="944" width="36" height="32" fill="#e5322d"/>`).join("")}</g>
 <circle cx="540" cy="960" r="20" fill="#2b2b2b"/>
 <g id="bpCar" transform="translate(0,0)"><g transform="translate(250,1110) scale(1.6)">${pic.car}</g></g>
 <g transform="translate(540,1480)"><g id="bpBox" opacity="0" transform="scale(.3)"><g transform="translate(-540,-1250)"><rect x="330" y="1200" width="420" height="100" rx="10" fill="#f08a24" stroke="#fff" stroke-width="5"/><text x="540" y="1270" text-anchor="middle" font-family="IN" font-weight="700" font-size="60" fill="#fff">CLOSED</text></g></g></g>
 <g id="stB" opacity="0" transform="translate(800,1480)"><g id="stBs" transform="translate(0,0) scale(1)"><circle r="56" fill="#e5322d" stroke="#fff" stroke-width="8"/><path d="M-21 -21 L21 21 M21 -21 L-21 21" stroke="#fff" stroke-width="12" stroke-linecap="round"/></g></g>
 <g transform="translate(540,1700)"><g id="bpYrs" opacity="0" transform="scale(.3)"><g transform="translate(-540,-1580)"><rect x="270" y="1520" width="540" height="120" rx="20" fill="#0f3c7c" stroke="#fff" stroke-width="5"/><text x="540" y="1603" text-anchor="middle" font-family="IN" font-weight="700" font-size="72" fill="#fff">1969 → 1985</text></g></g></g>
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
.av { opacity: 0; filter: drop-shadow(0 8px 14px rgba(0,0,0,.5)); }
.ring { border: 6px solid ${ORANGE}; border-radius: 50%; opacity: 0; box-shadow: 0 0 18px rgba(0,0,0,.45); }
.scene { position: absolute; inset: 0; clip-path: circle(0% at 50% 45%); }
.scene svg { position: absolute; left: 0; top: 0; }
.cap { position: absolute; left: 60px; right: 60px; top: 1352px; text-align: center; color: #fff; font: 700 46px IN; letter-spacing: .2px; text-shadow: 0 3px 10px rgba(0,0,0,.75), 0 0 2px rgba(0,0,0,.6); opacity: 0; }
#shake { position: absolute; inset: 0; }
`;
const helpers = fs.readFileSync(path.join(here, "helpers.js"), "utf8");
const js = `
${helpers}
const pulse = (s, t, n = 2) => { for (let i = 0; i < n; i++) tl.fromTo(s, { opacity: .95, scale: .6 }, { opacity: 0, scale: 1.6, duration: .7, ease: "power1.out", immediateRender: false }, t + i * .45); };
const spop = (s, t) => { show(s, t); A(s, t, .4, "scale(1)", "back.out(2)"); };
const slam = (g, gs, t) => { show(g, t); A(gs, t, .01, "translate(0,0) scale(2.2)", "none"); A(gs, t + .03, .25, "translate(0,0) scale(1)", "power3.in"); shake(t + .28); };
// S0 — pound / phone box / passport; British citizens
pop("#bdPnd", w(14) - .3); pop("#bdPho", w(17) - .25); pop("#bdPas", w(20) - .25);
out("#bdPnd", w(21) - .2); out("#bdPho", w(21) - .15); out("#bdPas", w(21) - .1);
[0, 1, 2].forEach((i) => pop("#ppA" + i, w(22) - .1 + i * .1, { origin: "50% 100%" }));
pop("#stCit", w(25), { from: 2.2, d: .25 });
[0, 1, 2].forEach((i) => out("#ppA" + i, w(26) - .1)); out("#stCit", w(26) - .1);
// S2 — British… or Spanish?
pulse("#rgW", w(36), 3);
[0, 1, 2].forEach((i) => pop("#q" + i, w(39) + .1 + i * .12, { origin: "50% 80%" }));
[0, 1, 2].forEach((i) => tl.to("#q" + i, { rotation: i % 2 ? 10 : -10, duration: .3, repeat: 1, yoyo: true, ease: "sine.inOut" }, w(39) + .6 + i * .1));
[0, 1, 2].forEach((i) => out("#q" + i, 12.4));
// S4 — war over the throne; ships
pop("#bdCrown", w(50) - .2); pop("#bdSw", w(48)); out("#bdCrown", w(54) - .3); out("#bdSw", w(54) - .3);
fade("#avS1", w(54) - .2, 1, .2); fade("#avS2", w(56) - .2, 1, .2); out("#avS1", 18.6); out("#avS2", 18.6);
pulse("#rgR", w(58), 2); shake(w(58) + .3);
// S5 — Treaty of Utrecht (parchment scene)
sceneIn("#sc1", w(61) - .25); drift("#trcam", w(61) - .25, w(72), "translate(-30,-40) scale(1.05)");
spop("#trY", w(62) - .1);
tl.from("#trL", { opacity: 0, x: -40, duration: .35 }, w(61) + .1); tl.from("#trR", { opacity: 0, x: 40, duration: .35 }, w(61) + .2);
spop("#trDoc", w(64) - .1);
["dES", "dGB"].forEach((c, i) => { blinks(c, w(61), 22.7, i * .5); mouth(c, 2, w(61)); breathe(c, w(61), 22.7, 3, 1 + i * .1); });
look("dES", w(64), 8); look("dGB", w(64), -8);
A("#trRock", w(67) - .1, .9, "translate(640,1262)", "power2.inOut"); rot("dGB", "aL", 140, w(68), .25, "back.out(2)"); mouth("dGB", 3, w(68)); mouth("dES", 0, w(68)); shakeHead("dES", w(69), 2);
slam("#stF", "#stFs", w(71) - .15);
sceneOut("#sc1", w(72) - .3);
// S6 — Wait, that was the deal? Well, sort of.
[0, 1].forEach((k) => { chIn("dp" + k, w(72) - .2 + k * .12); blinks("dp" + k, w(72), 25.3, k * .6); breathe("dp" + k, w(72) + .3, 25.3, 3, 1 + k * .1); });
mouth("dp0", 3, w(72)); mouth("dp1", 3, w(72) + .05); look("dp0", w(72) + .1, -12); look("dp1", w(72) + .1, 12); up("dp0", w(72), .15, -14, 0, "power2.out"); up("dp0", w(72) + .15, .3, 0, 0, "bounce.out"); up("dp1", w(72) + .05, .15, -14, 0, "power2.out"); up("dp1", w(72) + .2, .3, 0, 0, "bounce.out");
talk("dp1", w(73), .8, 3);
[0, 1].forEach((k) => { mouth("dp" + k, 2, w(77)); rot("dp" + k, "aL", 120, w(77), .25, "back.out(2)"); rot("dp" + k, "aR", -120, w(77), .25, "back.out(2)"); look("dp" + k, w(77), k ? -8 : 8); rot("dp" + k, "aL", 0, w(79) + .3, .3); rot("dp" + k, "aR", 0, w(79) + .3, .3); });
talk("dp0", w(77), .6, 2);
[0, 1].forEach((k) => out("#dp" + k, 25.3));
// S6b — Spain keeps asking
flagIn("fES", w(80) - .1); flagWave("fES", w(80), 27.1); flagBlinks("fES", w(80), 27.1); mouth("fES", 0, 0); talk("fES", w(81), 1.2, 0); flagArm("fES", w(83), 3); out("#fES", 27.1);
// S7 — 1967 vote
pop("#bdVote", w(92) - .2); pop("#pv1", w(94) - .1); pop("#stV1", w(98) - .1, { from: 2.2, d: .25 });
pop("#pv2", w(100) - .1); pop("#stV2", w(102) - .1, { from: 2.2, d: .25 });
["#bdVote", "#pv1", "#stV1", "#pv2", "#stV2"].forEach((s) => out(s, 33.6));
// S8 — 1969 border closed (blueprint scene)
sceneIn("#sc2", w(103) - .25); drift("#bpcam", w(103) - .25, w(116), "translate(-30,-40) scale(1.05)");
spop("#bpY", w(103) - .05);
tl.from("#bpL", { opacity: 0, x: -40, duration: .35 }, w(104)); tl.from("#bpR", { opacity: 0, x: 40, duration: .35 }, w(104) + .15);
A("#bpCar", w(104) + .1, 1.0, "translate(120,0)", "power2.out");
A("#bpGate", w(107) - .05, .35, "rotate(0,540,960)", "bounce.out");
spop("#bpBox", w(109)); slam("#stB", "#stBs", w(110));
spop("#bpYrs", w(114) - .1);
sceneOut("#sc2", w(116) - .3);
// S9 — tiny
pulse("#rgG", w(123) - .1, 2);
pop("#pillKm", w(126) - .1);
${crowdPts.map((_, i) => `pop("#ppB${i}", w(132) - .35 + ${i} * .05, { origin: "50% 100%" });`).join(" ")}
pop("#pillPop", w(133)); ${crowdPts.map((_, i) => `out("#ppB${i}", 44.4);`).join(" ")} out("#pillPop", 44.4); out("#pillKm", 44.4);
// S10 — runway / road
fade("#avCr", w(146) - .4, 1, .2); pop("#bdStop", w(149) - .2); fade("#avPl", w(149) - .2, 1, .2);
out("#avPl", 49.45); out("#avCr", 49.9); out("#bdStop", 49.5);
// S12 — 2016 split
pop("#p16", w(158) - .1); pop("#pLeave", w(162) - .1); pop("#bdEU", w(164) - .1);
pop("#pStay", w(169) - .15); pop("#p96", w(171) - .1); pulse("#rgG2", w(169), 2);
["#p16", "#pLeave", "#bdEU", "#pStay", "#p96"].forEach((s) => out(s, 57.0));
// S13 — July 2026 deal; checks removed
pop("#pJul", w(175) - .1); out("#pJul", 61.2); pop("#bdEU2", w(183) - .1); out("#bdEU2", 61.2);
pop("#bdPas2", 62.1); pop("#stChk", 62.25, { from: 2.2, d: .25 }); out("#stChk", w(188) + .1); pop("#stOk", w(188) + .2, { from: 2.2, d: .25 });
out("#bdPas2", 63.3); out("#stOk", 63.3);
// S14 — workers
[0, 1, 2].forEach((i) => { fade("#avW" + i, w(191) - .3 + i * .7, 1, .2); });
pop("#pW", w(193) - .1); out("#pW", 68.2); [0, 1, 2].forEach((i) => out("#avW" + i, 68.2));
// S15 — proudly British; gate wide open
flagIn("fGBf", w(206) - .1); flagWave("fGBf", w(206), D); flagBlinks("fGBf", w(206), D); mouth("fGBf", 2, 0); flagArm("fGBf", w(207), 3);
pop("#bdGate", w(211) - .1); pop("#stGate", w(215) - .1, { from: 2.2, d: .25 });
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
  <div class="scene" id="sc1">${trSvg}</div>
  <div class="scene" id="sc2">${bpSvg}</div>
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
const camT = [1.3, 7.6, 10.0, 14.7, w(72) - .3, w(116) - .3, 44.3, 49.5, 51.05, 57.3, 61.0, 68.4];
fs.writeFileSync(path.join(here, "camtimes.json"), JSON.stringify(camT));
console.log("ok dur", DUR, "caps", caps.length, "html KB", (html.length / 1024) | 0);
