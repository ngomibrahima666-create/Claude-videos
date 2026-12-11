// Cast of "TINY HUSS" â€” R6 avatars (char.js) + accessories (beanie, hoodie strings, pocket, cap, whistle, top hat, sash, headband).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js";
import { makeChar } from "./char.js";
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
const rb = (w, h, d, m, r = 0.06) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), m); x.castShadow = x.receiveShadow = true; return x; };
const cyl = (rt, rbm, h, m, s = 24) => { const x = new THREE.Mesh(new THREE.CylinderGeometry(rt, rbm, h, s), m); x.castShadow = true; return x; };
function ctex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; 
}
const hairOf = (ch) => ch.head.children[2];
const HH = 1.22; // head height (char.js)
// gold letters with dark outline + small stars
const huss = (g, w, h, size = 64, y = 170) => {
  g.fillStyle = "rgba(255,255,255,0.75)"; for (const [x, yy] of [[40, 40], [210, 60], [70, 230], [200, 220], [128, 32], [30, 140], [226, 150]]) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 2.5 : 6; g.lineTo(x + Math.cos(a) * r, yy + Math.sin(a) * r); } g.fill(); }
  g.font = `900 ${size}px Georgia, 'Times New Roman', serif`; g.textAlign = "center"; g.lineWidth = 8; g.strokeStyle = "#6b4a12"; g.strokeText("HUSS", w / 2, y); g.fillStyle = "#f5c542"; g.fillText("HUSS", w / 2, y);
};
function beanie(ch, col, letterCol = "#f5c542") {
  hairOf(ch).visible = false;
  const g = new THREE.Group(); ch.head.add(g);
  const knit = ctex(256, 128, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = "rgba(0,0,0,0.10)"; c.fillRect(x, 0, 3, h); } });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.76, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), M("#fff", { map: knit, roughness: 0.85 })); dome.scale.set(1, 0.82, 1); dome.position.y = 0.98; dome.castShadow = true; g.add(dome);
  const cuffT = ctex(256, 64, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 10) { c.fillStyle = "rgba(0,0,0,0.16)"; c.fillRect(x, 0, 4, h); } });
  cuffT.wrapS = THREE.RepeatWrapping; cuffT.repeat.set(4, 1);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.79, 0.36, 40, 1, true), M("#fff", { map: cuffT, roughness: 0.85, side: THREE.DoubleSide })); cuff.position.y = 1.08; cuff.castShadow = true; g.add(cuff);
  const rimTop = new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.05, 8, 40), M(col, { roughness: 0.85 })); rimTop.rotation.x = Math.PI / 2; rimTop.position.y = 1.26; g.add(rimTop);
  const H = ctex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = "900 200px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 14; c.strokeStyle = "#6b4a12"; c.strokeText("H", w / 2, h / 2 + 8); c.fillStyle = letterCol; c.fillText("H", w / 2, h / 2 + 8); });
  const dec = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.42, 32, 1, true, -0.42, 0.84), new THREE.MeshStandardMaterial({ map: H, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
  dec.position.y = 1.08; g.add(dec);
  return g;
}
function hoodieExtras(ch, col, pocket = false, strings = true) {
  const dark = new THREE.Color(col).offsetHSL(0, 0, -0.08).getStyle();
  const hood = rb(1.7, 0.55, 0.6, M(dark, { roughness: 0.8 }), 0.25); hood.position.set(0, 2.02, -0.42); ch.hips.add(hood);
  const sm = M("#f2f2f2", { roughness: 0.6 }), tip = M("#f5c542", { metalness: 0.6, roughness: 0.3 });
  if (strings) for (const s of [-1, 1]) { const st = cyl(0.035, 0.035, 0.75, sm, 8); st.position.set(s * 0.22, 1.62, 0.53); ch.hips.add(st); const tp = cyl(0.05, 0.05, 0.14, tip, 8); tp.position.set(s * 0.22, 1.2, 0.53); ch.hips.add(tp); }
  if (pocket) { const p = rb(1.35, 0.62, 0.14, M(dark, { roughness: 0.8 }), 0.06); p.position.set(0, 0.48, 0.53); ch.hips.add(p); ch.pocket = p; }
}
function whistle(ch) {
  const lan = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.03, 6, 30, Math.PI), M("#d62d20")); lan.rotation.set(0, 0, Math.PI); lan.position.set(0, 1.98, 0.5); ch.hips.add(lan);
  const w = rb(0.3, 0.18, 0.22, M("#c9ced6", { metalness: 0.9, roughness: 0.2 }), 0.06); w.position.set(0, 1.42, 0.6); ch.hips.add(w);
}
function cap(ch, col) {
  hairOf(ch).visible = false;
  const g = new THREE.Group(); ch.head.add(g);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.75, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), M(col, { roughness: 0.6 })); dome.scale.set(1, 0.7, 1); dome.position.y = 1.02; dome.castShadow = true; g.add(dome);
  const band = cyl(0.76, 0.76, 0.18, M(col, { roughness: 0.6 }), 36); band.position.y = 1.08; g.add(band);
  const bill = rb(1.0, 0.07, 0.75, M(col, { roughness: 0.6 }), 0.03); bill.position.set(0, 1.0, 0.95); bill.rotation.x = 0.12; g.add(bill);
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), M(col)); btn.position.y = 1.55; g.add(btn);
}
function topHat(ch) {
  const g = new THREE.Group(); ch.head.add(g); const blk = M("#1b1b1f", { roughness: 0.35 });
  const brim = cyl(0.95, 0.95, 0.08, blk, 40); brim.position.y = 1.36; g.add(brim);
  const crown = cyl(0.6, 0.62, 1.05, blk, 40); crown.position.y = 1.9; g.add(crown);
  const band = cyl(0.63, 0.63, 0.2, M("#c62828", { roughness: 0.4 }), 40); band.position.y = 1.5; g.add(band);
}
function sash(ch) { const s = rb(0.35, 2.5, 0.06, M("#c62828", { roughness: 0.4 }), 0.03); s.position.set(0, 1.0, 0.53); s.rotation.z = -0.75; ch.hips.add(s); const m = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), M("#f5c542", { metalness: 0.7, roughness: 0.25 })); m.position.set(0.35, 1.4, 0.58); ch.hips.add(m); }
function headband(ch, col = "#ffffff") { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.665, 0.665, 0.2, 40, 1, true), M(col, { roughness: 0.6, side: THREE.DoubleSide })); b.position.y = 1.0; ch.head.add(b); }
// ---------- cast ----------
export function hero() {
  const ch = makeChar({ skin: "#f2c8a0", hair: "short", hairColor: "#2b1a10", shirtColor: "#3557d6", sleeves: "long", pants: "#2f4bb8", shoes: "#ffffff", seed: 2, shirt: (g, w, h) => huss(g, w, h) });
  beanie(ch, "#2a3f9e"); hoodieExtras(ch, "#3557d6");
  ch.name = "hero"; return ch;
}
export function friend() {
  const ch = makeChar({ skin: "#8a5a3c", hair: "curly", hairColor: "#1b120c", shirtColor: "#2fae6a", sleeves: "long", pants: "#33363f", shoes: "#e53935", seed: 5,
    shirt: (g, w, h) => { g.fillStyle = "#ffffff"; g.font = "900 54px sans-serif"; g.textAlign = "center"; g.fillText("BRO", w / 2, 110); } });
  hoodieExtras(ch, "#2fae6a", true, false); ch.name = "friend"; return ch;
}
export function coach() {
  const ch = makeChar({ skin: "#d9a57c", hair: "short", hairColor: "#3a2a1a", shirtColor: "#c62828", sleeves: "short", pants: "#3c3f46", shoes: "#222", seed: 9,
    shirt: (g, w, h) => { g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(w / 2 - 40, 0); g.lineTo(w / 2, 50); g.lineTo(w / 2 + 40, 0); g.fill(); g.font = "900 44px sans-serif"; g.textAlign = "center"; g.fillText("COACH", w / 2, 150); } });
  cap(ch, "#c62828"); whistle(ch); ch.name = "coach"; return ch;
}
export function mom() {
  const ch = makeChar({ skin: "#f2c8a0", hair: "long", hairColor: "#6b3a22", lashes: true, shirtColor: "#f48fb1", pants: "#4a5a8a", shoes: "#7a4a3a", seed: 11,
    shirt: (g, w, h) => { g.fillStyle = "rgba(255,255,255,0.25)"; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(30 + i * 50 + (j % 2) * 25, 40 + j * 46, 6, 0, 7); g.fill(); } } });
  ch.name = "mom"; return ch;
}
export function giant(num = "21") {
  const ch = makeChar({ skin: "#b97a50", hair: "short", hairColor: "#111", shirtColor: "#d62d20", sleeves: "short", pants: "#d62d20", shoes: "#111", seed: 13,
    shirt: (g, w, h) => { g.fillStyle = "#ffffff"; g.font = "900 120px sans-serif"; g.textAlign = "center"; g.fillText(num, w / 2, 190); g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(0, 0, w, 10); } });
  headband(ch, "#ffffff"); ch.name = "giant"; return ch;
}
export function referee() {
  const ch = makeChar({ skin: "#f2c8a0", hair: "short", hairColor: "#555", shirtColor: "#f4f4f4", sleeves: "short", pants: "#1b1b1f", shoes: "#111", seed: 17,
    shirt: (g, w, h) => { g.fillStyle = "#1b1b1f"; for (let x = 0; x < w; x += 40) g.fillRect(x, 0, 20, h); } });
  whistle(ch); ch.name = "ref"; return ch;
}
export function mayor() {
  const ch = makeChar({ skin: "#efc39b", hair: "slick", hairColor: "#b9b9c0", shirtColor: "#1e2433", pants: "#1e2433", shoes: "#111", seed: 19,
    shirt: (g, w, h) => { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(w / 2 - 44, 0); g.lineTo(w / 2, 110); g.lineTo(w / 2 + 44, 0); g.fill(); g.fillStyle = "#c62828"; g.beginPath(); g.moveTo(w / 2 - 12, 16); g.lineTo(w / 2 + 12, 16); g.lineTo(w / 2 + 16, 140); g.lineTo(w / 2, 160); g.lineTo(w / 2 - 16, 140); g.fill(); } });
  topHat(ch); sash(ch); ch.name = "mayor"; return ch;
}
export function teacher() {
  const ch = makeChar({ skin: "#d9a57c", hair: "bun", hairColor: "#5b3421", lashes: true, glasses: true, shirtColor: "#4f8a55", pants: "#4a3f35", shoes: "#3a2a1a", seed: 23,
    shirt: (g, w, h) => { g.fillStyle = "#f5f0e0"; g.fillRect(w / 2 - 26, 0, 52, h); g.fillStyle = "#e6d98a"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2 + 38, 50 + i * 50, 6, 0, 7); g.fill(); } } });
  ch.name = "teacher"; return ch;
}
export function grandma() {
  const ch = makeChar({ skin: "#f6d5b5", hair: "bun", hairColor: "#d9d9de", lashes: true, glasses: true, shirtColor: "#c77dff", pants: "#6a4a8a", shoes: "#5a3a2a", seed: 29,
    shirt: (g, w, h) => { g.fillStyle = "#ffffff"; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(w / 2 - 64 + i * 16, 30 + Math.sin((i / 8) * Math.PI) * 30, 6, 0, 7); g.fill(); } } });
  ch.name = "grandma"; return ch;
}
// grandma in game kit: jersey "90", sweatband over her bun hair
export function grandmaPro() {
  const ch = makeChar({ skin: "#f6d5b5", hair: "bun", hairColor: "#d9d9de", lashes: true, glasses: true, shirtColor: "#c77dff", sleeves: "short", pants: "#6a4a8a", shoes: "#ffffff", seed: 29,
    shirt: (g, w, h) => { g.fillStyle = "#ffffff"; g.font = "900 116px sans-serif"; g.textAlign = "center"; g.fillText("90", w / 2, 180); g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(0, 0, w, 10); g.font = "900 34px sans-serif"; g.fillText("GRANDMA", w / 2, 64); } });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.2, 40, 1, true), M("#ff4fa3", { roughness: 0.7, side: THREE.DoubleSide })); b.position.y = 1.02; ch.head.add(b);
  ch.name = "grandmaPro"; return ch;
}

// RAIN HUSS cast
function strawHat(ch) { hairOf(ch).visible = false; const g = new THREE.Group(); ch.head.add(g); const st = M("#e8c873", { roughness: 0.85 });
  const brim = cyl(1.35, 1.35, 0.08, st, 40); brim.position.y = 1.12; g.add(brim); const crown = cyl(0.66, 0.72, 0.6, st, 32); crown.position.y = 1.42; g.add(crown); const band = cyl(0.73, 0.73, 0.14, M("#c62828"), 32); band.position.y = 1.2; g.add(band); }
function rainHat(ch) { hairOf(ch).visible = false; const g = new THREE.Group(); ch.head.add(g); const y = M("#ffd21f", { roughness: 0.35 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.78, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), y); dome.scale.set(1, 0.75, 1); dome.position.y = 1.0; dome.castShadow = true; g.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.25, 0.28, 36, 1, true), M("#ffd21f", { roughness: 0.35, side: THREE.DoubleSide })); brim.position.set(0, 0.95, -0.12); brim.rotation.x = -0.12; g.add(brim); }
export function mailman() {
  const ch = makeChar({ skin: "#b97a50", hair: "short", hairColor: "#111", shirtColor: "#3d6fb6", sleeves: "short", pants: "#2b3f66", shoes: "#111", seed: 31,
    shirt: (g, w, h) => { g.fillStyle = "#ffffff"; g.font = "900 40px sans-serif"; g.textAlign = "center"; g.fillText("MAIL", w / 2, 150); g.fillStyle = "#c62828"; g.fillRect(w / 2 - 50, 165, 100, 10); } });
  cap(ch, "#2b3f66");
  const bag = rb(0.4, 1.3, 1.2, M("#7a5232", { roughness: 0.7 }), 0.12); bag.position.set(1.15, 0.55, 0.15); ch.hips.add(bag);
  const strap = rb(0.06, 1.4, 0.18, M("#5a3a22"), 0.03); strap.position.set(1.03, 1.45, 0.15); ch.hips.add(strap);
  ch.name = "mailman"; return ch;
}
export function farmer() {
  const ch = makeChar({ skin: "#f2c8a0", hair: "short", hairColor: "#a0522d", shirtColor: "#d64541", sleeves: "long", pants: "#3f6fb0", shoes: "#5a3a22", seed: 37,
    shirt: (g, w, h) => { g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 6; for (let x = 0; x < w; x += 36) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 36) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = "#3f6fb0"; g.fillRect(w / 2 - 70, 110, 140, h); for (const x of [w / 2 - 60, w / 2 + 50]) g.fillRect(x, 0, 14, 120); g.fillStyle = "#f5c542"; for (const x of [w / 2 - 53, w / 2 + 57]) { g.beginPath(); g.arc(x, 118, 8, 0, 7); g.fill(); } } });
  strawHat(ch); ch.name = "farmer"; return ch;
}
export function teacherRain() {
  const ch = makeChar({ skin: "#d9a57c", hair: "bun", hairColor: "#5b3421", lashes: true, glasses: true, shirtColor: "#ffd21f", sleeves: "long", pants: "#ffd21f", shoes: "#2f7a4a", seed: 23,
    shirt: (g, w, h) => { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(w / 2 - 3, 0, 6, h); g.fillStyle = "#2b2b2b"; for (let i = 0; i < 4; i++) { g.fillRect(w / 2 + 14, 40 + i * 48, 18, 8); } } });
  rainHat(ch); ch.name = "teacherRain"; return ch;
}

export const CAST = { hero, friend, coach, mom, giant, referee, mayor, teacher, grandma, grandmaPro, mailman, farmer, teacherRain };
