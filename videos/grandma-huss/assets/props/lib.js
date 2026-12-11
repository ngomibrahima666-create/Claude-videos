// Prop library â€” every prop is built and checked alone (preview/) before being used in a set.
// Units: studs (adult R6 avatar = 5.3 tall). All props sit on y=0, centred on x/z unless noted.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js";
// ---------- shared helpers ----------
export const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0, ...o });
export function rb(w, h, d, m, r = 0.08, seg = 3) { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), m); x.castShadow = x.receiveShadow = true; return x; }
export function bx(w, h, d, m) { const x = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); x.castShadow = x.receiv
eShadow = true; return x; }
export function cy(rt, rb_, h, m, s = 24) { const x = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb_, h, s), m); x.castShadow = x.receiveShadow = true; return x; }
export function sp(r, m, w = 24, h = 16) { const x = new THREE.Mesh(new THREE.SphereGeometry(r, w, h), m); x.castShad
ow = x.receiveShadow = true; return x; }
export function at(o, x, y, z, rx = 0, ry = 0, rz = 0) { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; }
export function tex(w, h, draw, rep) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const shadeHex = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return "#" + c.getHexString(); 
};
// ---------- BASKETBALL (radius 0.62) ----------
export function basketball(r = 0.62) {
  const t = tex(1024, 512, (g, w, h) => {
    g.fillStyle = "#e0701f"; g.fillRect(0, 0, w, h);
    const R = rnd(11); // pebble grain
    for (let i = 0; i < 9000; i++) { g.fillStyle = R() > 0.5 ? "rgba(255,190,120,0.10)" : "rgba(90,30,0,0.10)"; g.beginPath(); g.arc(R() * w, R() * h, 1.6, 0, 7); g.fill(); }
    g.strokeStyle = "#1c1410"; g.lineWidth = 11; g.lineCap = "round";
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();                 // equator
    for (const x of [w / 4, (3 * w) / 4]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } // meridian
    for (const cx of [0, w / 2, w]) { g.beginPath(); for (let y = 0; y <= h; y += 4) { const k = Math.sin((y / h) * Math.PI); const x = cx + (k * w) / 7.5; y ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.beginPath(); for (let y = 0; y <= h; y += 4) { const k = Math.sin((y / h) * Math.PI); const x = cx - (k * w) / 7.5; y ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), M("#ffffff", { map: t, roughness: 0.75 }));
  ball.castShadow = ball.receiveShadow = true; ball.rotation.set(0.35, 0.8, 0.1);
  const g = new THREE.Group(); ball.position.y = r; g.add(ball); g.userData.ball = ball; g.userData.r = r;
  return g;
}
// ---------- HOOP (outdoor pole, rim at 10.0) ----------
export function hoop(opts = {}) {
  const g = new THREE.Group(), rimY = opts.rimY || 10;
  const steel = M("#2f3a46", { metalness: 0.6, roughness: 0.35 });
  const base = rb(2.2, 0.8, 2.2, M("#3b4450"), 0.1); at(base, 0, 0.4, -3.2); g.add(base);
  const pole = cy(0.22, 0.26, rimY + 1.6, steel); at(pole, 0, (rimY + 1.6) / 2, -3.2); g.add(pole);
  const arm = rb(0.36, 0.36, 2.8, steel, 0.08); at(arm, 0, rimY + 1.1, -1.9); g.add(arm);
  const bbT = tex(512, 340, (c, w, h) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h); c.strokeStyle = "#d62d20"; c.lineWidth = 14; c.strokeRect(10, 10, w - 20, h - 20); c.strokeRect(w / 2 - 80, h - 150, 160, 120); });
  const bb = rb(6, 4, 0.22, [M("#dddddd"), M("#dddddd"), M("#dddddd"), M("#dddddd"), M("#ffffff", { map: bbT, roughness: 0.3 }), M("#dddddd")], 0.06);
  at(bb, 0, rimY + 1.7, -0.6); g.add(bb);
  const rimM = M("#e8401c", { metalness: 0.4, roughness: 0.35 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 10, 40), rimM); at(rim, 0, rimY, 0.5, Math.PI / 2); rim.castShadow = true; g.add(rim);
  const brk = rb(0.5, 0.3, 0.6, rimM, 0.04); at(brk, 0, rimY, -0.35); g.add(brk);
  // net: tapered lattice of thin cylinders
  const netM = M("#f4f4f4", { roughness: 0.9 });
  const N = 14, h = 1.5;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1.5) / N) * Math.PI * 2;
    for (const [aa, bb2] of [[a0, a1], [a1, a0 + Math.PI * 2 / N * 3]]) {
      const p0 = new THREE.Vector3(Math.cos(aa) * 0.88, rimY, 0.5 + Math.sin(aa) * 0.88), p1 = new THREE.Vector3(Math.cos(bb2) * 0.55, rimY - h, 0.5 + Math.sin(bb2) * 0.55);
      const len = p0.distanceTo(p1); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 5), netM);
      s.position.copy(p0).add(p1).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize()); g.add(s);
    }
  }
  const low = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.02, 6, 30), netM); at(low, 0, rimY - h, 0.5, Math.PI / 2); g.add(low);
  g.userData.rim = new THREE.Vector3(0, rimY, 0.5);
  return g;
}
// ---------- COURT FLOOR (w x d, outdoor asphalt or indoor hardwood) ----------
export function court(w = 30, d = 50, indoor = false) {
  const t = tex(1024, 1706, (c, W, H) => {
    if (indoor) { const R = rnd(4); for (let y = 0; y < H; y += 24) for (let x = -R() * 120; x < W; x += 160) { const 
k = R(); c.fillStyle = `rgb(${214 + k * 20},${160 + k * 18},${96 + k * 12})`; c.fillRect(x, y, 158, 22); } }
    else { c.fillStyle = "#3d6db5"; c.fillRect(0, 0, W, H); c.fillStyle = "#2f8f5b"; c.fillRect(0, 0, W, 50); c.fillRect(0, H - 50, W, 50); c.fillRect(0, 0, 50, H); c.fillRect(W - 50, 0, 50, H); }
    const L = indoor ? "#ffffff" : "#ffffff"; c.strokeStyle = L; c.lineWidth = 9;
    c.strokeRect(50, 50, W - 100, H - 100); c.beginPath(); c.moveTo(50, H / 2); c.lineTo(W - 50, H / 2); c.stroke();
    c.beginPath(); c.arc(W / 2, H / 2, 110, 0, 7); c.stroke();
    for (const s of [1, -1]) {
      const y0 = s > 0 ? 50 : H - 50;
      c.fillStyle = indoor ? "rgba(200,40,30,0.85)" : "#d6573a"; c.fillRect(W / 2 - 120, s > 0 ? 50 : H - 50 - 360, 240, 360);
      c.strokeRect(W / 2 - 120, s > 0 ? 50 : H - 50 - 360, 240, 360);
      c.beginPath(); c.arc(W / 2, y0 + s * 360, 120, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(W / 2, y0 + s * 80, 400, s > 0 ? 0.02 : Math.PI + 0.02, s > 0 ? Math.PI - 0.02 : Math.PI * 2 - 0.02); c.stroke();
    }
    if (indoor) { c.fillStyle = "rgba(30,60,140,0.9)"; c.font = "bold 90px sans-serif"; c.textAlign = "center"; c.save(); c.translate(W / 2, H / 2); c.fillText("HUSS", 0, 30); c.restore(); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M("#ffffff", { map: t, roughness: indoor ? 0.35 : 0.8 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; const g = new THREE.Group(); m.position.y = 0.02; g.add(m); return g;
}
// ---------- BENCH (team bench, 8 long) ----------
export function bench(len = 8, col = "#2b59c3") {
  const g = new THREE.Group(), metal = M("#9aa3ad", { metalness: 0.7, roughness: 0.3 });
  const seat = rb(len, 0.3, 1.4, M(col, { roughness: 0.4 }), 0.1); at(seat, 0, 1.6, 0); g.add(seat);
  const back = rb(len, 1.2, 0.25, M(col, { roughness: 0.4 }), 0.1); at(back, 0, 2.6, -0.65); g.add(back);
  for (const x of [-len / 2 + 0.5, len / 2 - 0.5]) { for (const z of [-0.5, 0.5]) { const l = cy(0.07, 0.07, 1.5, metal, 10); at(l, x, 0.75, z); g.add(l); } const s = cy(0.06, 0.06, 1.3, metal, 10); at(s, x, 2.2, -0.65); g.add(s); }
  return g;
}
// ---------- DOG (blocky Roblox-style golden dog, ~3.4 tall, facing +z) ----------
export function dog(col = "#c98a4b") {
  const g = new THREE.Group(), fur = M(col, { roughness: 0.6 }), dark = M(shadeHex(col, -0.18), { roughness: 0.6 }), 
white = M("#f6efe4", { roughness: 0.6 });
  const body = rb(1.8, 1.6, 3.2, fur, 0.35); at(body, 0, 2.0, 0); g.add(body);
  const chest = rb(1.5, 1.2, 0.3, white, 0.2); at(chest, 0, 1.9, 1.55); g.add(chest);
  g.userData.legs = [];
  for (const [x, z] of [[-0.55, 1.1], [0.55, 1.1], [-0.55, -1.1], [0.55, -1.1]]) { const p = new THREE.Group(); at(p, x, 1.4, z); const l = rb(0.55, 1.4, 0.55, fur, 0.15); l.position.y = -0.7; p.add(l); const paw = rb(0.62, 0.3, 0.7, white, 0.12); paw.position.set(0, -1.28, 0.06); p.add(paw); g.add(p); g.userData.legs.push(p); }
  const head = new THREE.Group(); at(head, 0, 3.0, 1.7); g.add(head); g.userData.head = head;
  const skull = rb(1.5, 1.4, 1.4, fur, 0.4); head.add(skull);
  const snout = rb(0.9, 0.7, 0.8, white, 0.25); at(snout, 0, -0.25, 0.8); head.add(snout);
  const nose = rb(0.36, 0.26, 0.2, M("#1a1a1a", { roughness: 0.3 }), 0.08); at(nose, 0, -0.05, 1.22); head.add(nose);
  const mouth = rb(0.5, 0.06, 0.05, M("#3a1a10"), 0.02); at(mouth, 0, -0.45, 1.19); head.add(mouth);
  const tongue = rb(0.28, 0.08, 0.3, M("#ff7a8a", { roughness: 0.4 }), 0.04); at(tongue, 0, -0.55, 1.1); head.add(tongue); g.userData.tongue = tongue;
  for (const s of [-1, 1]) {
    const eyeW = sp(0.17, M("#ffffff", { roughness: 0.2 }), 16, 12); at(eyeW, s * 0.35, 0.22, 0.68); head.add(eyeW);
    const eye = sp(0.11, M("#151515", { roughness: 0.2 }), 16, 12); at(eye, s * 0.35, 0.22, 0.79); head.add(eye);
    const gl = sp(0.04, M("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.6 }), 8, 6); at(gl, s * 0.32, 0.27, 0.88); head.add(gl);
    const ear = rb(0.45, 0.9, 0.22, dark, 0.15); at(ear, s * 0.82, -0.05, -0.1, 0, 0, s * 0.25); head.add(ear);
  }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.1, 10, 28), M("#d6332b", { roughness: 0.4 })); at(collar, 0, 2.6, 1.45, Math.PI / 2 - 0.3); g.add(collar);
  const tag = cy(0.15, 0.15, 0.05, M("#ffd24a", { metalness: 0.8, roughness: 0.2 }), 16); at(tag, 0, 2.15, 1.85, Math.PI / 2); g.add(tag);
  const tail = new THREE.Group(); at(tail, 0, 2.6, -1.6); g.add(tail); g.userData.tail = tail;
  const tl = rb(0.3, 1.1, 0.3, fur, 0.12); at(tl, 0, 0.45, -0.2, -0.5); tail.add(tl);
  return g;
}
// ---------- HAND BELL (â‰ˆ1.2 tall) ----------
export function bell() {
  const g = new THREE.Group(), brass = M("#e0b04a", { metalness: 0.9, roughness: 0.22 });
  const prof = []; for (const [r, y] of [[0.0, 0.0], [0.62, 0.0], [0.6, 0.06], [0.5, 0.25], [0.36, 0.55], [0.3, 0.75], [0.0, 0.8]]) prof.push(new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), brass); body.castShadow = true; g.add(body);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.04, 8, 40), brass); lip.rotation.x = Math.PI / 2; lip.position.y = 0.03; g.add(lip);
  const handle = cy(0.08, 0.1, 0.6, M("#5a3a22", { roughness: 0.5 }), 16); at(handle, 0, 1.1, 0); g.add(handle);
  const knob = sp(0.14, M("#5a3a22", { roughness: 0.5 }), 16, 12); at(knob, 0, 1.45, 0); g.add(knob);
  return g;
}
// ---------- MICROSCOPE (â‰ˆ3 tall) ----------
export function microscope() {
  const g = new THREE.Group(), white = M("#f1f3f6", { roughness: 0.35 }), black = M("#20242a", { roughness: 0.4 }), c
hrome = M("#cfd5dc", { metalness: 0.9, roughness: 0.2 });
  const base = rb(1.6, 0.3, 2.0, white, 0.12); at(base, 0, 0.15, 0); g.add(base);
  const armP = rb(0.45, 2.2, 0.5, white, 0.15); at(armP, 0, 1.3, -0.7, -0.15); g.add(armP);
  const stage = rb(1.2, 0.12, 1.1, black, 0.05); at(stage, 0, 1.2, 0.2); g.add(stage);
  const head = rb(0.7, 0.7, 0.9, white, 0.18); at(head, 0, 2.5, -0.3); g.add(head);
  const tube = cy(0.18, 0.18, 1.0, black, 20); at(tube, 0, 3.0, -0.25, -0.35); g.add(tube);
  const eye = cy(0.22, 0.2, 0.25, chrome, 20); at(eye, 0, 3.5, -0.42, -0.35); g.add(eye);
  const turret = cy(0.35, 0.35, 0.18, chrome, 20); at(turret, 0, 2.05, 0.05); g.add(turret);
  for (const [x, l] of [[-0.15, 0.45], [0.12, 0.35]]) { const o = cy(0.07, 0.09, l, chrome, 12); at(o, x, 1.8, 0.1); g.add(o); }
  for (const s of [-1, 1]) { const k = cy(0.22, 0.22, 0.15, black, 20); at(k, s * 0.32, 1.25, -0.7, 0, 0, Math.PI / 2); g.add(k); }
  const lamp = cy(0.2, 0.2, 0.05, M("#fff7d0", { emissive: "#fff3b0", emissiveIntensity: 0.6 }), 20); at(lamp, 0, 0.33, 0.2); g.add(lamp);
  return g;
}
