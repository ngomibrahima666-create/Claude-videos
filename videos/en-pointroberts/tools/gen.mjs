// Why On Maps — "Is Point Roberts part of the USA?" — Three.js globe (GeoGlobeTales v2 look).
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
// Oregon Country (1846) ≈ today's WA + OR + ID (+ the BC mainland and islands south of 54°40′N)
const OCS = states.filter((f) => ["53", "41", "16"].includes(f.id)).flatMap((f) => polysOf(f.geometry));
const ne = JSON.parse(fs.readFileSync(path.join(here, "ne_admin1_50m.geojson"), "utf8"));
const clipLat = (ring, maxLat) => { // Sutherland-Hodgman against lat <= maxLat
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], ain = a[1] <= maxLat, bin = b[1] <= maxLat;
    if (ain) out.push(a);
    if (ain !== bin) { const t = (maxLat - a[1]) / (b[1] - a[1]); out.push([a[0] + t * (b[0] - a[0]), maxLat]); }
  }
  return out;
};
const BC = polysOf(ne.features.find((f) => f.properties.name === "British Columbia").geometry)
  .map((p) => p.map((r) => clipLat(r, 54.67))).filter((p) => p[0].length > 3);
const clipLon = (ring, maxLon) => clipLat(ring.map(([a, b]) => [b, a]), maxLon).map(([b, a]) => [a, b]); // lon <= maxLon
const CAN = (C("124").type === "Polygon" ? [C("124").coordinates] : C("124").coordinates)
  .filter((p) => p[0].some(([a, b]) => a < -105 && b < 60))
  .map((p) => [clipLon(clipLat(p[0], 60), -105).map(([a, b]) => [r1(a), r1(b)])]).filter((p) => p[0].length > 3);
const LOC = JSON.parse(fs.readFileSync(path.join(root, "assets/map/local.json"), "utf8"));
const SH = (r) => r.map(([a, b]) => [a, +(b - .0017).toFixed(5)]); // regions sit ~1 km above ground: shift south so they register at ~11° tilt
const PTR = [[SH(LOC.ptr)]], CANL = LOC.can.map((r) => [SH(r)]), USL = LOC.usl.map((r) => [SH(r)]);

const BLUE = "#2f5fc4", ORANGE = "#e8741f", GOLD = "#e0a526", HI = "#8fe0ff";
const regions = [
  { id: "usaW", color: BLUE, polys: USA, lines: stateLines, px: 2600, z: 1 },
  { id: "canW", color: GOLD, polys: CAN, px: 2400, z: 1.01 },
  { id: "oc", color: HI, polys: [...OCS, ...BC], px: 2000, z: 1.02 },
  { id: "ocN", color: GOLD, polys: BC, px: 2000, z: 1.03 },
  { id: "ocS", color: BLUE, polys: OCS, px: 2000, z: 1.03 },
  { id: "canL", color: GOLD, polys: CANL, px: 2400, maxppd: 6000, z: 1.04 },
  { id: "usL", color: BLUE, polys: USL, px: 2000, maxppd: 6000, z: 1.04 },
  { id: "pt", color: ORANGE, polys: PTR, px: 1400, maxppd: 20000, z: 1.05 },
];

// ---------------- animation keys (pure functions of t, evaluated in the engine)
const anim = {}; const last = {};
const kf = (key, t, v, d = .4, e = "io") => { const v0 = key.startsWith("ao:") ? 1 : 0; (anim[key] = anim[key] || [[0, v0]]); anim[key].push([+t.toFixed(3), last[key] ?? v0], [+(t + d).toFixed(3), v, e]); last[key] = v; }; // arc opacity (ao:) starts at 1
const on = (k, t, d) => kf(k, t, 1, d ?? .45);
const off = (k, t, d) => kf(k, t, 0, d ?? .35);
const blink = (k, t, n = 3, lo = .35) => { for (let i = 0; i < n; i++) { kf(k, t + i * .36, lo, .18); kf(k, t + i * .36 + .18, 1, .18); } };

// ---------------- camera keys [t, lon, lat, alt, heading, tilt]
const PTc = [-123.058, 48.986];
const CAM = [
  [0, -131, 44, 3.1, 0, 0], [1.3, -125, 47.5, 1.0, 0, 8], [2.6, -123.06, 48.975, .0085, 0, 11],
  [4.9, -123.057, 48.979, .0072, -3, 11], [6.9, -123.055, 48.981, .007, 2, 11],
  [8.0, -122.96, 49.0, .021, 0, 11], [9.6, -122.95, 49.005, .022, 2, 11],
  [10.7, -121.8, 48.0, .3, 0, 8], [12.4, -121.6, 47.8, .33, 0, 6],
  [13.7, -106, 45, 2.6, 0, 0], [18.6, -110, 46, 2.45, 0, 0],
  [20.0, -119.5, 47.2, .55, 0, 10], [22.9, -120, 47.8, .5, 0, 12],
  [24.9, -123.058, 48.975, .0105, 0, 11], [27.4, -123.058, 48.978, .0076, -3, 11], [29.6, -123.056, 48.979, .007, 3, 11],
  [32.8, -123.055, 48.98, .0064, 0, 11],
  [34.8, -122.98, 49.02, .03, 0, 11], [36.9, -122.98, 49.025, .032, 2, 11],
  [38.0, -123.058, 48.978, .0075, 0, 11], [41.4, -123.056, 48.98, .0068, -3, 11],
  [42.9, -122.93, 49.0, .02, 0, 11], [47.3, -122.92, 49.0, .019, 4, 11],
  [48.5, -122.9, 48.975, .0175, 0, 11], [50.8, -122.9, 48.975, .017, -3, 11],
  [55.6, -122.98, 49.0, .022, 0, 11], [57.4, -122.98, 49.005, .021, 2, 11],
  [58.6, -122.93, 49.02, .021, 0, 11], [61.2, -122.93, 49.02, .02, -3, 11],
  [66.2, -123.0, 48.99, .016, 0, 11], [67.4, -123.0, 48.99, .0155, 2, 11],
  [69.2, -121.8, 48.0, .3, 0, 8], [70.8, -121.7, 47.9, .32, 0, 7],
  [71.6, -123.04, 48.978, .009, 0, 11], [73.2, -123.04, 48.98, .0085, 2, 11],
  [74.4, -122.95, 49.01, .022, 0, 11], [DUR, -122.96, 49.0, .026, 0, 11],
];
const CAM2 = [[0, -122.775, 48.983, .009, 0, 11], [DUR, -122.775, 48.986, .0085, -2, 11]];

// ---------------- labels
const L = (id, text, lon, lat, h, o = {}) => ({ id, text, lon, lat, h, ...o });
const HAND = { font: "italic 700 {s}px PFI", color: "#ffe14a" };
const labels = [
  L("pt", "Point Roberts", -123.057, 48.9605, .0095),
  L("can", "Canada", -122.99, 49.105, .03),
  L("usa", "United States", -119.6, 46.6, .55),
  L("ptw", "Point Roberts", -121.2, 48.62, .26),
  L("y1846", "1846", -106, 31.5, 4.2),
  L("oc", "Oregon Country", -119.0, 45.0, .85),
  L("p49", "49th parallel", -118.4, 49.75, .75, { ...HAND, rot: 3 }),
  L("bl", "Blaine", -122.72, 48.972, .028),
  L("pt2", "Point Roberts", -123.057, 48.9605, .0095),
  L("bl2", "Blaine", -122.745, 48.983, .009),
  L("ptf", "Point Roberts", -123.057, 48.952, .02),
];
const SEG = [...Array(10)].map((_, k) => { const a = -114 - k * .93, b = -114 - (k + 1) * .93; return { id: "b49_" + k, from: [a, 49.0], to: [b, 49.0], width: .0016, lift: .02, color: "#ffffff" }; });
const R1 = [[-123.064, 48.995], [-123.052, 49.086]], R2 = [[-123.052, 49.086], [-122.757, 49.003]];
const arcs = [
  ...SEG,
  { id: "brd", from: [-123.24, 48.9963], to: [-122.62, 48.9963], width: .000022, lift: 0, color: "#ffffff" },
  { id: "brdR", from: [-123.24, 48.9963], to: [-122.62, 48.9963], width: .00003, lift: 0, color: "#e5322d" },
  { id: "r1a", from: R1[0], to: R1[1], width: .00004, lift: .25 }, { id: "r2a", from: R2[0], to: R2[1], width: .00004, lift: .2 },
  { id: "r1b", from: R1[0], to: R1[1], width: .00004, lift: .25 }, { id: "r2b", from: R2[0], to: R2[1], width: .00004, lift: .2 },
  { id: "bay", from: [-123.024, 48.99], to: [-122.762, 48.994], width: .00004, lift: .3, color: "#ffffff" },
  { id: "end", from: [-123.05, 48.99], to: [-121.2, 47.55], width: .0012, lift: .3, color: "#ffffff" },
];

// ================= SHOTS (keys)
// S0/S1 — dive to Point Roberts; dollar / flag / mail; votes; can't drive there without Canada
kf("clouds", 0, .7, .01); kf("clouds", 1.1, 0, .5);
on("r:pt", 1.5, .6); on("l:pt", 2.3);
kf("a:r1a", w(30) - .1, 1, .45, "lin"); kf("a:r2a", w(30) + .35, 1, .55, "lin");
on("r:canL", w(32) - .35); on("l:can", w(32) - .1);
off("l:pt", 9.7); kf("ao:r1a", 9.8, 0, .3); kf("ao:r2a", 9.8, 0, .3);
// S2 — part of the USA… or not?
on("r:usaW", w(37) - .3); on("r:canW", w(37) - .3); on("l:usa", w(37) - .1); on("l:ptw", w(35) - .1);
off("l:can", 10.0); off("l:usa", 12.9); off("l:ptw", 12.9);
off("r:usaW", 13.0); off("r:canW", 13.0); off("r:canL", 13.0);
// S3 — 1846, Britain vs U.S., Oregon Country
on("l:y1846", w(49) - .1); off("l:y1846", 18.7);
on("r:oc", w(57) - .2); on("l:oc", w(57));
// S4 — avoid a war, straight line along the 49th parallel
SEG.forEach((s, k) => kf("a:" + s.id, w(68) + k * .2, 1, .22, "lin"));
on("l:p49", w(72) - .1); off("l:oc", w(73) + .3);
on("r:ocN", w(73) + .1, .5); on("r:ocS", w(73) + .25, .5); off("r:oc", w(73) + .6, .3);
// S5 — the line cuts through the peninsula, the tip is American
kf("a:brd", w(76) - .1, 1, .9, "lin");
off("l:p49", 23.6); SEG.forEach((s) => kf("ao:" + s.id, 24.4, 0, .4)); off("r:ocN", 23.3, .3); off("r:ocS", 23.3, .3);
on("l:pt", w(83)); blink("r:pt", w(87), 3);
// S7 — Britain kept everything around it → Canada
on("r:canL", w(105) - .1, .5); off("l:pt", 33.6); on("l:can", w(113) - .1); off("l:can", 37.4); on("l:pt", 38.2);
// S10 — bus through Canada to Blaine
off("l:pt", 42.4);
kf("a:r1b", w(129), 1, .5, "lin"); kf("a:r2b", w(129) + .45, 1, .7, "lin");
kf("bu1", w(130), 1, 1.0, "io"); kf("bu2", w(134), 1, 1.4, "io");
on("r:usL", w(136) - .3); on("l:bl", w(136) - .1);
// S11 — right across the bay
kf("a:bay", w(151) - .1, 1, .7, "out");
kf("ao:bay", 55.0, 0, .2);
// S13 — cut off
on("l:can", 55.7); off("l:can", 58.3);
kf("a:brdR", w(170) - .15, 1, .35, "lin"); blink("r:pt", w(167), 3);
// S14 — drive through Canada, can't stop
kf("cu1", w(174) - .1, 1, .8, "io"); kf("cu2", w(176) - .1, 1, 1.1, "io");
// S16 — reopen
kf("ao:brdR", w(200) - .1, 0, .4);
// S17 — part of the USA
on("r:usaW", w(206) - .5); on("r:canW", w(206) - .5); on("l:usa", w(206) - .2); on("l:ptw", w(203));
kf("a:end", w(209) - .3, 1, .6, "out"); kf("ao:end", 71.2, 0, .2);
off("l:usa", 71.2); off("l:ptw", 71.2); off("r:usaW", 71.4); off("r:canW", 71.4); off("l:bl", 71.0);
// S18 — split: Point Roberts | Blaine
kf("split", 71.05, 1, .4); on("l:pt2", 71.2); on("l:bl2", 71.3); kf("split", 73.3, 0, .4); off("l:pt2", 73.5); off("l:bl2", 73.4); on("l:bl", 73.7);
// S19 — leave the country to get home
kf("hu2", w(214) - .2, 1, 1.2, "io"); kf("hu1", w(220) - .1, 1, .9, "io");
on("l:ptf", w(222) - .2);
Object.values(anim).forEach((k) => k.sort((a, b) => a[0] - b[0]));

const EP = { patches: [], regions, labels, arcs, cam: CAM, cam2: CAM2, anim, fov: 34, space: "#0a1828", splitC: .06,
  clouds: { lon: -124.5, lat: 47.0, dlon: 14, dlat: 10, r0: .1, r1: .8, size: .075, n: 18 } };
const META = JSON.parse(fs.readFileSync(path.join(root, "assets/map/meta.json"), "utf8"));
for (const k of ["world", "amer", "pnw", "prsea", "pr"]) EP.patches.push({ src: `assets/map/${k}.jpg`, ...META[k], feather: k === "pr" ? .03 : .05 });

// ================= DOM overlays
const pic = {
  dollar: `<circle cx="0" cy="0" r="44" fill="#3f9b52"/><text x="0" y="22" text-anchor="middle" font-family="IN" font-weight="700" font-size="64" fill="#fff">$</text>`,
  usflag: `<g transform="translate(-46,-30) scale(.46)"><rect width="200" height="128" fill="#fff"/>${[0, 2, 4, 6, 8, 10, 12].map((i) => `<rect y="${i * 128 / 13}" width="200" height="${128 / 13}" fill="#c8102e"/>`).join("")}<rect width="84" height="69" fill="#2d3e8f"/>${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<circle cx="${12 + c * 20 + (r % 2) * 8}" cy="${12 + r * 22}" r="5" fill="#fff"/>`).join("")).join("")}<rect width="200" height="128" fill="none" stroke="#2b2b2b" stroke-width="8"/></g>`,
  mail: `<rect x="-40" y="-28" width="80" height="56" rx="6" fill="#fbf6ea" stroke="#2b2b2b" stroke-width="5"/><path d="M-40 -26 L0 6 L40 -26" fill="none" stroke="#2b2b2b" stroke-width="5"/><path d="M-40 -28 h80" stroke="#c8102e" stroke-width="0"/><rect x="-40" y="20" width="80" height="8" fill="#2d3e8f"/><rect x="-40" y="12" width="80" height="8" fill="#c8102e"/>`,
  ballot: `<rect x="-42" y="-6" width="84" height="50" rx="5" fill="#f4f4f4" stroke="#2b2b2b" stroke-width="5"/><rect x="-24" y="-8" width="48" height="7" fill="#2b2b2b"/><rect x="-18" y="-48" width="36" height="44" rx="3" fill="#fff" stroke="#2b2b2b" stroke-width="4"/><path d="M-8 -28 L-2 -20 L10 -36" fill="none" stroke="#2b7de1" stroke-width="5" stroke-linecap="round"/><rect x="-42" y="20" width="84" height="8" fill="#2b7de1"/>`,
  car: `<path d="M-48 8 L-40 -14 Q-36 -24 -24 -24 L22 -24 Q34 -24 40 -12 L48 8 Z" fill="#e5322d" stroke="#2b2b2b" stroke-width="5" stroke-linejoin="round"/><rect x="-52" y="4" width="104" height="22" rx="8" fill="#e5322d" stroke="#2b2b2b" stroke-width="5"/><path d="M-30 -18 L-26 -2 L-4 -2 L-4 -18 Z M4 -18 L4 -2 L30 -2 L24 -18 Z" fill="#9fd3f5" stroke="#2b2b2b" stroke-width="3"/><circle cx="-28" cy="28" r="11" fill="#2b2b2b"/><circle cx="28" cy="28" r="11" fill="#2b2b2b"/>`,
  bus: `<rect x="-50" y="-30" width="100" height="56" rx="10" fill="#f6c21c" stroke="#2b2b2b" stroke-width="5"/><rect x="-42" y="-22" width="22" height="20" rx="3" fill="#9fd3f5" stroke="#2b2b2b" stroke-width="3"/><rect x="-14" y="-22" width="22" height="20" rx="3" fill="#9fd3f5" stroke="#2b2b2b" stroke-width="3"/><rect x="14" y="-22" width="28" height="20" rx="3" fill="#9fd3f5" stroke="#2b2b2b" stroke-width="3"/><rect x="-50" y="6" width="100" height="6" fill="#2b2b2b"/><circle cx="-28" cy="28" r="10" fill="#2b2b2b"/><circle cx="28" cy="28" r="10" fill="#2b2b2b"/>`,
  school: `<path d="M-46 -4 L0 -34 L46 -4 Z" fill="#c0392b" stroke="#2b2b2b" stroke-width="5" stroke-linejoin="round"/><rect x="-40" y="-4" width="80" height="44" fill="#f4e3c3" stroke="#2b2b2b" stroke-width="5"/><rect x="-10" y="14" width="20" height="26" fill="#7a5530" stroke="#2b2b2b" stroke-width="3"/><rect x="-32" y="6" width="14" height="12" fill="#9fd3f5" stroke="#2b2b2b" stroke-width="3"/><rect x="18" y="6" width="14" height="12" fill="#9fd3f5" stroke="#2b2b2b" stroke-width="3"/><path d="M0 -34 V-52" stroke="#2b2b2b" stroke-width="4"/><path d="M0 -52 L18 -46 L0 -40 Z" fill="#2d3e8f"/>`,
  stop: `<path d="M-17 -42 L17 -42 L42 -17 L42 17 L17 42 L-17 42 L-42 17 L-42 -17 Z" fill="#d8322f" stroke="#fff" stroke-width="5"/><text x="0" y="12" text-anchor="middle" font-family="IN" font-weight="700" font-size="30" fill="#fff">STOP</text>`,
  swords: `<g stroke="#2b2b2b" stroke-width="4"><g transform="rotate(40)"><rect x="-5" y="-50" width="10" height="70" rx="3" fill="#dfe6ee"/><rect x="-18" y="18" width="36" height="9" rx="4" fill="#e9c46a"/><rect x="-5" y="27" width="10" height="20" fill="#7a5530"/></g><g transform="rotate(-40)"><rect x="-5" y="-50" width="10" height="70" rx="3" fill="#dfe6ee"/><rect x="-18" y="18" width="36" height="9" rx="4" fill="#e9c46a"/><rect x="-5" y="27" width="10" height="20" fill="#7a5530"/></g></g>`,
  passport: `<rect x="-30" y="-42" width="60" height="84" rx="7" fill="#1f3c88"/><circle cx="0" cy="-6" r="16" fill="none" stroke="#e9c46a" stroke-width="4"/><path d="M-16 -6 H16 M0 -22 Q-9 -6 0 10 Q9 -6 0 -22" fill="none" stroke="#e9c46a" stroke-width="3"/><rect x="-14" y="22" width="28" height="5" fill="#e9c46a"/>`,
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
const avatar = (id, p, col) => `<div class="av" id="${id}">${svgWrap(`<circle r="54" fill="${col}" stroke="#fff" stroke-width="7"/><g transform="scale(.85)">${p}</g>`, 1, "-60 -60 120 120", 110)}</div>`;

const crowdPts = [[-70, -20], [-35, -40], [0, -20], [35, -42], [70, -18], [-52, 22], [-17, 4], [18, 24], [52, 2]];
const overlays = [
  anc("A_pt", ...PTc, [
    badge("bdDol", pic.dollar, -200, -330), badge("bdFlg", pic.usflag, 0, -400), badge("bdMail", pic.mail, 200, -330),
    ...[[-90, 0], [0, -20], [90, 0]].map(([x, y], i) => peep("ppA" + i, x, y, 1.3)),
    badge("bdVote", pic.ballot, 0, -360), stamp("stVote", true, 70, -300, 100),
    badge("bdCar", pic.car, 0, -330), stamp("stCar", false, 70, -270, 100),
    ...crowdPts.map(([x, y], i) => peep("ppB" + i, x * 1.9, y * 1.6 + 20, 2.0)), pill("pillPop", "1,191", -70, -250),
    badge("bdSch", pic.school, 0, -330), pill("pillSch", "Grades K–3", -120, -215, "#2b2b2b"),
    ring("rgPT", 70), ring("rgPT2", 70),
  ].join("")),
  anc("A_ptw", -123.06, 48.99, [ring("rgW", 46), ...[[-130, -150, 110], [0, -230, 150], [140, -160, 120]].map(([x, y, s], i) => qm("q" + i, x, y, s)), ring("rgW2", 46)].join("")),
  anc("A_usflag", -123.052, 48.978, charSvg(flagChar("fUS", "usa"), .6)),
  anc("A_duo", -123.058, 48.984, [-120, 120].map((x, i) => `<div style="position:absolute;left:${x}px;top:0px">${charSvg(chibi("dp" + i, { coat: i ? "#2f5fb3" : "#b5322a", hat: "tophat", trim: "#f1d27a", hidden: true, pants: "#ece6d6", collar: true }), .5)}</div>`).join("")),
  anc("A_gbg", -104, 57.5, charSvg(flagChar("fGB", "gbr"), .9)),
  anc("A_usg", -88, 39.5, charSvg(flagChar("fUS2", "usa"), .9)),
  anc("A_war", -119.5, 51.5, badge("bdWar", pic.swords, 0, -40, 150) + stamp("stWar", false, 70, 20, 110)),
  anc("A_gbl", -123.07, 49.045, charSvg(flagChar("fGB2", "gbr"), .55)),
  anc("A_cal", -123.07, 49.045, charSvg(flagChar("fCA", "can"), .55)),
  anc("A_bu1", -123.06, 48.99, avatar("avB1", pic.bus, ORANGE), { arc: "r1b", arcu: "bu1" }),
  anc("A_bu2", -123.05, 49.08, avatar("avB2", pic.bus, ORANGE), { arc: "r2b", arcu: "bu2" }),
  anc("A_cu1", -123.06, 48.99, avatar("avC1", pic.car, ORANGE), { arc: "r1b", arcu: "cu1" }),
  anc("A_cu2", -123.05, 49.08, avatar("avC2", pic.car, ORANGE), { arc: "r2b", arcu: "cu2" }),
  anc("A_hm2", -122.76, 49.0, avatar("avH2", pic.car, ORANGE), { arc: "r2b", arcu: "hu2r" }),
  anc("A_hm1", -123.05, 49.08, avatar("avH1", pic.car, ORANGE), { arc: "r1b", arcu: "hu1r" }),
  anc("A_x1", -123.064, 49.0035, badge("bdX1", pic.passport, 0, -95, 110) + stamp("stCut", false, 50, -60, 90) + stamp("stOk", true, 50, -60, 90)),
  anc("A_x2", -122.757, 49.004, badge("bdX2", pic.passport, -150, -60, 110)),
  anc("A_mid", -122.93, 49.065, pill("pillMi", "25 miles", -90, -30, "#2b2b2b") + pill("pill4", "4× a day", -95, -30)),
  anc("A_bay", -122.89, 48.99, pill("pillBay", "12 miles", -90, -80, "#2b2b2b")),
  anc("A_stop", -123.05, 49.055, badge("bdStop", pic.stop, 0, -90, 130) + stamp("stStop", false, 55, -40, 95)),
  anc("A_yrs", -123.0, 49.035, pill("y20", "2020", -175, -80, "#2b2b2b") + `<div class="pill" id="yArr" style="left:-28px;top:-80px;background:none;border:none;box-shadow:none">→</div>` + pill("y21", "2021", 40, -80, "#2b2b2b")),
  anc("A_s1", -123.058, 48.986, badge("bdF1", pic.usflag, 0, -360, 130) + badge("bdP1", pic.passport, 0, -210, 130)),
  anc("A_s2", -122.756, 48.99, badge("bdF2", pic.usflag, 0, -360, 130) + badge("bdP2", pic.passport, 0, -210, 130), { view: "2" }),
].join("\n");

const flatFlag = (kind, x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">${flagChar("ff" + kind + x, kind).replace('opacity="0"', 'opacity="1"').replace(/<rect x="-7" y="-330"[^>]*\/><circle[^>]*\/>/, "").replace(/<g id="ff\w+-ey"[\s\S]*?<\/g>\s*<g transform[\s\S]*?<\/g>\s*<g id="ff\w+-aR"[\s\S]*?<\/g>/, "")}</g>`;
// ---------------- scene 1: blueprint — 2020, border closed
const bpSvg = `<svg width="1080" height="1920" viewBox="0 0 1080 1920"><defs>
 <radialGradient id="bpg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#2a74c9"/><stop offset="1" stop-color="#0f3c7c"/></radialGradient>
 <pattern id="grid" width="54" height="54" patternUnits="userSpaceOnUse"><path d="M54 0 H0 V54" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2"/></pattern></defs>
<g id="bpcam" transform="translate(0,0) scale(1)">
 <rect x="-60" y="-60" width="1200" height="2040" fill="url(#bpg)"/><rect x="-60" y="-60" width="1200" height="2040" fill="url(#grid)"/>
 <text id="bpY" x="540" y="300" text-anchor="middle" font-family="IN" font-weight="700" font-size="190" fill="#ffd23a" opacity="0">2020</text>
 <g id="bpL">${flatFlag("can", 90, 770, 1.05)}<text x="195" y="660" text-anchor="middle" font-family="IN" font-weight="700" font-size="46" fill="#fff">CANADA</text></g>
 <g id="bpR">${flatFlag("usa", 770, 770, 1.05)}<text x="875" y="660" text-anchor="middle" font-family="IN" font-weight="700" font-size="36" fill="#fff">POINT ROBERTS</text></g>
 <rect x="-60" y="1070" width="1200" height="120" fill="#ffffff" fill-opacity=".1"/><path d="M-60 1130 H1140" stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-dasharray="40 30"/>
 <path d="M540 900 V1250" stroke="#fff" stroke-width="5" stroke-dasharray="16 12" opacity=".6"/>
 <rect x="510" y="930" width="60" height="200" rx="8" fill="#f08a24" stroke="#fff" stroke-width="5"/>
 <g id="bpGate" transform="rotate(-80,540,960)"><rect x="540" y="944" width="330" height="32" rx="12" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>${[0, 1, 2, 3].map((i) => `<rect x="${580 + i * 75}" y="944" width="36" height="32" fill="#e5322d"/>`).join("")}</g>
 <circle cx="540" cy="960" r="20" fill="#2b2b2b"/>
 <g id="bpCar" transform="translate(0,0)"><g transform="translate(250,1110) scale(1.6)">${pic.car}</g></g>
 <g id="bpBox" opacity="0"><rect x="330" y="1200" width="420" height="100" rx="10" fill="#f08a24" stroke="#fff" stroke-width="5"/><text x="540" y="1270" text-anchor="middle" font-family="IN" font-weight="700" font-size="60" fill="#fff">CLOSED</text></g>
 <g id="stB" opacity="0" transform="translate(800,1240)"><g id="stBs" transform="translate(0,0) scale(1)"><circle r="56" fill="#e5322d" stroke="#fff" stroke-width="8"/><path d="M-21 -21 L21 21 M21 -21 L-21 21" stroke="#fff" stroke-width="12" stroke-linecap="round"/></g></g>
</g></svg>`;

// ---------------- scene 2: tourists vanished (diagonal split before / after)
const shop = (x, open) => `<g transform="translate(${x},0)"><rect x="-190" y="720" width="380" height="330" fill="#f4efe4" stroke="${OL}" stroke-width="7"/>
 <path d="M-210 720 L-190 640 L190 640 L210 720 Z" fill="#fff" stroke="${OL}" stroke-width="6"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${-190 + i * 76} 640 L${-152 + i * 76} 640 L${-150 + i * 84} 720 L${-210 + i * 84} 720 Z" fill="#e5322d"/>`).join("")}
 <rect x="-160" y="770" width="170" height="150" fill="${open ? "#ffe9a8" : "#7f8a99"}" stroke="${OL}" stroke-width="6"/><rect x="50" y="790" width="110" height="260" fill="${open ? "#c9894a" : "#5b6573"}" stroke="${OL}" stroke-width="6"/>
 <rect x="-150" y="580" width="300" height="56" rx="8" fill="${open ? "#2fb34a" : "#5b6573"}" stroke="${OL}" stroke-width="5"/><text x="0" y="622" text-anchor="middle" font-family="IN" font-weight="700" font-size="38" fill="#fff">${open ? "OPEN" : "CLOSED"}</text></g>`;
const tourist = (id, x, s, coat) => `<g id="${id}w" transform="translate(${x},1290) scale(${s})">${chibi(id, { coat, hair: "brown", propL: "phone", trim: "#f1d27a", hat: "straw" })}</g>`;
const keeper = (id, x) => `<g id="${id}w" transform="translate(${x},1290) scale(.82)">${chibi(id, { coat: "#2a7d6f", hair: "black", trim: "#f1d27a", collar: true })}</g>`;
const shopSvg = `<svg width="1080" height="1920" viewBox="0 0 1080 1920"><defs><clipPath id="cL"><path d="M-100 -100 H640 L440 2020 H-100 Z"/></clipPath><clipPath id="cR"><path d="M640 -100 H1200 V2020 H440 Z"/></clipPath></defs>
<g id="vcam" transform="translate(0,0) scale(1)">
 <g clip-path="url(#cL)"><rect x="-100" y="-100" width="1300" height="2200" fill="#f3d9b8"/><rect x="-100" y="1290" width="1300" height="800" fill="#c99a6b"/>
  <text x="270" y="500" text-anchor="middle" font-family="EBG" font-weight="700" font-size="96" fill="#5a3b1c">2019</text>${shop(270, true)}
  ${tourist("tA", 120, .7, "#e76f51")}${tourist("tB", 270, .7, "#2a9d8f")}${tourist("tC", 410, .7, "#8e6cc4")}
  <g id="okS" opacity="0" transform="translate(420,700)"><g id="okSs" transform="translate(0,0) scale(1)"><circle r="62" fill="#2fb34a" stroke="#fff" stroke-width="9"/><path d="M-28 2 L-7 23 L30 -18" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/></g></g></g>
 <g clip-path="url(#cR)"><rect x="-100" y="-100" width="1300" height="2200" fill="#cfe3f5"/><rect x="-100" y="1290" width="1300" height="800" fill="#8fa9c4"/>
  <text x="820" y="500" text-anchor="middle" font-family="EBG" font-weight="700" font-size="96" fill="#1d3557">2020</text>${shop(820, false)}
  ${keeper("kp", 840)}
  <g id="noS" opacity="0" transform="translate(960,700)"><g id="noSs" transform="translate(0,0) scale(1)"><circle r="62" fill="#e5322d" stroke="#fff" stroke-width="9"/><path d="M-24 -24 L24 24 M24 -24 L-24 24" stroke="#fff" stroke-width="15" stroke-linecap="round"/></g></g></g>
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
.av { left: -55px; top: -110px; opacity: 0; filter: drop-shadow(0 8px 14px rgba(0,0,0,.5)); }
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
// S1 — dollar / flag / mail
pop("#bdDol", w(10) - .25); pop("#bdFlg", w(14) - .2); pop("#bdMail", w(18) - .2);
out("#bdDol", w(19) - .15); out("#bdFlg", w(19) - .1); out("#bdMail", w(19) - .05);
[0, 1, 2].forEach((i) => pop("#ppA" + i, w(20) - .1 + i * .1, { origin: "50% 100%" }));
pop("#bdVote", w(21)); pop("#stVote", w(24), { from: 2.2, d: .25 });
[0, 1, 2].forEach((i) => out("#ppA" + i, w(25) - .15)); out("#bdVote", w(25) - .15); out("#stVote", w(25) - .15);
pop("#bdCar", w(27) - .1); pop("#stCar", w(28) + .1, { from: 2.2, d: .25 }); shake(w(28) + .3);
out("#bdCar", w(30) - .1); out("#stCar", w(30) - .1);
// S2 — question marks + ring
pulse("#rgW", w(37), 3);
[0, 1, 2].forEach((i) => pop("#q" + i, w(41) - .2 + i * .12, { origin: "50% 80%" }));
[0, 1, 2].forEach((i) => tl.to("#q" + i, { rotation: i % 2 ? 10 : -10, duration: .3, repeat: 1, yoyo: true, ease: "sine.inOut" }, w(41) + .3 + i * .1));
[0, 1, 2].forEach((i) => out("#q" + i, 12.9));
// S3 — Britain vs U.S.
flagIn("fGB", w(50) - .15); flagIn("fUS2", w(53) - .15); flagWave("fGB", w(50), 19.0); flagWave("fUS2", w(53), 19.0); flagBlinks("fGB", w(50), 19.0); flagBlinks("fUS2", w(53), 19.0);
mouth("fGB", 0, 0); mouth("fUS2", 0, 0); talk("fGB", w(55) - .2, .7, 2); talk("fUS2", w(55) + .3, .6, 2); flagArm("fGB", w(55), 3); flagArm("fUS2", w(57), 2);
out("#fGB", 19.2); out("#fUS2", 19.2);
// S4 — avoid a war
pop("#bdWar", w(60) - .1); pop("#stWar", w(62), { from: 2.2, d: .25 }); shake(w(62) + .2); out("#bdWar", w(68) - .2); out("#stWar", w(68) - .2);
// S5 — tip became American
flagIn("fUS", w(93)); flagWave("fUS", w(93), 30.1); flagBlinks("fUS", w(93), 30.1); mouth("fUS", 2, 0); out("#fUS", 30.1);
pulse("#rgPT", w(87) - .1, 2);
// S6 — Wait, that was the deal? Well, sort of.
[0, 1].forEach((k) => { chIn("dp" + k, w(95) - .25 + k * .12); blinks("dp" + k, w(95), 33.2, k * .6); breathe("dp" + k, w(95) + .3, 33.2, 3, 1 + k * .1); });
mouth("dp0", 3, w(95)); mouth("dp1", 3, w(95) + .05); look("dp0", w(95) + .1, -12); look("dp1", w(95) + .1, 12); up("dp0", w(95), .15, -14, 0, "power2.out"); up("dp0", w(95) + .15, .3, 0, 0, "bounce.out"); up("dp1", w(95) + .05, .15, -14, 0, "power2.out"); up("dp1", w(95) + .2, .3, 0, 0, "bounce.out");
talk("dp1", w(96), .8, 3);
[0, 1].forEach((k) => { mouth("dp" + k, 2, w(100)); rot("dp" + k, "aL", 120, w(100), .25, "back.out(2)"); rot("dp" + k, "aR", -120, w(100), .25, "back.out(2)"); look("dp" + k, w(100), k ? -8 : 8); rot("dp" + k, "aL", 0, w(102) + .3, .3); rot("dp" + k, "aR", 0, w(102) + .3, .3); });
talk("dp0", w(100), .6, 2);
[0, 1].forEach((k) => out("#dp" + k, 33.3));
// S7 — British flag → Canada flag
flagIn("fGB2", w(103) - .1); flagWave("fGB2", w(103), w(113)); flagBlinks("fGB2", w(103), w(113)); mouth("fGB2", 0, 0); talk("fGB2", w(104), .5); out("#fGB2", w(113) - .1, .2);
flagIn("fCA", w(113)); flagWave("fCA", w(113), 37.3); flagBlinks("fCA", w(113), 37.3); mouth("fCA", 2, 0); flagArm("fCA", w(113) + .3, 2); out("#fCA", 37.3);
// S8 — about a thousand people
${crowdPts.map((_, i) => `pop("#ppB${i}", w(117) - .35 + ${i} * .05, { origin: "50% 100%" });`).join(" ")}
pop("#pillPop", w(117) + .1); ${crowdPts.map((_, i) => `out("#ppB${i}", 39.6);`).join(" ")} out("#pillPop", 39.6);
// S9 — school stops after third grade
pop("#bdSch", w(122) - .1); pop("#pillSch", w(125)); out("#bdSch", 41.8); out("#pillSch", 41.8);
// S10 — bus to Blaine, 4 crossings
fade("#avB1", w(130) - .2, 1, .2); hide("#avB1", w(134)); show("#avB2", w(134)); out("#avB2", 47.4);
pop("#pillMi", w(132)); out("#pillMi", w(141) - .25);
pop("#bdX1", w(133)); pop("#bdX2", w(137));
pop("#pill4", w(141) - .1); out("#pill4", 47.4); out("#bdX1", 47.4); out("#bdX2", 47.4);
// S11 — right across the bay
pop("#pillBay", w(152)); out("#pillBay", 50.9);
// S12 — blueprint: 2020 border closed
sceneIn("#sc1", w(155) - .2); drift("#bpcam", w(155) - .2, w(166), "translate(-30,-40) scale(1.05)");
tl.fromTo("#bpY", { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .4, ease: "back.out(2)", transformOrigin: "50% 50%" }, w(161) - .1);
tl.from("#bpL", { opacity: 0, x: -40, duration: .35 }, w(155) + .3); tl.from("#bpR", { opacity: 0, x: 40, duration: .35 }, w(155) + .45);
A("#bpCar", w(155) + .3, 1.2, "translate(120,0)", "power2.out");
A("#bpGate", w(163) - .05, .35, "rotate(0,540,960)", "bounce.out");
pop("#bpBox", w(163) + .25); show("#stB", w(165) - .1); A("#stBs", w(165) - .1, .01, "translate(0,0) scale(2.2)", "none"); A("#stBs", w(165) - .05, .25, "translate(0,0) scale(1)", "power3.in"); shake(w(165) + .2);
sceneOut("#sc1", w(166) - .15);
// S13 — cut off
pop("#bdX1", w(170) - .3); pop("#stCut", w(170) + .05, { from: 2.2, d: .25 }); shake(w(170) + .3); pulse("#rgPT2", w(167), 2);
out("#bdX1", 57.5); out("#stCut", 57.5);
// S14 — drive, can't stop
fade("#avC1", w(174) - .2, 1, .2); hide("#avC1", w(176) - .1); show("#avC2", w(176) - .1); out("#avC2", 61.3);
pop("#bdStop", w(180) - .1); pop("#stStop", w(182), { from: 2.2, d: .25 }); out("#bdStop", 61.3); out("#stStop", 61.3);
// S15 — tourists vanished (diagonal scene)
sceneIn("#sc2", w(183) - .3); drift("#vcam", w(183) - .3, w(192) + .5, "translate(-20,-30) scale(1.04)");
["tA", "tB", "tC"].forEach((c, i) => { blinks(c, w(183) - .3, 65.3, i * .4); mouth(c, 0, 0); cheer(c, w(183) + .1 + i * .1, 1.0); });
blinks("kp", w(183) - .3, 65.3, .2); mouth("kp", 2, w(183)); rot("kp", "aL", 20, w(188), .3); look("kp", w(188), -10); shakeHead("kp", w(188) + .3, 2);
show("#okS", w(184)); A("#okSs", w(184), .01, "translate(0,0) scale(2)", "none"); A("#okSs", w(184) + .05, .25, "translate(0,0) scale(1)", "power3.in");
show("#noS", w(188)); A("#noSs", w(188), .01, "translate(0,0) scale(2)", "none"); A("#noSs", w(188) + .05, .25, "translate(0,0) scale(1)", "power3.in"); shake(w(188) + .3);
sceneOut("#sc2", w(192) + .45);
// S16 — reopen
pop("#y20", w(195) - .1); pop("#yArr", w(198) - .2); pop("#y21", w(198)); pop("#bdX1", w(200) - .3); pop("#stOk", w(200) + .05, { from: 2.2, d: .25 });
out("#y20", 68.4); out("#yArr", 68.4); out("#y21", 68.4); out("#bdX1", 68.4); out("#stOk", 68.4);
// S17 — part of the USA
pulse("#rgW2", w(203), 3);
// S18 — same flag, same passport (split)
pop("#bdF1", w(211) - .15); pop("#bdF2", w(211) - .05); pop("#bdP1", w(213) - .15); pop("#bdP2", w(213) - .05);
out("#bdF1", 73.2); out("#bdF2", 73.2); out("#bdP1", 73.2); out("#bdP2", 73.2);
// S19 — drive home through Canada
fade("#avH2", w(214) - .25, 1, .2); hide("#avH2", w(220) - .1); show("#avH1", w(220) - .1); out("#avH1", ${(DUR - .35).toFixed(2)});
`;

// reverse-direction anchors for the drive home: progress 1 → 0
kf("hu2r", 0, 1, .01); kf("hu1r", 0, 1, .01);
kf("hu2r", w(214) - .2, 0, 1.6, "io"); kf("hu1r", w(220) - .1, 0, 1.1, "io");
delete anim["hu2"]; delete anim["hu1"];
Object.values(anim).forEach((k) => k.sort((a, b) => a[0] - b[0]));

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
  <div class="scene" id="sc2">${shopSvg}</div>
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
const camT = [1.3, 7.0, w(33), w(43), w(59) - .4, w(74), 33.3, 37.3, w(127) - .2, 47.7, w(166) - .1, 57.6, w(193) - .2, w(201), 70.8, w(214) - .3];
fs.writeFileSync(path.join(here, "camtimes.json"), JSON.stringify(camT));
console.log("ok dur", DUR, "caps", caps.length, "html KB", (html.length / 1024) | 0);
