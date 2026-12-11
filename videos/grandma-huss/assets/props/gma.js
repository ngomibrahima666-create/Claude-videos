// Props for GRANDMA HUSS: cane, rocking chair, giant gold key, wall clock, moon, Zzz sign.
// Units: studs (adult R6 avatar = 5.3 tall). All props sit on y=0 unless noted.
import * as THREE from "three";
import { M, rb, cy, sp, at, tex } from "./lib.js";

// ---------- CANE: J-shaped walking stick, ~3.2 tall. Origin = tip on the floor. userData.grip = local point of the hand ----------
export function cane(col = "#6b3f22") {
  const g = new THREE.Group();
  const wood = M(col, { roughness: 0.45 });
  const shaft = cy(0.09, 0.09, 2.9, wood, 14); at(shaft, 0, 1.45 + 0.12, 0); g.add(shaft);
  const crook = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 12, 28, Math.PI), wood); crook.castShadow = true;
  at(crook, 0.32, 2.9 + 0.12, 0); g.add(crook);
  const end = sp(0.09, wood, 12, 10); at(end, 0.64, 3.02, 0); g.add(end);
  const tip = cy(0.11, 0.11, 0.24, M("#222", { roughness: 0.8 }), 14); at(tip, 0, 0.12, 0); g.add(tip);
  const band = cy(0.1, 0.1, 0.12, M("#f5c542", { metalness: 0.7, roughness: 0.3 }), 14); at(band, 0, 2.6, 0); g.add(band);
  g.userData.grip = new THREE.Vector3(0.32, 3.2, 0);
  return g;
}

// ---------- ROCKING CHAIR: seat at y = 2.0, facing +z. userData.seatY, userData.rock (Group to rotate around x) ----------
export function rockingChair(col = "#9a6a3e", cushion = "#c77dff") {
  const g = new THREE.Group(); const rock = new THREE.Group(); g.add(rock);
  const wood = M(col, { roughness: 0.5 }), dark = M("#7a5030", { roughness: 0.5 });
  // two curved runners (arc segment of a torus lying in the y-z plane)
  for (const s of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 12; i++) { const a = -0.42 + (i / 12) * 0.84; pts.push(new THREE.Vector3(s * 1.0, 5.14 - Math.cos(a) * 5.0, Math.sin(a) * 5.0)); }
    const r = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.14, 10, false), dark); r.castShadow = true; rock.add(r);
    for (const e of [pts[0], pts[12]]) { const c = sp(0.14, dark, 10, 8); c.position.copy(e); rock.add(c); }
  }
  // legs (4)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = cy(0.1, 0.1, 1.75, wood, 12); at(l, sx * 1.0, 1.0, sz * 0.85); rock.add(l); }
  // seat + cushion
  const seat = rb(2.4, 0.22, 2.1, wood, 0.06); at(seat, 0, 1.9, 0); rock.add(seat);
  const cu = rb(2.1, 0.22, 1.85, M(cushion, { roughness: 0.8 }), 0.1); at(cu, 0, 2.1, 0.05); rock.add(cu);
  // back: two posts + slats, slightly reclined
  const back = new THREE.Group(); at(back, 0, 2.0, -0.95, -0.18, 0, 0); rock.add(back);
  for (const s of [-1, 1]) { const p = cy(0.11, 0.11, 3.4, wood, 12); at(p, s * 1.05, 1.7, 0); back.add(p); const k = sp(0.17, wood, 12, 10); at(k, s * 1.05, 3.45, 0); back.add(k); }
  const top = rb(2.4, 0.5, 0.18, wood, 0.08); at(top, 0, 3.1, 0); back.add(top);
  for (let i = -2; i <= 2; i++) { const sl = rb(0.18, 2.3, 0.1, wood, 0.04); at(sl, i * 0.4, 1.75, 0); back.add(sl); }
  // arm rests
  for (const s of [-1, 1]) { const a = rb(0.24, 0.14, 2.0, wood, 0.05); at(a, s * 1.15, 3.0, 0.05); rock.add(a); const p = cy(0.08, 0.08, 1.0, wood, 10); at(p, s * 1.15, 2.5, 0.85); rock.add(p); }
  g.userData.seatY = 2.2; g.userData.rock = rock;
  return g;
}

// ---------- GIANT GOLD KEY (length 3.2, lies along x). Origin = centre ----------
export function giantKey() {
  const g = new THREE.Group();
  const gold = M("#f5c542", { metalness: 0.85, roughness: 0.25 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.16, 14, 32), gold); ring.castShadow = true; at(ring, -1.1, 0, 0); g.add(ring);
  const shaft = cy(0.12, 0.12, 2.0, gold, 14); at(shaft, 0.4, 0, 0, 0, 0, Math.PI / 2); g.add(shaft);
  for (const [x, h] of [[1.0, 0.55], [1.35, 0.4]]) { const b = rb(0.22, h, 0.14, gold, 0.03); at(b, x, -h / 2, 0); g.add(b); }
  const tag = rb(0.9, 0.5, 0.06, M("#c62828", { roughness: 0.5 }), 0.06); at(tag, -1.1, -0.95, 0); g.add(tag);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), new THREE.MeshStandardMaterial({ transparent: true, map: tex(256, 128, (c, w, h) => { c.fillStyle = "#fff"; c.font = "900 64px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("GYM", w / 2, h / 2 + 4); }) }));
  at(lab, -1.1, -0.95, 0.04); g.add(lab);
  return g;
}

// ---------- WALL CLOCK (diameter 3), face towards +z, origin = centre. userData.set(h, m) ----------
export function wallClock() {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.16, 12, 48), M("#2a3f9e", { roughness: 0.4 })); g.add(rim);
  const back = cy(1.5, 1.5, 0.2, M("#1e2b6e"), 48); at(back, 0, 0, -0.1, Math.PI / 2, 0, 0); g.add(back);
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.46, 48), new THREE.MeshStandardMaterial({ roughness: 0.6, map: tex(512, 512, (c, w, h) => {
    c.fillStyle = "#fffdf4"; c.fillRect(0, 0, w, h); c.fillStyle = "#1c1c22"; c.font = "800 64px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; c.fillText(String(i), w / 2 + Math.sin(a) * 190, h / 2 - Math.cos(a) * 190); }
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, r0 = i % 5 ? 236 : 226; c.lineWidth = i % 5 ? 3 : 6; c.beginPath(); c.moveTo(w / 2 + Math.sin(a) * r0, h / 2 - Math.cos(a) * r0); c.lineTo(w / 2 + Math.sin(a) * 248, h / 2 - Math.cos(a) * 248); c.stroke(); }
  }) }));
  at(face, 0, 0, 0.01); g.add(face);
  const hm = M("#1c1c22"), mk = (len, wd, z) => { const p = new THREE.Group(); const b = rb(wd, len, 0.04, hm, 0.02); at(b, 0, len / 2 - 0.12, 0); p.add(b); at(p, 0, 0, z); g.add(p); return p; };
  const hh = mk(0.8, 0.14, 0.05), mh = mk(1.15, 0.09, 0.08);
  const pin = cy(0.09, 0.09, 0.08, M("#d62d20"), 16); at(pin, 0, 0, 0.12, Math.PI / 2, 0, 0); g.add(pin);
  g.userData.set = (hr, mn) => { mh.rotation.z = -(mn / 60) * Math.PI * 2; hh.rotation.z = -((hr % 12) / 12 + mn / 720) * Math.PI * 2; };
  g.userData.set(8, 0);
  return g;
}

// ---------- MOON (emissive, for night skies), radius 6 ----------
export function moon() {
  const g = new THREE.Group();
  const m = sp(6, M("#fff6d6", { emissive: "#fff2c2", emissiveIntensity: 1.2, roughness: 1 }), 32, 24); m.castShadow = false; m.receiveShadow = false; g.add(m);
  for (const [x, y, r] of [[-2, 1.5, 1.2], [2.2, -1.2, 0.9], [0.5, 2.8, 0.6]]) { const c = sp(r, M("#e8dcb0", { emissive: "#e0d2a0", emissiveIntensity: 0.9 }), 16, 12); c.castShadow = false; at(c, x, y, 5.5); c.scale.z = 0.3; g.add(c); }
  return g;
}

// ---------- TOWN HOOP for a driveway (backboard faces +z), same as lib hoop but lower post colour ----------
export { hoop } from "./lib.js";
