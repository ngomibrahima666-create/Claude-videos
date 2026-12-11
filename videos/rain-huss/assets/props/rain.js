// RAIN HUSS props — each one checked alone in preview/ before use. Units: studs, props sit on y=0.
import * as THREE from "three";
import { M, rb, bx, cy, sp, at, tex } from "./lib.js";
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------- RAIN CLOUD (grey puffs, ~7 wide, centred at y=0, flat bottom) ----------
export function rainCloud(col = "#8e98a8", seed = 3) {
  const g = new THREE.Group(), m = M(col, { roughness: 0.95 }), r = rnd(seed);
  const puffs = [[0, 0.9, 0, 1.6], [-1.7, 0.5, 0.2, 1.2], [1.7, 0.55, -0.1, 1.25], [-0.8, 1.6, -0.2, 1.1], [0.9, 1.5, 0.2, 1.15], [-2.9, 0.2, 0, 0.8], [2.9, 0.25, 0.1, 0.85], [0, 0.4, 1.0, 1.1], [0, 0.5, -1.0, 1.1]];
  for (const [x, y, z, s] of puffs) { const p = sp(s * (0.95 + r() * 0.1), m, 20, 14); at(p, x, y, z); p.scale.y = 0.8; g.add(p); }
  const base = cy(2.9, 2.9, 0.5, m, 28); base.scale.z = 0.55; at(base, 0, 0.0, 0); g.add(base);
  return g;
}
// ---------- UMBRELLA (radius r, pole along +y, handle hook at the bottom; userData.grip = local hand point) ----------
export function umbrella(r = 2.2, c1 = "#e53935", c2 = "#ffffff") {
  const g = new THREE.Group(), n = 8;
  const H = r * 1.25;
  for (let i = 0; i < n; i++) {
    const geo = new THREE.ConeGeometry(r, r * 0.45, 2, 1, true, (i / n) * Math.PI * 2, (Math.PI * 2) / n);
    const p = new THREE.Mesh(geo, M(i % 2 ? c2 : c1, { roughness: 0.5, side: THREE.DoubleSide })); p.castShadow = true; at(p, 0, H, 0); g.add(p);
  }
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const t = sp(0.06, M("#333"), 8, 6); at(t, Math.sin(a) * r, H - r * 0.225, Math.cos(a) * r); g.add(t); }
  const top = sp(0.1, M("#333"), 10, 8); at(top, 0, H + r * 0.25, 0); g.add(top);
  const pole = cy(0.05, 0.05, H, M("#3a3a3a", { metalness: 0.6, roughness: 0.3 }), 10); at(pole, 0, H / 2, 0); g.add(pole);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 16, Math.PI), M("#5a3420", { roughness: 0.5 })); at(hook, 0.22, 0.02, 0, 0, 0, Math.PI); hook.castShadow = true; g.add(hook);
  g.userData.grip = new THREE.Vector3(0, 0.6, 0);
  return g;
}
// ---------- ROWBOAT (length ~8 along x, bow at +x, gunwale y=1.6, seat top y~1.37) ----------
export function rowboat(col = "#2f80c9") {
  const g = new THREE.Group(), paint = M(col, { roughness: 0.45 }), wood = M("#b9874f", { roughness: 0.7 }), white = M("#f4f4f4", { roughness: 0.5 });
  const hull = rb(6.6, 1.5, 3.2, paint, 0.45); at(hull, -0.6, 0.85, 0); g.add(hull);
  const bow = rb(2.3, 1.5, 2.3, paint, 0.45); at(bow, 2.6, 0.85, 0, 0, Math.PI / 4); bow.scale.set(1, 1, 1); g.add(bow);
  const floor = rb(6.0, 0.1, 2.6, wood, 0.04); at(floor, -0.6, 1.58, 0); g.add(floor);
  const bfloor = rb(1.7, 0.1, 1.7, wood, 0.04); at(bfloor, 2.6, 1.58, 0, 0, Math.PI / 4); g.add(bfloor);
  const stripe = rb(6.7, 0.2, 3.3, white, 0.08); at(stripe, -0.6, 1.25, 0); g.add(stripe);
  for (const x of [-2.6, 0.0]) { const st = rb(0.8, 0.14, 2.9, wood, 0.04); at(st, x, 1.72, 0); g.add(st); }
  g.userData.oars = [];
  for (const s of [-1, 1]) {
    const o = new THREE.Group(); at(o, -1.2, 1.75, s * 1.6); g.add(o); g.userData.oars.push(o);
    const sh = cy(0.07, 0.07, 4.2, wood, 8); at(sh, 0, -0.84, s * 1.89, s * 1.99); o.add(sh);
    const bl = rb(0.6, 1.1, 0.06, wood, 0.03); at(bl, 0, -1.65, s * 3.7, s * 1.99); o.add(bl);
  }
  g.userData.seatY = 1.79;
  return g;
}
// ---------- POOL (in-ground, w x d, rim on y=0; userData.set("water"|"sand")) ----------
export function pool(w = 12, d = 7) {
  const g = new THREE.Group(), tileM = M("#ffffff", { map: tex(128, 128, (q, W, H) => { q.fillStyle = "#e9f5fb"; q.fillRect(0, 0, W, H); q.strokeStyle = "#b9d4e2"; q.lineWidth = 3; for (let i = 0; i <= 4; i++) { q.beginPath(); q.moveTo(i * 32, 0); q.lineTo(i * 32, H); q.stroke(); q.beginPath(); q.moveTo(0, i * 32); q.lineTo(W, i * 32); q.stroke(); } }, [w / 1.5, 1]), roughness: 0.4 });
  const rimM = M("#f1ece2", { roughness: 0.7 }), depth = 1.6;
  for (const [x, z, sw, sd] of [[0, -d / 2 - 0.6, w + 2.4, 1.2], [0, d / 2 + 0.6, w + 2.4, 1.2], [-w / 2 - 0.6, 0, 1.2, d], [w / 2 + 0.6, 0, 1.2, d]]) { const r = rb(sw, 0.3, sd, rimM, 0.08); at(r, x, 0.15, z); g.add(r); }
  for (const [x, z, sw, sd, ry] of [[0, -d / 2, w, 0, 0], [0, d / 2, w, 0, Math.PI], [-w / 2, 0, d, 0, Math.PI / 2], [w / 2, 0, d, 0, -Math.PI / 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(sw, depth), tileM); at(p, x, -depth / 2, z, 0, ry); p.receiveShadow = true; g.add(p); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M("#9fd3ea")); at(floor, 0, -depth, 0, -Math.PI / 2); g.add(floor);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M("#3fb4e6", { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.82, map: tex(256, 256, (q, W, H) => { q.fillStyle = "#ffffff"; q.fillRect(0, 0, W, H); q.strokeStyle = "rgba(255,255,255,0.0)"; const r = rnd(5); for (let i = 0; i < 60; i++) { q.strokeStyle = "rgba(120,190,230,0.5)"; q.lineWidth = 3; q.beginPath(); const x = r() * W, y = r() * H; q.arc(x, y, 10 + r() * 20, 0.2, 2.2); q.stroke(); } }, [2, 1.2]) }));
  at(water, 0, -0.25, 0, -Math.PI / 2); g.add(water);
  const sandT = tex(256, 256, (q, W, H) => { q.fillStyle = "#e9c987"; q.fillRect(0, 0, W, H); const r = rnd(9); for (let i = 0; i < 3000; i++) { q.fillStyle = r() > 0.5 ? "rgba(180,140,70,0.35)" : "rgba(255,240,200,0.4)"; q.fillRect(r() * W, r() * H, 2, 2); } q.strokeStyle = "rgba(150,110,50,0.5)"; q.lineWidth = 2; for (let i = 0; i < 6; i++) { q.beginPath(); q.moveTo(0, 30 + i * 40); q.quadraticCurveTo(W / 2, 10 + i * 40, W, 30 + i * 40); q.stroke(); } }, [2, 1.2]);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M("#ffffff", { map: sandT, roughness: 0.95 })); at(sand, 0, -0.35, 0, -Math.PI / 2); sand.receiveShadow = true; g.add(sand);
  const ladder = new THREE.Group(); for (const s of [-0.5, 0.5]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 8, 16, Math.PI), M("#d8dde2", { metalness: 0.9, roughness: 0.2 })); at(r, s, 0.6, 0, 0, Math.PI / 2); ladder.add(r); const l = cy(0.06, 0.06, 1.6, M("#d8dde2", { metalness: 0.9, roughness: 0.2 }), 8); at(l, s, -0.2, 0.6); ladder.add(l); } at(ladder, w / 2 - 1.5, 0, -d / 2 - 0.1); g.add(ladder);
  g.userData.set = (k) => { water.visible = k === "water"; sand.visible = k === "sand"; };
  g.userData.set("water");
  return g;
}
// ---------- FISH (length ~1.2 along +x, centred) ----------
export function fish(col = "#ff8a1f") {
  const g = new THREE.Group(), m = M(col, { roughness: 0.35 });
  const body = sp(0.5, m, 20, 14); body.scale.set(1.2, 0.85, 0.55); g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 3), m); at(tail, -0.75, 0, 0, 0, 0, Math.PI / 2); tail.scale.z = 0.3; g.add(tail);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 3), m); at(fin, -0.05, 0.45, 0); fin.scale.z = 0.3; g.add(fin);
  for (const s of [-1, 1]) { const e = sp(0.12, M("#ffffff", { roughness: 0.2 }), 12, 8); at(e, 0.38, 0.12, s * 0.24); g.add(e); const p = sp(0.07, M("#111"), 10, 8); at(p, 0.45, 0.13, s * 0.3); g.add(p); }
  
  return g;
}
// ---------- CACTUS in a pot (~3.4 tall), face: userData.face(mood) "sad"|"happy" ----------
export function cactus() {
  const g = new THREE.Group(), green = M("#4caf50", { roughness: 0.6 });
  const pot = cy(0.9, 0.7, 1.1, M("#c8643b", { roughness: 0.7 }), 20); at(pot, 0, 0.55, 0); g.add(pot);
  const rim = cy(1.0, 1.0, 0.22, M("#b5552f", { roughness: 0.7 }), 20); at(rim, 0, 1.1, 0); g.add(rim);
  const body = cy(0.55, 0.55, 2.2, green, 16); at(body, 0, 2.2, 0); g.add(body); const tp = sp(0.55, green, 16, 10); at(tp, 0, 3.3, 0); g.add(tp);
  for (const s of [-1, 1]) { const a = cy(0.28, 0.28, 0.7, green, 12); at(a, s * 0.75, 2.2, 0, 0, 0, Math.PI / 2); g.add(a); const u = cy(0.28, 0.28, 0.8, green, 12); at(u, s * 1.05, 2.6, 0); g.add(u); const c = sp(0.28, green, 12, 8); at(c, s * 1.05, 3.0, 0); g.add(c); }
  const faceMat = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5 });
  const faceT = {};
  for (const mood of ["sad", "happy"]) faceT[mood] = tex(128, 128, (q, W, H) => { q.clearRect(0, 0, W, H); q.fillStyle = "#1a1a1a"; if (mood === "happy") { q.lineWidth = 7; q.strokeStyle = "#1a1a1a"; for (const x of [40, 88]) { q.beginPath(); q.arc(x, 52, 11, Math.PI, 0); q.stroke(); } q.beginPath(); q.arc(64, 72, 26, 0.1, Math.PI - 0.1); q.fillStyle = "#3a1010"; q.fill(); q.fillStyle = "rgba(255,110,140,0.6)"; for (const x of [24, 104]) { q.beginPath(); q.ellipse(x, 74, 12, 7, 0, 0, 7); q.fill(); } } else { for (const x of [40, 88]) { q.beginPath(); q.arc(x, 52, 8, 0, 7); q.fill(); } q.lineWidth = 6; q.strokeStyle = "#1a1a1a"; q.beginPath(); q.arc(64, 100, 18, Math.PI + 0.4, -0.4); q.stroke(); q.fillStyle = "rgba(90,180,255,0.9)"; q.beginPath(); q.ellipse(88, 76, 5, 10, 0, 0, 7); q.fill(); } });
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.9, 20, 1, true, -0.7, 1.4), faceMat); at(face, 0, 2.6, 0); g.add(face);
  g.userData.face = (m) => { faceMat.map = faceT[m]; faceMat.needsUpdate = true; };
  g.userData.face("happy");
  // spines
  const sm = M("#f4f1d0"); const r = rnd(4); for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, y = 1.3 + r() * 2.0; if (Math.cos(a) > 0.4 && y > 2.1 && y < 3.1) continue; const s = cy(0.015, 0.015, 0.18, sm, 4); at(s, Math.sin(a) * 0.6, y, Math.cos(a) * 0.6, Math.PI / 2, a); g.add(s); }
  return g;
}
// ---------- FLOWER (~1.6 tall); userData.set(k) 0 = wilted, 1 = bloom ----------
export function flower(col = "#ff4f9a", seed = 1) {
  const g = new THREE.Group(), stemM = M("#3f9a3a"), petal = M(col, { roughness: 0.5 });
  const pivot = new THREE.Group(); g.add(pivot);
  const stem = cy(0.06, 0.07, 1.4, stemM, 8); at(stem, 0, 0.7, 0); pivot.add(stem);
  const leaf = sp(0.22, stemM, 10, 6); leaf.scale.set(1.4, 0.3, 0.7); at(leaf, 0.2, 0.5, 0, 0, 0, 0.4); pivot.add(leaf);
  const head = new THREE.Group(); at(head, 0, 1.45, 0); pivot.add(head);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const p = sp(0.22, petal, 12, 8); p.scale.set(1.1, 0.35, 0.7); at(p, Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28, 0, -a); head.add(p); }
  const c = sp(0.16, M("#ffd23a"), 12, 8); c.scale.y = 0.6; head.add(c);
  head.rotation.x = 0.35;
  g.userData.set = (k) => { pivot.rotation.z = (1 - k) * 0.9; head.scale.setScalar(0.6 + 0.4 * k); petal.color.set(new THREE.Color("#8a6a3a").lerp(new THREE.Color(col), k)); stemM.color.set(new THREE.Color("#8a7a3a").lerp(new THREE.Color("#3f9a3a"), k)); };
  g.userData.set(1);
  return g;
}
// ---------- CLOTHESLINE (two T-posts 10 apart along x, 6 clothes) ----------
export function clothesline() {
  const g = new THREE.Group(), wood = M("#8a6a45", { roughness: 0.7 });
  for (const x of [-5, 5]) { const p = cy(0.12, 0.12, 6, wood, 10); at(p, x, 3, 0); g.add(p); const t = rb(0.2, 0.2, 1.6, wood, 0.05); at(t, x, 5.9, 0); g.add(t); }
  for (const z of [-0.6, 0.6]) { const rope = cy(0.025, 0.025, 10, M("#eeeeee"), 6); at(rope, 0, 5.85, z, 0, 0, Math.PI / 2); g.add(rope); }
  const items = [["shirt", "#ff7043", -3.6], ["sock", "#42a5f5", -2.0], ["shirt", "#fdd835", -0.4], ["towel", "#ab47bc", 1.4], ["sock", "#66bb6a", 2.9], ["shirt", "#ec407a", 4.0]];
  g.userData.cloth = [];
  for (const [k, col, x] of items) {
    const it = new THREE.Group(); at(it, x, 5.85, 0.6); g.add(it); g.userData.cloth.push(it);
    const m = M(col, { roughness: 0.85 });
    if (k === "shirt") { const b = rb(1.2, 1.4, 0.08, m, 0.04); at(b, 0, -0.8, 0); it.add(b); for (const s of [-1, 1]) { const sl = rb(0.45, 0.5, 0.08, m, 0.04); at(sl, s * 0.75, -0.35, 0, 0, 0, s * 0.5); it.add(sl); } }
    else if (k === "sock") { const b = rb(0.35, 0.9, 0.08, m, 0.04); at(b, 0, -0.5, 0); it.add(b); const f = rb(0.55, 0.3, 0.08, m, 0.04); at(f, 0.15, -0.95, 0); it.add(f); }
    else { const b = rb(1.3, 1.8, 0.06, m, 0.03); at(b, 0, -0.9, 0); it.add(b); }
    for (const s of [-1, 1]) { const pin = rb(0.08, 0.3, 0.1, M("#c9a16b"), 0.02); at(pin, s * 0.3, -0.05, 0.05); it.add(pin); }
  }
  return g;
}
// ---------- SIGN on two posts (text lines, red "no" circle option) ----------
export function sign(lines = ["NO", "HUSSING"], col = "#ffffff", noCircle = true, w = 5.2, h = 3.2) {
  const g = new THREE.Group(), wood = M("#7a5232", { roughness: 0.7 });
  for (const s of [-1, 1]) { const p = rb(0.3, 4.4, 0.3, wood, 0.06); at(p, s * (w / 2 - 0.5), 2.2, 0); g.add(p); }
  const t = tex(512, Math.round((512 * h) / w), (q, W, H) => { q.fillStyle = col; q.fillRect(0, 0, W, H); q.strokeStyle = "#c62828"; q.lineWidth = 18; q.strokeRect(9, 9, W - 18, H - 18);
    let x0 = W / 2; if (noCircle) { const r = H * 0.3; const cx = r + 40, cy0 = H / 2; q.lineWidth = 16; q.beginPath(); q.arc(cx, cy0, r, 0, 7); q.stroke(); q.fillStyle = "#e0701f"; q.beginPath(); q.arc(cx, cy0, r * 0.55, 0, 7); q.fill(); q.beginPath(); q.moveTo(cx - r * 0.7, cy0 - r * 0.7); q.lineTo(cx + r * 0.7, cy0 + r * 0.7); q.stroke(); x0 = cx + r + (W - cx - r) / 2; }
    q.fillStyle = "#1b1b1f"; q.textAlign = "center"; q.textBaseline = "middle"; let fs = Math.min(92, (H * 0.8) / lines.length); const avail = (noCircle ? W - (H * 0.6 + 40) - 30 : W - 60); q.font = `900 ${fs}px sans-serif`; for (const l of lines) { const mw = q.measureText(l).width; if (mw > avail) fs = Math.floor(fs * avail / mw); } q.font = `900 ${fs}px sans-serif`; lines.forEach((l, i) => q.fillText(l, x0, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.05)); });
  const board = rb(w, h, 0.25, [M("#ddd"), M("#ddd"), M("#ddd"), M("#ddd"), M("#ffffff", { map: t, roughness: 0.6 }), M("#ddd")], 0.06); at(board, 0, 4.4 + h / 2 - 0.6, 0.2); g.add(board);
  return g;
}
// ---------- SAFE (~2.4 cube, door on +z; userData.open(a)) ----------
export function safe() {
  const g = new THREE.Group(), steel = M("#596673", { metalness: 0.6, roughness: 0.35 }), dark = M("#2b3138", { metalness: 0.6, roughness: 0.4 }), gold = M("#f5c542", { metalness: 0.85, roughness: 0.25 });
  const box = rb(2.6, 2.8, 2.4, steel, 0.12); at(box, 0, 1.4, 0); g.add(box);
  const inner = bx(2.1, 2.3, 0.1, dark); at(inner, 0, 1.4, 1.16); g.add(inner);
  const hinge = new THREE.Group(); at(hinge, -1.12, 1.4, 1.25); g.add(hinge); g.userData.door = hinge;
  const door = rb(2.24, 2.44, 0.22, steel, 0.08); at(door, 1.12, 0, 0); hinge.add(door);
  const dial = cy(0.42, 0.42, 0.14, dark, 24); at(dial, 1.12, 0.25, 0.16, Math.PI / 2); hinge.add(dial);
  const knob = cy(0.12, 0.12, 0.2, gold, 12); at(knob, 1.12, 0.25, 0.26, Math.PI / 2); hinge.add(knob);
  const hdl = rb(0.12, 0.7, 0.12, gold, 0.05); at(hdl, 1.9, -0.5, 0.2); hinge.add(hdl);
  for (const x of [-0.9, 0.9]) { const f = cy(0.18, 0.18, 0.2, dark, 10); at(f, x, 0.1, 0.9); g.add(f); const f2 = cy(0.18, 0.18, 0.2, dark, 10); at(f2, x, 0.1, -0.9); g.add(f2); }
  g.userData.open = (a) => { hinge.rotation.y = -a; };
  return g;
}
// ---------- SUN (sky disc with rays and sunglasses) ----------
export function sun(r = 10) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: "#ffd23a", toneMapped: false });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 48), m); g.add(disc);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const ray = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.22, r * 0.55), new THREE.MeshBasicMaterial({ color: "#ffb21f", toneMapped: false })); at(ray, Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3, -0.05, 0, 0, a - Math.PI / 2); g.add(ray); }
  const glasses = new THREE.MeshBasicMaterial({ color: "#1a1a1a", toneMapped: false });
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CircleGeometry(r * 0.24, 24), glasses); at(l, s * r * 0.33, r * 0.15, 0.05); l.scale.y = 0.75; g.add(l); }
  const br = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.2, r * 0.06), glasses); at(br, 0, r * 0.2, 0.05); g.add(br);
  const smile = new THREE.Mesh(new THREE.RingGeometry(r * 0.32, r * 0.4, 24, 1, Math.PI + 0.5, Math.PI - 1.0), glasses); at(smile, 0, -r * 0.05, 0.05); g.add(smile);
  return g;
}
// ---------- WALL CALENDAR (~2.4 x 3); userData.set(n crossed days) ----------
export function calendar() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const draw = (n) => tex(256, 320, (q, W, H) => { q.fillStyle = "#ffffff"; q.fillRect(0, 0, W, H); q.fillStyle = "#e53935"; q.fillRect(0, 0, W, 64); q.fillStyle = "#fff"; q.font = "900 40px sans-serif"; q.textAlign = "center"; q.fillText("JULY", W / 2, 46);
    q.font = "700 20px sans-serif"; for (let d = 0; d < 31; d++) { const x = 22 + (d % 7) * 35, y = 96 + Math.floor(d / 7) * 46; q.fillStyle = "#333"; q.fillText(String(d + 1), x + 8, y + 18); q.fillStyle = "#ffb21f"; q.beginPath(); q.arc(x + 8, y + 34, 7, 0, 7); q.fill(); if (d < n) { q.strokeStyle = "#e53935"; q.lineWidth = 5; q.beginPath(); q.moveTo(x - 6, y); q.lineTo(x + 22, y + 44); q.moveTo(x + 22, y); q.lineTo(x - 6, y + 44); q.stroke(); } } });
  const cache = {};
  const page = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.0), mat); at(page, 0, 0, 0.03); g.add(page);
  const back = rb(2.5, 3.1, 0.05, M("#c9c9c9"), 0.02); g.add(back);
  const ring = cy(0.06, 0.06, 0.3, M("#444", { metalness: 0.7 }), 8); at(ring, 0, 1.55, 0.05, Math.PI / 2); g.add(ring);
  g.userData.set = (n) => { n = Math.round(n); if (!cache[n]) cache[n] = draw(n); mat.map = cache[n]; mat.needsUpdate = true; };
  g.userData.set(0);
  return g;
}
// ---------- WATER sheet (flood / puddles): w x d, top at y=0 ----------
export function waterSheet(w = 60, d = 30, col = "#4aa8dc") {
  const t = tex(256, 256, (q, W, H) => { q.fillStyle = "#ffffff"; q.fillRect(0, 0, W, H); const r = rnd(7); for (let i = 0; i < 70; i++) { q.strokeStyle = `rgba(150,200,235,${0.35 + r() * 0.3})`; q.lineWidth = 3; q.beginPath(); q.ellipse(r() * W, r() * H, 14 + r() * 20, 5 + r() * 6, 0, 0, 7); q.stroke(); } }, [w / 8, d / 8]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M(col, { map: t, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.86 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}
// ---------- FISH TANK insert for the town car (blue water block inside the cabin + 3 fish) ----------
export function carTank() {
  const g = new THREE.Group();
  const w = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 3.1), M("#4fc3f7", { transparent: true, opacity: 0.55, roughness: 0.05 })); at(w, -0.5, 2.95, 0); g.add(w);
  g.userData.fish = [];
  for (const [x, y, z, c] of [[-1.6, 3.0, 1.2, "#ff8a1f"], [0.2, 2.8, -1.2, "#ffd23a"], [0.9, 3.15, 1.2, "#ff5252"]]) { const f = fish(c); f.scale.setScalar(0.75); at(f, x, y, z); g.add(f); g.userData.fish.push(f); }
  const bub = M("#ffffff", { transparent: true, opacity: 0.7 }); for (const [x, y, z] of [[-1.2, 3.3, 1.3], [0.5, 3.4, -1.3], [1.3, 3.35, 1.3]]) { const b = sp(0.08, bub, 8, 6); at(b, x, y, z); g.add(b); }
  return g;
}
// ---------- FARM PLOT: crop rows (k: 0 = dry brown, 1 = green), 12 x 8 ----------
export function cropPlot(rows = 5, n = 8) {
  const g = new THREE.Group(), soil = M("#7a5232", { roughness: 0.95 });
  const ground = rb(13, 0.3, 9, soil, 0.1); at(ground, 0, 0.15, 0); g.add(ground);
  const plants = [], leafM = M("#4caf50", { roughness: 0.6 });
  for (let r = 0; r < rows; r++) { const ridge = rb(12, 0.35, 0.9, M("#6b4528", { roughness: 0.95 }), 0.15); at(ridge, 0, 0.4, -3.6 + r * 1.8); g.add(ridge);
    for (let i = 0; i < n; i++) { const p = new THREE.Group(); at(p, -5.25 + i * 1.5, 0.55, -3.6 + r * 1.8); g.add(p); plants.push(p);
      const st = cy(0.05, 0.06, 0.9, leafM, 6); at(st, 0, 0.45, 0); p.add(st); for (let k = 0; k < 4; k++) { const l = sp(0.25, leafM, 8, 6); l.scale.set(1.3, 0.25, 0.6); at(l, Math.cos(k * 1.6) * 0.22, 0.35 + k * 0.15, Math.sin(k * 1.6) * 0.22, 0, k * 1.6, 0.4); p.add(l); } } }
  g.userData.set = (k) => { leafM.color.set(new THREE.Color("#9a7a40").lerp(new THREE.Color("#4caf50"), k)); for (const p of plants) { p.scale.set(1, 0.55 + 0.45 * k, 1); p.rotation.z = (1 - k) * 0.35; } };
  g.userData.set(1);
  return g;
}
