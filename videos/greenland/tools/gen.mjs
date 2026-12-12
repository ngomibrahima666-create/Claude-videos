// Why On Maps — "Is Greenland a country?" — Three.js globe (GeoGlobeTales v2 look).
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
const grlP = polysOf(C("304"));
const DNK = polysOf(C("208"), bboxIn(7, 16, 54, 58.5));
const NOR = polysOf(C("578"), bboxIn(4, 32, 57, 72));
const conus = bboxIn(-126, -65, 24, 50);
const USA = [...states.filter((f) => !["02", "15", "72", "60", "66", "69", "78"].includes(f.id)).flatMap((f) => polysOf(f.geometry, conus)),
  ...polysOf(states.find((f) => f.id === "02").geometry, (r) => r.every(([a]) => a < 0))];
const EUIDS = ["040", "056", "100", "191", "196", "203", "208", "233", "246", "250", "276", "300", "348", "372", "380", "428", "440", "442", "470", "528", "616", "620", "642", "703", "705", "724", "752"];
const EUR = EUIDS.flatMap((id) => polysOf(C(id), bboxIn(-11, 35, 34, 71)));

const BLUE = "#2f5fc4", ORANGE = "#e8741f", GREEN = "#3fae4a", GOLD = "#e0a526";
const regions = [
  { id: "eu", color: "#5d8dff", polys: EUR, px: 2400, z: 1, alpha: .85 },
  { id: "usa", color: GOLD, polys: USA, px: 2600, z: 1 },
  { id: "nor", color: BLUE, polys: NOR, px: 1400, z: 2 },
  { id: "dnk", color: BLUE, polys: DNK, px: 1000, z: 3 },
  { id: "grl", color: ORANGE, polys: grlP, px: 2600, z: 4 },
  { id: "grl_c", color: "#8fe0ff", polys: grlP, px: 2600, z: 5, alpha: .9 },
];

// ---------------- animation keys
const anim = {}; const last = {};
const kf = (key, t, v, d = .4, e = "io") => { (anim[key] = anim[key] || [[0, 0]]); anim[key].push([+t.toFixed(3), last[key] ?? 0], [+(t + d).toFixed(3), v, e]); last[key] = v; };
const on = (k, t, d) => kf(k, t, 1, d ?? .45);
const off = (k, t, d) => kf(k, t, 0, d ?? .35);
const fadeArc = (id, t, v = 0, d = .3) => { const k = "ao:" + id; if (!anim[k]) { anim[k] = [[0, 1]]; last[k] = 1; } kf(k, t, v, d); };
const blink = (k, t, n = 3, lo = .35) => { for (let i = 0; i < n; i++) { kf(k, t + i * .36, lo, .18); kf(k, t + i * .36 + .18, 1, .18); } };

// ---------------- camera keys [t, lon, lat, alt, heading, tilt]
const GC = [-41.5, 71.5], BOTH = [-16, 64];
const CAM = [
  [0, -30, 60, 3.1, 0, 0], [1.3, -38, 68, 1.5, 0, 6], [2.6, -42, 71.2, 1.05, 0, 12], [4.0, -42, 71.6, 1.02, -2, 13],
  [4.8, ...BOTH, 2.2, -30, 4], [7.6, -17, 64.5, 2.25, -31, 4],
  [8.5, -42, 71, 1.08, 0, 10], [9.9, -41.5, 71.3, 1.1, 0, 10],
  [10.9, -20, 58, 3.0, 0, 0], [15.9, -24, 59, 3.05, 0, 0],
  [16.9, 11, 60, 1.3, 0, 8], [18.7, 11.5, 60.4, 1.33, 0, 8],
  [19.5, -42, 70.5, 1.12, 0, 10], [20.8, -41.5, 70.8, 1.14, 0, 10],
  [21.8, -70, 51, 2.5, 0, 4], [26.6, -68, 52, 2.55, 0, 4],
  [27.5, -49, 65.5, .62, 0, 16], [29.7, -48.6, 65.7, .6, 3, 18],
  [37.6, -42, 71.2, 1.1, 0, 10],
  [38.5, -42, 71, 1.05, 0, 10], [42.2, -41.5, 71.3, 1.08, 0, 10],
  [43.0, ...BOTH, 2.2, -30, 4], [45.3, -17, 64.3, 2.23, -31, 4], [48.6, -18, 64.5, 2.26, -31, 4],
  [49.5, -47, 66, .7, 0, 14], [51.2, -46.5, 66.2, .68, 2, 15],
  [52.4, 8, 51, 2.2, 0, 4], [55.3, 7, 51.5, 2.25, 0, 4],
  [56.3, -20, 63, 2.6, -30, 2], [60.3, -21, 63.5, 2.65, -32, 2],
  [62.7, -42, 71, 1.06, 0, 10], [68.4, -41, 71.4, 1.1, 0, 10],
  [69.6, -22, 65, 2.4, -45, 4], [DUR, -24, 66, 2.6, -45, 4],
];
const CAM2 = [[0, 10.6, 56, .5, 0, 12], [DUR, 10.8, 56.2, .48, 0, 12]];

// ---------------- labels
const L = (id, text, lon, lat, h, o = {}) => ({ id, text, lon, lat, h, ...o });
const HAND = { font: "italic 700 {s}px PFI", color: "#ffe14a" };
const labels = [
  L("grl", "Greenland", -41, 74.6, 1.7),
  L("dnk", "Denmark", 4.5, 55.6, 1.6),
  L("y1721", "1721", -30, 50, 5.0),
  L("nor", "Norway", 12.5, 64.5, 1.5),
  L("y1814", "1814", 2, 58.5, 1.4),
  L("dnk2", "Denmark", 10, 56, .35),
  L("y1946", "1946", -45, 44, 3.0),
  L("usa", "United States", -101, 45, 2.4),
  L("y2009a", "2009", -31, 64.5, 1.2),
  L("eu", "European Union", 14, 48.5, 1.9),
  L("y1985", "1985", -28, 57, 2.6),
  L("ind", "Independence?", -41, 77.5, 1.5, { ...HAND, rot: 5 }),
  L("grl2", "Greenland", -41, 74, 2.6),
  L("dnk3", "Denmark", 4.5, 55.6, 1.7),
];
const arcs = [
  { id: "own", from: [12.57, 55.68], to: [-45, 66], width: .006, lift: .3 },
  { id: "sail", from: [5.3, 60.4], to: [-51.7, 64.2], width: .009, lift: .3 },
  { id: "us", from: [-77.03, 38.9], to: [-50, 67], width: .007, lift: .35 },
  { id: "money", from: [12.57, 55.68], to: [-51.7, 64.2], width: .006, lift: .35 },
  { id: "exit", from: [4.35, 50.85], to: [-45, 66], width: .007, lift: .3, color: "#ffffff" },
  { id: "end", from: [12.57, 55.68], to: [-45, 66], width: .006, lift: .3, color: "#ffffff" },
];

// ================= SHOTS (keys)
kf("clouds", 0, .7, .01); kf("clouds", 1.1, 0, .5);
on("r:grl", 1.5, .6); on("l:grl", 2.3); off("l:grl", 4.3);
// fifty times bigger than Denmark / belongs to Denmark
on("r:dnk", w(20) - .3); on("l:dnk", w(20) - .15); kf("a:own", w(24) - .2, 1, .8); fadeArc("own", 7.6, 0, .3); off("l:dnk", 7.7);
// country or not?
on("l:grl", w(29) - .2); blink("r:grl", w(31) - .1, 3); off("l:grl", 9.9);
// 1721
on("l:y1721", w(40) - .1); on("r:nor", w(47) - .2); kf("a:sail", w(48) - .2, 1, 1.0); fadeArc("sail", 16.0, 0, .3); off("l:y1721", 16.0);
// 1814 split
on("l:y1814", w(56) - .1); on("l:nor", w(57) - .1); off("r:nor", w(60), .5); off("l:nor", w(60) + .3); off("l:y1814", 18.7);
// Danes kept the island (split)
kf("split", w(63) - .3, 1, .4); on("l:dnk2", w(63) - .2); kf("split", w(67) + .35, 0, .4); off("l:dnk2", w(67) + .6);
on("l:grl", w(66) - .1); off("l:grl", 20.9);
// 1946 US offer
on("l:y1946", w(70) - .1); on("r:usa", w(72) - .2); on("l:usa", w(72) - .1); kf("a:us", w(73) - .1, 1, 1.0); fadeArc("us", 26.6, 0, .3); off("r:usa", 26.6); off("l:y1946", 26.6); off("l:usa", 26.6);
// self rule (map under the scene)
on("l:y2009a", 37.9); off("l:y2009a", 38.9);
// Denmark handles army & foreign policy; money
kf("a:money", w(141) - .2, 1, 1.1); kf("au", w(141) - .2, 1, 1.1); fadeArc("money", 48.9, 0, .3);
on("l:dnk3", w(129) - .1); off("l:dnk3", 48.9);
// EU
 on("r:eu", w(164) - .3); on("l:eu", w(164) - .2); off("l:eu", 55.9);
// 1985 left the market
on("l:y1985", w(168) - .1); kf("a:exit", w(171) - .2, 1, .8); blink("r:grl", w(172), 2, .5); fadeArc("exit", 60.2, 0, .3); off("l:y1985", 60.2); off("r:eu", 60.4);
// independence
on("l:ind", w(190) - .1); blink("r:grl_c", w(190), 1, .3); off("l:ind", 68.4);
// final
kf("a:end", w(201) - .2, 1, .8); on("l:grl2", w(202)); on("l:dnk3", w(201)); kf("ao:end", w(206), .35, .4); blink("r:grl", w(210), 2, .6);
Object.values(anim).forEach((k) => k.sort((a, b) => a[0] - b[0]));

const EP = { patches: [], regions, labels, arcs, cam: CAM, cam2: CAM2, anim, fov: 34, space: "#0a1828",
  clouds: { lon: -42, lat: 71, dlon: 30, dlat: 12, r0: .1, r1: .8, size: .09, n: 18 } };
const META = JSON.parse(fs.readFileSync(path.join(root, "assets/map/meta.json"), "utf8"));
for (const k of ["world", "na", "eur", "grl", "nuuk"]) EP.patches.push({ src: `assets/map/${k}.jpg`, ...META[k], feather: .05 });

// ================= DOM overlays
const pic = {
  flag: `<g transform="translate(-40,-26)"><rect width="80" height="52" fill="#fff" stroke="#2b2b2b" stroke-width="4"/><rect y="26" width="80" height="26" fill="#d00c33"/><path d="M14 26 A16 16 0 0 1 46 26 Z" fill="#d00c33"/><path d="M14 26 A16 16 0 0 0 46 26 Z" fill="#fff"/><rect width="80" height="52" fill="none" stroke="#2b2b2b" stroke-width="4"/></g>`,
  parl: `<rect x="-50" y="22" width="100" height="14" fill="#f4f1ea" stroke="#2b2b2b" stroke-width="4"/>${[-36, -18, 0, 18, 36].map((x) => `<rect x="${x - 4}" y="-8" width="8" height="30" fill="#f4f1ea" stroke="#2b2b2b" stroke-width="3"/>`).join("")}<path d="M-54 -8 L0 -40 L54 -8 Z" fill="#f4f1ea" stroke="#2b2b2b" stroke-width="4" stroke-linejoin="round"/>`,
  lang: `<path d="M-44 -34 H44 Q52 -34 52 -26 V14 Q52 22 44 22 H-6 L-26 40 L-22 22 H-44 Q-52 22 -52 14 V-26 Q-52 -34 -44 -34 Z" fill="#fff" stroke="#2b2b2b" stroke-width="5"/><text x="0" y="4" text-anchor="middle" font-family="IN" font-weight="700" font-size="36" fill="#2f5fc4">Aa</text>`,
  school: `<path d="M-46 -6 L0 -40 L46 -6 Z" fill="#c0392b" stroke="#2b2b2b" stroke-width="4" stroke-linejoin="round"/><rect x="-40" y="-6" width="80" height="48" fill="#f3e2b8" stroke="#2b2b2b" stroke-width="4"/><rect x="-10" y="14" width="20" height="28" fill="#7a5530"/><circle cx="0" cy="-16" r="7" fill="#e9c46a" stroke="#2b2b2b" stroke-width="3"/><rect x="-32" y="4" width="14" height="12" fill="#9fd6f5"/><rect x="18" y="4" width="14" height="12" fill="#9fd6f5"/>`,
  fish: `<path d="M-42 0 Q-14 -32 20 -10 L44 -28 L38 0 L44 28 L20 10 Q-14 32 -42 0 Z" fill="#3c8fd6" stroke="#1d4f86" stroke-width="5" stroke-linejoin="round"/><circle cx="-22" cy="-4" r="5" fill="#1a1a1a"/><path d="M-4 -12 Q2 0 -4 12" fill="none" stroke="#1d4f86" stroke-width="4"/>`,
  mine: `<path d="M-40 40 L-22 6 L6 0 L36 14 L42 40 Z" fill="#8a8f98" stroke="#2b2b2b" stroke-width="4"/><circle cx="2" cy="24" r="6" fill="#ffd34d"/><circle cx="20" cy="30" r="4" fill="#ffd34d"/><g transform="rotate(-35)"><rect x="-4" y="-50" width="8" height="64" rx="3" fill="#8a6440" stroke="#2b2b2b" stroke-width="3"/><path d="M-34 -46 Q0 -62 34 -46 L30 -38 Q0 -52 -30 -38 Z" fill="#c9ced6" stroke="#2b2b2b" stroke-width="3"/></g>`,
  army: `<path d="M-46 12 Q-44 -40 0 -42 Q44 -40 46 12 Z" fill="#5d6b3a"/><rect x="-56" y="8" width="112" height="12" rx="6" fill="#4a5630"/><path d="M0 -26 L6 -12 L21 -12 L9 -3 L13 11 L0 3 L-13 11 L-9 -3 L-21 -12 L-6 -12 Z" fill="#f2f2f2"/>`,
  globe: `<circle r="42" fill="#3c8fd6" stroke="#1d4f86" stroke-width="5"/><ellipse rx="18" ry="42" fill="none" stroke="#fff" stroke-width="4"/><path d="M-42 0 H42 M-36 -20 H36 M-36 20 H36" stroke="#fff" stroke-width="4"/><path d="M-20 -30 Q-6 -24 -12 -10 Q-26 -6 -30 -18 Z M8 0 Q24 -6 28 10 Q16 26 6 16 Z" fill="#5fbf6a"/>`,
  gold: `<path d="M-46 30 L-36 6 L-6 6 L4 30 Z" fill="#ffcf3a" stroke="#8a5a00" stroke-width="4"/><path d="M2 30 L12 6 L42 6 L52 30 Z" fill="#f2b632" stroke="#8a5a00" stroke-width="4"/><path d="M-22 4 L-12 -20 L18 -20 L28 4 Z" fill="#ffd955" stroke="#8a5a00" stroke-width="4"/>`,
  coin: `<circle r="42" fill="#f2b632" stroke="#b07a00" stroke-width="6"/><circle r="30" fill="none" stroke="#b07a00" stroke-width="3"/><text x="0" y="20" text-anchor="middle" font-family="IN" font-weight="700" font-size="54" fill="#7a4f00">$</text>`,
  ballot: `<rect x="-42" y="-6" width="84" height="50" rx="5" fill="#f4f4f4" stroke="#2b2b2b" stroke-width="5"/><rect x="-24" y="-8" width="48" height="7" fill="#2b2b2b"/><rect x="-18" y="-48" width="36" height="44" rx="3" fill="#fff" stroke="#2b2b2b" stroke-width="4"/><path d="M-8 -28 L-2 -20 L10 -36" fill="none" stroke="#2b7de1" stroke-width="5" stroke-linecap="round"/><rect x="-42" y="20" width="84" height="8" fill="#2b7de1"/>`,
  deal: `<path d="M-52 -6 L-30 -22 L-6 -10 L10 -22 L52 -6 L30 22 Q20 32 10 24 Q0 32 -10 24 Q-20 30 -28 20 Z" fill="#f7d3b2" stroke="#2b2b2b" stroke-width="5" stroke-linejoin="round"/><path d="M-6 -10 L14 8 M2 0 L-12 14" stroke="#2b2b2b" stroke-width="4"/>`,
  door: `<rect x="-30" y="-46" width="60" height="92" fill="#ffe9a8" stroke="#6b4226" stroke-width="6"/><path d="M-30 -46 L6 -36 L6 48 L-30 46 Z" fill="#a0522d" stroke="#2b2b2b" stroke-width="4"/><circle cx="-2" cy="6" r="4" fill="#e9c46a"/><path d="M30 46 L52 54 M30 -10 L54 -16 M30 18 L56 20" stroke="#ffd23a" stroke-width="4" stroke-linecap="round"/>`,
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

const GRLK = (c, h) => ({ coat: c, hat: "beanie", hidden: true, pants: "#3d4a5a", trim: "#f1d27a", hair: h || "black" });
const overlays = [
  anc("A_g", -41, 72.5, [badge("bdFlag", pic.flag, -200, -260), badge("bdParl", pic.parl, 0, -330), badge("bdLang", pic.lang, 200, -260)].join("")),
  anc("A_g50", -41, 70, pill("pill50", "×50", -60, -40, "#d8322f")),
  anc("A_q", -41, 70, [[-140, -160, 110], [0, -250, 150], [150, -170, 120]].map(([x, y, s], i) => qm("q" + i, x, y, s)).join("")),
  anc("A_nuuk", -51.7, 64.2, at(-30, 20, charSvg(chibi("mis", { coat: "#1b1b1f", hair: "brown", hidden: true, pants: "#3a3a44", propL: "scroll", collar: true, trim: "#e9e9e9" }), .42)) + charSvg(flagChar("fDK", "dnk"), .5)),
  anc("A_us", -84, 31, charSvg(flagChar("fUS", "usa"), .75)),
  anc("A_offer", -60, 52, badge("bdGold", pic.gold, 0, -100, 150) + pill("pillOffer", "$100,000,000", -150, 0, "#d8322f") + stamp("stNo", false, 70, -50, 110)),
  anc("A_dkflag", 10.5, 56.5, charSvg(flagChar("fDK2", "dnk"), .65)),
  anc("A_wait", -49.5, 65.4, [-150, 0, 150].map((x, i) => at(x, i === 1 ? 30 : 0, charSvg(chibi("gl" + i, GRLK(["#2a7d6f", "#c0392b", "#2f5fb3"][i])), .55))).join("")),
  anc("A_today", -41, 71.5, [badge("bdSch", pic.school, -200, -230), badge("bdFish", pic.fish, 0, -300), badge("bdMine", pic.mine, 200, -230),
    stamp("stSch", true, -145, -180, 80), stamp("stFish", true, 55, -250, 80), stamp("stMine", true, 255, -180, 80)].join("")),
  anc("A_dkpow", 10.5, 56, badge("bdArmy", pic.army, -90, -400, 140) + badge("bdGlobe", pic.globe, 90, -400, 140)),
  anc("A_coin", 12.57, 55.68, `<div class="av" id="avC">${svgWrap(pic.coin, 1, "-60 -60 120 120", 110)}</div>`, { arc: "money", arcu: "au" }),
  anc("A_mid", -20, 63, pill("pillHalf", "$500,000,000+", -150, -30, "#2b2b2b")),
  anc("A_pp", -51.7, 64.4, peep("ppOne", 0, -40, 2.4) + pill("pill10k", "$10,000", -90, 20, "#d8322f")),
  anc("A_euflag", 10, 50.5, charSvg(flagChar("fEU", "eu"), .7)),
  anc("A_fish", -38, 66, badge("bdFish2", pic.fish, 0, -150, 140) + stamp("stExit", false, 60, -95, 90)),
  anc("A_ind", -41, 71, badge("bdBal", pic.ballot, -170, -170, 140) + badge("bdDeal", pic.deal, 290, -170, 140) + charSvg(flagChar("fGL", "grl"), .7)),
  anc("A_door", -41, 70, badge("bdDoor", pic.door, -170, -180, 170)),
].join("\n");

const flatFlag = (kind, x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">${flagChar("ff" + kind, kind).replace('opacity="0"', 'opacity="1"').replace(/<rect x="-7" y="-330"[^>]*\/><circle[^>]*\/>/, "").replace(/<g id="ff\w+-ey"[\s\S]*?<\/g>\s*<g transform[\s\S]*?<\/g>\s*<g id="ff\w+-aR"[\s\S]*?<\/g>/, "")}</g>`;
// ---------------- scene 1: blueprint timeline of Greenland's status
const step = (id, y, year, txt) => `<g id="${id}" opacity="0"><circle cx="250" cy="${y}" r="26" fill="#ffd23a" stroke="#fff" stroke-width="6"/><text x="215" y="${y + 21}" text-anchor="end" font-family="IN" font-weight="700" font-size="58" fill="#ffd23a">${year}</text><rect x="300" y="${y - 52}" width="660" height="104" rx="10" fill="#f08a24" stroke="#fff" stroke-width="5"/><text x="630" y="${y + 18}" text-anchor="middle" font-family="IN" font-weight="700" font-size="52" fill="#fff">${txt}</text></g>`;
const bpSvg = `<svg width="1080" height="1920" viewBox="0 0 1080 1920"><defs>
 <radialGradient id="bpg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#2a74c9"/><stop offset="1" stop-color="#0f3c7c"/></radialGradient>
 <pattern id="grid" width="54" height="54" patternUnits="userSpaceOnUse"><path d="M54 0 H0 V54" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2"/></pattern></defs>
<g id="bpcam" transform="translate(0,0) scale(1)">
 <rect x="-60" y="-60" width="1200" height="2040" fill="url(#bpg)"/><rect x="-60" y="-60" width="1200" height="2040" fill="url(#grid)"/>
 <g id="bpT">${flatFlag("grl", 110, 420, .9)}<text x="660" y="350" text-anchor="middle" font-family="IN" font-weight="700" font-size="76" fill="#fff">GREENLAND</text></g>
 <path id="bpLine" d="M250 560 V1190" stroke="#fff" stroke-width="8" stroke-dasharray="640" stroke-dashoffset="640"/>
 ${step("st1", 600, "1953", "PART OF DENMARK")}${step("st2", 870, "1979", "HOME RULE")}${step("st3", 1140, "2009", "SELF RULE")}
 <g id="chkS" opacity="0" transform="translate(930,1090)"><g id="chkSs" transform="translate(0,0) scale(1)"><circle r="46" fill="#2fb34a" stroke="#fff" stroke-width="7"/><path d="M-20 2 L-5 17 L22 -14" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></g></g>
</g></svg>`;

// ---------------- scene 2: same passport, different rules (diagonal)
const nb = (id, x, o) => `<g id="${id}w" transform="translate(${x},1290) scale(1.0)">${chibi(id, o)}</g>`;
const mk = (id, ok) => `<g id="${id}" opacity="0"><g id="${id}s" transform="translate(0,0) scale(1)"><circle r="66" fill="${ok ? "#2fb34a" : "#e5322d"}" stroke="#fff" stroke-width="9"/>${ok ? `<path d="M-30 2 L-8 24 L32 -18" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="M-24 -24 L24 24 M24 -24 L-24 24" stroke="#fff" stroke-width="15" stroke-linecap="round"/>`}</g></g>`;
const nbSvg = `<svg width="1080" height="1920" viewBox="0 0 1080 1920"><defs><clipPath id="cL"><path d="M-100 -100 H640 L440 2020 H-100 Z"/></clipPath><clipPath id="cR"><path d="M640 -100 H1200 V2020 H440 Z"/></clipPath></defs>
<g id="ncam" transform="translate(0,0) scale(1)">
 <g clip-path="url(#cL)"><rect x="-100" y="-100" width="1300" height="2200" fill="#f3d9b8"/><rect x="-100" y="1290" width="1300" height="800" fill="#c99a6b"/>${flatFlag("dnk", 90, 640, 1.0)}<text x="260" y="520" text-anchor="middle" font-family="EBG" font-weight="700" font-size="76" fill="#5a3b1c">Denmark</text>
  <text x="260" y="760" text-anchor="middle" font-family="IN" font-weight="700" font-size="40" fill="#5a3b1c">EU MARKET</text><g transform="translate(260,880)">${mk("mOk", true)}</g>${nb("pL", 250, { coat: "#c0392b", hair: "brown", pants: "#3d4a5a", propL: "passport" })}</g>
 <g clip-path="url(#cR)"><rect x="-100" y="-100" width="1300" height="2200" fill="#dcecf7"/><rect x="-100" y="1290" width="1300" height="800" fill="#a9c3d8"/>${flatFlag("grl", 690, 640, 1.0)}<text x="830" y="520" text-anchor="middle" font-family="EBG" font-weight="700" font-size="76" fill="#1d3557">Greenland</text>
  <text x="830" y="760" text-anchor="middle" font-family="IN" font-weight="700" font-size="40" fill="#1d3557">EU MARKET</text><g transform="translate(830,880)">${mk("mNo", false)}</g>${nb("pR", 820, { coat: "#2a7d6f", hat: "beanie", hair: "black", pants: "#3d4a5a", propL: "passport" })}</g>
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
.av { left: -55px; top: -55px; opacity: 0; filter: drop-shadow(0 8px 14px rgba(0,0,0,.5)); }
.scene { position: absolute; inset: 0; clip-path: circle(0% at 50% 45%); }
.scene svg { position: absolute; left: 0; top: 0; }
.cap { position: absolute; left: 60px; right: 60px; top: 1352px; text-align: center; color: #fff; font: 700 46px IN; letter-spacing: .2px; text-shadow: 0 3px 10px rgba(0,0,0,.75), 0 0 2px rgba(0,0,0,.6); opacity: 0; }
#shake { position: absolute; inset: 0; }
`;
const helpers = fs.readFileSync(path.join(here, "helpers.js"), "utf8");
const js = `
${helpers}
// S0 — flag, parliament, language
pop("#bdFlag", w(7) - .1); pop("#bdParl", w(10) - .1); pop("#bdLang", w(14) - .1); out("#bdFlag", 4.3); out("#bdParl", 4.35); out("#bdLang", 4.4);
// x50
pop("#pill50", w(16) - .05); out("#pill50", 7.6);
// question marks
[0, 1, 2].forEach((i) => pop("#q" + i, w(31) - .1 + i * .12, { origin: "50% 80%" }));
[0, 1, 2].forEach((i) => tl.to("#q" + i, { rotation: i % 2 ? 10 : -10, duration: .3, repeat: 1, yoyo: true, ease: "sine.inOut" }, w(31) + .4 + i * .1));
[0, 1, 2].forEach((i) => out("#q" + i, 9.95));
// 1721 missionary, colony
chIn("mis", w(43) - .1); blinks("mis", w(43), 16.0); breathe("mis", w(43) + .3, 16.0, 3, 1); mouth("mis", 1, w(52)); talk("mis", w(52), .5);
flagIn("fDK", w(54) - .15); flagWave("fDK", w(54), 16.0); mouth("fDK", 0, 0); flagBlinks("fDK", w(54), 16.0); out("#mis", 16.0); out("#fDK", 16.0);
// 1946 offer
flagIn("fUS", w(72) - .1); flagWave("fUS", w(72), 26.6); flagBlinks("fUS", w(72), 26.6); mouth("fUS", 0, 0); talk("fUS", w(73), .7); flagArm("fUS", w(73), 3);
pop("#pillOffer", w(76) - .1); pop("#bdGold", w(79) - .1);
pop("#stNo", w(85) - .1, { from: 2.2, d: .25 }); shake(w(85) + .15); mouth("fUS", 2, w(85) + .1);
out("#bdGold", 26.6); out("#pillOffer", 26.6); out("#stNo", 26.6); out("#fUS", 26.6);
// Wait, they tried to buy it? Well, yes.
[0, 1, 2].forEach((k) => { chIn("gl" + k, w(86) - .3 + k * .12); blinks("gl" + k, w(86), 29.6, k * .5); });
[0, 1, 2].forEach((k) => { mouth("gl" + k, 3, w(86) + k * .05); look("gl" + k, w(86) + .05, k === 0 ? 10 : k === 2 ? -10 : 0); up("gl" + k, w(86), .15, -14, 0, "power2.out"); up("gl" + k, w(86) + .15, .3, 0, 0, "bounce.out"); });
[0, 1, 2].forEach((k) => { mouth("gl" + k, 2, w(92)); rot("gl" + k, "aL", 120, w(92), .25, "back.out(2)"); rot("gl" + k, "aR", -120, w(92), .25, "back.out(2)"); rot("gl" + k, "aL", 0, w(93) + .3, .3); rot("gl" + k, "aR", 0, w(93) + .3, .3); look("gl" + k, w(92), 0); });
[0, 1, 2].forEach((k) => out("#gl" + k, 29.65));
// Scene 1 — status timeline
sceneIn("#sc1", w(94) - .2); drift("#bpcam", w(94) - .2, w(116) + .6, "translate(-25,-35) scale(1.04)");
draw("#bpLine", w(95), 7.0, "none");
fade("#st1", w(95) - .1, 1, .3); tl.from("#st1", { x: 40, duration: .35 }, w(95) - .1);
fade("#st2", w(108) - .1, 1, .3); tl.from("#st2", { x: 40, duration: .35 }, w(108) - .1);
fade("#st3", w(113) - .1, 1, .3); tl.from("#st3", { x: 40, duration: .35 }, w(113) - .1);
show("#chkS", w(116)); A("#chkSs", w(116), .01, "translate(0,0) scale(2.2)", "none"); A("#chkSs", w(116) + .02, .25, "translate(0,0) scale(1)", "power3.in");
sceneOut("#sc1", w(116) + .55);
// Today: schools, fishing, mines
pop("#bdSch", w(122) - .1); pop("#bdFish", w(124) - .1); pop("#bdMine", w(127) - .1);
pop("#stSch", w(122) + .15, { from: 2, d: .2 }); pop("#stFish", w(124) + .15, { from: 2, d: .2 }); pop("#stMine", w(127) + .15, { from: 2, d: .2 });
["#bdSch", "#bdFish", "#bdMine", "#stSch", "#stFish", "#stMine"].forEach((s) => out(s, 42.3));
// Denmark: army, foreign policy
flagIn("fDK2", w(129) - .1); flagWave("fDK2", w(129), 48.9); flagBlinks("fDK2", w(129), 48.9); mouth("fDK2", 0, 0); talk("fDK2", w(130), .6);
pop("#bdArmy", w(133) - .1); pop("#bdGlobe", w(136) - .15); out("#bdArmy", 45.2); out("#bdGlobe", 45.2);
// money along the arc
fade("#avC", w(141) - .2, 1, .2); pop("#pillHalf", w(145) - .1); out("#avC", 48.9); out("#pillHalf", 48.9); out("#fDK2", 48.9);
// ten thousand per person
pop("#ppOne", w(147), { origin: "50% 100%" }); pop("#pill10k", w(150) - .1); out("#ppOne", 51.3); out("#pill10k", 51.3);
// EU citizens
flagIn("fEU", w(161) - .1); flagWave("fEU", w(161), 55.9); flagBlinks("fEU", w(161), 55.9); mouth("fEU", 0, 0); flagArm("fEU", w(164), 3); out("#fEU", 55.9);
// 1985 left, fish
pop("#bdFish2", w(177) - .15); pop("#stExit", w(171) + .2, { from: 2.2, d: .25 }); shake(w(171) + .45); out("#bdFish2", 60.3); out("#stExit", 60.3);
// Scene 2 — same passport, different rules
sceneIn("#sc2", w(178) - .35); drift("#ncam", w(178) - .35, w(181) + .7, "translate(-20,-30) scale(1.04)");
["pL", "pR"].forEach((c, i) => { blinks(c, w(178) - .3, w(181) + .7, i * .3); rot(c, "aL", 150, w(179) - .15, .3, "back.out(2)"); });
show("#mOk", w(180) - .1); A("#mOks", w(180) - .1, .01, "translate(0,0) scale(1.5)", "none"); A("#mOks", w(180) - .05, .25, "translate(0,0) scale(1)", "power3.in");
show("#mNo", w(181) - .1); A("#mNos", w(181) - .1, .01, "translate(0,0) scale(1.5)", "none"); A("#mNos", w(181) - .05, .25, "translate(0,0) scale(1)", "power3.in");
mouth("pL", 0, w(178)); mouth("pR", 0, w(178)); mouth("pR", 2, w(181) + .1);
sceneOut("#sc2", w(181) + .6);
// independence: vote + deal
flagIn("fGL", w(187) - .1); flagWave("fGL", w(187), 68.4); flagBlinks("fGL", w(187), 68.4); mouth("fGL", 0, 0); talk("fGL", w(189), .6); flagArm("fGL", w(190), 3);
pop("#bdBal", w(195) - .15); pop("#bdDeal", w(198) - .1); out("#bdBal", 68.4); out("#bdDeal", 68.4); out("#fGL", 68.4);
// door is already open
pop("#bdDoor", w(210) - .15, { d: .5 });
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
const camT = [1.3, 4.0, 7.7, 10.0, 15.9, 18.7, 20.9, 26.7, 37.7, 42.3, 48.7, 51.4, 55.4, 60.3, 68.6];
fs.writeFileSync(path.join(here, "camtimes.json"), JSON.stringify(camT));
console.log("ok dur", DUR, "caps", caps.length, "html KB", (html.length / 1024) | 0);
