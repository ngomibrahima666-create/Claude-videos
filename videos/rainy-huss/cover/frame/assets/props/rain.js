// RAINY HUSS props — umbrella, rowboat, "NO HUSSING" poster, surfboard, storm cloud, rain, water, school sign, cactus, wave, sun.
// Every prop is a THREE.Group standing on y = 0, units = studs (adult R6 = 5.3 tall). Animated props expose userData.set(t).
import * as THREE from "three";
import { M, rb, bx, cy, sp, at, tex } from "./lib.js";
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const shade = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return "#" + c.getHexString(); };

// ---------- UMBRELLA (open, canopy radius 1.9, handle at y=0, shaft up to 3.3) ----------
export function umbrella(col = "#e53935", col2 = "#ffffff") {
  const g = new THREE.Group();
  const N = 8, R = 1.9, H = 0.75, top = 3.3;
  const t = tex(512, 64, (c, w, h) => { for (let i = 0; i < N; i++) { c.fillStyle = i % 2 ? col2 : col; c.fillRect((i / N) * w, 0, w / N + 1, h); } });
  const can = new THREE.Mesh(new THREE.ConeGeometry(R, H, N, 1, true), M("#ffffff", { map: t, roughness: 0.45, side: THREE.DoubleSide }));
  can.position.y = top - H / 2; can.castShadow = true; g.add(can);
  const rimM = M(shade(col, -0.12), { roughness: 0.5 });
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2 + Math.PI / N; const tip = sp(0.06, rimM, 8, 6); at(tip, Math.sin(a) * R, top - H, Math.cos(a) * R); g.add(tip); }
  const shaft = cy(0.045, 0.045, top + 0.15, M("#2a2a2e", { metalness: 0.6, roughness: 0.3 }), 10); at(shaft, 0, (top + 0.15) / 2, 0); g.add(shaft);
  const knob = sp(0.1, rimM, 12, 8); at(knob, 0, top + 0.12, 0); g.add(knob);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.06, 8, 20, Math.PI), M("#5a3a22", { roughness: 0.5 })); at(hook, 0.18, 0.02, 0, 0, 0, Math.PI); hook.castShadow = true; g.add(hook);
  return g;
}

// ---------- ROWBOAT (6.4 long along z, pointed bow at +z, hull top at y=1.5, seat at y=0.95) ----------
function hullShape(w, L, k = 1) {
  const sh = new THREE.Shape(); const hw = w / 2 * k, hl = L / 2 * k;
  sh.moveTo(-hw, -hl + 0.3 * k); sh.quadraticCurveTo(-hw, -hl, -hw + 0.4 * k, -hl); sh.lineTo(hw - 0.4 * k, -hl); sh.quadraticCurveTo(hw, -hl, hw, -hl + 0.3 * k);
  sh.lineTo(hw, hl * 0.25); sh.quadraticCurveTo(hw, hl * 0.8, 0, hl); sh.quadraticCurveTo(-hw, hl * 0.8, -hw, hl * 0.25); sh.closePath(); return sh;
}
export function boat(col = "#e8473a", inner = "#f3e2c4") {
  const g = new THREE.Group(), hullM = M(col, { roughness: 0.45 }), inM = M(inner, { roughness: 0.6 }), rimM = M("#ffffff", { roughness: 0.4 });
  const outer = hullShape(2.6, 6.4); const hole = hullShape(2.6, 6.4, 0.86); outer.holes.push(new THREE.Path(hole.getPoints(24)));
  const wallG = new THREE.ExtrudeGeometry(outer, { depth: 1.2, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2, curveSegments: 24 });
  wallG.rotateX(-Math.PI / 2); const wall = new THREE.Mesh(wallG, hullM); wall.position.y = 0.25; wall.castShadow = wall.receiveShadow = true; g.add(wall);
  const baseG = new THREE.ExtrudeGeometry(hullShape(2.6, 6.4, 0.94), { depth: 0.3, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 24 });
  baseG.rotateX(-Math.PI / 2); const base = new THREE.Mesh(baseG, hullM); base.position.y = 0.04; base.castShadow = true; g.add(base);
  const flG = new THREE.ShapeGeometry(hullShape(2.6, 6.4, 0.86), 24); flG.rotateX(-Math.PI / 2); const fl = new THREE.Mesh(flG, inM); fl.position.y = 0.47; fl.receiveShadow = true; g.add(fl);
  const rimG = new THREE.ExtrudeGeometry((() => { const o = hullShape(2.6, 6.4, 1.02); o.holes.push(new THREE.Path(hullShape(2.6, 6.4, 0.88).getPoints(24))); return o; })(), { depth: 0.12, bevelEnabled: false, curveSegments: 24 });
  rimG.rotateX(-Math.PI / 2); const rim = new THREE.Mesh(rimG, rimM); rim.position.y = 1.5; rim.castShadow = true; g.add(rim);
  for (const z of [-1.5, 0.9]) { const seat = rb(2.15, 0.16, 0.75, inM, 0.06); at(seat, 0, 0.95, z); g.add(seat); }
  g.userData.oars = [];
  for (const s of [-1, 1]) { const p = new THREE.Group(); at(p, s * 1.3, 1.5, 0.0); const sh = cy(0.06, 0.06, 4.2, M("#b98a52", { roughness: 0.6 }), 8); at(sh, s * 1.2, -0.3, 0, 0, 0, s * 1.2); p.add(sh); const bl = rb(0.12, 1.0, 0.45, M("#b98a52", { roughness: 0.6 }), 0.05); at(bl, s * 2.85, -1.25, 0, 0, 0, s * 1.2); p.add(bl); g.add(p); g.userData.oars.push(p); }
  g.userData.seatY = 1.05;
  return g;
}

// ---------- POSTER "NO HUSSING!" (board 3.6 x 5 on two posts, total 7.4 tall) ----------
export function poster() {
  const g = new THREE.Group(), wood = M("#7a5232", { roughness: 0.7 });
  for (const x of [-1.5, 1.5]) { const p = rb(0.3, 7.4, 0.3, wood, 0.06); at(p, x, 3.7, -0.12); g.add(p); }
  const t = tex(512, 720, (c, w, h) => {
    c.fillStyle = "#fff8e6"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#d62d20"; c.fillRect(0, 0, w, 120); c.fillStyle = "#fff"; c.font = "900 88px Montserrat, sans-serif"; c.textAlign = "center"; c.fillText("WANTED", w / 2, 92);
    // HUSS face: blocky head + navy beanie with gold H
    const cx = w / 2, cy0 = 360;
    c.fillStyle = "#f2c8a0"; c.beginPath(); c.roundRect(cx - 130, cy0 - 110, 260, 230, 60); c.fill();
    c.fillStyle = "#2a3f9e"; c.beginPath(); c.roundRect(cx - 145, cy0 - 200, 290, 140, [90, 90, 20, 20]); c.fill();
    c.fillStyle = "#22357f"; c.fillRect(cx - 148, cy0 - 100, 296, 46);
    c.font = "900 92px Georgia, serif"; c.lineWidth = 8; c.strokeStyle = "#6b4a12"; c.strokeText("H", cx, cy0 - 86); c.fillStyle = "#f5c542"; c.fillText("H", cx, cy0 - 86);
    c.fillStyle = "#111"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * 48, cy0 + 10, 16, 22, 0, 0, 7); c.fill(); }
    c.strokeStyle = "#111"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(cx - 40, cy0 + 72); c.quadraticCurveTo(cx + 10, cy0 + 88, cx + 50, cy0 + 60); c.stroke();
    // red "forbidden" ring
    c.strokeStyle = "rgba(214,45,32,0.92)"; c.lineWidth = 30; c.beginPath(); c.arc(cx, cy0 - 20, 200, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(cx - 141, cy0 - 161); c.lineTo(cx + 141, cy0 + 121); c.stroke();
    c.fillStyle = "#1b1b1f"; c.font = "900 76px Montserrat, sans-serif"; c.fillText("NO", cx, 630); c.fillText("HUSSING!", cx, 700);
  });
  const board = rb(3.6, 5.0, 0.2, [M("#e8dcc0"), M("#e8dcc0"), M("#e8dcc0"), M("#e8dcc0"), M("#ffffff", { map: t, roughness: 0.7 }), M("#e8dcc0")], 0.05);
  at(board, 0, 4.6, 0.05); g.add(board);
  const roof = rb(4.2, 0.2, 0.7, M("#5a3a22", { roughness: 0.6 }), 0.05); at(roof, 0, 7.2, 0.1); g.add(roof);
  return g;
}

// ---------- SURFBOARD (6 long along z, 0.26 thick, lies on y=0) ----------
export function surfboard(col = "#ffd166") {
  const g = new THREE.Group();
  const b = sp(1, M(col, { roughness: 0.3 }), 40, 24); b.scale.set(0.95, 0.13, 3.0); b.position.y = 0.13; g.add(b);
  const st = sp(1, M("#3557d6", { roughness: 0.3 }), 40, 24); st.scale.set(0.22, 0.135, 2.92); st.position.y = 0.135; g.add(st);
  const st2 = sp(1, M("#e53935", { roughness: 0.3 }), 40, 24); st2.scale.set(0.07, 0.14, 2.86); st2.position.y = 0.137; g.add(st2);
  const fin = rb(0.08, 0.5, 0.6, M("#3557d6"), 0.03); at(fin, 0, -0.1, -2.3); g.add(fin);
  return g;
}

// ---------- STORM CLOUD (grey puffs, ~7 wide; centre at y=0) ----------
export function stormCloud(seed = 3, dark = 0.0) {
  const g = new THREE.Group(), r = rnd(seed);
  const top = M(shade("#9aa4b2", -dark), { roughness: 1 }), bot = M(shade("#6f7a8a", -dark), { roughness: 1 });
  for (let k = 0; k < 7; k++) { const s = sp(1.2 + r() * 0.9, k < 4 ? bot : top, 20, 14); s.position.set(-3 + k * 1.0 + (r() - 0.5) * 0.5, (k % 2) * 0.6 + (k >= 4 ? 0.8 : 0), (r() - 0.5) * 1.4); s.scale.y = 0.75; s.castShadow = false; g.add(s); }
  const flat = cy(3.4, 3.4, 0.6, bot, 24); flat.scale.z = 0.45; at(flat, 0, -0.55, 0); flat.castShadow = false; g.add(flat);
  return g;
}

// ---------- RAIN (instanced streaks in a w x h x d volume; userData.set(t) animates, deterministic) ----------
export function rain(n = 2600, w = 70, h = 40, d = 70, seed = 5) {
  const geo = new THREE.BoxGeometry(0.02, 0.9, 0.02);
  const mat = new THREE.MeshBasicMaterial({ color: "#dbe9ff", transparent: true, opacity: 0.4, depthWrite: false });
  const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = false;
  const r = rnd(seed), P = Array.from({ length: n }, () => [r() * w - w / 2, r() * h, r() * d - d / 2, 0.85 + r() * 0.3]);
  const o = new THREE.Object3D(), g = new THREE.Group(); g.add(m);
  g.userData.set = (t, density = 1, cam = null) => {
    const k = Math.floor(n * THREE.MathUtils.clamp(density, 0, 1)); m.count = Math.max(1, k);
    for (let i = 0; i < k; i++) { const p = P[i]; const y = ((p[1] - t * 34 * p[3]) % h + h) % h; o.position.set(p[0] + y * 0.04, y, p[2]); o.rotation.z = 0.04;
      const near = cam && Math.hypot(g.position.x + o.position.x - cam.x, g.position.y + o.position.y - cam.y, g.position.z + o.position.z - cam.z) < 6.8; o.scale.setScalar(near ? 0.0001 : 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.instanceMatrix.needsUpdate = true;
  };
  g.userData.set(0); return g;
}

// ---------- WATER (flood surface w x d, animated ripples; userData.set(t)) ----------
export function water(w = 120, d = 120, col = "#3f8fd8") {
  const t = tex(512, 512, (c, W, H) => {
    c.fillStyle = col; c.fillRect(0, 0, W, H); const r = rnd(7);
    for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, L = 20 + r() * 50; c.strokeStyle = r() > 0.5 ? "rgba(255,255,255,0.35)" : "rgba(20,60,120,0.25)"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y - 6, x + L, y); c.stroke(); }
  }, [w / 14, d / 14]);
  const mat = M("#ffffff", { map: t, roughness: 0.28, metalness: 0.05, transparent: true, opacity: 0.92 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m);
  g.userData.set = (time) => { t.offset.set(time * 0.05, time * 0.03); };
  return g;
}

// ---------- WAVE (curling water wall, 14 wide along x, ~6.3 tall, face towards +z, foam lip) ----------
export function wave(col = "#3f8fd8") {
  const g = new THREE.Group();
  const sh = new THREE.Shape(); // drawn in (z, y)
  sh.moveTo(-5, 0); sh.quadraticCurveTo(-2.4, 1.0, -1.2, 4.2); sh.quadraticCurveTo(-0.4, 6.4, 1.2, 6.3); sh.quadraticCurveTo(2.6, 6.1, 2.6, 5.0);
  sh.quadraticCurveTo(1.6, 5.4, 1.2, 4.4); sh.quadraticCurveTo(0.9, 1.4, 5.2, 0); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 14, bevelEnabled: false, curveSegments: 20 }); geo.rotateY(-Math.PI / 2); geo.translate(7, 0, 0); // shape x -> world z, extrusion -> world x
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, M(col, { roughness: 0.15, transparent: true, opacity: 0.92, side: THREE.DoubleSide })); body.castShadow = true; g.add(body);
  const r = rnd(9), foamM = M("#f4fbff", { roughness: 0.6 });
  for (let i = 0; i < 26; i++) { const s = sp(0.35 + r() * 0.35, foamM, 12, 8); s.position.set(-7 + i * 0.56, 6.1 + r() * 0.35, 1.2 + (r() - 0.5) * 1.6); g.add(s); }
  for (let i = 0; i < 18; i++) { const s = sp(0.25 + r() * 0.25, foamM, 10, 8); s.position.set(-7 + i * 0.8, 0.1, 4.6 + r() * 0.8); s.scale.y = 0.5; g.add(s); }
  return g;
}

// ---------- SCHOOL SIGN (post + board, 6 tall) ----------
export function schoolSign(text = "SCHOOL") {
  const g = new THREE.Group();
  const p = cy(0.14, 0.14, 6, M("#8a939c", { metalness: 0.6, roughness: 0.35 }), 12); at(p, 0, 3, 0); g.add(p);
  const t = tex(512, 192, (c, w, h) => { c.fillStyle = "#f5c542"; c.fillRect(0, 0, w, h); c.strokeStyle = "#1b1b1f"; c.lineWidth = 12; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = "#1b1b1f"; c.font = "900 96px Montserrat, sans-serif"; c.textAlign = "center"; c.fillText(text, w / 2, 130); });
  const b = rb(3.4, 1.3, 0.12, [M("#f5c542"), M("#f5c542"), M("#f5c542"), M("#f5c542"), M("#fff", { map: t, roughness: 0.5 }), M("#fff", { map: t, roughness: 0.5 })], 0.04);
  at(b, 0, 5.2, 0.1); g.add(b);
  return g;
}

// ---------- CACTUS (potted desert cactus, 3.2 tall) ----------
export function cactus() {
  const g = new THREE.Group(), gr = M("#3f9a4a", { roughness: 0.6 });
  const pot = cy(0.75, 0.6, 1.0, M("#c9673a", { roughness: 0.7 }), 20); at(pot, 0, 0.5, 0); g.add(pot);
  const soil = cy(0.68, 0.68, 0.06, M("#6b4a2f"), 20); at(soil, 0, 0.98, 0); g.add(soil);
  const trunk = rb(0.75, 2.2, 0.75, gr, 0.35); at(trunk, 0, 2.05, 0); g.add(trunk);
  for (const s of [-1, 1]) { const a = rb(0.5, 0.45, 0.5, gr, 0.2); at(a, s * 0.55, 1.9 + (s > 0 ? 0.3 : 0), 0); g.add(a); const u = rb(0.45, 0.9, 0.45, gr, 0.2); at(u, s * 0.78, 2.3 + (s > 0 ? 0.3 : 0), 0); g.add(u); }
  const fl = sp(0.18, M("#ff5d8f"), 10, 8); at(fl, 0, 3.2, 0); g.add(fl);
  return g;
}

// ---------- SUN (emissive disc with glow, for skies) ----------
export function sun(r = 9) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ color: "#fff3b0", toneMapped: false }));
  g.add(core);
  const glowT = tex(256, 256, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,240,170,0.9)"); gr.addColorStop(0.4, "rgba(255,220,120,0.35)"); gr.addColorStop(1, "rgba(255,220,120,0)"); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, toneMapped: false })); glow.scale.setScalar(r * 5);
  return g;
}

// ---------- PUDDLE (flat blue disc) ----------
export function puddle(r = 1.6, seed = 1) {
  const g = new THREE.Group(), q = rnd(seed);
  const shape = new THREE.Shape(); const N = 14; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, rr = r * (0.8 + q() * 0.35); i ? shape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.75) : shape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.75); }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), M("#5b8fc9", { roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.85 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.045; m.receiveShadow = true; g.add(m); return g;
}
