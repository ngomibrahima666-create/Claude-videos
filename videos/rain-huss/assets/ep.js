// RAIN HUSS — "In this town, every huss makes it rain" (@synelite1 format)
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { V, clamp, lerp, seg, eio, eout } from "./sb.js";
import { makeChar } from "./char.js";
import { resolveLimbs, topAt } from "./world.js";
import * as C from "./chars.js";
import * as L from "./props/lib.js";
import * as T from "./props/town.js";
import * as R from "./props/rain.js";
import { buildSets, lightRig, SETS, REF, X } from "./sets.js";
const { W, cue, DUR } = window.EP;
// ---------------- renderer (crisp: exposure 0.95, GTAO) ----------------
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("gl"), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
const camera = new THREE.PerspectiveCamera(45, 1080 / 1920, 0.05, 900);
const composer = new EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(1080, 1920);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, 1080, 1920); gtao.blendIntensity = 0.7;
gtao.updateGtaoMaterial({ radius: 0.8, distanceExponent: 1.5, thickness: 1.4, scale: 1, samples: 12 });
composer.addPass(gtao); composer.addPass(new OutputPass());
const hemi = new THREE.HemisphereLight("#eef6ff", "#a08a70", 1.0); scene.add(hemi);
const key = new THREE.DirectionalLight("#fff4e0", 2.0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.04;
scene.add(key); scene.add(key.target);
function shadowBox(r) { Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 260 }); key.shadow.camera.updateProjectionMatrix(); }
// ---------------- pose helpers ----------------
const tmp = new THREE.Vector3();
function put(ch, set, x, y, z, ry = 0, s = 1) { ch.root.visible = true; ch.root.position.set(X[set] + x, y, z); ch.root.rotation.y = ry; ch.root.scale.setScalar(s); ch.scale = s; return ch; }
function idle(ch, t, a = 1) { ch.hips.position.y = 2 + Math.sin(t * 2.2) * 0.02 * a; ch.arms[0].rotation.z = -0.05 - Math.sin(t * 2.2) * 0.02 * a; ch.arms[1].rotation.z = 0.05 + Math.sin(t * 2.2) * 0.02 * a; ch.neck.rotation.y += Math.sin(t * 0.9) * 0.05 * a; }
function walk(ch, t, sp = 1) { const p = t * 7 * sp, a = Math.sin(p) * 0.6; ch.legs[0].rotation.x = a; ch.legs[1].rotation.x = -a; ch.arms[0].rotation.x = -a * 0.8; ch.arms[1].rotation.x = a * 0.8; ch.hips.position.y = 2 + Math.abs(Math.cos(p)) * 0.07; }
function run(ch, t, sp = 1.6) { walk(ch, t, sp); ch.legs[0].rotation.x *= 1.4; ch.legs[1].rotation.x *= 1.4; }
function talk(ch, t, base, open = "talk") { ch.face({ ...base, mouth: Math.sin(t * 22) > -0.1 ? open : base.mouth || "smile" }); }
function headC(ch) { const v = new THREE.Vector3(); ch.head.getWorldPosition(v); v.y += 0.6 * ch.scale; return v; }
const fwd = (ch) => new THREE.Vector3(Math.sin(ch.root.rotation.y), 0, Math.cos(ch.root.rotation.y));
// dribble: ball bounces between the hand and the floor, f bounces per second
function dribble(ch, b, t, f = 2.4, side = 1, floorY = null) {
  const arm = ch.arms[side > 0 ? 1 : 0], ph = Math.abs(Math.cos(Math.PI * t * f));
  arm.rotation.set(-0.55 - 0.25 * ph, 0, side * 0.15);
  ch.root.updateMatrixWorld(true);
  const hand = arm.localToWorld(tmp.set(0, -2.1, 0.15)).clone();
  const s = b.scale.x, r = 0.62 * s, fy = floorY ?? ch.root.position.y;
  const top = hand.y - 2 * r;
  b.position.set(hand.x, fy + Math.max(0, top - fy) * ph, hand.z);
  b.userData.ball.rotation.x = t * 9;
  return b;
}
// tiny dribble: the ball is bigger than the kid; he slaps it from below with both arms up
function tinyDribble(ch, b, t, f = 2.2) {
  const ph = Math.abs(Math.sin(Math.PI * t * f));
  ch.arms[0].rotation.set(-2.6 + ph * 0.3, 0, -0.25); ch.arms[1].rotation.set(-2.6 + ph * 0.3, 0, 0.25);
  const p = ch.root.position.clone().addScaledVector(fwd(ch), 1.05);
  b.position.set(p.x, ch.root.position.y + ph * 0.9, p.z); b.userData.ball.rotation.x = t * 7;
  ch.hips.position.y = 2 + ph * 0.25;
  return b;
}
const shrink = (lt, a, b, t0, d) => lerp(a, b, eio(seg(lt, t0, d)));
// ---------------- cameras ----------------
function F(ch, o) { return (u) => { const hc = headC(ch); const k = o.k ?? 1.45; const d = k * lerp(o.d, o.d1 ?? o.d, u) * (o.abs ? 1 : Math.max(ch.scale, o.min ?? 0.15)); const yw = lerp(o.yaw || 0, o.yaw1 ?? (o.yaw || 0), u), dy = lerp(o.dy || 0, o.dy1 ?? (o.dy || 0), u); const a = ch.root.rotation.y + yw; return { pos: hc.clone().add(V(Math.sin(a) * d, dy * ch.scale + 0.02, Math.cos(a) * d)), look: hc.clone().add(V(0, (o.ly || 0) * ch.scale, 0)) }; }; }
function Cm(set, p0, l0, p1, l1) { const dx = X[set]; return (u) => ({ pos: V(p0[0] + dx, p0[1], p0[2]).lerp(V(p1[0] + dx, p1[1], p1[2]), u), look: V(l0[0] + dx, l0[1], l0[2]).lerp(V(l1[0] + dx, l1[1], l1[2]), u) }); }
// ---------------- SHOTS ----------------
const SH = []; const S = (t, set, mode, fov, cam, fn) => SH.push({ t, set, mode, fov, cam, fn });
const c = cue;
const handOf = (ch, side = 1) => { ch.root.updateMatrixWorld(true); return ch.arms[side > 0 ? 1 : 0].localToWorld(new THREE.Vector3(0, -2.05, 0.15)); };
// ---------------- cast ----------------
const hero = C.hero(), friend = C.friend(), coach = C.coach(), mayor = C.mayor(), mom = C.mom(), mailman = C.mailman(), farmer = C.farmer(), teacherR = C.teacherRain();
const TOWNIE = [["#e53935", "#2f4b7a", "short", "#2b1a10"], ["#fdd835", "#3a3a3a", "long", "#e0b04a"], ["#8e24aa", "#2c2c35", "curly", "#111"], ["#00897b", "#4a3f35", "spiky", "#5b3421"], ["#fb8c00", "#2f4b7a", "pigtails", "#7a3b1d"], ["#3949ab", "#33363f", "short", "#111"], ["#43a047", "#5d4037", "long", "#2b1a10"], ["#ec407a", "#2f4b7a", "bun", "#5b3421"]];
const SKINS = ["#f2c8a0", "#d9a57c", "#8a5a3c", "#f6d5b5", "#b97a50", "#efc39b", "#a86a45", "#f2c8a0"];
const townies = TOWNIE.map(([sh, pa, hr, hc], i) => makeChar({ skin: SKINS[i], hair: hr, hairColor: hc, shirtColor: sh, pants: pa, shoes: ["#fff", "#222", "#d23b3b"][i % 3], lashes: hr === "long" || hr === "pigtails" || hr === "bun", seed: 40 + i }));
const CH = [hero, friend, coach, mayor, mom, mailman, farmer, teacherR, ...townies];
for (const c of CH) scene.add(c.root);
const dog = L.dog(); scene.add(dog);
const BALLS = Array.from({ length: 16 }, () => { const b = L.basketball(); scene.add(b); return b; });
let ballIdx = 0; const ball = () => { const b = BALLS[ballIdx++]; b.visible = true; return b; };
// props that move with the story
const CLOUDS = Array.from({ length: 10 }, (_, i) => { const cl = R.rainCloud(i % 3 ? "#8e98a8" : "#7d8797", i + 3); cl.visible = false; scene.add(cl); return cl; });
let cloudIdx = 0; const cloud = () => { const cl = CLOUDS[cloudIdx++]; cl.visible = true; cl.scale.setScalar(1); return cl; };
const UMB = Array.from({ length: 6 }, (_, i) => { const u = R.umbrella(2.2, ["#e53935", "#1e88e5", "#fdd835", "#8e24aa", "#43a047", "#fb8c00"][i], "#ffffff"); u.visible = false; scene.add(u); return u; });
let umbIdx = 0; const umb = () => { const u = UMB[umbIdx++]; u.visible = true; u.scale.setScalar(1); u.rotation.set(0, 0, 0); return u; };
const BOAT = R.rowboat("#2f80c9"); BOAT.visible = false; scene.add(BOAT);
const FISH = ["#ff8a1f", "#ffd23a", "#ff5252"].map((c2) => { const f = R.fish(c2); f.visible = false; scene.add(f); return f; });
const LETTER = (() => { const g = new THREE.Group(); const e = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.05), new THREE.MeshStandardMaterial({ color: "#fffdf4", roughness: 0.6 })); g.add(e); const st = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.06), new THREE.MeshStandardMaterial({ color: "#e53935" })); st.position.set(0.36, 0.17, 0.01); g.add(st); g.visible = false; scene.add(g); return g; })();
// ---------------- rain: streaks in a box (global) and under each small cloud (local) ----------------
const hsh = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
function mkRain(n, col, op) { const pos = new Float32Array(n * 6); const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); const ls = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })); ls.frustumCulled = false; ls.visible = false; scene.add(ls); return ls; }
const RAIN = mkRain(2600, "#dbe8f7", 0.55), LRAIN = mkRain(900, "#cfe2f7", 0.7);
// global rain around a point: w x d box, from ground y0 to y0+h; amount 0..1
function rainBox(cx, cz, y0, t, amt = 1, w = 44, d = 44, h = 30) {
  const p = RAIN.geometry.attributes.position.array, n = Math.floor(2600 * amt), sp = 38, len = 1.1;
  for (let i = 0; i < 2600; i++) { const o = i * 6; if (i >= n) { p.fill(0, o, o + 6); p[o + 1] = p[o + 4] = -999; continue; }
    const x = cx + (hsh(i, 1) - 0.5) * w, z = cz + (hsh(i, 2) - 0.5) * d, y = y0 + ((hsh(i, 3) * h - t * sp) % h + h) % h;
    p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = x + 0.08; p[o + 4] = y + len; p[o + 5] = z; }
  RAIN.geometry.attributes.position.needsUpdate = true; RAIN.visible = amt > 0;
}
// local rain under clouds: list of { cl, ground }
function rainUnder(list, t, amt = 1) {
  const p = LRAIN.geometry.attributes.position.array, n = list.length ? Math.floor(900 * amt) : 0;
  for (let i = 0; i < 900; i++) { const o = i * 6; if (i >= n) { p[o + 1] = p[o + 4] = -999; p[o] = p[o + 3] = 0; continue; }
    const { cl, ground } = list[i % list.length]; cl.updateMatrixWorld(true); const c0 = cl.getWorldPosition(new THREE.Vector3()), s = cl.scale.x;
    const a = hsh(i, 4) * Math.PI * 2, r = Math.sqrt(hsh(i, 5)) * 2.6 * s, top = c0.y - 0.1 * s, H = Math.max(0.5, top - ground);
    const x = c0.x + Math.cos(a) * r, z = c0.z + Math.sin(a) * r * 0.6, y = ground + ((hsh(i, 6) * H - t * 24) % H + H) % H, len = Math.min(0.7, top - y);
    p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = x + 0.04; p[o + 4] = y + Math.max(0, len); p[o + 5] = z; }
  LRAIN.geometry.attributes.position.needsUpdate = true; LRAIN.visible = n > 0;
}
let LIST = [];
// a small cloud pops above a character's head; returns the cloud
function popCloud(ch, lt, t0 = 0, s = 0.55, dy = 3.4, dx = 0) { const cl = cloud(); const h = headC(ch); const k = eout(clamp((lt - t0) / 0.25, 0, 1)); cl.scale.setScalar(Math.max(0.001, s * k * (1 + 0.12 * Math.sin(clamp((lt - t0) / 0.25, 0, 1) * Math.PI)))); cl.position.set(h.x + dx, h.y + dy * ch.scale + Math.sin(lt * 2) * 0.08, h.z); if (lt >= t0 + 0.12) LIST.push({ cl, ground: ch.root.position.y }); return cl; }
// umbrella held in the right hand
function holdUmb(ch, u, s = 1) { ch.arms[1].rotation.set(-1.25, 0, -0.1); ch.root.updateMatrixWorld(true); const h = handOf(ch); u.scale.setScalar(s); u.position.set(h.x - 0, h.y - 0.6 * s, h.z); return u; }
// sitting: hips on a seat at height sy (world)
function sit(ch, set, x, sy, z, ry) { put(ch, set, x, sy - 1.5, z, ry); ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2 + 0.05; }
// kneeling: shins flat behind
function kneel(ch) { ch.root.position.y -= 1.5; ch.legs[0].rotation.x = ch.legs[1].rotation.x = Math.PI / 2; }
function dance(ch, t, k = 0) { const p = t * 6 + k; ch.arms[0].rotation.set(-2.6 + Math.sin(p) * 0.5, 0, -0.3); ch.arms[1].rotation.set(-2.6 - Math.sin(p) * 0.5, 0, 0.3); ch.hips.position.y = 2 + Math.abs(Math.sin(p)) * 0.35; ch.root.rotation.y += Math.sin(p * 0.5) * 0.4; ch.legs[0].rotation.x = Math.sin(p) * 0.3; ch.legs[1].rotation.x = -Math.sin(p) * 0.3; }
function swimDog(set, x, wy, z, ry, t) { dog.visible = true; dog.position.set(X[set] + x, wy - 2.35, z); dog.rotation.y = ry; dog.userData.legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 9 + i * 1.6) * 0.8)); dog.userData.head.rotation.x = -0.25; }
function rowBoat(set, x, wy, z, ry, ch, t) { BOAT.visible = true; BOAT.position.set(X[set] + x, wy - 0.75 + Math.sin(t * 2.2) * 0.06, z); BOAT.rotation.set(Math.sin(t * 1.7) * 0.03, ry, Math.sin(t * 2.2) * 0.03); BOAT.updateMatrixWorld(true);
  const seat = BOAT.localToWorld(new THREE.Vector3(-1.25, BOAT.userData.seatY, 0)); ch.root.visible = true; ch.root.position.set(seat.x, seat.y - 1.5, seat.z); ch.root.rotation.y = ry + Math.PI / 2; ch.scale = 1;
  ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2 + 0.1; const r = Math.sin(t * 4.5); ch.arms[0].rotation.set(-1.3 + r * 0.45, 0, -0.5); ch.arms[1].rotation.set(-1.3 + r * 0.45, 0, 0.5); BOAT.userData.oars.forEach((o, i) => (o.rotation.y = (i ? -1 : 1) * r * 0.45)); }
const flood = (set, y) => SETS[set].userData.setFlood && SETS[set].userData.setFlood(y);
const crowdTown = (lt, fn) => { const spots = [[-6, 2.6], [-3, 3.6], [0, 2.4], [3, 3.8], [6, 2.8], [-4.5, 5.4], [1.5, 5.6], [5, 5.2]]; townies.forEach((p, i) => { const [x, z] = spots[i]; fn(p, i, x, z); }); };

// ===================== P1 =====================
// 1 — "In this town": aerial town, a dark cloud follows HUSS down the street, rain under it
S(0, "town", "day", 48, Cm("town", [-7, 8, 3.5], [-19, 2.5, 0], [-8, 7.5, 3.0], [-17, 2.5, 0]), (lt) => {
  put(hero, "town", -22 + lt * 2.6, 0.03, 0.8, Math.PI / 2, 0.8); walk(hero, lt, 0.8); dribble(hero, ball(), lt, 2.6); hero.face({ eyes: "happy", mouth: "grin" });
  popCloud(hero, 1, 0, 0.8, 3.6);
  [[-30, -2.6, 0], [-12, -2.8, 1], [-6, 2.6, 2], [-26, 3.0, 3]].forEach(([x, z, i]) => { const p = townies[i]; put(p, "town", x - lt * 1.5, 0.03, z, -Math.PI / 2); walk(p, lt + i, 0.7); holdUmb(p, umb()); });
});
// 2 — "every huss makes it rain": HUSS slams the ball, a cloud pops over his beanie
S(c("every") - 0.06, "town", "day", 42, F(hero, { d: 6.8, d1: 6.2, yaw: 0.3, dy: -0.4, ly: 1.4 }), (lt) => {
  put(hero, "town", -20, 0.03, 1.5, 0.2, 0.8); dribble(hero, ball(), lt, 3.0); hero.face({ eyes: "squint", mouth: "grin" }); popCloud(hero, lt, 0.15, 0.6, 3.2);
});
// 3 — "rain": rain pours on HUSS only, the sun shines on everyone else
S(c("rain") - 0.06, "town", "day", 46, F(hero, { d: 7.6, d1: 7.0, yaw: 0.55, dy: -0.2, ly: 0.8 }), (lt) => {
  put(hero, "town", -20, 0.03, 1.5, 0.2, 0.8); dribble(hero, ball(), lt, 2.4); hero.face({ eyes: "squint", mouth: "smile", look: [0, -0.5] }); popCloud(hero, 1, 0, 0.75, 3.4);
  put(townies[1], "town", -15, 0.03, -2.8, -0.6); idle(townies[1], lt); townies[1].face({ eyes: "wide", mouth: "o" });
});
// 4-6 — HUSS x3 on the court: one more cloud each time
for (const [k, n] of [[0, 2], [1, 3], [2, 4]]) S(c("huss", n) - 0.06, "court", "day", 40 + k * 5, F(hero, { d: [6.6, 7.6, 8.6][k], yaw: [0.5, -0.6, 0.15][k], dy: [0.2, 0.8, 1.6][k], ly: 1.4 }), (lt) => {
  put(hero, "court", 0, 0, 4, [0.3, -0.4, 0][k], 0.8); dribble(hero, ball(), lt + k * 0.2, 3.0, k === 1 ? -1 : 1); hero.face({ eyes: "squint", mouth: "grin" }); hero.hips.position.y = 2 - 0.12;
  for (let j = 0; j <= k; j++) popCloud(hero, j === k ? lt : 1, 0.05, 0.5, 3.0 + j * 0.5, (j - k / 2) * 2.4);
});
// 7 — "You see, I'm the best dribbler in town": sunny court, HUSS talks to camera
S(c("you") - 0.05, "court", "day", 42, F(hero, { d: 5.8, d1: 5.2, yaw: 0.25, dy: -0.4, ly: -1.4 }), (lt) => {
  put(hero, "court", 0, 0, 4, 0.15, 0.8); dribble(hero, ball(), lt, 2.6); talk(hero, lt, { eyes: "happy", mouth: "smile" }); idle(hero, lt);
});
// 8 — "dribbler in town": crossover, low angle, friends cheering on the bench
S(c("dribbler") - 0.05, "court", "day", 46, Cm("court", [-8, 3.2, 13], [0, 2.6, 3], [-6, 3.0, 12], [0, 2.6, 3]), (lt) => {
  put(hero, "court", 0, 0, 3, -0.6, 0.8); dribble(hero, ball(), lt, 3.2, Math.sin(lt * 6) > 0 ? 1 : -1); hero.face({ eyes: "squint", mouth: "grin", brows: "angry" });
  put(friend, "court", -10, 0, 1, Math.PI / 2 - 0.4); friend.arms[0].rotation.set(-2.8, 0, -0.2); friend.arms[1].rotation.set(-2.8 + Math.sin(lt * 10) * 0.2, 0, 0.2); friend.face({ eyes: "happy", mouth: "laugh" });
});
// 9 — "But every time I...": HUSS freezes, ball in hand, worried look up
S(c("but") - 0.05, "court", "day", 40, F(hero, { d: 5.6, d1: 5.2, yaw: -0.2, dy: -0.3, ly: -0.8 }), (lt) => {
  put(hero, "court", 0, 0, 4, 0.1, 0.8); hero.arms[1].rotation.set(-1.0, 0, 0.1); const h = handOf(hero); const b = ball(); b.position.set(h.x, h.y - 1.2, h.z + 0.2); hero.face({ eyes: "open", mouth: "flat", look: [0, 0.8], brows: "up" }); idle(hero, lt);
});
// 10 — "huss": one bounce
S(c("huss", 5) - 0.05, "court", "day", 50, Cm("court", [5, 1.0, 9], [0, 1.4, 3.4], [4.6, 1.0, 8.6], [0, 1.6, 3.4]), (lt) => {
  put(hero, "court", 0, 0, 4, 0.5, 0.8); dribble(hero, ball(), lt + 0.25, 2.2); hero.face({ eyes: "squint", mouth: "grin" });
});
// 11 — "a little cloud pops up": cute small cloud pops over his head
S(c("little") - 0.05, "court", "day", 38, F(hero, { d: 5.6, d1: 5.2, yaw: 0.1, dy: -0.6, ly: 1.6 }), (lt) => {
  put(hero, "court", 0, 0, 4, 0.1, 0.8); hero.face({ eyes: "wide", mouth: "o", look: [0, 1] }); const b = ball(); const h = handOf(hero); b.position.set(h.x, h.y - 1.2, h.z);
  popCloud(hero, lt, 0.4, 0.42, 2.6);
});
// 12 — "And then it rains": rain on HUSS only, he's soaked
S(c("and") - 0.05, "court", "day", 42, F(hero, { d: 5.4, d1: 5.0, yaw: 0.35, dy: 0.6, ly: 0.2 }), (lt) => {
  put(hero, "court", 0, 0, 4, 0.1, 0.8); hero.face({ eyes: "closed", mouth: "flat", brows: "sad" }); hero.arms[0].rotation.z = -0.1; const b = ball(); const h = handOf(hero); b.position.set(h.x, h.y - 1.2, h.z);
  popCloud(hero, 1, 0, 0.6, 2.8);
});
// 13 — "everywhere": aerial town in the rain, puddles, everybody under umbrellas
S(c("everywhere") - 0.06, "town", "rain", 50, Cm("town", [6, 30, 9], [0, 0, -1], [3, 27, 8], [0, 0, -1]), (lt) => {
  flood("town", 0.08); rainBox(X.town, 0, 0, lt, 1, 70, 50, 34);
  const L2 = [[-14, -2.6], [-8, 2.2], [-2, -2.9], [4, 2.6], [10, -2.4], [16, 2.0]];
  L2.forEach(([x, z], i) => { const p = townies[i]; put(p, "town", x + (i % 2 ? -1 : 1) * lt * 2, 0.03, z, (i % 2 ? -1 : 1) * Math.PI / 2); run(p, lt + i); holdUmb(p, umb()); });
});
// ---- the escalation ----
// 14 — "Mom's laundry never dries": mom at the clothesline in the rain, clothes dripping
S(c("mom's") - 0.06, "yard", "rain", 44, Cm("yard", [-1, 5.6, 9], [-8, 4.0, -4.5], [-1.6, 5.4, 8.2], [-8, 4.0, -4.5]), (lt) => {
  rainBox(X.yard - 6, 0, 0, lt, 0.9, 40, 30, 26);
  put(mom, "yard", -6.5, 0, -2.6, 0.4); mom.arms[0].rotation.set(-0.2, 0, -0.9); mom.arms[1].rotation.set(-0.2, 0, 0.9); mom.face({ eyes: "sad", mouth: "frown", brows: "angry" }); idle(mom, lt);
  REF.clothes.userData.cloth.forEach((cl, i) => (cl.rotation.z = Math.sin(lt * 3 + i) * 0.06));
  return [{ who: mom, text: "STILL WET?!", at: 0.3 }];
});
// 15 — "The mailman delivers by boat now": flooded street, mailman rowing, letter to a mailbox
S(c("the", 2) - 0.06, "town", "rain", 46, Cm("town", [-10, 6.5, 13], [-8, 2.0, 0.5], [-7, 6.2, 12.5], [-5, 2.0, 0.5]), (lt) => {
  const wy = 1.4; flood("town", wy); rainBox(X.town - 6, 2, wy, lt, 1, 40, 30, 24);
  rowBoat("town", -10 + lt * 1.6, wy, 0.5, 0, mailman, lt); mailman.face({ eyes: "happy", mouth: "smile" });
  mailman.arms[1].rotation.set(-1.6, 0, 0.2); mailman.root.updateMatrixWorld(true); const h = handOf(mailman); LETTER.visible = true; LETTER.position.set(h.x, h.y + 0.1, h.z); LETTER.rotation.set(0, 0, 0);
});
// 16 — "The teacher teaches in a raincoat": rain inside the classroom, a cloud under the ceiling
S(c("the", 3) - 0.06, "class", "day", 50, Cm("class", [12.5, 7.2, 10.5], [0, 4.0, -4], [12, 7.0, 9.8], [0, 4.0, -4]), (lt) => {
  put(teacherR, "class", 2.5, 0, -8.6, 0.3); teacherR.arms[1].rotation.set(-2.2, 0, -0.3); talk(teacherR, lt, { eyes: "happy", mouth: "smile" }); idle(teacherR, lt);
  [[-8, 0], [0, 0], [8, 0], [-8, 6], [0, 6], [8, 6]].forEach(([x, z], i) => { const p = townies[i]; sit(p, "class", x, 1.95, z + 1.8, Math.PI); p.arms[0].rotation.set(-1.4, 0, 0.1); p.arms[1].rotation.set(-1.4, 0, -0.1); p.face({ eyes: "squint", mouth: "flat" }); });
  const cl1 = cloud(); cl1.scale.setScalar(0.95); cl1.position.set(X.class - 3, 9.0, -1); const cl2 = cloud(); cl2.scale.setScalar(0.85); cl2.position.set(X.class + 5, 9.2, 4);
  LIST.push({ cl: cl1, ground: 0 }, { cl: cl2, ground: 0 });
});
// 17 — "raincoat": close on the teacher, dripping, happy
S(c("raincoat") - 0.05, "class", "day", 40, F(teacherR, { d: 4.8, d1: 4.3, yaw: 0.3, dy: -0.2, ly: -0.8 }), (lt) => {
  put(teacherR, "class", 2.5, 0, -8.6, 0.3); teacherR.arms[1].rotation.set(-2.2, 0, -0.3); teacherR.face({ eyes: "happy", mouth: "grin" }); idle(teacherR, lt);
  const cl1 = cloud(); cl1.scale.setScalar(1.1); cl1.position.set(X.class + 2.5, 8.6, -8); LIST.push({ cl: cl1, ground: 0 });
});
// 18 — "The dog learned how to swim": dog paddling down the flooded street, ball floating
S(c("the", 4) - 0.06, "town", "rain", 44, Cm("town", [8, 4.5, 9], [0, 1.4, 0], [7, 4.2, 8], [1.5, 1.4, 0]), (lt) => {
  const wy = 1.4; flood("town", wy); rainBox(X.town, 2, wy, lt, 1, 36, 30, 24);
  swimDog("town", -1 + lt * 1.4, wy, 0.6, Math.PI / 2, lt); const b = ball(); b.position.set(X.town + 3.4 + lt * 1.4, wy - 0.45 + Math.sin(lt * 3) * 0.08, 0.2);
});
// 19 — "Coach bought a giant umbrella": the whole team under one giant umbrella
S(c("coach") - 0.06, "court", "rain", 50, Cm("court", [12, 3.2, 20], [0, 6, 2], [10, 4.4, 17], [0, 8, 2]), (lt) => {
  rainBox(X.court, 2, 0, lt, 1, 46, 40, 30); flood("court", 0.05);
  put(coach, "court", 0, 0, 3.2, 0.2); coach.face({ eyes: "happy", mouth: "smirk" }); holdUmb(coach, umb(), 3.0);
  [[-3.0, 0.2, friend], [3.0, 0.4, townies[3]], [-1.6, -1.6, townies[5]], [1.8, -1.4, townies[1]]].forEach(([x, z, p], i) => { put(p, "court", x, 0, z, 0.3 - i * 0.2); idle(p, lt + i); p.face({ eyes: "happy", mouth: "smile" }); });
});
// 20 — "The mayor's car is a fish tank": fish swimming inside the mayor's car
S(c("the", 5) - 0.06, "town", "rain", 44, Cm("town", [10.5, 5.2, 14], [15, 2.8, 2.6], [11.2, 5.0, 13.2], [15, 2.8, 2.6]), (lt) => {
  rainBox(X.town + 14, 4, 0, lt, 0.9, 36, 30, 24); flood("town", 0.08);
  REF.setTank(true); REF.carTank.userData.fish.forEach((f, i) => { f.position.x = -1.6 + ((lt * 0.8 + i * 1.1) % 3.2); f.rotation.y = 0; });
  put(mayor, "town", 17.2, 0.03, 5.8, -0.4); mayor.face({ eyes: "wide", mouth: "o", brows: "up" }); mayor.arms[0].rotation.set(-0.3, 0, -1.2); mayor.arms[1].rotation.set(-0.3, 0, 1.2); holdUmb(mayor, umb());
});
// 21 — "fish tank": close on the car window, fish swim past
S(c("fish") - 0.05, "town", "rain", 36, Cm("town", [12.6, 3.2, 8.4], [13.5, 3.0, 2.2], [12.8, 3.2, 8.0], [13.5, 3.0, 2.2]), (lt) => {
  rainBox(X.town + 13, 5, 0, lt, 0.6, 20, 16, 16);
  REF.setTank(true); REF.carTank.userData.fish.forEach((f, i) => { f.position.x = -1.8 + ((lt * 1.2 + i * 1.1) % 3.4); });
});
// 22-23 — "Huss! Huss!": HUSS dribbles in the downpour, laughing
for (const [k, n] of [[0, 6], [1, 7]]) S(c("huss", n) - 0.06, "town", "rain", 42 + k * 6, F(hero, { d: [4.6, 6.4][k], yaw: [0.5, -0.5][k], dy: [-0.2, 1.4][k], ly: -0.4 }), (lt) => {
  flood("town", 0.08); rainBox(X.town - 20, 1.5, 0, lt, 1, 30, 30, 24);
  put(hero, "town", -20, 0.03, 1.5, [0.2, -0.3][k], 0.8); dribble(hero, ball(), lt + k * 0.3, 3.0); hero.face({ eyes: "happy", mouth: "laugh" });
});

// ===================== P2 =====================
// 24 — "So the town made a new rule": the mayor plants the NO HUSSING sign, townsfolk nod
S(c("so") - 0.05, "town", "day", 55, Cm("town", [-14.5, 6.2, 3.6], [-26, 3.6, -3.4], [-15.2, 5.9, 3.4], [-26, 3.8, -3.6]), (lt) => {
  REF.noSign.visible = true; put(mayor, "town", -22.6, 0.03, -4.2, -0.4); talk(mayor, lt, { eyes: "squint", mouth: "frown", brows: "angry" }); mayor.arms[1].rotation.set(-1.8, 0, 0.6);
  [[-29, -1], [-31.5, 0.4], [-27, 1.4]].forEach(([x, z], i) => { const p = townies[i + 2]; put(p, "town", x, 0.03, z, 0.6); p.face({ eyes: "squint", mouth: "flat", brows: "angry" }); p.neck.rotation.x = Math.sin(lt * 6 + i) * 0.15; });
});
// 25 — "No hussing, ever": close on the sign, the mayor points at it
S(c("no") - 0.05, "town", "day", 50, Cm("town", [-25.4, 5.8, 6.6], [-26, 5.3, -6], [-25.5, 5.7, 5.8], [-26, 5.3, -6]), (lt) => {
  REF.noSign.visible = true; put(mayor, "town", -22.6, 0.03, -4.2, -0.4); mayor.face({ eyes: "squint", mouth: "frown", brows: "angry" }); mayor.arms[1].rotation.set(-1.8, 0, 0.6);
});
// 26 — "ever": HUSS shocked
S(c("ever") - 0.04, "town", "day", 38, F(hero, { d: 3.6, d1: 3.3, yaw: 0.1, dy: 0.0, ly: -0.2 }), (lt) => {
  put(hero, "town", -20, 0.03, 1.5, -0.2, 0.8); hero.face({ eyes: "wide", mouth: "o", brows: "up" }); const b = ball(); const h = handOf(hero); b.position.set(h.x, h.y - 1.2, h.z);
});
// 27 — "The mayor locked my ball in his office": mayor puts the ball in the safe and shuts it
S(c("the", 7) - 0.06, "office", "day", 46, Cm("office", [1.6, 5.4, -9.6], [7.4, 2.4, -7.0], [2.2, 5.2, -9.6], [7.4, 2.4, -7.0]), (lt, d) => {
  const u = clamp(lt / d, 0, 1); REF.safe.userData.open(lerp(1.4, 0, eio(seg(u, 0.45, 0.35))));
  put(mayor, "office", 6.2, 0, -5.4, Math.PI - 0.5); mayor.face({ eyes: "squint", mouth: "smirk" }); mayor.arms[1].rotation.set(-1.4, 0, 0); mayor.arms[0].rotation.set(-0.8, 0, -0.2);
  const b = ball(); if (u < 0.45) { const h = handOf(mayor); b.position.set(lerp(h.x, X.office + 8.5, eio(seg(u, 0.1, 0.3))), lerp(h.y - 1.25, 1.0, eio(seg(u, 0.1, 0.3))), lerp(h.z, -8.6, eio(seg(u, 0.1, 0.3)))); } else { b.position.set(X.office + 8.5, 1.0, -8.6); }
  return [{ who: mayor, text: "MINE NOW.", at: 0.9 }];
});
// 28 — "The sun came out for a whole month": scorching sun, HUSS sits on the curb, bored
S(c("the", 8) - 0.06, "town", "dry", 48, Cm("town", [-14, 2.2, 9], [-10.8, 4.0, -4], [-14.3, 2.1, 9.4], [-10.8, 4.4, -4]), (lt) => {
  put(hero, "town", -12, -1.02, 1.5, 0.25, 0.8); hero.legs[0].rotation.x = hero.legs[1].rotation.x = -Math.PI / 2 + 0.05; hero.face({ eyes: "sad", mouth: "frown", tears: 0 }); hero.arms[0].rotation.set(-0.9, 0, 0.3); hero.arms[1].rotation.set(-0.9, 0, -0.3);
});
// 29 — "whole month": kitchen calendar, the days get crossed out
S(c("whole") - 0.05, "kitchen", "day", 36, Cm("kitchen", [9.5, 6.4, -1.8], [9.5, 6.4, -11.9], [9.5, 6.4, -2.4], [9.5, 6.4, -11.9]), (lt, d) => {
  REF.calendar.userData.set(Math.min(31, 1 + (lt / d) * 33));
});
// 30 — "Then everything dried up": aerial town, all yellow, the sun beating down
S(c("then", 2) - 0.06, "town", "dry", 50, Cm("town", [1, 30, 13], [0, 0, -4], [-1, 28, 12], [0, 0, -4]), (lt) => {
  [[-10, -3], [4, 3], [14, -3]].forEach(([x, z], i) => { const p = townies[i]; put(p, "town", x, 0.03, z, i * 0.8); p.face({ eyes: "sad", mouth: "frown" }); p.hips.position.y = 2 - 0.15; p.neck.rotation.x = 0.4; });
});
// 31 — "The grass turned yellow": low on the dry lawn, wilted flowers, farmer sad
S(c("the", 9) - 0.06, "back", "dry", 46, Cm("back", [29, 4.8, 17], [22.5, 2.6, 0], [28, 4.6, 16], [22.5, 2.6, 0]), (lt) => {
  REF.flowers.forEach((f) => f.userData.set(0)); REF.crops.userData.set(0); REF.pool.userData.set("sand"); REF.cactus.userData.face("sad");
  put(farmer, "back", 23, 0.3, 3.2, 0.2); farmer.face({ eyes: "sad", mouth: "wobble", brows: "sad" }); farmer.arms[0].rotation.set(-0.2, 0, -0.5); farmer.arms[1].rotation.set(-0.2, 0, 0.5); idle(farmer, lt);
});
// 32 — "The pool turned into sand": kid with a bucket and spade in the sandy pool
S(c("the", 10) - 0.06, "back", "dry", 46, Cm("back", [9, 9, 10], [0, 1.6, -4], [8.4, 8.6, 9.2], [0, 1.6, -4]), (lt) => {
  REF.flowers.forEach((f) => f.userData.set(0)); REF.crops.userData.set(0); REF.pool.userData.set("sand"); REF.cactus.userData.face("sad");
  put(townies[4], "back", -1.5, 0.6, -4.5, 0.6, 0.8); townies[4].legs[0].rotation.x = townies[4].legs[1].rotation.x = -Math.PI / 2 + 0.05; townies[4].face({ eyes: "squint", mouth: "flat" }); townies[4].arms[1].rotation.set(-1.0 + Math.sin(lt * 8) * 0.3, 0, -0.2);
  put(townies[6], "back", 2.5, 1.35, -3.5, -0.8, 0.85); townies[6].face({ eyes: "sad", mouth: "o" }); townies[6].arms[0].rotation.set(-0.3, 0, -0.4);
});
// 33 — "The fish moved out of the mayor's car": three fish hop away from the dry car
S(c("the", 11) - 0.06, "town", "dry", 44, Cm("town", [24, 3.0, 9], [16, 1.6, 3.6], [23, 2.8, 8.6], [18, 1.6, 3.6]), (lt) => {
  REF.setTank(false);
  FISH.forEach((f, i) => { const x = 16.5 + lt * 2.2 - i * 1.6, hop = Math.abs(Math.sin(lt * 7 + i)) * 0.9; f.visible = true; f.position.set(X.town + x, 0.5 + hop, 4.2 + i * 0.3); f.rotation.set(0, 0, Math.sin(lt * 7 + i) * 0.4); });
  const sc = [0, 0, 0]; FISH.forEach((f) => (f.scale.setScalar(1)));
});
// 34 — "Then the mayor came to my house": the mayor walks up the dry driveway, HUSS on the porch
S(c("then", 3) - 0.06, "yard", "dry", 48, Cm("yard", [-6, 5.4, 5], [5, 2.4, -2.5], [-5.4, 5.2, 4.4], [4.6, 2.4, -2.8]), (lt) => {
  put(hero, "yard", 2, 0.03, -6.2, 0.3, 0.8); hero.arms[0].rotation.set(-1.2, 0, 0.9); hero.arms[1].rotation.set(-1.2, 0, -0.9); hero.face({ eyes: "squint", mouth: "smirk" });
  put(mayor, "yard", 9 - lt * 1.4, 0.03, 0.5 - lt * 2.0, -2.5); walk(mayor, lt, 0.8); mayor.face({ eyes: "sad", mouth: "wobble", brows: "sad", tears: 0.5 });
});
// 35 — "crying, begging for water": mayor on his knees, tears, hands together
S(c("crying") - 0.05, "yard", "dry", 44, Cm("yard", [-4.5, 4.4, 0.8], [3.3, 2.2, -4.0], [-4.0, 4.3, 0.4], [3.3, 2.2, -4.0]), (lt) => {
  put(hero, "yard", 2, 0.03, -6.2, 0.3, 0.8); hero.arms[0].rotation.set(-1.2, 0, 0.9); hero.arms[1].rotation.set(-1.2, 0, -0.9); hero.face({ eyes: "squint", mouth: "smirk" });
  put(mayor, "yard", 4.2, 0.03, -2.4, Math.PI + 0.55); kneel(mayor); mayor.arms[0].rotation.set(-1.7 + Math.sin(lt * 9) * 0.08, 0, 0.35); mayor.arms[1].rotation.set(-1.7 + Math.sin(lt * 9) * 0.08, 0, -0.35); mayor.face({ eyes: "sad", mouth: "wobble", brows: "sad", tears: 1 });
  return [{ who: mayor, text: "Please... water!", at: 0.5 }];
});
// 36 — "Bro, now you want rain?": close on HUSS, eyebrow up
S(c("bro") - 0.05, "yard", "dry", 38, F(hero, { d: 5.4, d1: 5.0, yaw: -0.3, dy: -0.1, ly: 0.2 }), (lt) => {
  put(hero, "yard", 2, 0.03, -6.2, 0.3, 0.8); hero.arms[0].rotation.set(-1.2, 0, 0.9); hero.arms[1].rotation.set(-1.2, 0, -0.9); talk(hero, lt, { eyes: "squint", mouth: "smirk", brows: "up" });
  return [{ who: hero, text: "Now you want rain?", at: 0.5 }];
});
// 37 — "So he gave my ball back": the mayor hands the ball over
S(c("so", 2) - 0.05, "yard", "dry", 44, Cm("yard", [-4.2, 4.8, -0.2], [3.2, 2.6, -4.5], [-3.7, 4.6, -0.6], [3.2, 2.6, -4.5]), (lt, d) => {
  const u = clamp(lt / d, 0, 1);
  put(hero, "yard", 2, 0.03, -6.2, 0.6, 0.8); hero.arms[1].rotation.set(-1.3, 0, 0); hero.face({ eyes: "happy", mouth: "grin" });
  put(mayor, "yard", 4.4, 0.03, -2.8, Math.PI + 0.6); mayor.arms[0].rotation.set(-1.4, 0, 0.3); mayor.arms[1].rotation.set(-1.4, 0, -0.3); mayor.face({ eyes: "sad", mouth: "smile", tears: 0.4 });
  const a = handOf(mayor), a2 = handOf(mayor, -1), h = handOf(hero), k = eio(seg(u, 0.25, 0.45)); const b = ball();
  b.position.set(lerp((a.x + a2.x) / 2, h.x, k), lerp((a.y + a2.y) / 2 - 0.5, h.y - 1.0, k), lerp((a.z + a2.z) / 2, h.z, k));
});
// 38 — "Huss!": HUSS slams it, the first cloud pops
S(c("huss", 8) - 0.06, "yard", "dry", 46, F(hero, { d: 5.8, d1: 5.4, yaw: 0.6, dy: 0.8, ly: 0.4 }), (lt) => {
  put(hero, "yard", 2, 0.03, -5.4, 0.6, 0.8); dribble(hero, ball(), lt + 0.2, 3.0); hero.face({ eyes: "squint", mouth: "grin", brows: "angry" }); popCloud(hero, lt, 0.12, 0.55, 3.2);
});
// 39 — "The clouds came back": rain sky rolls over the town
S(c("the", 14) - 0.06, "town", "rain", 52, Cm("town", [-9, 2.6, 6.2], [-8, 16, -20], [-9, 2.6, 6.2], [-8, 20, -20]), (lt) => {
  for (let i = 0; i < 6; i++) { const cl = cloud(); cl.scale.setScalar(4.5); cl.position.set(X.town - 40 + i * 14 + lt * 5, 26 + (i % 2) * 4, -30 - (i % 3) * 8); }
  [[-12, 2], [-6, 3.2], [-2, 1.6]].forEach(([x, z], i) => { const p = townies[i]; put(p, "town", x, 0.03, z, Math.PI + 0.3); p.face({ eyes: "wide", mouth: "o", look: [0, 1] }); p.neck.rotation.x = -0.4; });
});
// 40-41 — "Huss! Huss!": the rain starts, HUSS keeps going
for (const [k, n] of [[0, 9], [1, 10]]) S(c("huss", n) - 0.06, "yard", "rain", 42 + k * 6, F(hero, { d: [5.0, 6.8][k], yaw: [-0.5, 0.4][k], dy: [0.2, 1.8][k], ly: -0.2 }), (lt) => {
  rainBox(X.yard + 2, -4, 0, lt, 0.4 + k * 0.4, 30, 26, 22);
  put(hero, "yard", 2, 0.03, -5.4, [0.3, -0.2][k], 0.8); dribble(hero, ball(), lt + k * 0.3, 3.0, k ? -1 : 1); hero.face({ eyes: "happy", mouth: "laugh" });
});
// 42 — "It started pouring": the mayor, arms wide, face up in the downpour
S(c("it", 3) - 0.06, "yard", "rain", 42, F(mayor, { d: 6.0, d1: 5.2, yaw: 0.4, dy: 1.2, ly: -0.8 }), (lt) => {
  rainBox(X.yard + 4, -2, 0, lt, 1, 30, 26, 22); flood("yard", 0.05);
  put(mayor, "yard", 4.4, 0.03, -2.8, 0.2); mayor.arms[0].rotation.set(-0.2, 0, -2.2); mayor.arms[1].rotation.set(-0.2, 0, 2.2); mayor.neck.rotation.x = -0.35; mayor.face({ eyes: "happy", mouth: "laugh", tears: 0.6 });
});
// 43 — "The whole town danced in the rain": street party in the rain
S(c("the", 15) - 0.06, "town", "rain", 54, Cm("town", [3, 7, 11], [0, 2.4, 0], [1, 6.6, 10.4], [0, 2.4, 0]), (lt) => {
  flood("town", 0.08); rainBox(X.town, 3, 0, lt, 1, 46, 36, 26);
  crowdTown(lt, (p, i, x, z) => { put(p, "town", x, 0.03, z, (i % 3 - 1) * 0.4); dance(p, lt, i); p.face({ eyes: "happy", mouth: i % 2 ? "laugh" : "grin" }); });
  put(mayor, "town", -1.5, 0.03, 0.6, 0.3); dance(mayor, lt, 3); mayor.face({ eyes: "happy", mouth: "laugh" });
  put(hero, "town", 1.8, 0.03, 0.4, -0.2, 0.8); dribble(hero, ball(), lt, 3.0); hero.face({ eyes: "happy", mouth: "grin" });
});

// ===================== P3 =====================
// 44 — "Now I have a real job": HUSS next to his OFFICIAL RAINMAKER sign, little cloud on duty
S(c("now", 3) - 0.06, "back", "day", 54, Cm("back", [-3.6, 6.2, 21], [-4.0, 3.6, 5], [-4.2, 6.0, 20], [-4.0, 3.6, 5]), (lt) => {
  REF.pool.userData.set("water"); REF.flowers.forEach((f) => f.userData.set(1)); REF.crops.userData.set(1);
  REF.rmSign.visible = true; put(hero, "back", -1.2, 0, 4.6, -0.2, 0.8); hero.arms[1].rotation.set(-0.2, 0, 0.9); hero.face({ eyes: "happy", mouth: "grin" }); const b = ball(); const h = handOf(hero, -1); b.position.set(h.x, h.y - 1.2, h.z);
  popCloud(hero, 1, 0, 0.45, 2.8, 1.2);
});
// 45 — "Official town rainmaker": close on the sign
S(c("official") - 0.05, "back", "day", 50, Cm("back", [-5.2, 5.6, 18.6], [-5.4, 5.3, 4.8], [-5.3, 5.6, 17.8], [-5.4, 5.3, 4.8]), (lt) => {
  REF.pool.userData.set("water"); REF.flowers.forEach((f) => f.userData.set(1)); REF.crops.userData.set(1); REF.rmSign.visible = true;
  put(hero, "back", -1.2, 0, 4.6, -0.2, 0.8); hero.face({ eyes: "happy", mouth: "grin" });
});
// 46 — "The flowers love me": the little cloud waters the flower bed, they bloom
S(c("the", 17) - 0.06, "back", "day", 44, Cm("back", [2, 4.2, 18], [0, 1.6, 8], [1.4, 4.0, 17], [0, 1.6, 8]), (lt, d) => {
  REF.pool.userData.set("water"); REF.crops.userData.set(1); const u = clamp(lt / d, 0, 1);
  REF.flowers.forEach((f, i) => f.userData.set(eio(clamp(u * 1.6 - Math.abs(i - 4.5) * 0.08, 0, 1))));
  const cl = cloud(); cl.scale.setScalar(1.1); cl.position.set(X.back - 2 + Math.sin(lt) * 2, 6.5, 8); LIST.push({ cl, ground: 0.4 });
});
// 47 — "The farmers love me": green crops, farmer thumbs up in the rain
S(c("the", 18) - 0.06, "back", "day", 46, Cm("back", [28, 4.0, 12], [22, 2.2, 0], [27, 3.8, 11], [22, 2.4, 0]), (lt) => {
  REF.crops.userData.set(1); REF.pool.userData.set("water");
  put(farmer, "back", 23, 0.3, 3.2, 0.3); farmer.face({ eyes: "happy", mouth: "grin" }); farmer.arms[1].rotation.set(-2.6, 0, 0.2); idle(farmer, lt);
  const cl = cloud(); cl.scale.setScalar(1.6); cl.position.set(X.back + 21, 8.5, -2); LIST.push({ cl, ground: 0.5 });
});
// 48 — "The pool loves me": the pool is full again, a kid cannonballs in
S(c("the", 19) - 0.06, "back", "day", 46, Cm("back", [10, 8, 9], [0, 2.0, -4], [9.4, 7.6, 8.4], [0, 2.0, -4]), (lt, d) => {
  REF.pool.userData.set("water"); REF.flowers.forEach((f) => f.userData.set(1)); REF.crops.userData.set(1);
  const u = clamp(lt / d, 0, 1), j = Math.sin(Math.PI * clamp(u * 1.5, 0, 1)); put(townies[4], "back", -2 + u * 2.5, 1.35 + j * 3.0 - (u > 0.66 ? (u - 0.66) * 6 : 0), -4, 0.6, 0.85);
  townies[4].legs[0].rotation.x = townies[4].legs[1].rotation.x = -1.2; townies[4].arms[0].rotation.set(-1.0, 0, -0.4); townies[4].arms[1].rotation.set(-1.0, 0, 0.4); townies[4].face({ eyes: "happy", mouth: "laugh" });
  put(townies[6], "back", 4, 1.25, -2.8, -0.9, 0.85); townies[6].face({ eyes: "happy", mouth: "grin" }); townies[6].arms[0].rotation.set(-2.7, 0, -0.3); townies[6].arms[1].rotation.set(-2.7, 0, 0.3);
});
// 49 — "Even the cactus is happy": the cactus under its own tiny cloud, smiling
S(c("even") - 0.05, "back", "day", 36, Cm("back", [13.5, 4.2, 6.2], [10, 2.6, -1], [13.1, 4.1, 5.6], [10, 2.6, -1]), (lt) => {
  REF.cactus.userData.face("happy"); REF.pool.userData.set("water"); REF.flowers.forEach((f) => f.userData.set(1));
  const cl = cloud(); cl.scale.setScalar(0.5); cl.position.set(X.back + 10, 5.3 + Math.sin(lt * 2) * 0.1, -1); LIST.push({ cl, ground: 1.1 });
});
// 50 — "And the mayor? He bought a boat.": mayor rowing down the flooded street, top hat on
S(c("and", 2) - 0.06, "town", "rain", 54, Cm("town", [-2.6, 5.8, 12.4], [-3.4, 2.4, 0.4], [-1.4, 5.5, 11.8], [-2.0, 2.4, 0.4]), (lt) => {
  const wy = 1.4; flood("town", wy); rainBox(X.town, 2, wy, lt, 1, 40, 30, 24);
  rowBoat("town", -4 + lt * 1.5, wy, 0.4, 0, mayor, lt); mayor.face({ eyes: "happy", mouth: "grin" });
});
// 51 — "Huss!": last word, HUSS dribbles in the rain, smirk to camera
S(c("huss", 11) - 0.06, "town", "rain", 40, F(hero, { d: 4.4, d1: 3.8, yaw: 0.2, dy: 0.0, ly: -0.4 }), (lt) => {
  flood("town", 0.08); rainBox(X.town - 20, 1.5, 0, lt, 0.8, 26, 26, 22);
  put(hero, "town", -20, 0.03, 1.5, 0.1, 0.8); dribble(hero, ball(), lt, 2.8); hero.face({ eyes: "squint", mouth: "smirk", brows: "up" }); popCloud(hero, 1, 0, 0.5, 3.0);
});

// ---------------- captions: one word at a time; "Huss" at sentence start = "HUSS!" ----------------
const capEl = document.getElementById("cap");
const W2 = []; for (const w of W) { const raw = w.w.trim(); if (/^,\d/.test(raw) && W2.length) { W2[W2.length - 1] = { ...W2[W2.length - 1], w: W2[W2.length - 1].w + raw, e: w.e }; } else W2.push(w); }
let hn = 0; const words = W2.map((w) => { const raw = w.w.trim(); let t = raw.replace(/[.!?;:"]/g, "").replace(/,$/, ""); if (/^huss[.!,]?$/i.test(raw)) { hn++; t = hn === 1 || hn === 5 ? "huss" : "HUSS!"; } else if (/^bro,?$/i.test(raw)) t = "bro,"; return { s: w.s, e: w.e, t }; });
function caption(t) { let g = null; for (const x of words) { if (x.s - 0.03 <= t) g = x; else break; } capEl.textContent = g && t < g.e + 0.6 ? g.t : g ? g.t : ""; capEl.style.fontSize = g && g.t === "HUSS!" ? "70px" : "58px"; }
const bubLayer = document.getElementById("bubbles"), BUBS = [];
function bubbleEl(i) { if (!BUBS[i]) { const d = document.createElement("div"); d.className = "bub"; d.innerHTML = '<div class="b"></div><div class="tail"></div>'; bubLayer.appendChild(d); BUBS[i] = d; } return BUBS[i]; }
function project(p) { const v = p.clone().project(camera); return [(v.x * 0.5 + 0.5) * 1080, (-v.y * 0.5 + 0.5) * 1920]; }
// ---------------- render ----------------
let ready = false;
function renderAt(t) {
  if (!ready) return;
  t = clamp(t, 0, DUR - 0.001);
  let i = 0; while (i < SH.length - 1 && SH[i + 1].t <= t) i++;
  const sh = SH[i], lt = t - sh.t, d = (i < SH.length - 1 ? SH[i + 1].t : DUR) - sh.t;
  for (const k in SETS) SETS[k].visible = k === sh.set;
  for (const ch of CH) { ch.reset(); ch.root.visible = false; ch.root.rotation.set(0, 0, 0); }
  for (const b of BALLS) { b.visible = false; b.scale.setScalar(1); } ballIdx = 0;
  dog.visible = false; dog.scale.setScalar(1); dog.rotation.set(0, 0, 0); dog.position.y = 0; dog.userData.head.rotation.x = 0; dog.userData.legs.forEach((l) => (l.rotation.x = 0));
  cloudIdx = 0; for (const cl of CLOUDS) cl.visible = false; umbIdx = 0; for (const u2 of UMB) u2.visible = false; BOAT.visible = false; LETTER.visible = false; for (const f of FISH) f.visible = false;
  for (const k in SETS) if (SETS[k].userData.setFlood) SETS[k].userData.setFlood(null);
  RAIN.visible = false; LRAIN.visible = false; LIST = [];
  REF.noSign.visible = false; REF.setTank(false); REF.rmSign.visible = false; REF.pool.userData.set("water"); REF.flowers.forEach((f) => f.userData.set(1)); REF.crops.userData.set(1); REF.cactus.userData.face("happy"); REF.safe.userData.open(0); REF.calendar.userData.set(0);
  lightRig(renderer, scene, hemi, key, sh.set, sh.mode); shadowBox(sh.set === "town" || sh.set === "court" || sh.set === "back" ? 40 : 22);
  const res = sh.fn(lt, d) || [];
  rainUnder(LIST, t);
  const vis = CH.filter((c2) => c2.root.visible);
  for (const ch of vis) ch.root.updateMatrixWorld(true);
  const solids = SETS[sh.set].userData.solids || [];
  for (const ch of vis) if (ch.scale >= 0.5) resolveLimbs(ch, [...solids, ...vis.filter((o) => o !== ch && o.scale >= 0.5).flatMap((o) => [new THREE.Box3().setFromObject(o.torso), new THREE.Box3().setFromObject(o.head.children[0])])]);
  const u = eio(clamp(lt / d, 0, 1)), cm = sh.cam(u);
  camera.fov = sh.fov; camera.position.copy(cm.pos); camera.position.x += Math.sin(t * 1.3) * 0.015; camera.position.y += Math.sin(t * 1.7 + 1) * 0.012;
  camera.lookAt(cm.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); key.target.updateMatrixWorld();
  composer.render();
  let n = 0;
  for (const b of res) {
    if (!b.text) continue;
    const el = bubbleEl(n++), k = lt - b.at;
    const p = b.fixed ? b.fixed : project(headC(b.who).add(V(0, 1.05 * b.who.scale, 0)));
    el.querySelector(".b").textContent = b.text; el.querySelector(".b").style.fontSize = (b.size || 44) + "px";
    const pop = k < 0 ? 0 : k < 0.12 ? 0.6 + (k / 0.12) * 0.48 : k < 0.2 ? 1.08 - ((k - 0.12) / 0.08) * 0.08 : 1;
    const w = el.offsetWidth || 400, h = el.offsetHeight || 100;
    const x = clamp(p[0] - w / 2, 30, 1050 - w), y = clamp(p[1] - h - 30, 300, 980);
    el.style.transform = `translate(${x}px, ${y}px) scale(${pop})`; el.style.opacity = k < 0 ? 0 : 1;
  }
  for (let j = n; j < BUBS.length; j++) BUBS[j].style.opacity = 0;
  caption(t);
}
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
(async () => { await buildSets(scene); await document.fonts.ready; ready = true; renderAt(window.__hfThreeTime || 0); window.__sceneReady && window.__sceneReady(); })();
