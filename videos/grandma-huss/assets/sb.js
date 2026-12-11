// SailorBlox-style engine: blocky R6 avatars, cartoon faces, set builders, helpers.
// Everything is a pure function of time (no randomness except seeded).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js";
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const seg = (t, a, d) => clamp((t - a) / d, 0, 1);
export const eio = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
export const eout = (u) => 1 - Math.pow(1 - u, 3);
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// ---------------- materials / textures ----------------
const matCache = new Map();
export function std(c, o = {}) {
  const k = c + JSON.stringify(o);
  if (!o.noCache && matCache.has(k)) return matCache.get(k);
  const { noCache, ...rest } = o;
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.72, metalness: 0, ...rest });
  if (!noCache) matCache.set(k, m);
  return m;
}
export function ctex(w, h, draw, opts = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  return t;
}
export function tmat(w, h, draw, o = {}) {
  const { repeat, ...rest } = o;
  return new THREE.MeshStandardMaterial({ map: ctex(w, h, draw, { repeat }), roughness: 0.75, ...rest });
}
export function rbox(w, h, d, mat, r = 0.08) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}
export function box(w, h, d, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = true; m.receiveShadow = true; return m;
}
export function cyl(rt, rb, h, mat, seg = 32) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.castShadow = true; m.receiveShadow = true; return m;
}
export function sph(r, mat, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), mat); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; return m;
}
export function place(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }
// ---------------- cartoon faces ----------------
// e = { eyes: open|wide|happy|closed|sad|squint|sparkle, mouth: smile|grin|open|o|frown|flat|laugh|wobble|talk|smirk, brows: none|sad|angry|up, tears:0..1, blush, lashes, look:[dx,dy] }
function drawFace(g, W, H, e) {
  g.clearRect(0, 0, W, H);
  const cx = W / 2, ey = H * 0.44, dx = 86, lw = 9;
  const look = e.look || [0, 0];
  g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#111"; g.lineWidth = lw;
  if (e.blush) { g.fillStyle = "rgba(255,90,120,0.55)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 140, ey + 92, 44, 22, 0, 0, Math.PI * 2); g.fill(); } }
  for (const s of [-1, 1]) {
    const x = cx + s * dx;
    const kind = e.eyes || "open";
    if (kind === "happy") { g.beginPath(); g.arc(x, ey + 22, 40, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); continue; 
}
    if (kind === "closed") { g.beginPath(); g.arc(x, ey - 10, 40, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); continue; }
    const rx = kind === "wide" ? 54 : 44, ry = kind === "wide" ? 64 : kind === "squint" ? 22 : 54;
    g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    const pr = kind === "wide" ? 18 : kind === "squint" ? 20 : 30;
    const px = x + look[0] * 16 + s * (kind === "wide" ? 0 : 4), py = ey + look[1] * 14 + (kind === "squint" ? 0 : 6);
    g.fillStyle = "#111"; g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
    if (kind === "sparkle") { g.fillStyle = "#fff"; g.beginPath(); g.arc(px - 10, py - 10, 12, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(px + 12, py + 10, 6, 0, Math.PI * 2); g.fill(); }
    else { g.fillStyle = "#fff"; g.beginPath(); g.arc(px - 9, py - 10, 8, 0, Math.PI * 2); g.fill(); }
    if (e.lashes) { g.lineWidth = 8; for (const k of [-0.5, 0, 0.5]) { const a = -Math.PI / 2 + k * 0.9 + s * 0.35; g.beginPath(); g.moveTo(x + Math.cos(a) * rx, ey + Math.sin(a) * ry); g.lineTo(x + Math.cos(a) * (rx + 18), ey + Math.sin(a) * (ry + 16)); g.stroke(); } g.lineWidth = lw; }
    if (kind === "sad") { g.fillStyle = "#111"; }
  }
  // brows
  const br = e.brows || (e.eyes === "sad" ? "sad" : "none");
  if (br !== "none") {
    g.lineWidth = 12;
    for (const s of [-1, 1]) {
      const x = cx + s * dx, y = ey - 88;
      const tilt = br === "sad" ? -s * 16 : br === "angry" ? s * 18 : 0, up = br === "up" ? -14 : 0;
      g.beginPath(); g.moveTo(x - 40, y + up + tilt); g.lineTo(x + 40, y + up - tilt); g.stroke();
    }
    g.lineWidth = lw;
  }
  // mouth
  const my = H * 0.78, m = e.mouth || "smile";
  g.lineWidth = 10;
  if (m === "smile") { g.beginPath(); g.arc(cx, my - 46, 52, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
  else if (m === "smirk") { g.beginPath(); g.moveTo(cx - 40, my); g.quadraticCurveTo(cx + 10, my + 14, cx + 48, my - 16); g.stroke(); }
  else if (m === "frown") { g.beginPath(); g.arc(cx, my + 40, 46, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
  else if (m === "flat") { g.beginPath(); g.moveTo(cx - 34, my); g.lineTo(cx + 34, my); g.stroke(); }
  else if (m === "wobble") { g.beginPath(); g.moveTo(cx - 46, my); for (let i = 0; i <= 8; i++) g.lineTo(cx - 46 + i * 11.5, my + (i % 2 ? -8 : 8)); g.stroke(); }
  else if (m === "o") { g.fillStyle = "#2a0a0a"; g.beginPath(); g.ellipse(cx, my, 20, 26, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
  else if (m === "grin" || m === "laugh" || m === "open" || m === "talk") {
    const w = m === "grin" ? 78 : m === "laugh" ? 70 : m === "talk" ? 40 : 46, h = m === "grin" ? 50 : m === "laugh" ? 70 : m === "talk" ? 30 : 56;
    g.fillStyle = "#3a0d12"; g.beginPath();
    if (m === "grin" || m === "laugh") { g.moveTo(cx - w, my - h * 0.35); g.quadraticCurveTo(cx, my - h * 0.55, cx + w, my - h * 0.35); g.quadraticCurveTo(cx + w * 0.8, my + h, cx, my + h); g.quadraticCurveTo(cx - w * 0.8, my + h, cx - w, my - h * 0.35); }
    else g.ellipse(cx, my + 4, w, h / 2 + 6, 0, 0, Math.PI * 2);
    g.closePath(); g.fill();
    if (m === "grin" || m === "laugh") { g.save(); g.clip(); g.fillStyle = "#fff"; g.fillRect(cx - w, my - h * 0.6, w * 2, h * 0.45); g.fillStyle = "#e0506a"; g.beginPath(); g.ellipse(cx, my + h, w * 0.5, h * 0.4, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    else { g.save(); g.clip(); g.fillStyle = "#e0506a"; g.beginPath(); g.ellipse(cx, my + h * 0.55, w * 0.7, h * 0.35, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    g.stroke();
  }
  if (e.tears) {
    g.fillStyle = `rgba(90,180,255,${0.85 * e.tears})`;
    for (const s of [-1, 1]) {
      const x = cx + s * dx + s * 10; g.beginPath(); g.moveTo(x - 14, ey + 40); g.lineTo(x + 14, ey + 40); g.lineTo(x + 10, ey + 40 + 150 * e.tears); g.lineTo(x - 10, ey + 40 + 150 * e.tears); g.closePath(); g.fill();
      g.beginPath(); g.arc(x, ey + 44 + 150 * e.tears, 14, 0, Math.PI * 2); g.fill();
    }
  }
}
const faceCache = new Map();
export function faceTex(e) {
  const k = JSON.stringify(e);
  if (!faceCache.has(k)) faceCache.set(k, ctex(1024, 480, (g, w, h) => drawFace(g, w, h, e)));
  return faceCache.get(k);
}
// ---------------- R6 avatar ----------------
// o = { skin, shirt: color or draw(g,w,h), shirtColor, pants, shoes, hair: long|pigtails|spiky|bun|slick|short|curly, hairColor, sleeves: long|short, lashes }
export function makeChar(o) {
  const root = new THREE.Group();
  const skinBase = new THREE.Color(o.skin || "#f1c9a0");
  const skin = new THREE.MeshStandardMaterial({ color: skinBase.clone(), roughness: 0.6 });
  const shirtC = o.shirtColor || "#4a7bd8";
  const shirtM = std(shirtC, { noCache: true });
  const front = typeof o.shirt === "function" ? tmat(256, 256, (g, w, h) => { g.fillStyle = shirtC; g.fillRect(0, 0, w, h); o.shirt(g, w, h); }) : shirtM;
  const torsoMats = [shirtM, shirtM, shirtM, shirtM, front, shirtM];
  const pantsM = std(o.pants || "#2c3e63", { noCache: true });
  const hips = new THREE.Group(); hips.position.y = 2; root.add(hips);
  const torso = rbox(2, 2, 1, torsoMats, 0.1); torso.position.y = 1; hips.add(torso);
  // legs
  const legs = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.5, 0, 0); hips.add(p);
    const l = rbox(0.96, 2, 0.96, pantsM, 0.1); l.position.y = -1; p.add(l);
    const sh = rbox(1.0, 0.35, 1.06, std(o.shoes || "#222"), 0.1); sh.position.set(0, -1.83, 0.04); p.add(sh);
    legs.push(p);
  }
  // arms
  const arms = [];
  const sleeveLen = o.sleeves === "short" ? 0.9 : 1.75;
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 1.5, 1.92, 0); hips.add(p);
    const sl = rbox(0.96, sleeveLen, 0.96, shirtM, 0.1); sl.position.y = -sleeveLen / 2 + 0.05; p.add(sl);
    const hl = 2 - sleeveLen; const hd = rbox(0.9, hl + 0.05, 0.9, skin, 0.1); hd.position.y = -sleeveLen - hl / 2 + 0.05; p.add(hd);
    arms.push(p);
  }
  // head
  const neck = new THREE.Group(); neck.position.y = 2; hips.add(neck);
  const head = new THREE.Group(); head.position.y = 0.05; neck.add(head);
  const prof = []; const R = 0.62, HH = 1.18, rr = 0.2;
  prof.push(new THREE.Vector2(0, 0));
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2); prof.push(new THREE.Vector2(R - rr + Math.cos(a) * rr, rr + Math.sin(a) * rr)); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); prof.push(new THREE.Vector2(R - rr + Math.cos(a) * rr, HH - rr + Math.sin(a) * rr)); }
  prof.push(new THREE.Vector2(0, HH));
  const hm = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), skin); hm.castShadow = true; hm.receiveShadow = true; head.add(hm);
  // face decal: front half cylinder (straight part)
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex({}), emissive: "#ffffff", emissiveMap: faceTex({}), emissiveIntensity: 0.32, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  const fg = new THREE.CylinderGeometry(R + 0.004, R + 0.004, HH - 2 * rr + 0.06, 40, 1, true, -Math.PI / 2, Math.PI);
  const fm = new THREE.Mesh(fg, faceMat); fm.position.y = HH / 2; head.add(fm);
  // hair
  const hairM = std(o.hairColor || "#3b2414", { roughness: 0.55, noCache: true });
  const hair = new THREE.Group(); head.add(hair);
  const cap = sph(0.7, hairM, 1, 0.62, 1.02); cap.position.y = HH - 0.12; hair.add(cap);
  const H = o.hair || "short";
  if (H === "long" || H === "pigtails" || H === "bun") {
    const bang = rbox(1.3, 0.34, 0.5, hairM, 0.15); bang.position.set(0, HH - 0.12, 0.42); bang.rotation.x = -0.25; hair.add(bang);
  }
  if (H === "long") {
    const back = rbox(1.42, 2.0, 0.5, hairM, 0.22); back.position.set(0, 0.25, -0.42); hair.add(back);
    for (const s of [-1, 1]) { const sd = rbox(0.34, 1.5, 0.95, hairM, 0.15); sd.position.set(s * 0.66, 0.55, -0.05); hair.add(sd); }
  } else if (H === "pigtails") {
    for (const s of [-1, 1]) {
      const pt = sph(0.36, hairM, 0.9, 1.4, 0.9); pt.position.set(s * 0.9, 0.55, -0.15); hair.add(pt);
      const bow = rbox(0.42, 0.24, 0.2, std(o.bow || "#ff4f9a"), 0.08); bow.position.set(s * 0.72, 0.98, -0.1); hair.add(bow);
    }
    const back = rbox(1.3, 0.9, 0.4, hairM, 0.18); back.position.set(0, 0.75, -0.45); hair.add(back);
  } else if (H === "bun") {
    const b = sph(0.38, hairM); b.position.set(0, HH + 0.38, -0.25); hair.add(b);
    const back = rbox(1.3, 0.9, 0.4, hairM, 0.18); back.position.set(0, 0.7, -0.45); hair.add(back);
  } else if (H === "spiky") {
    const r = rng(o.seed || 7);
    for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 6), hairM); const a = (i / 9) * Math.PI * 2; c.position.set(Math.cos(a) * 0.42, HH + 0.05, Math.sin(a) * 0.42); c.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); c.castShadow = true; hair.add(c); }
    const fr = rbox(1.25, 0.3, 0.4, hairM, 0.12); fr.position.set(0, HH - 0.1, 0.45); fr.rotation.x = -0.3; hair.add(fr);
  } else if (H === "slick") {
    cap.scale.set(1.01, 0.5, 1.05);
  } else if (H === "curly") {
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const b = sph(0.3, hairM); b.position.set(Math.cos(a) * 0.55, HH - 0.05 + (i % 2) * 0.1, Math.sin(a) * 0.55 - 0.05); hair.add(b); }
  } else {
    const back = rbox(1.3, 0.7, 0.35, hairM, 0.15); back.position.set(0, 0.85, -0.45); hair.add(back);
  }
  if (o.hat) { o.hat(head, HH); }
  root.traverse((m) => { if (m.isMesh) { m.castShadow = true; } });
  const ch = { root, hips, torso, legs, arms, neck, head, skin, skinBase, faceMat, faceKey: "", o, extras: {} };
  ch.face = (e) => { const k = JSON.stringify(e); if (k !== ch.faceKey) { ch.faceKey = k; faceMat.map = faceMat.emiss
iveMap = faceTex({ lashes: o.lashes, ...e }); faceMat.needsUpdate = true; } };
  ch.red = (k) => {
    const c = skinBase.clone().lerp(new THREE.Color("#f0140a"), clamp(k, 0, 1));
    skin.color.copy(c); skin.emissive.set("#ff1a0a"); skin.emissiveIntensity = 0.5 * clamp(k, 0, 1);
  };
  ch.reset = () => {
    root.visible = true; root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); hips.position.y = 2; hips.rotation.set(0, 0, 0);
    for (const p of [...arms, ...legs]) p.rotation.set(0, 0, 0);
    neck.rotation.set(0, 0, 0); ch.red(0); ch.face({});
    for (const k in ch.extras) ch.extras[k].visible = false;
  };
  return ch;
}
// ---------------- poses ----------------
export function idle(ch, t, amp = 1) {
  ch.hips.position.y = 2 + Math.sin(t * 2.2) * 0.025 * amp;
  ch.arms[0].rotation.z = -0.06 - Math.sin(t * 2.2) * 0.02 * amp; ch.arms[1].rotation.z = 0.06 + Math.sin(t * 2.2) * 0.02 * amp;
  ch.neck.rotation.y = Math.sin(t * 0.9) * 0.06 * amp; ch.neck.rotation.x = Math.sin(t * 1.3) * 0.03 * amp;
}
export function walk(ch, t, speed = 1) {
  const p = t * 7 * speed, a = Math.sin(p) * 0.6;
  ch.legs[0].rotation.x = a; ch.legs[1].rotation.x = -a; ch.arms[0].rotation.x = -a * 0.9; ch.arms[1].rotation.x = a * 0.9;
  ch.hips.position.y = 2 + Math.abs(Math.cos(p)) * 0.08;
}
export function sit(ch) {
  ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2; ch.hips.position.y = 2;
}
export function talk(ch, t, base, open = "talk") {
  // alternate mouth open/closed ~7 Hz
  const on = Math.sin(t * 22) > -0.1;
  ch.face({ ...base, mouth: on ? open : base.mouth || "smile" });
}
// ---------------- environment helpers ----------------
export function woodTex(c1 = "#a8743f", c2 = "#8d5f31") {
  return ctex(512, 512, (g, w, h) => {
    const r = rng(3); g.fillStyle = c1; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) { const off = (y % 2) * 150; for (let x = -1; x < 4; x++) {
      g.fillStyle = r() > 0.5 ? c1 : c2; g.fillRect(x * 180 + off, y * 64, 178, 62);
      g.strokeStyle = "rgba(0,0,0,0.15)"; g.lineWidth = 1; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x * 180 + off, y * 64 + 10 + k * 13 + r() * 4); g.lineTo(x * 180 + off + 178, y * 64 + 10 + k * 13 + r() * 4); g.stroke(); }
    } }
  }, { repeat: [1, 1] });
}
export function tileTex(c1 = "#e9edf2", c2 = "#cfd6de", n = 8) {
  return ctex(512, 512, (g, w, h) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.f
illStyle = (i + j) % 2 ? c1 : c2; g.fillRect(i * s, j * s, s, s); } g.strokeStyle = "rgba(0,0,0,0.12)"; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } });
}
export function stripeTex(c1, c2, n = 16) {
  return ctex(256, 256, (g, w, h) => { const s = w / n; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(i * s, 0, s, h); } });
}
export function floorPlane(w, d, tex, rep = [4, 4], y = 0) {
  const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; return m;
}
export function wallPlane(w, h, mat) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; }
// a room: floor + 3 or 4 walls (open towards +z by default) with optional window cut in the back wall
export function room(w, d, h, floorMat, wallMat, opts = {}) {
  const g = new THREE.Group();
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; g.add(f);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std(opts.ceil || "#f4f1ea")); ceil.rotation.x = Math.PI / 2; ceil.position.y = h; g.add(ceil);
  const back = wallPlane(w, h, wallMat); back.position.set(0, h / 2, -d / 2); g.add(back);
  const l = wallPlane(d, h, wallMat); l.rotation.y = Math.PI / 2; l.position.set(-w / 2, h / 2, 0); g.add(l);
  const r = wallPlane(d, h, wallMat); r.rotation.y = -Math.PI / 2; r.position.set(w / 2, h / 2, 0); g.add(r);
  if (opts.front) { const fr = wallPlane(w, h, wallMat); fr.rotation.y = Math.PI; fr.position.set(0, h / 2, d / 2); g.add(fr); }
  // baseboards
  const bb = std("#ffffff");
  const b1 = box(w, 0.4, 0.12, bb); b1.position.set(0, 0.2, -d / 2 + 0.06); g.add(b1);
  return g;
}
// window: frame + glass panel whose emissive colour switches day/night
export function windowMesh(w, h, glass) {
  const g = new THREE.Group(); const fm = std("#ffffff");
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass); g.add(gl);
  for (const [x, y, ww, hh] of [[0, h / 2, w + 0.4, 0.25], [0, -h / 2, w + 0.4, 0.25], [-w / 2, 0, 0.25, h], [w / 2, 0, 0.25, h], [0, 0, 0.15, h], [0, 0, w, 0.15]]) {
    const b = box(ww, hh, 0.25, fm); b.position.set(x, y, 0.08); g.add(b);
  }
  return g;
}
export function tree(scale = 1, seed = 1) {
  const g = new THREE.Group(); const r = rng(seed);
  const tr = cyl(0.35, 0.45, 3, std("#7a5233")); tr.position.y = 1.5; g.add(tr);
  const lm = std(["#4caf50", "#43a047", "#66bb6a"][seed % 3], { flatShading: true });
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 + r() * 0.6, 0), lm); s.position.set((r() - 0.5) * 1.6, 3.6 + r() * 1.4, (r() - 0.5) * 1.6); s.castShadow = true; g.add(s); }
  g.scale.setScalar(scale); return g;
}
export function labelTex(w, h, draw) { return ctex(w, h, draw); }
