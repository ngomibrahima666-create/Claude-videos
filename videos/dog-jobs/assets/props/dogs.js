// DOG JOBS props: dog wardrobe (hats, glasses, tie, jersey, ref shirt, mail bag, items in the mouth),
// school bus, convertible, chalkboard, test paper, doghouse, bakery pieces, dollar bill.
// Dog local frame (lib.js dog): body centre (0,2,0) 1.8x1.6x3.2, head group at (0,3,1.7) skull 1.5x1.4x1.4, faces +z.
import * as THREE from "three";
import { M, rb, bx, cy, sp, at, tex } from "./lib.js";
import * as L from "./lib.js";
const shade = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return "#" + c.getHexString(); };

// ---------- dog with wardrobe slots ----------
// kind: "mail" | "chef" | "mayor" | "teacher" | "police" | "driver" | "player" | "ref" | "boss" | null
export function jobDog(col = "#c98a4b", o = {}) {
  const d = L.dog(col);
  const head = d.userData.head;
  d.userData.mouth = head.children[3];
  d.userData.wear = {};
  const W = d.userData.wear;
  const add = (name, obj, parent = head) => { parent.add(obj); W[name] = obj; obj.visible = false; return obj; };
  // --- hats (on the skull, top at y=0.7) ---
  { const g = new THREE.Group(), c = M("#2f5aa8", { roughness: 0.6 }); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.66, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), c); dome.scale.set(1.05, 0.55, 1.0); dome.position.y = 0.66; dome.castShadow = true; g.add(dome); const band = cy(0.7, 0.7, 0.16, c, 32); band.position.y = 0.72; g.add(band); const bill = rb(0.95, 0.06, 0.6, M("#1d3a75"), 0.03); at(bill, 0, 0.68, 0.78, 0.1); g.add(bill); const badge = rb(0.34, 0.24, 0.04, M("#ffd24a", { metalness: 0.7, roughness: 0.3 }), 0.03); at(badge, 0, 0.86, 0.68); g.add(badge); add("mailCap", g); }
  { const g = new THREE.Group(), w = M("#ffffff", { roughness: 0.8 }); const band = cy(0.66, 0.66, 0.34, w, 32); band.position.y = 0.86; g.add(band); const puff = cy(0.78, 0.6, 0.85, w, 32); puff.position.y = 1.42; g.add(puff); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const p = sp(0.36, w, 16, 12); p.position.set(Math.cos(a) * 0.45, 1.9, Math.sin(a) * 0.45); g.add(p); } const top = sp(0.45, w, 20, 14); top.position.y = 2.0; g.add(top); add("toque", g); }
  { const g = new THREE.Group(), blk = M("#1b1b1f", { roughness: 0.35 }); const brim = cy(0.95, 0.95, 0.07, blk, 40); brim.position.y = 0.74; g.add(brim); const crown = cy(0.55, 0.58, 1.0, blk, 40); crown.position.y = 1.26; g.add(crown); const band = cy(0.59, 0.59, 0.18, M("#c62828", { roughness: 0.4 }), 40); band.position.y = 0.88; g.add(band); add("topHat", g); }
  { const g = new THREE.Group(), c = M("#1c2a4a", { roughness: 0.5 }); const crown = cy(0.78, 0.66, 0.5, c, 32); crown.position.y = 0.95; g.add(crown); const band = cy(0.67, 0.67, 0.18, M("#111"), 32); band.position.y = 0.76; g.add(band); const bill = rb(0.9, 0.06, 0.5, M("#111", { roughness: 0.3 }), 0.03); at(bill, 0, 0.72, 0.72, 0.15); g.add(bill); const badge = sp(0.16, M("#ffd24a", { metalness: 0.8, roughness: 0.25 }), 12, 8); badge.scale.z = 0.3; badge.position.set(0, 1.0, 0.74); g.add(badge); add("policeCap", g); }
  { const g = new THREE.Group(), c = M("#f5c542", { roughness: 0.5 }); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.68, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), c); dome.scale.set(1.05, 0.6, 1.0); dome.position.y = 0.66; g.add(dome); const bill = rb(0.95, 0.06, 0.62, c, 0.03); at(bill, 0, 0.68, 0.78, 0.1); g.add(bill); add("busCap", g); }
  // --- glasses (around the eyes x±0.35, y 0.22, z 0.8) ---
  { const g = new THREE.Group(), gm = M("#1a1a1a", { roughness: 0.3 }); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 24), gm); r.position.set(s * 0.35, 0.22, 0.86); g.add(r); const arm = bx(0.04, 0.04, 0.8, gm); arm.position.set(s * 0.6, 0.24, 0.48); g.add(arm); } const br = bx(0.26, 0.04, 0.04, gm); br.position.set(0, 0.26, 0.86); g.add(br); add("glasses", g); }
  { const g = new THREE.Group(), gm = M("#111", { roughness: 0.15, metalness: 0.4 }); for (const s of [-1, 1]) { const l = rb(0.5, 0.32, 0.06, gm, 0.08); l.position.set(s * 0.35, 0.22, 0.86); g.add(l); } const br = bx(0.3, 0.06, 0.05, gm); br.position.set(0, 0.28, 0.87); g.add(br); add("shades", g); }
  // --- body wear (children of the dog root) ---
  { const t = rb(0.32, 0.9, 0.08, M("#c62828", { roughness: 0.4 }), 0.04); at(t, 0, 1.75, 1.72); const k = rb(0.36, 0.22, 0.12, M("#a51f1f"), 0.04); k.position.y = 0.45; t.add(k); add("tie", t, d); }
  { const g = new THREE.Group(), bag = M("#7a4a26", { roughness: 0.7 }); const b = rb(0.4, 1.0, 1.4, bag, 0.1); at(b, 1.12, 1.9, 0.1); g.add(b); const flap = rb(0.44, 0.4, 1.44, M("#5e3618"), 0.08); at(flap, 1.14, 2.3, 0.1); g.add(flap); const strap = bx(1.95, 0.12, 0.25, bag); at(strap, 0, 2.82, 0.3); g.add(strap); const env = rb(0.06, 0.5, 0.8, M("#fffdf4"), 0.02); at(env, 1.36, 2.35, 0.2, 0, 0, 0.15); g.add(env); add("mailBag", g, d); }
  const band = (name, draw) => { const t = tex(256, 192, draw); const m = M("#fff", { map: t, roughness: 0.6 }); const plain = M(o.jerseyCol || "#d62d20", { roughness: 0.6 }); const j = rb(1.92, 1.66, 2.2, [m, m, plain, plain, plain, plain], 0.3); at(j, 0, 2.0, 0); add(name, j, d); };
  band("jersey", (g, w, h) => { g.fillStyle = o.jerseyCol || "#d62d20"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12); g.font = "900 120px sans-serif"; g.textAlign = "center"; g.fillText(o.num || "1", w / 2, 140); });
  band("refShirt", (g, w, h) => { g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1b1f"; for (let x = 0; x < w; x += 42) g.fillRect(x, 0, 21, h); });
  if (W.refShirt) { const pm = W.refShirt.material; W.refShirt.material = [pm[0], pm[1], pm[0], pm[0], pm[0], pm[0]]; }
  { const g = new THREE.Group(); const lan = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.03, 6, 24, Math.PI), M("#d62d20")); lan.rotation.set(0.3, 0, Math.PI); lan.position.set(0, 2.3, 1.62); g.add(lan); const wh = rb(0.32, 0.2, 0.24, M("#c9ced6", { metalness: 0.9, roughness: 0.2 }), 0.06); wh.position.set(0, 1.9, 1.78); g.add(wh); add("whistle", g, d); }
  { const g = new THREE.Group(), r = M("#c62828", { roughness: 0.4 }); const s = rb(0.3, 0.06, 2.4, r, 0.03); at(s, 0, 2.82, 0.1); g.add(s); const md = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), M("#f5c542", { metalness: 0.7, roughness: 0.25 })); md.position.set(0, 2.86, 0.4); md.rotation.x = -Math.PI / 2; g.add(md); add("sash", g, d); }
  // --- mouth items (snout bottom at head y -0.55, z ~1.2) ---
  { const e = rb(0.95, 0.05, 0.62, M("#fffdf4", { roughness: 0.7 }), 0.02); at(e, 0, -0.5, 1.45); const st = rb(0.2, 0.06, 0.2, M("#e53935"), 0.02); st.position.set(0.28, 0.02, 0.15); e.add(st); add("letter", e); }
  { const t = tex(256, 128, (g, w, h) => { g.fillStyle = "#7fbf7b"; g.fillRect(0, 0, w, h); g.strokeStyle = "#3e7a3a"; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = "#2f5e2c"; g.font = "900 70px sans-serif"; g.textAlign = "center"; g.fillText("$100", w / 2, 88); }); const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 0.55), M("#fff", { map: tex(4, 4, (g) => { g.fillStyle = "#7fbf7b"; g.fillRect(0, 0, 4, 4); }) })); b.material = [b.material, b.material, M("#fff", { map: t }), M("#fff", { map: t }), b.material, b.material]; at(b, 0, -0.5, 1.5); add("bill", b); }
  { const lf = loaf(); lf.scale.setScalar(0.55); at(lf, 0, -0.62, 1.5, 0, Math.PI / 2); add("bread", lf); }
  // --- angry brows (bulldog / opponents) ---
  { const g = new THREE.Group(), bm = M("#3a2414"); for (const s of [-1, 1]) { const b = rb(0.42, 0.1, 0.1, bm, 0.04); b.position.set(s * 0.34, 0.48, 0.74); b.rotation.z = s * 0.35; g.add(b); } add("brows", g); }
  d.userData.dress = (kinds) => { for (const k in W) W[k].visible = false; for (const k of kinds || []) if (W[k]) W[k].visible = true; };
  return d;
}
// pose helpers for dogs (deterministic)
export function dogReset(d) {
  d.visible = true; d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.position.set(0, 0, 0);
  d.userData.head.rotation.set(0, 0, 0); d.userData.tail.rotation.set(0, 0, 0); d.userData.mouth.scale.set(1, 1, 1);
  for (const l of d.userData.legs) l.rotation.set(0, 0, 0);
  d.userData.dress && d.userData.dress([]);
}
export function dogWalk(d, t, sp = 1) { const p = t * 9 * sp, a = Math.sin(p) * 0.5; const [fl, fr, bl, br] = d.userData.legs; fl.rotation.x = a; br.rotation.x = a; fr.rotation.x = -a; bl.rotation.x = -a; d.userData.tail.rotation.z = Math.sin(t * 16) * 0.5; d.userData.head.rotation.x = Math.sin(p * 2) * 0.03; }
export function dogRun(d, t, sp = 1) { dogWalk(d, t, sp * 1.7); for (const l of d.userData.legs) l.rotation.x *= 1.6; d.position.y += Math.abs(Math.sin(t * 15 * sp)) * 0.35; }
export function dogBark(d, t, f = 7) { const o = Math.max(0, Math.sin(t * f * Math.PI)); d.userData.mouth.scale.set(1, 1 + o * 7, 1 + o * 2); d.userData.head.rotation.x = -o * 0.18; }
export function dogWag(d, t) { d.userData.tail.rotation.z = Math.sin(t * 18) * 0.6; }

// ---------- bread loaf (~1.6 long) ----------
export function loaf(col = "#c98a3e") {
  const g = new THREE.Group(), m = M(col, { roughness: 0.75 });
  const b = sp(0.5, m, 24, 16); b.scale.set(1.6, 0.75, 0.95); b.position.y = 0.38; g.add(b);
  for (let i = -1; i <= 1; i++) { const s = rb(0.12, 0.06, 0.7, M(shade(col, 0.15)), 0.03); at(s, i * 0.36, 0.73, 0, 0, 0.5, 0); g.add(s); }
  return g;
}
export function baguette() { const g = new THREE.Group(), m = M("#d49a4c", { roughness: 0.75 }); const b = cy(0.2, 0.2, 2.6, m, 16); at(b, 0, 0.2, 0, 0, 0, Math.PI / 2); g.add(b); for (const s of [-1, 1]) { const e = sp(0.2, m, 12, 8); at(e, s * 1.3, 0.2, 0); g.add(e); } return g; }
export function croissant() { const g = new THREE.Group(), m = M("#d9963f", { roughness: 0.6 }); const t = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.18, 10, 20, Math.PI * 1.2), m); t.rotation.x = -Math.PI / 2; t.position.y = 0.18; t.castShadow = true; g.add(t); return g; }

// ---------- bakery counter with glass display (8 wide, 3.6 tall) ----------
export function bakeryCounter(w = 10) {
  const g = new THREE.Group(), wood = M("#8a5a30", { roughness: 0.6 }), top = M("#f1ebe0", { roughness: 0.35 });
  const body = rb(w, 3.2, 2.4, wood, 0.08); at(body, 0, 1.6, 0); g.add(body);
  const front = rb(w - 0.6, 2.4, 0.08, M("#fff", { map: tex(512, 128, (c, W, H) => { c.fillStyle = "#c95b4a"; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; for (let x = 0; x < W; x += 64) c.fillRect(x, 0, 32, H); }) }), 0.03); at(front, 0, 1.6, 1.22); g.add(front);
  const slab = rb(w + 0.3, 0.2, 2.7, top, 0.05); at(slab, 0, 3.3, 0); g.add(slab);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 1.4, 2.0), M("#dff3ff", { transparent: true, opacity: 0.22, roughness: 0.05 })); at(glass, -w * 0.15, 4.1, 0); g.add(glass);
  for (let i = 0; i < 4; i++) { const lf = loaf(["#c98a3e", "#b5732f", "#d9a050", "#a8662a"][i]); lf.scale.setScalar(0.7); at(lf, -w * 0.4 + i * 1.5, 3.42, 0.2); g.add(lf); }
  const reg = rb(1.4, 1.0, 1.0, M("#3b4450", { roughness: 0.4 }), 0.1); at(reg, w * 0.35, 3.9, 0); g.add(reg);
  const scr = rb(1.0, 0.6, 0.08, M("#9fe8a0", { emissive: "#5fd060", emissiveIntensity: 0.4 }), 0.03); at(scr, w * 0.35, 4.55, 0.3, -0.3); g.add(scr);
  return g;
}
// wall shelves full of bread (w wide)
export function breadShelf(w = 10) {
  const g = new THREE.Group(), wood = M("#a8743f", { roughness: 0.6 });
  for (const s of [-1, 1]) { const side = rb(0.3, 7.6, 1.6, wood, 0.05); at(side, s * w / 2, 3.8, 0); g.add(side); }
  for (const y of [0.4, 2.4, 4.4, 6.4]) { const sh = rb(w, 0.2, 1.6, wood, 0.04); at(sh, 0, y, 0); g.add(sh); }
  const back = bx(w, 7.6, 0.1, M("#d9b88a", { roughness: 0.8 })); at(back, 0, 3.8, -0.75); g.add(back);
  for (const [y, k] of [[0.5, 0], [2.5, 1], [4.5, 2], [6.5, 0]]) for (let i = 0; i < 5; i++) { const x = -w / 2 + 1.1 + i * (w - 2.2) / 4; const it = k === 0 ? loaf(["#c98a3e", "#b5732f", "#d9a050"][i % 3]) : k === 1 ? baguette() : croissant(); if (k === 1) it.scale.setScalar(0.65); if (k === 0) it.scale.setScalar(0.75); at(it, x, y + 0.1, 0); g.add(it); }
  return g;
}
export function sign(text, col = "#c95b4a", w = 8, h = 1.8, txt = "#fff8e8") {
  const t = tex(1024, Math.round(1024 * h / w), (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); c.strokeStyle = txt; c.lineWidth = 14; c.strokeRect(16, 16, W - 32, H - 32); c.fillStyle = txt; c.font = `900 ${Math.round(H * 0.58)}px Georgia, serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, W / 2, H / 2 + 6); });
  const m = rb(w, h, 0.2, [M(col), M(col), M(col), M(col), M("#fff", { map: t, roughness: 0.5 }), M(col)], 0.05); return m;
}

// ---------- chalkboard (12 x 6 on the wall, faces +z, bottom at y=0 of its group) ----------
export function chalkboard(lines = ["HUSS = ?"], grade = null) {
  const g = new THREE.Group();
  const t = tex(1024, 512, (c, W, H) => { c.fillStyle = "#2f4f3a"; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 40; i++) c.fillRect((i * 97) % W, (i * 53) % H, 80, 6); c.fillStyle = "#f4f4ec"; c.font = "700 78px 'Comic Sans MS', sans-serif"; c.textAlign = "left"; lines.forEach((l, i) => c.fillText(l, 60, 120 + i * 105)); if (grade) { c.strokeStyle = "#ff5a4a"; c.lineWidth = 16; c.beginPath(); c.arc(W - 200, H / 2 + 20, 150, 0, 7); c.stroke(); c.fillStyle = "#ff5a4a"; c.font = "900 230px sans-serif"; c.textAlign = "center"; c.fillText(grade, W - 200, H / 2 + 100); } });
  const fr = rb(12.6, 6.6, 0.3, M("#8a5a30", { roughness: 0.6 }), 0.08); at(fr, 0, 3.3, 0); g.add(fr);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), M("#fff", { map: t, roughness: 0.9 })); at(b, 0, 3.3, 0.16); g.add(b);
  const ledge = rb(12.6, 0.2, 0.6, M("#8a5a30"), 0.04); at(ledge, 0, 0.0, 0.3); g.add(ledge);
  for (let i = 0; i < 3; i++) { const ch = cy(0.06, 0.06, 0.5, M("#ffffff"), 8); at(ch, -4 + i * 0.8, 0.16, 0.35, 0, 0, Math.PI / 2); g.add(ch); }
  return g;
}
// test paper with a big red F (1.6 x 2.1), lies in its xz plane facing +y
export function testPaper(grade = "F") {
  const t = tex(256, 340, (c, W, H) => { c.fillStyle = "#fdfdf8"; c.fillRect(0, 0, W, H); c.strokeStyle = "#9cc3e6"; c.lineWidth = 2; for (let y = 60; y < H; y += 22) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.strokeStyle = "#e88"; c.beginPath(); c.moveTo(34, 0); c.lineTo(34, H); c.stroke(); c.fillStyle = "#333"; c.font = "700 20px sans-serif"; c.fillText("NAME: HUSS", 44, 40); for (let i = 0; i < 6; i++) c.fillRect(44, 80 + i * 44, 120 + (i * 37) % 60, 6); c.strokeStyle = "#e3241b"; c.lineWidth = 10; c.beginPath(); c.arc(190, 120, 52, 0, 7); c.stroke(); c.fillStyle = "#e3241b"; c.font = "900 96px sans-serif"; c.textAlign = "center"; c.fillText(grade, 190, 154); });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.1), M("#fff", { map: t, roughness: 0.8, side: THREE.DoubleSide })); p.castShadow = true;
  const g = new THREE.Group(); p.rotation.x = -Math.PI / 2; g.add(p); return g;
}

// ---------- doghouse (6 wide, 5.5 deep, ~6.6 tall, door faces +z) ----------
export function doghouse(col = "#c0504d", name = "HUSS") {
  const g = new THREE.Group(), W = 6, D = 5.5, H = 3.8;
  const wall = M("#fff", { map: tex(256, 256, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = "rgba(0,0,0,0.12)"; c.fillRect(0, i * 32 + 28, w, 4); } }), roughness: 0.75 });
  const wm = M(col, { roughness: 0.75 });
  // walls as 4 slabs so the inside is hollow (a kid fits inside)
  const T = 0.3;
  for (const [x, z, w, d] of [[-W / 2 + T / 2, 0, T, D], [W / 2 - T / 2, 0, T, D], [0, -D / 2 + T / 2, W, T]]) { const s = bx(w, H, d, wall); at(s, x, H / 2, z); g.add(s); }
  // front wall with an arched door hole
  const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H); sh.lineTo(-W / 2, H); sh.lineTo(-W / 2, 0);
  const hole = new THREE.Path(); hole.moveTo(-1.3, 0); hole.lineTo(-1.3, 1.9); hole.absarc(0, 1.9, 1.3, Math.PI, 0, true); hole.lineTo(1.3, 0); hole.lineTo(-1.3, 0); sh.holes.push(hole);
  const front = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }), wm); front.position.set(0, 0, D / 2 - T); front.castShadow = front.receiveShadow = true; g.add(front);
  const trimM = M("#ffffff", { roughness: 0.5 });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.12, 8, 24, Math.PI), trimM); at(arch, 0, 1.9, D / 2 + 0.02); g.add(arch);
  for (const s of [-1, 1]) { const p = bx(0.24, 1.9, 0.24, trimM); at(p, s * 1.42, 0.95, D / 2 + 0.02); g.add(p); }
  // gable roof
  const tri = new THREE.Shape(); tri.moveTo(-W / 2 - 0.5, 0); tri.lineTo(0, 2.6); tri.lineTo(W / 2 + 0.5, 0); tri.lineTo(-W / 2 - 0.5, 0);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: D + 0.8, bevelEnabled: false }), [M("#3d5c99", { roughness: 0.6 }), M("#2f4a80")]); roof.position.set(0, H, -D / 2 - 0.4); roof.castShadow = true; g.add(roof);
  const gb = new THREE.Shape(); gb.moveTo(-W / 2, 0); gb.lineTo(0, 2.3); gb.lineTo(W / 2, 0); gb.lineTo(-W / 2, 0);
  const gm = new THREE.Mesh(new THREE.ShapeGeometry(gb), wm); gm.position.set(0, H, D / 2 + 0.01); g.add(gm);
  const back = new THREE.Mesh(new THREE.ShapeGeometry(gb), wm); back.position.set(0, H, -D / 2 - 0.01); back.rotation.y = Math.PI; g.add(back);
  // name plate
  const np = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.7), M("#fff", { map: tex(256, 76, (c, w, h) => { c.fillStyle = "#f5e6c8"; c.fillRect(0, 0, w, h); c.strokeStyle = "#6b4a2f"; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); c.fillStyle = "#3a2414"; c.font = "900 50px Georgia, serif"; c.textAlign = "center"; c.fillText(name, w / 2, 56); }) })); at(np, 0, H + 0.8, D / 2 + 0.42); g.add(np);
  // floor + cushion inside
  const fl = bx(W - 2 * T, 0.12, D - 2 * T, M("#8a6a45")); at(fl, 0, 0.06, 0); g.add(fl);
  const cush = rb(3.4, 0.4, 2.6, M("#e57373", { roughness: 0.9 }), 0.18); at(cush, 0, 0.32, -0.6); g.add(cush);
  // food bowl outside
  const bowl = cy(0.6, 0.42, 0.42, M("#2a6fdb"), 20); at(bowl, 2.2, 0.21, D / 2 + 1.2); g.add(bowl);
  g.userData.inside = new THREE.Vector3(0, 0.12, 0.2);
  return g;
}

// ---------- school bus (~18 long, faces +x), open windows so passengers show ----------
export function schoolBus() {
  const g = new THREE.Group(), Y = M("#f6b800", { roughness: 0.35, metalness: 0.15 }), blk = M("#1d1d1f", { roughness: 0.5 }), chrome = M("#d6dbe0", { metalness: 0.9, roughness: 0.2 });
  const Lb = 17, Wb = 5.2, low = 1.0, belt = 3.6, roofY = 6.2;
  const lower = rb(Lb, belt - low, Wb, Y, 0.3); at(lower, -0.8, (low + belt) / 2, 0); g.add(lower);
  const hood = rb(3.0, 1.9, Wb - 0.4, Y, 0.4); at(hood, Lb / 2 + 0.6, 1.95, 0); g.add(hood);
  const roof = rb(Lb, 0.5, Wb, Y, 0.25); at(roof, -0.8, roofY, 0); g.add(roof);
  const stripe = bx(Lb + 0.05, 0.25, Wb + 0.05, blk); at(stripe, -0.8, 2.4, 0); g.add(stripe);
  // pillars between window gaps, both sides + front + back
  const nW = 6, x0 = -0.8 - Lb / 2, step = Lb / nW;
  for (const s of [-1, 1]) for (let i = 0; i <= nW; i++) { const p = bx(0.4, roofY - belt, 0.3, Y); at(p, x0 + i * step, (roofY + belt) / 2, s * (Wb / 2 - 0.15)); g.add(p); }
  // windshield: frame only, back wall solid
  for (const z of [-Wb / 2 + 0.2, Wb / 2 - 0.2]) { const p = bx(0.3, roofY - belt, 0.4, Y); at(p, -0.8 + Lb / 2 - 0.15, (roofY + belt) / 2, z); g.add(p); }
  const fglass = new THREE.Mesh(new THREE.PlaneGeometry(Wb - 0.8, roofY - belt - 0.3), M("#bfe4ff", { transparent: true, opacity: 0.15, roughness: 0.05 })); at(fglass, -0.8 + Lb / 2 - 0.1, (roofY + belt) / 2, 0, 0, Math.PI / 2); g.add(fglass);
  const backW = bx(0.3, roofY - belt, Wb, Y); at(backW, x0 + 0.15, (roofY + belt) / 2, 0); g.add(backW);
  // inside: floor + seats (dark)
  const floor = bx(Lb - 0.6, 0.2, Wb - 0.6, M("#5a5f66")); at(floor, -0.8, belt - 0.1, 0); g.add(floor);
  for (let i = 1; i < nW; i++) for (const s of [-1, 1]) { const st = rb(1.0, 1.4, 1.8, M("#2a5fa8", { roughness: 0.6 }), 0.15); at(st, x0 + i * step - 0.6, belt + 0.7, s * 1.2); g.add(st); }
  // wheel + driver seat
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 24), blk); at(wheel, -0.8 + Lb / 2 - 1.0, belt + 1.2, -1.2, 0, Math.PI / 2 - 0.5); g.add(wheel);
  // wheels
  for (const s of [-1, 1]) for (const x of [Lb / 2 - 2.6, -Lb / 2 + 2.2]) { const t = cy(1.0, 1.0, 0.8, blk, 22); at(t, x, 1.0, s * (Wb / 2 - 0.2), Math.PI / 2); g.add(t); const h = cy(0.5, 0.5, 0.84, chrome, 16); at(h, x, 1.0, s * (Wb / 2 - 0.2), Math.PI / 2); g.add(h); }
  // lights + SCHOOL BUS sign
  for (const s of [-1, 1]) { const hl = sp(0.3, M("#fff8e0", { emissive: "#fff0c0", emissiveIntensity: 0.4 }), 12, 8); at(hl, Lb / 2 + 2.12, 2.2, s * 1.6); g.add(hl); const rl = sp(0.25, M("#e53935", { emissive: "#a00", emissiveIntensity: 0.4 }), 12, 8); at(rl, -0.8 + Lb / 2 + 0.05, roofY - 0.1, s * 1.8); g.add(rl); }
  const bump = rb(0.4, 0.5, Wb, blk, 0.15); at(bump, Lb / 2 + 2.2, 1.1, 0); g.add(bump);
  for (const s of [-1, 1]) { const sg = sign("SCHOOL BUS", "#f6b800", 7, 0.9, "#111"); at(sg, -0.8, 3.0, s * (Wb / 2 + 0.06), 0, s > 0 ? 0 : Math.PI); g.add(sg); }
  g.userData.driver = new THREE.Vector3(-0.8 + Lb / 2 - 2.4, belt, -1.2); // dog stands here, facing +x
  g.userData.seats = Array.from({ length: nW - 1 }, (_, i) => new THREE.Vector3(x0 + (i + 1) * step - 1.4, belt, 1.2));
  return g;
}

// ---------- convertible (~8.4 long, faces +x), open top ----------
export function convertible(col = "#e8473a") {
  const g = new THREE.Group(), paint = M(col, { roughness: 0.28, metalness: 0.25 }), dark = M("#1d1d1f", { roughness: 0.6 }), chrome = M("#d6dbe0", { metalness: 0.9, roughness: 0.2 }), seatM = M("#efe3cf", { roughness: 0.6 });
  // tub: floor + 4 side walls (hollow cabin from x -2.6 .. 1.4)
  const nose = rb(3.0, 1.7, 3.6, paint, 0.5); at(nose, 2.7, 1.55, 0); g.add(nose);
  const tail = rb(1.6, 1.7, 3.6, paint, 0.5); at(tail, -3.4, 1.55, 0); g.add(tail);
  const floor = rb(4.4, 0.8, 3.6, paint, 0.3); at(floor, -0.6, 1.1, 0); g.add(floor);
  for (const s of [-1, 1]) { const side = rb(4.4, 1.0, 0.35, paint, 0.15); at(side, -0.6, 1.95, s * 1.62); g.add(side); }
  for (const x of [-2.0, 0.6]) { const seat = rb(1.0, 0.5, 3.0, seatM, 0.15); at(seat, x, 1.75, 0); g.add(seat); const back = rb(0.35, 1.3, 3.0, seatM, 0.15); at(back, x - 0.6, 2.4, 0); g.add(back); }
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), M("#bfe4ff", { transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide })); at(ws, 1.5, 2.9, 0, 0, Math.PI / 2, 0); ws.rotation.set(0, Math.PI / 2, 0); ws.rotateX(-0.45); g.add(ws);
  const wf = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 24), dark); at(wf, 1.15, 2.75, -0.75, 0, Math.PI / 2 - 0.4); g.add(wf);
  for (const s of [-1, 1]) {
    for (const x of [-2.7, 2.7]) { const tyre = cy(0.78, 0.78, 0.65, dark, 22); at(tyre, x, 0.78, s * 1.6, Math.PI / 2); g.add(tyre); const hub = cy(0.42, 0.42, 0.68, chrome, 16); at(hub, x, 0.78, s * 1.6, Math.PI / 2); g.add(hub); }
    const hl = rb(0.12, 0.45, 0.8, M("#fff8e0", { emissive: "#fff0c0", emissiveIntensity: 0.3 }), 0.06); at(hl, 4.18, 1.75, s * 1.15); g.add(hl);
  }
  for (const x of [-4.25, 4.25]) { const bump = rb(0.3, 0.45, 3.5, M("#3a3a3e", { roughness: 0.5 }), 0.15); at(bump, x, 0.95, 0); g.add(bump); }
  g.userData.driver = new THREE.Vector3(0.6, 1.5, -0.75); g.userData.back = new THREE.Vector3(-2.0, 1.5, 0.6);
  return g;
}

// ---------- classroom desk (coded, 4 wide) ----------
export function schoolDesk() {
  const g = new THREE.Group(), wood = M("#d9a86a", { roughness: 0.5 }), metal = M("#4a5560", { metalness: 0.5, roughness: 0.4 });
  const top = rb(4.0, 0.2, 2.4, wood, 0.05); at(top, 0, 3.0, 0); g.add(top);
  for (const x of [-1.8, 1.8]) for (const z of [-1.0, 1.0]) { const l = cy(0.08, 0.08, 2.9, metal, 8); at(l, x, 1.45, z); g.add(l); }
  return g;
}
// preview helper: a dog wearing a list of items
export function dressed(col, kinds, num, jerseyCol) { const d = jobDog(col, { num, jerseyCol }); d.userData.dress(kinds); return d; }
