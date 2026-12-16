// Why On Maps — "The Northwest Angle: why is this piece of the USA stuck in Canada?" — Three.js globe (GeoGlobeTales v2 look).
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
// rectangle clip (Sutherland-Hodgman, lon/lat plane) for polygons too big for one high-res texture
const clipRing = (ring, [w0, e0, s0, n0]) => {
  let pts = ring.slice(0, -1);
  const E = [
    [(p) => p[0] >= w0, (a, b) => [w0, a[1] + (w0 - a[0]) / (b[0] - a[0]) * (b[1] - a[1])]],
    [(p) => p[0] <= e0, (a, b) => [e0, a[1] + (e0 - a[0]) / (b[0] - a[0]) * (b[1] - a[1])]],
    [(p) => p[1] >= s0, (a, b) => [a[0] + (s0 - a[1]) / (b[1] - a[1]) * (b[0] - a[0]), s0]],
    [(p) => p[1] <= n0, (a, b) => [a[0] + (n0 - a[1]) / (b[1] - a[1]) * (b[0] - a[0]), n0]],
  ];
  for (const [inside, cut] of E) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i], prev = pts[(i - 1 + pts.length) % pts.length];
      if (inside(cur)) { if (!inside(prev)) out.push(cut(prev, cur)); out.push(cur); } else if (inside(prev)) out.push(cut(prev, cur));
    }
    pts = out; if (pts.length < 3) return null;
  }
  return [...pts, pts[0]].map(([a, b]) => [r1(a), r1(b)]);
};
const clipPolys = (geom, box) => {
  const P = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  return P.map((p) => { const o = clipRing(p[0], box); return o ? [o, ...p.slice(1).map((r) => clipRing(r, box)).filter(Boolean)] : null; }).filter(Boolean);
};
const conus = bboxIn(-126, -65, 24, 50);
const CONUS = states.filter((f) => !["02", "15", "72", "60", "66", "69", "78"].includes(f.id));
const USA = CONUS.flatMap((f) => polysOf(f.geometry, conus));
const stateMesh = mesh(us, us.objects.states, (a, b) => a !== b).coordinates;
const stateLines = stateMesh.filter((l) => l.every(([a, b]) => a > -126 && a < -65 && b > 24 && b < 50)).map((l) => l.map(([a, b]) => [r1(a), r1(b)]));
const ST = (id) => polysOf(states.find((f) => f.id === id).geometry, conus);
const MID = [-114, -78, 32, 60];
const LOC = [-101, -89, 46, 52.5];
const US_LOC = CONUS.flatMap((f) => clipPolys(f.geometry, LOC));
const CAN_LOC = clipPolys(C("124"), LOC);
const US_MID = CONUS.flatMap((f) => clipPolys(f.geometry, MID));
const midLines = stateMesh.filter((l) => l.some(([a, b]) => a > MID[0] && a < MID[1] && b > MID[2] && b < MID[3])).map((l) => l.map(([a, b]) => [r1(a), r1(b)]));
const US13 = ["23", "33", "50", "25", "44", "09", "36", "34", "42", "10", "24", "51", "54", "37", "45", "13", "21", "47", "39", "18", "17", "26", "55", "01", "28"].flatMap((id) => ST(id));
const CAN_BIG = clipPolys(C("124"), [-141, -52, 41.5, 62]);
const CAN_MID = clipPolys(C("124"), MID);
const GBR = polysOf(C("826"), bboxIn(-9, 2.5, 49.5, 61));
// the Northwest Angle (mainland), traced on the Sentinel-2 patch
const ANG = [[[[-95.153, 49.384], [-95.12, 49.372], [-95.08, 49.365], [-95.04, 49.37], [-95.0, 49.37], [-94.975, 49.36], [-94.965, 49.33], [-94.97, 49.29], [-94.98, 49.25], [-94.975, 49.215], [-95.0, 49.205], [-95.04, 49.195], [-95.08, 49.183], [-95.115, 49.17], [-95.135, 49.172], [-95.153, 49.19], [-95.153, 49.384]]]];
// upper Mississippi (Lake Itasca -> Dubuque) as a thin buffered polygon
const MISS = [[-95.21, 47.24], [-95.0, 47.45], [-94.85, 47.47], [-94.4, 47.42], [-93.9, 47.25], [-93.53, 47.23], [-93.7, 46.53], [-94.2, 46.36], [-94.36, 45.98], [-94.16, 45.56], [-93.57, 45.3], [-93.26, 44.98], [-93.09, 44.94], [-92.85, 44.74], [-92.53, 44.56], [-92.03, 44.38], [-91.64, 44.05], [-91.25, 43.8], [-91.2, 43.0], [-90.66, 42.5]];
const buffer = (line, hw) => {
  const L = [], R = [];
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], k = Math.cos(p[1] * Math.PI / 180);
    let dx = (b[0] - a[0]) * k, dy = b[1] - a[1]; const n = Math.hypot(dx, dy); dx /= n; dy /= n;
    L.push([r1(p[0] - dy * hw / k), r1(p[1] + dx * hw)]); R.push([r1(p[0] + dy * hw / k), r1(p[1] - dx * hw)]);
  });
  const ring = [...L, ...R.reverse()]; ring.push(ring[0]); return [[ring]];
};

const BLUE = "#2f5fc4", ORANGE = "#e8741f", GOLD = "#e0a526", CYAN = "#8fe0ff", LBLUE = "#5d8dff";
const regions = [
  { id: "usa", color: BLUE, polys: USA, lines: stateLines, px: 2600, z: 1 },
  { id: "can", color: GOLD, polys: CAN_BIG, px: 2600, z: 1 },
  { id: "us13", color: BLUE, polys: US13, px: 2000, z: 2 },
  { id: "gbr", color: GOLD, polys: GBR, px: 1400, z: 2 },
  { id: "me", color: CYAN, polys: ST("23"), px: 1000, z: 3, alpha: .95 },
  { id: "wa", color: CYAN, polys: ST("53"), px: 1000, z: 3, alpha: .95 },
  { id: "mn", color: LBLUE, polys: ST("27"), px: 1400, z: 3 },
  { id: "usm", color: BLUE, polys: US_MID, lines: midLines, px: 2200, z: 4 },
  { id: "canm", color: GOLD, polys: CAN_MID, px: 2200, z: 4 },
  { id: "usl", color: BLUE, polys: US_LOC, px: 2600, z: 4 },
  { id: "canl", color: GOLD, polys: CAN_LOC, px: 2600, z: 4 },
  { id: "miss", color: CYAN, polys: buffer(MISS, .055), px: 1800, z: 6, shadow: .6 },
  { id: "ang", color: ORANGE, polys: ANG, px: 1400, maxppd: 1500, z: 8 },
  { id: "ang_g", color: GOLD, polys: ANG, px: 1400, maxppd: 1500, z: 9 },
];

// ---------------- animation keys (pure functions of t, evaluated in the engine)
const anim = {}; const last = {};
const kf = (key, t, v, d = .4, e = "io") => { (anim[key] = anim[key] || [[0, 0]]); anim[key].push([+t.toFixed(3), last[key] ?? 0], [+(t + d).toFixed(3), v, e]); last[key] = v; };
const on = (k, t, d) => kf(k, t, 1, d ?? .45);
const off = (k, t, d) => kf(k, t, 0, d ?? .35);
const blink = (k, t, n = 3, lo = .35) => { for (let i = 0; i < n; i++) { kf(k, t + i * .36, lo, .18); kf(k, t + i * .36 + .18, 1, .18); } };

// ---------------- camera keys [t, lon, lat, alt, heading, tilt]
const ANGc = [-95.06, 49.28];
const CAM = [
  [0, -100, 30, 4.2, 0, 0], [1.3, -97.5, 36, 3.0, 0, 2], [2.6, -96.5, 39.5, 2.45, 0, 4], [4.9, -96, 40.5, 2.35, 0, 5],
  [6.3, -95.15, 48.6, .14, 0, 18], [7.3, -95.07, 49.24, .026, 0, 26], [10.9, -95.06, 49.245, .023, -4, 28],
  [12.6, -95.6, 47.6, .62, 0, 10], [14.3, -95.8, 47.8, .66, 0, 10],
  [15.9, -72, 42, 1.35, 0, 4], [20.4, -71, 42.6, 1.42, 0, 4],
  [21.6, -96, 47.5, .62, 0, 10], [27.7, -96, 47.3, .6, 0, 10], [30.6, -95.8, 46.9, .62, 0, 10], [32.4, -98.0, 48.1, .66, 0, 10], [35.3, -98.4, 48.3, .68, 0, 10],
  [36.8, -95.1, 49.12, .06, 0, 20], [39.6, -95.2, 49.14, .058, 0, 22], [41.9, -95.5, 49.12, .062, 0, 22],
  [43.4, -95.07, 49.24, .026, 0, 26], [48.6, -95.06, 49.245, .023, -4, 28], [51.3, -95.06, 49.25, .022, -6, 28],
  [52.4, -95.28, 49.08, .085, 0, 20], [54.4, -95.26, 49.1, .083, 0, 20],
  [56.5, -95.1, 49.12, .1, 0, 18], [68.4, -95.15, 49.14, .115, 3, 20],
  [70.4, -96, 45, 1.25, 0, 6], [DUR, -96.5, 45.5, 1.4, 0, 6],
];
const CAM2 = [[0, -3, 54, 1.0, 0, 4], [DUR, -2, 54.5, .95, 0, 4]];

// ---------------- labels
const L = (id, text, lon, lat, h, o = {}) => ({ id, text, lon, lat, h, ...o });
const HAND = { font: "italic 700 {s}px PFI", color: "#ffe14a" };
const labels = [
  L("me", "Maine", -69.4, 48.6, 2.2),
  L("wa", "Washington", -120.2, 50.2, 2.2),
  L("mn", "Minnesota", -94.4, 45.6, 1.4),
  L("nwa", "Northwest Angle", -95.06, 49.15, .032),
  L("us", "United States", -97, 45.4, .75),
  L("can", "Canada", -96.5, 52.3, .9),
  L("y1783", "1783", -64, 36.5, 2.2),
  L("us83", "United States", -80, 37.6, 1.6),
  L("brit", "Britain", -1.5, 49.0, 1.3),
  L("miss", "Mississippi", -95.7, 45.3, .45),
  L("lotw", "Lake of the Woods", -94.8, 49.95, .35),
  L("y1818", "1818", -95.55, 49.33, .07),
  L("p49", "49th parallel", -95.95, 48.95, .045, { ...HAND }),
  L("can1", "Canada", -95.27, 49.3, .03),
  L("can2", "Canada", -95.02, 49.42, .03),
  L("y1998", "1998", -95.9, 49.0, .1),
  L("nwa2", "Northwest Angle", -95.1, 51.6, 1.7),
];
const arcs = [
  { id: "bv", from: [-95.153, 49.384], to: [-95.153, 49.0], width: .00028, lift: 0, color: "#ffffff" },
  { id: "b49", from: [-95.153, 49.0], to: [-97.3, 49.0], width: .00028, lift: 0, color: "#ffffff" },
  { id: "bvc", from: [-95.153, 49.384], to: [-95.153, 49.0], width: .00007, lift: 0, color: "#ffffff" },
  { id: "b49c", from: [-95.153, 49.0], to: [-96.2, 49.0], width: .00007, lift: 0, color: "#ffffff" },
  { id: "west", from: [-95.153, 49.384], to: [-102.2, 49.384], width: .0017, lift: .08 },
  { id: "r1", from: [-95.315, 48.905], to: [-95.5, 49.17], width: .00018, lift: .3 },
  { id: "r2", from: [-95.5, 49.17], to: [-95.07, 49.33], width: .00018, lift: .3 },
  { id: "e1", from: [-93.3, 45.0], to: [-97.1, 49.9], width: .0048, lift: .25, color: "#ffffff" },
  { id: "e2", from: [-97.1, 49.9], to: [-95.07, 49.33], width: .0048, lift: .25, color: "#ffffff" },
];

// ================= SHOTS (keys)
arcs.forEach((A) => { anim["ao:" + A.id] = [[0, 1]]; last["ao:" + A.id] = 1; });
// S0 — dive onto the USA; Maine? Washington? … Minnesota
kf("clouds", 0, .75, .01); kf("clouds", 1.4, 0, .6);
on("r:usa", w(9) - .3, .5);
on("r:me", w(12) - .15); on("l:me", w(12) - .1); blink("r:me", w(12) + .3, 2); off("r:me", w(16) + .2); off("l:me", w(16) + .2);
on("r:wa", w(15) - .15); on("l:wa", w(15) - .1); blink("r:wa", w(15) + .3, 1); off("r:wa", w(18) + .2); off("l:wa", w(18) + .2);
on("r:mn", w(18) - .15); on("l:mn", w(18) - .05); blink("r:mn", w(18) + .35, 2); off("l:mn", 5.6, .3);
// S1 — zoom on the Angle
on("r:ang", 5.9, .5); off("r:usa", 6.4, .4); off("r:mn", 6.4, .4);
on("l:nwa", w(22) - .1); off("l:nwa", 10.9);
kf("a:bvc", w(29) - .1, 1, .6); kf("a:b49c", w(29) + .1, 1, .6);
// S2 — stuck in Canada?
on("r:usm", w(39) - .35); on("l:us", w(39) - .2); on("r:canm", w(44) - .45); on("l:can", w(44) - .3);
blink("r:ang", w(42) - .1, 3); off("l:us", 14.4); off("l:can", 14.4);
kf("ao:bvc", 11.2, 0, .3); kf("ao:b49c", 11.2, 0, .3); kf("ao:bvc", 42.5, 1, .01); kf("ao:b49c", 42.5, 1, .01);
off("r:usm", 14.6); off("r:canm", 14.6);
// S3 — 1783, Britain and the U.S. (split screen)
on("l:y1783", w(51) - .1); off("l:y1783", 20.3);
on("r:us13", w(54) - .3); kf("split", w(55) - .35, 1, .4); on("r:gbr", w(55) - .2); on("l:brit", w(55)); on("r:can", w(55) + .1);
on("l:us83", w(58) - .1); kf("split", w(62) - .35, 0, .35); off("l:us83", 20.6); off("r:us13", 21.2); off("r:gbr", 21.2); off("r:can", 21.2); off("l:brit", 20.1);
// S4 — (scene 1 hides the globe) the river starts much farther south, the line goes nowhere
on("r:usm", 26.8); on("r:canm", 26.8); on("l:lotw", 27.0); off("l:lotw", 30.8);
on("r:miss", w(89) - .15, .6); on("l:miss", w(89) + .1);

kf("a:west", w(95) - .1, 1, 1.0);
off("r:miss", 35.3); off("l:miss", 35.1); kf("ao:west", 35.3, 0, .35);
// S5 — 1818: the fix
off("r:usm", 35.6, .5); off("r:canm", 35.6, .5);
on("l:y1818", w(107) - .1); off("l:y1818", 39.4);
kf("a:bv", w(117) - .15, 1, .9); kf("a:b49", w(123) - .15, 1, .9); on("l:p49", w(124)); off("l:p49", 42.4); kf("ao:bv", 42.4, 0, .4); kf("ao:b49", 42.4, 0, .4); kf("ao:bv", 51.4, 1, .5); kf("ao:b49", 51.4, 1, .5); kf("ao:bvc", 51.3, 0, .4); kf("ao:b49c", 51.3, 0, .4);
// S6 — the little cut: the Angle
on("r:ang", 0, 0); delete anim["r:ang"]; delete last["r:ang"];
on("r:ang", 5.9, .5); blink("r:ang", w(42) - .1, 3);
blink("r:ang", w(131) - .1, 3);
on("l:nwa", 42.6); off("l:nwa", 48.6);
on("l:can1", w(143) - .15); on("l:can2", w(143)); off("l:can1", 51.3); off("l:can2", 51.3);
// S8 — drive home: cross the border twice
kf("a:r1", w(155) - .15, 1, .95, "lin"); kf("u1", w(155) - .15, 1, .95, "lin");
kf("a:r2", w(155) + .8, 1, .9, "lin"); kf("u2", w(155) + .8, 1, .9, "lin");
kf("ao:r1", 54.3, 0, .3); kf("ao:r2", 54.3, 0, .3);
kf("ao:bv", 55.5, 0, .3); kf("ao:b49", 55.5, 0, .3);
// S10/S11 — 1998, fishing rules, join Canada?
on("r:usl", 55.8, .5); on("r:canl", 55.8, .5);
on("l:y1998", w(180) - .15); off("l:y1998", 62.2);
on("r:ang_g", w(192) - .1, .4); off("r:ang_g", w(200) + .05, .35);
// S12 — final: top of the lower 48, drive through Canada, one bad map
on("r:usa", 68.6, .6); on("r:can", 68.6, .6); off("r:usl", 69.4); off("r:canl", 69.4);
on("l:nwa2", w(205) - .1);
on("r:mn", w(214) - .15); blink("r:mn", w(214) + .3, 2);
kf("a:e1", w(218) - .2, 1, .7); kf("a:e2", w(218) + .5, 1, .6);
kf("ao:e1", w(225), .5, .4); kf("ao:e2", w(225), .5, .4);
Object.values(anim).forEach((k) => k.sort((a, b) => a[0] - b[0]));

const EP = { patches: [], regions, labels, arcs, cam: CAM, cam2: CAM2, anim, fov: 34, space: "#0a1828",
  clouds: { lon: -97, lat: 37, dlon: 34, dlat: 20, r0: 1.7, r1: 3.4, size: .42, n: 18 } };
const META = JSON.parse(fs.readFileSync(path.join(root, "assets/map/meta.json"), "utf8"));
for (const k of ["world", "amer", "lotw", "nwaw", "nwa", "ang"]) EP.patches.push({ src: `assets/map/${k}.jpg`, ...META[k], feather: k === "ang" ? .3 : k === "nwa" ? .12 : k === "nwaw" ? .1 : .05 });

// ================= DOM overlays
const pic = {
  car: `<g transform="scale(1.15)"><path d="M-30 -8 L-20 -28 H18 L28 -8 Z" fill="#e5322d" stroke="#2b2b2b" stroke-width="3.5" stroke-linejoin="round"/><rect x="-44" y="-10" width="88" height="28" rx="10" fill="#e5322d" stroke="#2b2b2b" stroke-width="3.5"/><rect x="-15" y="-24" width="13" height="14" rx="2" fill="#bfe3ff"/><rect x="2" y="-24" width="13" height="14" rx="2" fill="#bfe3ff"/><rect x="34" y="-4" width="8" height="7" rx="2" fill="#ffe14a"/><circle cx="-24" cy="18" r="10" fill="#2b2b2b"/><circle cx="24" cy="18" r="10" fill="#2b2b2b"/><circle cx="-24" cy="18" r="4" fill="#ccc"/><circle cx="24" cy="18" r="4" fill="#ccc"/></g>`,
  passport: `<rect x="-30" y="-42" width="60" height="84" rx="7" fill="#1f3c88"/><circle cx="0" cy="-6" r="16" fill="none" stroke="#e9c46a" stroke-width="4"/><path d="M-16 -6 H16 M0 -22 Q-9 -6 0 10 Q9 -6 0 -22" fill="none" stroke="#e9c46a" stroke-width="3"/><rect x="-14" y="22" width="28" height="5" fill="#e9c46a"/>`,
  barrier: `<rect x="-40" y="-14" width="12" height="52" rx="3" fill="#6b6f77" stroke="#2b2b2b" stroke-width="3"/><g><rect x="-40" y="-24" width="86" height="14" rx="5" fill="#fff" stroke="#2b2b2b" stroke-width="3"/>${[-26, -2, 22].map((x) => `<rect x="${x}" y="-22" width="12" height="10" fill="#e5322d"/>`).join("")}</g><rect x="-48" y="36" width="28" height="6" rx="2" fill="#2b2b2b"/>`,
  fish: `<path d="M-38 0 Q-12 -28 18 -6 L40 -22 L35 0 L40 22 L18 6 Q-12 28 -38 0 Z" fill="#4a90c2" stroke="#2b2b2b" stroke-width="3.5" stroke-linejoin="round"/><circle cx="-22" cy="-4" r="4.5" fill="#2b2b2b"/><path d="M-4 -12 Q2 0 -4 12" fill="none" stroke="#2b2b2b" stroke-width="3"/>`,
  rules: `<rect x="-30" y="-42" width="60" height="80" rx="6" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>${[-26, -14, -2].map((y) => `<rect x="-18" y="${y}" width="36" height="5" rx="2" fill="#9aa2ad"/>`).join("")}<circle cx="12" cy="22" r="17" fill="#fff" stroke="#e5322d" stroke-width="5"/><path d="M0 34 L24 10" stroke="#e5322d" stroke-width="5"/><path d="M2 22 Q8 15 16 20 L22 16 L21 22 L22 28 L16 24 Q8 29 2 22 Z" fill="#4a90c2"/>`,
  water: `${[-18, 0, 18].map((y) => `<path d="M-38 ${y} Q-28 ${y - 10} -19 ${y} T0 ${y} T19 ${y} T38 ${y}" fill="none" stroke="#2b7de1" stroke-width="7" stroke-linecap="round"/>`).join("")}`,
  capitol: `<rect x="-58" y="24" width="116" height="14" fill="#f4f1ea" stroke="#2b2b2b" stroke-width="4"/>${[-44, -26, -8, 10, 28, 46].map((x) => `<rect x="${x - 4}" y="0" width="8" height="24" fill="#f4f1ea" stroke="#2b2b2b" stroke-width="3"/>`).join("")}<rect x="-52" y="-6" width="104" height="8" fill="#f4f1ea" stroke="#2b2b2b" stroke-width="3"/><path d="M-30 -6 Q-30 -44 0 -46 Q30 -44 30 -6 Z" fill="#f4f1ea" stroke="#2b2b2b" stroke-width="4"/><rect x="-4" y="-58" width="8" height="14" fill="#f4f1ea" stroke="#2b2b2b" stroke-width="3"/>`,
  map: `<path d="M-44 -32 L-15 -40 L15 -32 L44 -40 V32 L15 40 L-15 32 L-44 40 Z" fill="#f3e2b8" stroke="#2b2b2b" stroke-width="4" stroke-linejoin="round"/><path d="M-15 -40 V32 M15 -32 V40" stroke="#c9b48a" stroke-width="3"/><path d="M-34 18 Q-14 -6 6 6 T32 -20" fill="none" stroke="#e5322d" stroke-width="4" stroke-dasharray="7 6"/><path d="M24 -28 L36 -16 M36 -28 L24 -16" stroke="#2b2b2b" stroke-width="4" stroke-linecap="round"/>`,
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
const pin = (id, s = 46) => `<div class="pin" id="${id}" style="left:${-s / 2}px;top:${-s / 2}px;width:${s}px;height:${s}px"></div>`;
const charSvg = (inner, s, w0 = 360, h0 = 460, ox = 180, oy = 420) => `<svg class="cs" width="${w0 * s}" height="${h0 * s}" viewBox="${-ox} ${-oy} ${w0} ${h0}" style="left:${-ox * s}px;top:${-oy * s}px;overflow:visible">${inner}</svg>`;
const avT = (id) => `<div class="av" id="${id}">${svgWrap(`<circle r="54" fill="${ORANGE}" stroke="#fff" stroke-width="7"/><g transform="translate(0,-4)">${pic.car}</g>`, 1, "-60 -60 120 120", 96)}</div>`;

const crowdPts = [[-60, -14], [-20, -30], [20, -14], [60, -30], [-40, 18], [0, 4], [40, 20]];
const overlays = [
  anc("A_me", -69.2, 45.3, stamp("stMe", false, 70, 40, 100)),
  anc("A_wa", -120.5, 47.3, stamp("stWa", false, -40, 60, 100)),
  anc("A_ang", ...ANGc, [
    badge("bdCar", pic.car, -150, -330), badge("bdPas", pic.passport, 150, -330),
    ...crowdPts.map(([x, y], i) => peep("ppB" + i, x * 2.2, y * 2 + 10, 1.8)), pill("pillPop", "≈ 100", -80, -200),
  ].join("")),
  anc("A_angW", -94.93, 49.19, badge("bdWat", pic.water, 0, 0, 130)),
  anc("A_usflag", -95.03, 49.27, charSvg(flagChar("fUS", "usa"), .5)),
  anc("A_pin", ...ANGc, pin("pin1") + [[-120, -150, 110], [0, -230, 150], [130, -150, 120]].map(([x, y, s], i) => qm("q" + i, x, y, s)).join("")),
  anc("A_nw", -95.153, 49.384, pin("pin2", 40)),
  anc("A_us83", -78, 39.5, charSvg(flagChar("fUS83", "usa"), .8)),
  anc("A_gb", -3.2, 53.6, charSvg(flagChar("fGB", "gbr"), .8), { view: 2 }),
  anc("A_src", -95.21, 47.24, `<div class="dot" id="dSrc"></div>` + pill("pillSrc", "Source", 26, -26, "#2b2b2b")),
  anc("A_end", -102.2, 49.4, [[-110, -110, 110], [0, -190, 150], [120, -110, 120]].map(([x, y, s], i) => qm("qw" + i, x, y, s)).join("")),
  anc("A_dip", -99.6, 46.0, [-110, 110].map((x, i) => `<div style="position:absolute;left:${x}px;top:0px">${charSvg(chibi("dp" + i, i ? { coat: "#2f5fb3", hat: "tricorn", hatColor: "#1d2a44", trim: "#f1d27a", hidden: true } : { coat: "#b5322a", hat: "wig", trim: "#f1d27a", hidden: true }), .5)}</div>`).join("")),
  anc("A_tv1", -95.3, 48.9, avT("avT1"), { arc: "r1", arcu: "u1" }),
  anc("A_tv2", -95.5, 49.17, avT("avT2"), { arc: "r2", arcu: "u2" }),
  anc("A_x1", -95.38, 49.0, badge("bdB1", pic.barrier, -90, -60, 120) + stamp("stB1", true, -45, -20, 62)),
  anc("A_x2", -95.153, 49.30, badge("bdB2", pic.barrier, 0, -150, 120) + stamp("stB2", true, 45, -110, 62)),
  anc("A_98", ...ANGc, [badge("bdFish", pic.fish, -150, -250), badge("bdRule", pic.rules, 150, -250), badge("bdCap", pic.capitol, 180, -300, 190), stamp("stCap", false, 260, -230, 120)].join("")),
  anc("A_canflag", -95.75, 49.35, charSvg(flagChar("fCA", "can"), .75)),
  anc("A_fin", ...ANGc, pin("pin3", 54) + badge("bdMap", pic.map, 250, 90, 150)),
].join("\n");

const flatFlag = (kind, x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">${flagChar("ff" + kind + x, kind).replace('opacity="0"', 'opacity="1"').replace(/<rect x="-7" y="-330"[^>]*\/><circle[^>]*\/>/, "").replace(/<g id="ff\w+-ey"[\s\S]*?<\/g>\s*<g transform[\s\S]*?<\/g>\s*<g id="ff\w+-aR"[\s\S]*?<\/g>/, "")}</g>`;
// ---------------- scene 1: the 1783 map (parchment)
const lakePath = "M590 610 Q610 560 680 566 Q720 540 770 560 Q830 556 840 610 Q860 660 810 690 Q790 740 720 726 Q660 744 630 700 Q570 690 590 610 Z";
const mapSvg = `<svg width="1080" height="1920" viewBox="0 0 1080 1920"><defs>
 <radialGradient id="pg" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="#f6e8c6"/><stop offset=".7" stop-color="#e5cf9c"/><stop offset="1" stop-color="#c9a96b"/></radialGradient>
 <clipPath id="tclip"><rect id="tcr" x="665" y="590" width="0" height="80"/></clipPath>
 <clipPath id="rclip"><rect id="rcr" x="120" y="1300" width="320" height="0"/></clipPath></defs>
<g id="mcam" transform="translate(0,0) scale(1)">
 <rect x="-60" y="-60" width="1200" height="2040" fill="url(#pg)"/>
 <rect x="70" y="140" width="940" height="1150" fill="none" stroke="#7a5530" stroke-width="7"/><rect x="88" y="158" width="904" height="1114" fill="none" stroke="#7a5530" stroke-width="2.5"/>
 ${[...Array(7)].map((_, i) => `<path d="M88 ${300 + i * 150} H992" stroke="#7a5530" stroke-opacity=".12" stroke-width="2"/>`).join("")}${[...Array(6)].map((_, i) => `<path d="M${200 + i * 150} 158 V1272" stroke="#7a5530" stroke-opacity=".12" stroke-width="2"/>`).join("")}
 <text x="540" y="290" text-anchor="middle" font-family="EBG" font-weight="700" font-size="128" fill="#5a3b1c">1783</text>
 <text x="540" y="350" text-anchor="middle" font-family="IN" font-weight="700" font-size="34" letter-spacing="6" fill="#7a5530">TREATY OF PARIS</text>
 <g id="lake"><path d="${lakePath}" fill="#9fc3c9" stroke="#3c5a66" stroke-width="5"/><path d="M640 640 Q700 610 760 630" fill="none" stroke="#3c5a66" stroke-opacity=".4" stroke-width="3"/>
 <text x="720" y="800" text-anchor="middle" font-family="EBG" font-weight="700" font-size="46" fill="#3c3020">Lake of the Woods</text></g>
 <g clip-path="url(#rclip)"><path d="M330 1270 Q250 1100 300 940 Q350 800 270 690 Q210 600 250 470" fill="none" stroke="#3c6e8a" stroke-width="12" stroke-linecap="round"/></g>
 <g id="rivL"><text transform="translate(205,980) rotate(-78)" text-anchor="middle" font-family="EBG" font-weight="700" font-size="46" fill="#3c3020">Mississippi</text></g>
 <g clip-path="url(#tclip)"><path d="M600 640 H285" stroke="#c0392b" stroke-width="9" stroke-dasharray="24 14"/></g>
 <g transform="translate(900,1170)"><circle r="46" fill="none" stroke="#7a5530" stroke-width="4"/><path d="M0 -60 L10 0 L0 60 L-10 0 Z" fill="#7a5530"/><path d="M-60 0 L0 -10 L60 0 L0 10 Z" fill="#7a5530" opacity=".6"/><text y="-70" text-anchor="middle" font-family="EBG" font-weight="700" font-size="32" fill="#7a5530">N</text></g>
 <g id="stM" opacity="0" transform="translate(300,560)"><g id="stMs" transform="translate(0,0) scale(1)"><circle r="78" fill="#e5322d" stroke="#fff" stroke-width="10"/><path d="M-30 -30 L30 30 M30 -30 L-30 30" stroke="#fff" stroke-width="16" stroke-linecap="round"/></g></g>
 <g transform="translate(330,1840) scale(.85)">${chibi("mp0", { coat: "#b5322a", hat: "wig", trim: "#f1d27a", propR: "quill" })}</g>
 <g transform="translate(750,1840) scale(.85)">${chibi("mp1", { coat: "#2f5fb3", hat: "tricorn", hatColor: "#1d2a44", trim: "#f1d27a", propL: "scroll" })}</g>
</g></svg>`;

// ---------------- scene 2: 2020, the border closed (diagonal split USA | Canada)
const carBig = `<g transform="translate(-60,-30) scale(2.6)">${pic.car}</g>`;
const closedSvg = `<svg width="1080" height="1920" viewBox="0 0 1080 1920"><defs><clipPath id="cL2"><path d="M-100 -100 H640 L440 2020 H-100 Z"/></clipPath><clipPath id="cR2"><path d="M640 -100 H1200 V2020 H440 Z"/></clipPath></defs>
<g id="ccam" transform="translate(0,0) scale(1)">
 <g clip-path="url(#cL2)"><rect x="-100" y="-100" width="1300" height="2200" fill="#cfe3f5"/><rect x="-100" y="1240" width="1300" height="900" fill="#8fa9c4"/>${flatFlag("usa", 90, 600, 1.0)}<text x="230" y="520" text-anchor="middle" font-family="EBG" font-weight="700" font-size="66" fill="#1d3557">United States</text></g>
 <g clip-path="url(#cR2)"><rect x="-100" y="-100" width="1300" height="2200" fill="#f3d9b8"/><rect x="-100" y="1240" width="1300" height="900" fill="#c99a6b"/>${flatFlag("can", 740, 600, 1.0)}<text x="850" y="520" text-anchor="middle" font-family="EBG" font-weight="700" font-size="66" fill="#5a3b1c">Canada</text></g>
 <rect x="-100" y="1090" width="1300" height="150" fill="#5b5f66"/><path d="M-100 1165 H1200" stroke="#fff" stroke-width="8" stroke-dasharray="50 34"/>
 <path d="M640 -100 L440 2020" stroke="#fff" stroke-width="12"/>
 <g id="y2020" opacity="0" transform="translate(540,240)"><g id="y2020s" transform="translate(0,0) scale(1)"><rect x="-190" y="-90" width="380" height="140" rx="26" fill="#2b2b2b" stroke="#fff" stroke-width="7"/><text x="0" y="30" text-anchor="middle" font-family="IN" font-weight="700" font-size="110" fill="#ffd23a">2020</text></g></g>
 <g id="carg" transform="translate(-520,0)"><g transform="translate(190,1150)">${carBig}</g></g>
 <rect x="498" y="900" width="22" height="200" rx="6" fill="#6b6f77" stroke="${OL}" stroke-width="5"/>
 <g id="barm" transform="rotate(-80,509,930)"><rect x="500" y="916" width="420" height="30" rx="12" fill="#fff" stroke="${OL}" stroke-width="5"/>${[0, 1, 2, 3, 4].map((k) => `<rect x="${540 + k * 76}" y="919" width="38" height="24" fill="#e5322d"/>`).join("")}</g>
 <g id="sgn" opacity="0" transform="translate(0,0) scale(1)"><rect x="560" y="740" width="320" height="100" rx="14" fill="#e5322d" stroke="#fff" stroke-width="7"/><text x="720" y="810" text-anchor="middle" font-family="IN" font-weight="700" font-size="62" fill="#fff">CLOSED</text></g>
 <g id="trw" transform="translate(400,1240) scale(.62)" opacity="0">${chibi("tr", { coat: "#e76f51", hat: "straw", trim: "#ffd23a", propR: "phone" })}</g>
 <g id="vNo" opacity="0" transform="translate(250,860)"><g id="vNoS" transform="translate(0,0) scale(1)"><circle r="70" fill="#e5322d" stroke="#fff" stroke-width="9"/><path d="M-26 -26 L26 26 M26 -26 L-26 26" stroke="#fff" stroke-width="16" stroke-linecap="round"/></g></g>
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
.av { left: -48px; top: -96px; opacity: 0; filter: drop-shadow(0 8px 14px rgba(0,0,0,.5)); }
.scene { position: absolute; inset: 0; clip-path: circle(0% at 50% 45%); }
.scene svg { position: absolute; left: 0; top: 0; }
.cap { position: absolute; left: 60px; right: 60px; top: 1352px; text-align: center; color: #fff; font: 700 46px IN; letter-spacing: .2px; text-shadow: 0 3px 10px rgba(0,0,0,.75), 0 0 2px rgba(0,0,0,.6); opacity: 0; }
#shake { position: absolute; inset: 0; }
.pin { position: absolute; border-radius: 50%; background: #e8741f; border: 6px solid #fff; box-shadow: 0 6px 16px rgba(0,0,0,.5); opacity: 0; }
.dot { position: absolute; left: -13px; top: -13px; width: 18px; height: 18px; border-radius: 50%; background: #fff; border: 4px solid #2b2b2b; opacity: 0; }
`;
const helpers = fs.readFileSync(path.join(here, "helpers.js"), "utf8");
const so = (k) => "dp" + k;
const js = `
${helpers}
const so = (k) => "dp" + k;
// S0 — Maine? Washington?
pop("#stMe", w(13) - .05, { from: 2.2, d: .25 }); out("#stMe", 5.2);
pop("#stWa", w(16) + .05, { from: 2.2, d: .25 }); out("#stWa", 5.4);
// S1 — can't drive there without leaving the USA
pop("#bdCar", w(27) - .15); pop("#bdPas", w(30) - .1); out("#bdCar", 10.9); out("#bdPas", 10.95);
// S2 — stuck in Canada?
pop("#pin1", 11.6); [0, 1, 2].forEach((i) => pop("#q" + i, w(42) - .2 + i * .12, { origin: "50% 80%" }));
[0, 1, 2].forEach((i) => tl.to("#q" + i, { rotation: i % 2 ? 10 : -10, duration: .3, repeat: 1, yoyo: true, ease: "sine.inOut" }, w(42) + .3 + i * .1));
[0, 1, 2].forEach((i) => out("#q" + i, 14.3)); out("#pin1", 14.3);
// S3 — 1783: Britain and the U.S.
flagIn("fGB", w(55) + .05); flagWave("fGB", w(55), w(62)); flagBlinks("fGB", w(55), w(62)); mouth("fGB", 0, 0); talk("fGB", w(59), .8, 0); out("#fGB", w(62) - .45);
flagIn("fUS83", w(58) - .2); flagWave("fUS83", w(58), 20.3); flagBlinks("fUS83", w(58), 20.3); mouth("fUS83", 0, 0); talk("fUS83", w(60), .7, 0); flagArm("fUS83", w(60), 2); out("#fUS83", 20.3);
// Scene 1 — the 1783 map
sceneIn("#sc1", w(63) - .25); drift("#mcam", w(63) - .25, 28.2, "translate(-30,-40) scale(1.05)");
tl.fromTo("#rcr", { attr: { y: 1300, height: 0 } }, { attr: { y: 440, height: 860 }, duration: 1.0, ease: "power1.inOut", immediateRender: false }, w(63) + .2);
tl.from("#rivL", { opacity: 0, duration: .3 }, w(81) - .1);
tl.from("#lake", { opacity: 0, duration: .3 }, w(70) - .2);
tl.fromTo("#tcr", { attr: { x: 665, width: 0 } }, { attr: { x: 280, width: 385 }, duration: 1.3, ease: "power1.inOut", immediateRender: false }, w(77) - .1);
blinks("mp0", w(63), 28, 0); blinks("mp1", w(63), 28, .5);
talk("mp0", w(65) - .1, .6); talk("mp1", w(66), .6); look("mp0", w(70), 8); look("mp1", w(70), -8);
show("#stM", w(87) - .12); A("#stMs", w(87) - .12, .01, "translate(0,0) scale(2.3)", "none"); A("#stMs", w(87) - .1, .25, "translate(0,0) scale(1)", "power3.in"); shake(w(87) + .15);
mouth("mp0", 3, w(87) + .1); mouth("mp1", 3, w(87) + .15); up("mp0", w(87) + .1, .15, -14, 0, "power2.out"); up("mp0", w(87) + .25, .3, 0, 0, "bounce.out"); up("mp1", w(87) + .15, .15, -14, 0, "power2.out"); up("mp1", w(87) + .3, .3, 0, 0, "bounce.out");
sceneOut("#sc1", w(88) - .1);
// S4 — source of the river, the line to nowhere, "nobody checked?"
show("#dSrc", w(91) - .15); pop("#dSrc", w(91) - .15); pop("#pillSrc", w(91) - .05); out("#dSrc", 31.0); out("#pillSrc", 31.0);
[0, 1, 2].forEach((i) => pop("#qw" + i, w(99) - .2 + i * .12, { origin: "50% 80%" }));
[0, 1, 2].forEach((i) => tl.to("#qw" + i, { rotation: i % 2 ? 10 : -10, duration: .3, repeat: 1, yoyo: true, ease: "sine.inOut" }, w(99) + .3 + i * .1));
[0, 1, 2].forEach((i) => out("#qw" + i, 35.0));
[0, 1].forEach((k) => { chIn(so(k), w(100) - .25 + k * .15); blinks(so(k), w(100), 35, k * .6); mouth(so(k), 3, w(101)); look(so(k), w(101), k ? -10 : 10); });
[0, 1].forEach((k) => { mouth(so(k), 2, w(103)); rot(so(k), "aL", 120, w(103), .25, "back.out(2)"); rot(so(k), "aR", -120, w(103), .25, "back.out(2)"); up(so(k), w(103), .2, -10, 0, "power2.out"); up(so(k), w(103) + .2, .25, 0, 0, "bounce.out"); rot(so(k), "aL", 0, w(105) + .3, .3); rot(so(k), "aR", 0, w(105) + .3, .3); look(so(k), w(104), 0); });
[0, 1].forEach((k) => out("#" + so(k), 35.1));
// S5 — 1818: northwest corner, line south to the 49th parallel
pop("#pin2", w(113) - .15); tl.to("#pin2", { scale: 1.25, duration: .3, repeat: 3, yoyo: true, ease: "sine.inOut" }, w(113) + .3); out("#pin2", 42.2);
// S6 — American side, only water and Canada around
flagIn("fUS", w(137) - .2); flagWave("fUS", w(137), 48.6); flagBlinks("fUS", w(137), 48.6); mouth("fUS", 0, 0); out("#fUS", 48.7);
pop("#bdWat", w(141) - .1); out("#bdWat", 48.6);
// S7 — about a hundred people
${crowdPts.map((_, i) => `pop("#ppB${i}", w(148) - .1 + ${i} * .05, { origin: "50% 100%" });`).join(" ")}
pop("#pillPop", w(151) - .1); ${crowdPts.map((_, i) => `out("#ppB${i}", 51.4);`).join(" ")} out("#pillPop", 51.4);
// S8 — drive home, cross the border twice
fade("#avT1", w(155) - .2, 1, .2); hide("#avT1", w(155) + .8); show("#avT2", w(155) + .8); out("#avT2", 54.2);
pop("#bdB1", 51.9); pop("#stB1", 52.1, { from: 2, d: .2 }); pop("#bdB2", 53.1); pop("#stB2", 53.3, { from: 2, d: .2 });
["#bdB1", "#stB1", "#bdB2", "#stB2"].forEach((s) => out(s, 54.2));
// Scene 2 — 2020, the border closed
sceneIn("#sc2", w(162) - .25); drift("#ccam", w(162) - .25, 58.4, "translate(-20,-30) scale(1.04)");
show("#y2020", w(164) - .15); A("#y2020s", w(164) - .15, .01, "translate(0,0) scale(0.3)", "none"); A("#y2020s", w(164) - .13, .4, "translate(0,0) scale(1)", "back.out(2.2)");
A("#barm", w(167) - .25, .5, "rotate(0,509,930)", "bounce.out");
tl.fromTo("#sgn", { opacity: 0 }, { opacity: 1, duration: .2 }, w(168) - .05);
A("#carg", w(169) - .45, .75, "translate(0,0)", "power2.out");
tl.fromTo("#trw", { opacity: 0 }, { opacity: 1, duration: .25 }, w(170) - .1); blinks("tr", w(170), 58, .2); mouth("tr", 2, w(170)); shakeHead("tr", w(171), 2);
show("#vNo", w(172) - .1); A("#vNoS", w(172) - .1, .01, "translate(0,0) scale(2.2)", "none"); A("#vNoS", w(172) - .08, .25, "translate(0,0) scale(1)", "power3.in"); shake(w(172) + .17);
sceneOut("#sc2", w(174) - .3);
// S11 — 1998: fishing rules, join Canada? congressman, never happened
pop("#bdFish", w(183) - .1); pop("#bdRule", w(184) - .1); out("#bdFish", 63.1); out("#bdRule", 63.1);
flagIn("fCA", w(192) - .2); flagWave("fCA", w(192), 68.0); flagBlinks("fCA", w(192), 68.0); mouth("fCA", 0, 0); talk("fCA", w(192), .6, 0); flagArm("fCA", w(193), 3); mouth("fCA", 2, w(200)); out("#fCA", 68.1);
pop("#bdCap", w(195) - .15, { d: .5 }); show("#stCap", w(200)); tl.fromTo("#stCap", { scale: 2.3 }, { scale: 1, duration: .25, ease: "power3.in" }, w(200)); shake(w(200) + .25);
out("#bdCap", 68.7); out("#stCap", 68.7);
// S12 — final
pop("#pin3", w(205) - .1); tl.to("#pin3", { scale: 1.25, duration: .3, repeat: 3, yoyo: true, ease: "sine.inOut" }, w(206));
pop("#bdMap", w(225) - .1);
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
  <div class="scene" id="sc1">${mapSvg}</div>
  <div class="scene" id="sc2">${closedSvg}</div>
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
const camT = [1.3, 4.9, 10.9, 14.3, w(55) - .35, w(88) - .1, 30.6, 35.3, 41.9, 51.3, 54.4, w(174) - .3, 68.4];
fs.writeFileSync(path.join(here, "camtimes.json"), JSON.stringify(camT));
console.log("ok dur", DUR, "caps", caps.length, "html KB", (html.length / 1024) | 0);
