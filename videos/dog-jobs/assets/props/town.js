 // Town props: houses, tree, street lamp, mailbox, car, fence, road segment.
import * as THREE from "three";
import { M, rb, bx, cy, sp, at, tex } from "./lib.js";
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const shade = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return "#" + c.getHexString(); };
const siding = (c) => tex(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(0, i * 16 + 13, w, 3); g.fillStyle = "rgba(255,255,255,0.10)"; g.fillRect(0, i * 16, w, 2); } }, [3, 2]);
const shingles = (c) => tex(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); const R = rnd(5); for (let y = 0; y < 16; y++) for (let x = 0; x < 9; x++) { g.fillStyle = `rgba(0,0,0,${0.04 + R() * 0.1})`; g.fillRect(x * 32 + (y % 2) * 16, y * 16, 30, 14); } }, [4, 3]);
// window with frame, mullions, sill, shutters; lit = warm glass for night
function windowUnit(w, h, shutter, lit) {
  const g = new THREE.Group(), white = M("#ffffff", { roughness: 0.4 });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M(lit ? "#ffd98a" : "#9fcbe8", { roughness: 0.08, metalness: 0.25, emissive: lit ? "#ffcf6a" : "#000000", emissiveIntensity: lit ? 0.6 : 0 }));
  glass.position.z = 0.02; g.add(glass);
  for (const [x, y, ww, hh] of [[0, h / 2 + 0.1, w + 0.4, 0.2], [0, -h / 2 - 0.1, w + 0.4, 0.2], [-w / 2 - 0.1, 0, 0.2, h + 0.4], [w / 2 + 0.1, 0, 0.2, h + 0.4], [0, 0, 0.12, h], [0, 0, w, 0.12]]) { const b = rb(ww, hh, 0.18, white, 0.04); at(b, x, y, 0.08); g.add(b); }
  const sill = rb(w + 0.7, 0.18, 0.45, white, 0.05); at(sill, 0, -h / 2 - 0.25, 0.22); g.add(sill);
  if (shutter) for (const s of [-1, 1]) { const sh = rb(0.55, h + 0.3, 0.12, M(shutter, { roughness: 0.5 }), 0.04); at(sh, s * (w / 2 + 0.5), 0, 0.06); g.add(sh); for (let i = 0; i < 5; i++) { const sl = bx(0.45, 0.05, 0.05, M(shade(shutter, -0.1))); at(sl, s * (w / 2 + 0.5), -h / 2 + 0.2 + i * (h / 5), 0.14); g.add(sl); } }
  return g;
}
// HOUSE: 2-storey suburban house, front faces +z, footprint 12 x 9, ~13 tall. v = 0..4 palette
const PAL = [["#f2dfc0", "#b8473f", "#2f5e8a"], ["#cfe2f5", "#3d5c99", "#ffffff"], ["#f5cfd8", "#6b3f8a", "#3b7a57"], ["#e1f0cf", "#8a5a3f", "#b8473f"], ["#fff1b0", "#2f7a4a", "#2f5e8a"]];
export function house(v = 0, lit = false) {
  const [wall, roofC, accent] = PAL[v % PAL.length];
  const g = new THREE.Group(), W = 12, D = 9, H = 8.4;
  const wm = M("#ffffff", { map: siding(wall), roughness: 0.75 });
  const body = bx(W, H, D, wm); at(body, 0, H / 2 + 0.6, 0); g.add(body);
  const found = rb(W + 0.3, 0.6, D + 0.3, M("#9a9a94", { roughness: 0.9 }), 0.05); at(found, 0, 0.3, 0); g.add(foun
d);
  // gable roof with overhang
  const tri = new THREE.Shape(); tri.moveTo(-W / 2 - 0.7, 0); tri.lineTo(0, 4.4); tri.lineTo(W / 2 + 0.7, 0); tri.lineTo(-W / 2 - 0.7, 0);
  const roofM = M("#ffffff", { map: shingles(roofC), roughness: 0.7 });
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: D + 1.4, bevelEnabled: false }), [roofM, M(shade(roofC, -0.12))]);
  roof.position.set(0, H + 0.6, -D / 2 - 0.7); roof.castShadow = true; g.add(roof);
  const gable = new THREE.Shape(); gable.moveTo(-W / 2, 0); gable.lineTo(0, 4.0); gable.lineTo(W / 2, 0); gable.lineTo(-W / 2, 0);
  const gm = new THREE.Mesh(new THREE.ShapeGeometry(gable), wm); gm.position.set(0, H + 0.6, D / 2 + 0.01); g.add(g
m);
  const trim = M("#ffffff", { roughness: 0.4 });
  for (const s of [-1, 1]) { const fascia = rb(Math.hypot(W / 2 + 0.7, 4.4) + 0.1, 0.3, 0.3, trim, 0.05); fascia.position.set(s * (W / 4 + 0.35), H + 0.6 + 2.2, D / 2 + 0.72); fascia.rotation.z = -s * Math.atan2(4.4, W / 2 + 0.7); g.add(fascia); }
  const roundW = new THREE.Mesh(new THREE.CircleGeometry(0.7, 28), M(lit ? "#ffd98a" : "#9fcbe8", { emissive: lit ? "#ffcf6a" : "#000", emissiveIntensity: lit ? 0.6 : 0, roughness: 0.1 })); at(roundW, 0, H + 2.4, D / 2 + 0.04); g.add(roundW);
  const rr = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.1, 8, 28), trim); at(rr, 0, H + 2.4, D / 2 + 0.06); g.add(rr);
  const chim = rb(1.3, 3.4, 1.3, M("#a0523d", { roughness: 0.8 }), 0.05); at(chim, 3.2, H + 3.6, -1.5); g.add(chim);  const cap = rb(1.6, 0.25, 1.6, M("#6b6b6b"), 0.04); at(cap, 3.2, H + 5.35, -1.5); g.add(cap);
  // corner boards
  for (const x of [-W / 2, W / 2]) { const cb = bx(0.3, H, 0.3, trim); at(cb, x, H / 2 + 0.6, D / 2); g.add(cb); }
  // door + porch
  const doorM = M(accent, { roughness: 0.45 });
  const door = rb(2.2, 4.0, 0.25, doorM, 0.06); at(door, -2.6, 2.6, D / 2 + 0.1); g.add(door);
  for (const [y, hh] of [[3.6, 1.2], [1.9, 1.6]]) { const pn = rb(1.6, hh, 0.08, M(shade(accent, 0.06)), 0.04); at(pn, -2.6, y, D / 2 + 0.25); g.add(pn); }
  const knob = sp(0.12, M("#d4b25a", { metalness: 0.9, roughness: 0.2 }), 12, 8); at(knob, -1.8, 2.5, D / 2 + 0.32); g.add(knob);
  for (const [x, w] of [[-3.95, 0.3], [-1.25, 0.3]]) { const f = bx(w, 4.4, 0.2, trim); at(f, x, 2.8, D / 2 + 0.1); g.add(f); }
  const head = bx(3.0, 0.3, 0.22, trim); at(head, -2.6, 4.85, D / 2 + 0.1); g.add(head);
  const porch = rb(5.2, 0.5, 2.8, M("#d9d4c8", { roughness: 0.85 }), 0.05); at(porch, -2.6, 0.85, D / 2 + 1.4); g.add(porch);
  const step = rb(3.2, 0.5, 1.2, M("#cfc9bc", { roughness: 0.85 }), 0.05); at(step, -2.6, 0.35, D / 2 + 3.2); g.add(step);
  const roofP = rb(5.6, 0.3, 3.0, M(shade(roofC, -0.05)), 0.05); at(roofP, -2.6, 7.3, D / 2 + 1.5); g.add(roofP);
  for (const x of [-4.9, -0.3]) { const col = cy(0.16, 0.16, 6.2, trim, 12); at(col, x, 4.15, D / 2 + 2.7); g.add(col); }
  const lamp = sp(0.18, M("#fff4d0", { emissive: "#ffd88a", emissiveIntensity: lit ? 1.2 : 0.2 }), 12, 8); at(lamp, -0.8, 3.8, D / 2 + 0.25); g.add(lamp);
  // windows
  for (const [x, y] of [[2.6, 2.9], [2.6, 7.0], [-2.6, 7.0]]) { const wu = windowUnit(2.2, 2.0, accent, lit && x >
0); at(wu, x, y, D / 2 + 0.01); g.add(wu); }
  for (const z of [-1.5, 1.8]) { const wu = windowUnit(1.6, 1.8, null, lit); at(wu, W / 2 + 0.01, 4.6, z, 0, Math.PI / 2); g.add(wu); }
  // bushes + flowers
  const R = rnd(v + 3);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85 + R() * 0.25, 1), M(["#3f9a3a", "#4caf50", "#378a33"][i % 3], { flatShading: true, roughness: 0.8 })); at(b, 0.8 + i * 1.5, 0.8, D / 2 + 0.9); b.castShadow = true; g.add(b); }
  for (let i = 0; i < 5; i++) { const f = sp(0.16, M(["#ff6f91", "#ffd23f", "#ffffff", "#c77dff"][i % 4]), 8, 6); at(f, 0.9 + i * 1.2, 1.55, D / 2 + 1.5); g.add(f); }
  // walkway
  const path = bx(2.2, 0.06, 6, M("#d8d2c4", { roughness: 0.9 })); at(path, -2.6, 0.03, D / 2 + 6.6); g.add(path);
  return g;
}
// TREE (~9 tall) â€” trunk + 5 rounded canopy lumps
export function tree(seed = 1) {
  const g = new THREE.Group(), R = rnd(seed);
  const trunk = cy(0.35, 0.55, 4.4, M("#7a5233", { roughness: 0.9 }), 10); at(trunk, 0, 2.2, 0); g.add(trunk);
  for (const [x, z, r] of [[0.9, 0.3, 0.5], [-0.8, -0.2, 0.45]]) { const br = cy(0.12, 0.2, 1.6, M("#7a5233"), 8); at(br, x * 0.6, 3.7, z * 0.6, 0, 0, -x * 0.6); g.add(br); }
  const cols = ["#4caf50", "#43a047", "#5cbf60", "#3d9a40"];
  for (let i = 0; i < 6; i++) { const r = 1.5 + R() * 0.7; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), M(cols[i % 4], { roughness: 0.85 })); at(b, (R() - 0.5) * 2.2, 5.6 + R() * 1.8, (R() - 0.5) * 2.2); b.castShadow = true; b.receiveShadow = true; g.add(b); }
  return g;
}
// STREET LAMP (~8 tall), arm towards +z
export function streetLamp(on = false) {
  const g = new THREE.Group(), iron = M("#2f3438", { metalness: 0.5, roughness: 0.4 });
  const base = cy(0.35, 0.45, 0.6, iron, 14); at(base, 0, 0.3, 0); g.add(base);
  const pole = cy(0.12, 0.16, 7.4, iron, 12); at(pole, 0, 4.0, 0); g.add(pole);
  const arm = cy(0.07, 0.07, 1.4, iron, 8); at(arm, 0, 7.6, 0.6, Math.PI / 2); g.add(arm);
  const hood = cy(0.2, 0.6, 0.45, iron, 16); at(hood, 0, 7.55, 1.25); g.add(hood);
  const glow = sp(0.32, M("#fff7d6", { emissive: "#ffe7a0", emissiveIntensity: on ? 2.2 : 0.35 }), 14, 10); at(glow, 0, 7.25, 1.25); g.add(glow);
  return g;
}
// MAILBOX
export function mailbox(col = "#2b6cb0") {
  const g = new THREE.Group();
  const post = rb(0.25, 2.6, 0.25, M("#6b4a2f"), 0.04); at(post, 0, 1.3, 0); g.add(post);
  const box = new THREE.Group(); at(box, 0, 2.85, 0); g.add(box);
  const b1 = rb(0.8, 0.6, 1.3, M(col, { roughness: 0.4 }), 0.06); box.add(b1);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.3, 20, 1, false, 0, Math.PI), M(col, { roughness: 0.4 })); at(top, 0, 0.3, 0, Math.PI / 2, 0, Math.PI / 2); top.rotation.set(Math.PI / 2, Math.PI / 2, 0); box.add(to
p);
  const flag = rb(0.06, 0.5, 0.25, M("#e53935"), 0.02); at(flag, 0.45, 0.35, -0.2); box.add(flag);
  return g;
}
// CAR (~8.4 long, facing +x)
export function car(col = "#e8473a") {
  const g = new THREE.Group(), paint = M(col, { roughness: 0.28, metalness: 0.25 }), glass = M("#24364a", { roughness: 0.08, metalness: 0.6 }), dark = M("#1d1d1f", { roughness: 0.6 }), chrome = M("#d6dbe0", { metalness: 0.9, roughness: 0.2 });
  const body = rb(8.4, 1.7, 3.6, paint, 0.55); at(body, 0, 1.55, 0); g.add(body);
  const cab = rb(4.6, 1.5, 3.3, paint, 0.5); at(cab, -0.5, 2.95, 0); g.add(cab);
  const win = rb(4.35, 1.15, 3.36, glass, 0.42); at(win, -0.5, 3.0, 0); g.add(win);
  const pillar = rb(0.25, 1.2, 3.38, paint, 0.08); at(pillar, -0.4, 3.0, 0); g.add(pillar);
  for (const s of [-1, 1]) {
    for (const x of [-2.7, 2.7]) { const tyre = cy(0.78, 0.78, 0.65, dark, 22); at(tyre, x, 0.78, s * 1.6, Math.PI / 2); g.add(tyre); const hub = cy(0.42, 0.42, 0.68, chrome, 16); at(hub, x, 0.78, s * 1.6, Math.PI / 2); g.add(hub); }    const hl = rb(0.12, 0.45, 0.8, M("#fff8e0", { emissive: "#fff0c0", emissiveIntensity: 0.3 }), 0.06); at(hl, 4.18, 1.75, s * 1.15); g.add(hl);
    const tl = rb(0.12, 0.4, 0.7, M("#d32f2f", { emissive: "#a00", emissiveIntensity: 0.3 }), 0.06); at(tl, -4.18, 1.8, s * 1.2); g.add(tl);
    const mirror = rb(0.4, 0.3, 0.3, paint, 0.08); at(mirror, 1.6, 2.5, s * 1.95); g.add(mirror);
    const handle = rb(0.5, 0.08, 0.06, chrome, 0.02); at(handle, 0.2, 2.0, s * 1.82); g.add(handle);
  }
  for (const x of [-4.25, 4.25]) { const bump = rb(0.3, 0.45, 3.5, M("#3a3a3e", { roughness: 0.5 }), 0.15); at(bump, x, 0.95, 0); g.add(bump); }
  const grille = rb(0.1, 0.5, 1.4, dark, 0.05); at(grille, 4.22, 1.45, 0); g.add(grille);
  return g;
}
// FENCE (picket, length L along x)
export function fence(L = 12, col = "#ffffff") {
  const g = new THREE.Group(), m = M(col, { roughness: 0.6 });
  for (let x = -L / 2; x <= L / 2 + 0.01; x += 0.7) { const p = rb(0.32, 2.0, 0.14, m, 0.05); at(p, x, 1.0, 0); g.add(p); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.32, 4), m); at(tip, x, 2.15, 0, 0, Math.PI / 4); tip.castShadow = true; g.add(tip); }
  for (const y of [0.6, 1.5]) { const r = bx(L + 0.4, 0.18, 0.1, m); at(r, 0, y, -0.1); g.add(r); }
  return g;
}
// ROAD SEGMENT (length L along x): asphalt, yellow dashes, curbs, sidewalks (sidewalk z: -7.5..-4 and 4..7.5)
export function road(L = 60) {
  const g = new THREE.Group();
  const asphalt = tex(512, 256, (c, w, h) => { c.fillStyle = "#4a4d55"; c.fillRect(0, 0, w, h); const R = rnd(3); for (let i = 0; i < 2500; i++) { c.fillStyle = R() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.07)"; c.fillRect(R() * w, R() * h, 2, 2); } c.fillStyle = "#f2c94c"; for (let i = 0; i < 4; i++) c.fillRect(i * 128 + 20, h / 2 - 5, 80, 10); c.fillStyle = "rgba(255,255,255,0.85)"; c.fillRect(0, 10, w, 5); c.fillRect(0, h - 15, w, 5); }, [L / 16, 1]);
  const ro = new THREE.Mesh(new THREE.PlaneGeometry(L, 8), M("#ffffff", { map: asphalt, roughness: 0.85 })); ro.rotation.x = -Math.PI / 2; ro.position.y = 0.02; ro.receiveShadow = true; g.add(ro);
  const walk = tex(128, 128, (c, w, h) => { c.fillStyle = "#d9d9d3"; c.fillRect(0, 0, w, h); c.strokeStyle = "#bdbdb6"; c.lineWidth = 3; c.strokeRect(1, 1, w - 2, h - 2); }, [L / 3.5, 1]);
  for (const s of [-1, 1]) {
    const curb = rb(L, 0.4, 0.4, M("#c4c4be", { roughness: 0.8 }), 0.05); at(curb, 0, 0.2, s * 4.2); g.add(curb);
    const sw = new THREE.Mesh(new THREE.BoxGeometry(L, 0.35, 3.4), M("#ffffff", { map: walk, roughness: 0.85 })); at(sw, 0, 0.17, s * 6.0); sw.receiveShadow = true; g.add(sw);
  }
  return g;
}
