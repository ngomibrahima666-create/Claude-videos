// RAINY HUSS — "In this town, every huss makes it rain" (@synelite1 format)
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { V, clamp, lerp, seg, eio, eout } from "./sb.js";
import { makeChar } from "./char.js";
import { resolveLimbs } from "./world.js";
import * as C from "./chars.js";
import * as L from "./props/lib.js";
import * as T from "./props/town.js";
import * as R from "./props/rain.js";
import { buildSets, lightRig, SETS, REF, X } from "./sets.js";
const { W, cue, DUR } = window.EP;
// ---------------- renderer (crisp: exposure 0.95, GTAO) ----------------
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("gl"), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95; renderer.outputColorSpace =THREE.SRGBColorSpace;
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
function shadowBox(r) { Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 260}); key.shadow.camera.updateProjectionMatrix(); }
// ---------------- cast ----------------
const hero = C.hero(), friend = C.friend(), coach = C.coach(), mom = C.mom(), ref = C.referee(), mayor = C.mayor(), teacher = C.teacher(), grandma = C.grandma();
const kings = [["1", "#b97a50"], ["7", "#8a5a3c"], ["12", "#d9a57c"], ["23", "#a86a45"], ["30", "#f2c8a0"]].map(([n, s]) => C.desertKing(n, s));
const TOWNIE = [["#e53935", "#2f4b7a", "short", "#2b1a10"], ["#fdd835", "#3a3a3a", "long", "#e0b04a"], ["#8e24aa", "#2c2c35", "curly", "#111"], ["#00897b", "#4a3f35", "spiky", "#5b3421"], ["#fb8c00", "#2f4b7a", "pigtails", "#8a3a1a"], ["#ec407a", "#33363f", "bun", "#2b1a10"], ["#1e88e5", "#2c2c35", "short", "#9a9aa2"], ["#43a047", "#4a5a8a", "long","#111"]];
const SKINS = ["#f2c8a0", "#d9a57c", "#8a5a3c", "#f6d5b5", "#b97a50", "#efc39b", "#a86a45", "#f2c8a0"];
const townies = TOWNIE.map(([sh, pa, hr, hc], i) => makeChar({ skin: SKINS[i], hair: hr, hairColor: hc, shirtColor: sh, pants: pa, shoes: ["#fff", "#222", "#d23b3b"][i % 3], lashes: hr === "long" || hr === "pigtails" || hr === "bun",seed: 40 + i }));
const CH = [hero, friend, coach, mom, ref, mayor, teacher, grandma, ...kings, ...townies];
for (const c of CH) scene.add(c.root);
const dog = L.dog(); scene.add(dog);
const BALLS = Array.from({ length: 14 }, () => { const b = L.basketball(); scene.add(b); return b; });
// pools of episode props (allocated per frame, hidden by renderAt)
const pool = (n, make) => { const a = Array.from({ length: n }, (_, i) => { const o = make(i); o.visible = false; scene.add(o); return o; }); a.i = 0; return a; };
const UMB = pool(14, (i) => R.umbrella(["#e53935", "#1e88e5", "#fdd835", "#8e24aa", "#43a047", "#fb8c00", "#ec407a"][i % 7], i % 3 ? "#ffffff" : "#1b1b1f"));
const BOATS = pool(7, (i) => R.boat(["#e8473a", "#3b82f6", "#f5c542", "#2fae6a", "#8e24aa", "#fb8c00", "#ec407a"][i]));
const CLOUDS = pool(4, (i) => R.stormCloud(40 + i, 0.08));
const MINIRAIN = pool(4, (i) => R.rain(260, 4.5, 7, 3, 60 + i));
const PUDS = pool(10, (i) => R.puddle(1.4 + (i % 3) * 0.5, i + 3));
const POOLS = [UMB, BOATS, CLOUDS, MINIRAIN, PUDS];
const take = (p) => { const o = p[p.i++]; o.visible = true; o.scale.setScalar(1); o.rotation.set(0, 0, 0); return o; };
const board = R.surfboard(); scene.add(board); const wav = R.wave(); scene.add(wav);
const rainFx = R.rain(3200, 70, 40, 70, 5); scene.add(rainFx);
const leash = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 6), new THREE.MeshStandardMaterial({ color: "#d6332b", roughness: 0.5 })); scene.add(leash);
// arm floaties for the king who can't swim
for (const s of [0, 1]) { const f = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.3, 14, 28), new THREE.MeshStandardMaterial({ color: "#ff7a1a", roughness: 0.35 })); f.rotation.x = Math.PI / 2; f.position.y = -1.0; kings[0].arms[s].add(f); kings[0].extras["fl" + s] = f; f.visible = false; }
let ballIdx = 0; const ball = () => { const b = BALLS[ballIdx++]; b.visible = true; return b; };
const ENV = { rain: 0, water: null };
// ---------------- pose helpers ----------------
const tmp = new THREE.Vector3();
function put(ch, set, x, y, z, ry = 0, s = 1) { ch.root.visible = true; ch.root.position.set(X[set] + x, y, z); ch.root.rotation.y = ry; ch.root.scale.setScalar(s); ch.scale = s; return ch; }
function idle(ch, t, a = 1) { ch.hips.position.y = 2 + Math.sin(t * 2.2) * 0.02 * a; ch.arms[0].rotation.z = -0.05 -Math.sin(t * 2.2) * 0.02 * a; ch.arms[1].rotation.z = 0.05 + Math.sin(t * 2.2) * 0.02 * a; ch.neck.rotation.y += Math.sin(t * 0.9) * 0.05 * a; }
function walk(ch, t, sp = 1) { const p = t * 7 * sp, a = Math.sin(p) * 0.6; ch.legs[0].rotation.x = a; ch.legs[1].rotation.x = -a; ch.arms[0].rotation.x = -a * 0.8; ch.arms[1].rotation.x = a * 0.8; ch.hips.position.y = 2 + Math.abs(Math.cos(p)) * 0.07; }
function run(ch, t, sp = 1.6) { walk(ch, t, sp); ch.legs[0].rotation.x *= 1.4; ch.legs[1].rotation.x *= 1.4; }
function talk(ch, t, base, open = "talk") { ch.face({ ...base, mouth: Math.sin(t * 22) > -0.1 ? open : base.mouth ||"smile" }); }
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
function Cm(set, p0, l0, p1, l1) { const dx = X[set]; return (u) => ({ pos: V(p0[0] + dx, p0[1], p0[2]).lerp(V(p1[0]+ dx, p1[1], p1[2]), u), look: V(l0[0] + dx, l0[1], l0[2]).lerp(V(l1[0] + dx, l1[1], l1[2]), u) }); }
// ---------------- episode helpers ----------------
// umbrella held in one hand, canopy over the head (tilted back towards the holder)
function holdUmb(ch, side = 1, tilt = -0.22, spread = 0.12) {
  const arm = ch.arms[side > 0 ? 1 : 0]; arm.rotation.set(-1.1, 0, side * spread); ch.root.updateMatrixWorld(true);
  const h = arm.localToWorld(tmp.set(0, -2.0, 0.1)).clone(); const u = take(UMB); u.scale.setScalar(ch.scale);
  u.position.set(h.x, h.y - 0.35 * ch.scale, h.z); u.rotation.set(tilt, ch.root.rotation.y, 0, "YXZ"); return u;
}
// a little storm cloud raining over someone
function cloudOver(ch, k = 1, up = 3.4) {
  const c = take(CLOUDS), r = take(MINIRAIN), p = headC(ch); const s = 0.55 * Math.max(ch.scale, 0.6) * k;
  c.scale.setScalar(s); c.position.set(p.x, p.y + up * Math.max(ch.scale, 0.6), p.z); r.position.set(p.x, p.y - 3.4, p.z); r.scale.set(k, 1, k); return c;
}
const sweep = (lt, d) => clamp(lt / Math.max(d, 0.01), 0, 1);
function swim(ch, t, waterY) { ch.root.position.y = waterY - 4.25 * ch.scale; ch.arms[0].rotation.set(-2.7 + Math.sin(t * 9) * 0.5, 0, -0.3); ch.arms[1].rotation.set(-2.7 - Math.sin(t * 9) * 0.5, 0, 0.3); ch.face({ eyes: "wide", mouth: "o", brows: "up" }); }
function dogSwim(t, waterY, x, z, ry = 0, s = 1) {
  dog.visible = true; dog.scale.setScalar(s); dog.position.set(x, waterY - 2.35 * s, z); dog.rotation.y = ry; dog.rotation.x = -0.12;
  dog.userData.legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 10 + i * 1.6) * 0.7)); dog.userData.tail.rotation.z = Math.sin(t * 16) * 0.6; dog.userData.head.rotation.x = -0.15;
}
function inBoat(ch, b, z = -1.5, ry = 0, s = 1) { put(ch, "town", 0, 0, 0, ry, s); sit(ch); b.updateMatrixWorld(true); const p = b.localToWorld(tmp.set(0, b.userData.seatY - (2 - 0.49) * s, z)).clone(); ch.root.position.copy(p); ch.root.rotation.y = b.rotation.y + ry; return ch; }
function sit(ch) { ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2; }
function floatBoat(b, set, x, waterY, z, ry, t, ph = 0) { b.position.set(X[set] + x, waterY - 0.55 + Math.sin(t * 2 + ph) * 0.08, z); b.rotation.set(Math.sin(t * 1.6 + ph) * 0.04, ry, Math.sin(t * 1.3 + ph) * 0.05); return b; }
function rope(a, b2) { leash.visible = true; const m = a.clone().add(b2).multiplyScalar(0.5); leash.position.copy(m); const dv = b2.clone().sub(a); leash.scale.set(1, dv.length(), 1); leash.quaternion.setFromUnitVectors(V(0, 1, 0), dv.normalize()); }
function floatBall(set, x, waterY, z, t, ph = 0) { const b = ball(); b.position.set(X[set] + x, waterY - 0.75 + Math.sin(t * 2.4 + ph) * 0.08, z); b.userData.ball.rotation.y = t * 0.5 + ph; return b; }
const KF = { eyes: "squint", mouth: "smirk", brows: "angry" };
// ---------------- SHOTS ----------------
const SH = []; const S = (t, set, mode, fov, cam, fn) => SH.push({ t, set, mode, fov, cam, fn });
const c = cue;
const street = (lt, s = 1, umb = false) => { // townsfolk walking along the road (dribbling, or under umbrellas)
  const lanes = [[-14, -2.2], [-9, 1.8], [-4, -1.6], [-1, 2.6], [9, -2.6], [13, 1.4], [18, -1.2], [23, 2.2]];
  townies.forEach((p, i) => { const [x, z] = lanes[i]; put(p, "town", x + lt * 2.2, 0.03, z, Math.PI / 2, (i % 3 === 1 ? 0.8 : 1) * s); walk(p, lt + i * 0.3, 0.8);
    if (umb) { holdUmb(p, 1); p.face({ eyes: "sad", mouth: "frown" }); } else { dribble(p, ball(), lt + i * 0.17, 2.4); p.face({ eyes: "happy", mouth: "grin" }); } });
};
// 1 — aerial sunny town, HUSS dribbling down the road
S(0, "town", "day", 50, Cm("town", [8, 21, 13], [5, 0, -3], [11, 19, 12], [8, 0, -3]), (lt) => {
  street(lt); put(hero, "town", 4 + lt * 2.2, 0.03, 0, Math.PI / 2, 0.8); walk(hero, lt, 0.8); dribble(hero, ball(), lt, 2.4); hero.face({ eyes: "open", mouth: "smile" });
});
// 2 — every huss: close on the ball hitting the asphalt (still sunny)
S(c("every") - 0.08, "town", "day", 40, (u) => { const q = hero.root.position; return { pos: q.clone().add(V(5.4, 3.0, 7.4)), look: q.clone().add(V(0.5, 2.4, 0.2)) }; }, (lt) => {
  put(hero, "town", 0, 0.03, 0, 0.3, 0.8); dribble(hero, ball(), lt, 2.6); hero.face({ eyes: "squint", mouth: "smirk" });
});
// 3 — makes it rain: low camera, a storm cloud pops over HUSS and it pours
S(c("makes") - 0.08, "town", "rain", 50, (u) => { const q = hero.root.position; return { pos: q.clone().add(V(4.4, 1.6, 10.5)), look: q.clone().add(V(0, 4.6, 0)) }; }, (lt, d) => {
  put(hero, "town", 0, 0.03, 0, 0.3, 0.8); dribble(hero, ball(), lt, 2.6); hero.face({ eyes: "wide", mouth: "o", brows: "up" }); hero.neck.rotation.x = -0.45;
  const k = eout(sweep(lt, 0.35)); cloudOver(hero, 1.1 * k + 0.01, 3.6); ENV.rain = 0.25 + 0.75 * k;
});
// 4-6 — HUSS x3 in the pouring rain (court)
for (const [k, n] of [[0, 2], [1, 3], [2, 4]]) S(c("huss", n) - 0.06, "court", "rain", 40 + k * 6, F(hero, { d: [4.2, 4.8, 4.2][k], yaw: [0.5, -0.6, 0.15][k], dy: [-0.4, 0.4, 1.4][k], ly: -0.9 }), (lt) => {
  put(hero, "court", 0, 0, 4, [0.3, -0.4, 0][k], 0.8); dribble(hero, ball(), lt + k * 0.2, 3.0, k === 1 ? -1 : 1); hero.face({ eyes: "squint", mouth: "grin" }); hero.hips.position.y = 2 - 0.12;
  ENV.rain = 0.6 + k * 0.2; const p = take(PUDS); p.position.set(X.court + 1.4, 0, 5.2);
});
// 7 — best hooper in town: jump at the outdoor hoop, in the rain
S(c("you") - 0.05, "court", "rain", 46, Cm("court", [7.5, 6, -9], [0, 8, -20.5], [6.5, 6.8, -10.5], [0, 8.6, -20.5]), (lt, d) => {
  const j = Math.sin(Math.min(1, lt / d) * Math.PI); put(hero, "court", 0, j * 4.6, -18.3, Math.PI, 0.8); hero.arms[1].rotation.set(-3.0, 0, 0.1); hero.arms[0].rotation.set(-0.6, 0, -0.4); hero.legs[0].rotation.x = 0.4; hero.legs[1].rotation.x = -0.3; hero.face({ eyes: "happy", mouth: "grin" });
  hero.root.updateMatrixWorld(true); const b = ball(); const h = hero.arms[1].localToWorld(tmp.set(0, -2.3, 0)); b.position.set(h.x, h.y - 0.62, h.z); ENV.rain = 1;
});
// 8 — ten thousand husses a day: wide court, fast dribble, balls and puddles everywhere
S(c("10") - 0.1, "court", "rain", 44, Cm("court", [-12, 7, 18], [0, 2.4, 2], [-9, 6, 14], [0, 2.4, 2]), (lt) => {
  put(hero, "court", 0, 0, 2, -0.5, 0.8); run(hero, lt, 1.2); hero.root.position.x = X.court + Math.sin(lt * 2) * 2.5; dribble(hero, ball(), lt, 4.0); hero.face({ eyes: "squint", mouth: "grin" });
  for (let i = 0; i < 5; i++) { const b = ball(); b.position.set(X.court - 8 + i * 1.6, 0, 8 + (i % 2) * 1.3); }
  for (let i = 0; i < 6; i++) { const p = take(PUDS); p.position.set(X.court - 9 + i * 3.6, 0, 4 + (i % 3) * 3); }
  ENV.rain = 1;
});
// 9 — so it never stops raining: aerial town, umbrellas everywhere, wet road
S(c("so") - 0.06, "town", "rain", 50, Cm("town", [-2, 24, 16], [6, 0, -2], [1, 22, 15], [8, 0, -2]), (lt) => {
  street(lt, 1, true); put(hero, "town", 4 + lt * 2.2, 0.03, 0, Math.PI / 2, 0.8); walk(hero, lt, 0.8); dribble(hero, ball(), lt, 2.4); hero.face({ eyes: "happy", mouth: "grin" }); cloudOver(hero, 1.2);
  ENV.rain = 1; ENV.water = 0.1;
});
// 10 — my mom needs three umbrellas (close)
S(c("my", 1) - 0.06, "town", "rain", 44, Cm("town", [-8.6, 6.2, -6.2], [-8.4, 4.6, 6.2], [-8.6, 6.0, -5.4], [-8.4, 4.6, 6.2]), (lt) => {
  put(mom, "town", -8.4, 0.31, 6.2, Math.PI - 0.2); idle(mom, lt); holdUmb(mom, 1, 0.25, 0.75); holdUmb(mom, -1, 0.25, 0.75); mom.face({ eyes: "squint", mouth: "flat", brows: "angry" });
  mom.root.updateMatrixWorld(true); const hp = new THREE.Vector3(); mom.head.getWorldPosition(hp); const u = take(UMB); u.scale.setScalar(0.6); u.position.set(hp.x, hp.y + 1.2, hp.z);
  ENV.rain = 1; ENV.water = 0.1;
});
// 11 — just to walk the dog (wide, leash)
S(c("walk") - 0.06, "town", "rain", 60, Cm("town", [1.4, 5.4, -6.4], [2.0, 2.6, 5.8], [2.0, 5.2, -6.0], [2.8, 2.6, 5.8]), (lt) => {
  put(mom, "town", -1 + lt * 2.2, 0.31, 6.0, Math.PI / 2); walk(mom, lt, 0.8); holdUmb(mom, 1, 0.25, 0.75); holdUmb(mom, -1, 0.25, 0.75); mom.face({ eyes: "squint", mouth: "frown", brows: "sad" });
  mom.root.updateMatrixWorld(true); const hp = new THREE.Vector3(); mom.head.getWorldPosition(hp); const u = take(UMB); u.scale.setScalar(0.6); u.position.set(hp.x, hp.y + 1.2, hp.z);
  dog.visible = true; dog.scale.setScalar(0.8); dog.position.set(mom.root.position.x + 3.8, 0.31, 5.6); dog.rotation.y = Math.PI / 2; dog.userData.legs.forEach((l, i) => (l.rotation.x = Math.sin(lt * 9 + (i % 2) * Math.PI) * 0.5)); dog.userData.tail.rotation.z = Math.sin(lt * 18) * 0.6;
  dog.updateMatrixWorld(true); const col = dog.localToWorld(tmp.set(0, 2.5, 1.5)).clone(); const h = mom.arms[0].localToWorld(new THREE.Vector3(0, -2.0, 0.1)); rope(h, col);
  ENV.rain = 1; ENV.water = 0.1;
});
// 12 — the dog learned how to swim (flooded street)
S(c("the", 3) - 0.06, "town", "rain", 44, (u) => { const p = dog.position; return { pos: V(p.x + 3.6, 4.8, p.z - 10.5).lerp(V(p.x + 3.2, 4.5, p.z - 9.6), u), look: V(p.x + 1.4, 2.0, p.z - 0.9) }; }, (lt) => {
  dogSwim(lt, 1.6, X.town - 2 + lt * 1.2, 2, Math.PI / 2 + 0.6); ENV.rain = 1; ENV.water = 1.6;
  floatBall("town", 1.5, 1.6, -0.5, lt);
});
// 13 — my teacher comes to school in a boat
S(c("my", 2) - 0.06, "town", "rain", 46, Cm("town", [34.5, 6.0, 11], [28.4, 3.2, -1.4], [34, 5.8, 10], [29.2, 3.2, -1.4]), (lt) => {
  const b = floatBoat(take(BOATS), "town", 27.4 + lt * 1.0, 1.6, -1.2, Math.PI / 2, lt); inBoat(teacher, b, 0.9, 0); teacher.face({ eyes: "squint", mouth: "flat" });
  for (const [k, o] of b.userData.oars.entries()) o.rotation.x = Math.sin(lt * 4) * 0.5;
  teacher.arms[0].rotation.set(-1.3 + Math.sin(lt * 4) * 0.4, 0, -0.5); teacher.arms[1].rotation.set(-1.3 + Math.sin(lt * 4) * 0.4, 0, 0.5);
  ENV.rain = 1; ENV.water = 1.6;
});
// 14 — the mayor put my face on a poster
S(c("the", 4) - 0.06, "town", "rain", 44, Cm("town", [-27.6, 5.0, 6.8], [-31.2, 4.2, -6], [-28.0, 4.8, 6.0], [-31.2, 4.4, -6]), (lt) => {
  put(mayor, "town", -29.4, 0.31, -4.6, -0.75); holdUmb(mayor, 1); mayor.arms[0].rotation.set(-1.7, 0, -0.5); mayor.face({ eyes: "squint", mouth: "frown", brows: "angry" });
  ENV.rain = 1; ENV.water = 0.1;
});
// 15 — "No hussing!" (poster close-up)
S(c("no") - 0.06, "town", "rain", 36, Cm("town", [-32, 4.8, 3.4], [-32, 4.6, -6.2], [-32, 4.7, 2.2], [-32, 4.6, -6.2]), (lt) => { ENV.rain = 0.8; ENV.water = 0.1; });
// 16 — coach said (gym, water at his ankles)
S(c("coach") - 0.08, "gym", "day", 40, F(coach, { d: 6.4, d1: 5.8, yaw: 0.3, dy: 1.2, ly: -1.6 }), (lt) => {
  put(coach, "gym", -2.6, 0, 3.4, 0.25); talk(coach, lt, { eyes: "squint", mouth: "frown", brows: "angry" }); coach.arms[1].rotation.set(-1.7, 0, 0.1); coach.arms[0].rotation.set(-0.2, 0, -0.2);
  ENV.water = 0.35;
});
// 17 — one more huss and the gym becomes a pool
S(c("one", 1) - 0.08, "gym", "day", 50, Cm("gym", [7, 7.5, 16], [-2, 2.2, 3], [6.2, 7.0, 14.5], [-2, 2.4, 3]), (lt, d) => {
  const w = lerp(0.6, 2.6, eio(sweep(lt, d))); ENV.water = w;
  put(coach, "gym", -2, 0, 4, 0.5); coach.root.position.y = Math.min(0, w - 3.2); coach.arms[0].rotation.set(-2.6, 0, -0.3); coach.arms[1].rotation.set(-2.6, 0, 0.3); coach.face({ eyes: "wide", mouth: "o", brows: "up" });
  for (let i = 0; i < 7; i++) floatBall("gym", -10 + i * 3.4, w, -4 + (i % 3) * 4, lt, i);
});
// 18 — but I couldn't stop (rainy court, puddles)
S(c("but") - 0.06, "court", "rain", 42, F(hero, { d: 4.4, d1: 3.8, yaw: -0.5, dy: -0.6, ly: -1.2 }), (lt) => {
  put(hero, "court", 2, 0, 6, 0.6, 0.8); dribble(hero, ball(), lt, 3.2); hero.face({ eyes: "squint", mouth: "grin" }); cloudOver(hero, 1.0);
  for (let i = 0; i < 4; i++) { const p = take(PUDS); p.position.set(X.court + 1 + i * 1.8, 0, 7 + (i % 2) * 1.5); } ENV.rain = 1;
});
// 19-20 — HUSS HUSS
for (const [k, n] of [[0, 6], [1, 7]]) S(c("huss", n) - 0.06, "court", "rain", 42, F(hero, { d: [4.4, 4.8][k], yaw: [0.9, -0.35][k], dy: [1.2, 0.5][k], ly: -1.0 }), (lt) => {
  put(hero, "court", 2, 0, 6, 0.6, 0.8); dribble(hero, ball(), lt + 0.3, 3.6, k ? -1 : 1); hero.face({ eyes: "squint", mouth: "laugh" }); ENV.rain = 1;
});
// 21 — then came the final (sunny court, packed bleachers)
S(c("then", 1) - 0.08, "court", "hot", 50, Cm("court", [-14, 16, 26], [3, 2, 0], [-11, 14.5, 23], [3, 2.4, -1]), (lt) => {
  REF.courtCrowd.userData.setPose(lt, 1); REF.courtScore.userData.set(0, 0, 4, "12:00");
  kings.forEach((g, i) => { put(g, "court", -6 + i * 3, 0, -6 - (i % 2) * 2, 0); idle(g, lt + i); g.face(KF); });
  put(hero, "court", 0, 0, 5, Math.PI, 0.8); idle(hero, lt); put(friend, "court", 3, 0, 6, Math.PI - 0.3); idle(friend, lt + 1);
});
// 22 — under the hot summer sun (low angle, HUSS shades his eyes)
S(c("under") - 0.06, "court", "hot", 55, (u) => { const q = hero.root.position; return { pos: q.clone().add(V(-1.8, 1.0, 6.2 - u * 0.5)), look: q.clone().add(V(3.0, 7.4, -6.4)) }; }, (lt) => {
  put(hero, "court", 0, 0, 5, 0.25, 0.8); hero.arms[1].rotation.set(-2.7, 0, -0.55); hero.face({ eyes: "squint", mouth: "flat", brows: "sad" }); hero.neck.rotation.x = -0.25;
});
// 23 — the other team was the Desert Kings (they walk in)
S(c("other") - 0.08, "court", "hot", 46, Cm("court", [7, 3.6, 8], [0, 4.4, -6], [6, 3.8, 6.5], [0, 4.6, -6]), (lt) => {
  REF.courtCrowd.userData.setPose(lt, 0.5);
  kings.forEach((g, i) => { put(g, "court", -6 + i * 3, 0, -9 + lt * 1.4 - (i % 2) * 1.5, 0); walk(g, lt + i * 0.2, 0.6); g.face(KF); });
});
// 24 — they had never seen a single drop of rain (smug king next to the cactus)
S(c("they") - 0.06, "court", "hot", 40, F(kings[0], { d: 4.6, d1: 4.0, yaw: 0.5, dy: -0.3, ly: -0.9 }), (lt) => {
  put(kings[0], "court", -11.6, 0, -11.6, 1.0); idle(kings[0], lt); kings[0].face({ eyes: "squint", mouth: "smirk" }); kings[0].arms[1].rotation.set(-0.4, 0, 0.5); kings[0].arms[0].rotation.set(-0.4, 0, -0.5);
});
// 25 — the whole town booed me
S(c("the", 10) - 0.06, "court", "hot", 46, Cm("court", [4, 7, 8], [21.5, 6, -2], [5, 6.6, 6], [21.5, 6, -4]), (lt) => {
  REF.courtCrowd.userData.setPose(lt * 0.6, 0.15);
  return [{ fixed: [540, 760], text: "BOOOO!", at: 0.1, size: 70 }];
});
// 26 — "Bro, keep your rain at home."
S(c("bro") - 0.06, "court", "hot", 40, F(kings[0], { d: 4.4, d1: 3.9, yaw: 0.6, dy: -0.4, ly: -0.3 }), (lt) => {
  put(kings[0], "court", 0, 0, -1, 0.4); talk(kings[0], lt, KF); kings[0].arms[1].rotation.set(-1.4, 0, 0.3);
  return [{ who: kings[0], text: "Bro, keep your rain at home.", at: 0.1, size: 40 }];
});
// 27 — that's when I got it (HUSS smirk)
S(c("that's") - 0.06, "court", "hot", 40, F(hero, { d: 5.0, d1: 4.4, yaw: 0.25, dy: 0.3, ly: -0.6 }), (lt) => {
  put(hero, "court", 0, 0, 5, Math.PI + 0.3, 0.8); hero.face({ eyes: "squint", mouth: "smirk", brows: "angry" }); idle(hero, lt);
});
// 28 — the Desert Kings can't swim (floaties)
S(c("the", 11) - 0.06, "court", "hot", 42, F(kings[0], { d: 5.6, d1: 5.0, yaw: -0.3, dy: -0.5, ly: -1.0 }), (lt) => {
  put(kings[0], "court", 0, 0, -1, 0.2); kings[0].extras.fl0.visible = kings[0].extras.fl1.visible = true; kings[0].arms[0].rotation.set(0, 0, -0.5); kings[0].arms[1].rotation.set(0, 0, 0.5);
  kings[0].face({ eyes: "wide", mouth: "wobble", brows: "sad" }); idle(kings[0], lt * 3, 2);
});
// 29 — HUSS! the clouds came (low, sky goes grey)
S(c("huss", 8) - 0.06, "court", "rain", 50, F(hero, { d: 6.0, yaw: 0.4, dy: -1.4, ly: 2.6 }), (lt) => {
  put(hero, "court", 0, 0, 5, Math.PI + 0.3, 0.8); dribble(hero, ball(), lt, 3.2); hero.face({ eyes: "squint", mouth: "grin" }); cloudOver(hero, 1.3 * eout(sweep(lt, 0.4)) + 0.01, 4.4);
});
// 30 — HUSS! the rain came (kings cover their heads)
S(c("huss", 9) - 0.06, "court", "rain", 46, Cm("court", [8, 4.6, 9], [0, 3.6, -3], [7, 4.4, 8], [0, 3.6, -3]), (lt) => {
  kings.forEach((g, i) => { put(g, "court", -6 + i * 3, 0, -3 - (i % 2) * 2, 0.3 - i * 0.15); g.arms[0].rotation.set(-2.9, 0, -0.6); g.arms[1].rotation.set(-2.9, 0, 0.6); g.face({ eyes: "wide", mouth: "o", brows: "up" }); idle(g, lt * 4 + i, 2); });
  for (let i = 0; i < 6; i++) { const p = take(PUDS); p.position.set(X.court - 8 + i * 3.2, 0, -2 + (i % 2) * 2.5); } ENV.rain = 1;
});
// 31 — HUSS! (close dribble, water at the ankles)
S(c("huss", 10) - 0.06, "court", "rain", 42, F(hero, { d: 4.8, yaw: -0.6, dy: 0.4, ly: -0.9 }), (lt) => {
  put(hero, "court", 0, 0, 5, Math.PI - 0.3, 0.8); dribble(hero, ball(), lt, 3.6); hero.face({ eyes: "squint", mouth: "laugh" }); ENV.rain = 1; ENV.water = 0.35;
});
// 32 — the court became a lake (kings flail)
S(c("court") - 0.06, "court", "rain", 48, Cm("court", [12, 12, 18], [0, 3, -2], [10.5, 11, 16], [0, 3, -3]), (lt, d) => {
  const w = lerp(2.4, 4.0, eio(sweep(lt, d))); ENV.water = w; ENV.rain = 1;
  kings.forEach((g, i) => { put(g, "court", -6 + i * 3, 0, -3 - (i % 2) * 2.5, 0.4 - i * 0.2); swim(g, lt + i * 0.4, w); });
  for (let i = 0; i < 3; i++) floatBall("court", -8 + i * 7, w, 6 - i * 3, lt, i);
});
// 33 — then I surfed a wave (wide)
S(c("then", 2) - 0.06, "court", "rain", 50, Cm("court", [20, 12, 8], [0, 11, -2], [19, 12.4, 4], [0, 11.5, -8]), (lt, d) => {
  const w = 4.0; ENV.water = w; ENV.rain = 1; const z = lerp(6, -8, sweep(lt, d));
  wav.visible = true; wav.position.set(X.court, w - 0.6, z); wav.rotation.y = Math.PI;
  board.visible = true; board.position.set(X.court, w + 5.5, z + 0.4); board.rotation.set(0.15, Math.PI / 2, -0.12);
  put(hero, "court", 0, w + 5.78, z + 0.4, Math.PI / 2 + 0.5, 0.8); hero.legs[0].rotation.x = 0.35; hero.legs[1].rotation.x = -0.35; hero.arms[0].rotation.set(0, 0, -1.2); hero.arms[1].rotation.set(-1.4, 0, 0.6); hero.hips.position.y = 1.8; hero.face({ eyes: "happy", mouth: "grin" });
  hero.root.updateMatrixWorld(true); const b = ball(); const h = hero.arms[1].localToWorld(tmp.set(0, -2.3, 0)); b.position.set(h.x, h.y - 0.62, h.z);
  kings.slice(0, 3).forEach((g, i) => { put(g, "court", -5 + i * 4, 0, 2 + i, 0.3); swim(g, lt + i, w); });
});
// 34 — all the way to the hoop: drops the ball through the net
S(c("all") - 0.06, "court", "rain", 44, (u) => { const r = REF.courtRim; return { pos: V(X.court + r.x + 11.5, r.y + 2.4, r.z + 6.5).lerp(V(X.court + r.x + 10.2, r.y + 2.0, r.z + 5.8), u), look: V(X.court + r.x, r.y + 1.0, r.z + 1.2) }; }, (lt, d) => {
  const r = REF.courtRim, w = 4.0; ENV.water = w; ENV.rain = 1; const k = eout(sweep(lt, d * 0.4));
  wav.visible = true; wav.position.set(X.court, w - 0.6 - 0.6 * (1 - k), lerp(-12, -17.6, k)); wav.rotation.y = Math.PI;
  const bz = r.z + lerp(4.2, 1.6, k), by = lerp(w + 3.6, r.y + 0.1, k);
  board.visible = true; board.position.set(X.court + r.x, by, bz); board.rotation.set(0.12, Math.PI / 2, 0);
  put(hero, "court", r.x, by + 0.28, bz, Math.PI, 0.8); hero.face({ eyes: "happy", mouth: "grin" }); hero.legs[0].rotation.x = 0.3; hero.legs[1].rotation.x = -0.3;
  const u2 = seg(lt, d * 0.45, d * 0.4); hero.arms[1].rotation.set(-2.9 + u2 * 0.4, 0, 0.2); hero.arms[0].rotation.set(-2.6, 0, -0.3);
  const b = ball(); b.position.set(X.court + r.x, u2 <= 0 ? by + 4.2 : r.y + 0.6 - u2 * u2 * 2.6, u2 <= 0 ? bz - 0.3 : lerp(bz - 0.6, r.z, Math.min(1, u2 * 3)));
});
// 35 — we won by one point (scoreboard in the rain)
S(c("we") - 0.06, "court", "rain", 44, Cm("court", [2, 12, -1], [0, 15.5, -27], [1.5, 12.6, -3], [0, 15.5, -27]), (lt) => {
  REF.courtScore.userData.set(61, 60, 4, "0:00"); ENV.rain = 1; ENV.water = 4.0;
});
// 36 — the next morning, the whole town started hussing (sunny)
S(c("the", 18) - 0.06, "town", "morning", 50, Cm("town", [-1, 10, 1.5], [10, 1.6, -1], [1, 9.4, 1.5], [12, 1.6, -1]), (lt) => { street(lt); });
// 37 — the mayor
S(c("mayor", 2) - 0.1, "town", "morning", 40, F(mayor, { d: 6.6, d1: 6.0, yaw: 0.35, dy: 0.2, ly: -1.4 }), (lt) => {
  put(mayor, "town", -4, 0.31, 6.2, 0.2); dribble(mayor, ball(), lt, 2.2); mayor.face({ eyes: "happy", mouth: "grin" }); idle(mayor, lt);
});
// 38 — the teacher
S(c("teacher", 2) - 0.08, "court", "morning", 40, F(teacher, { d: 6.4, d1: 5.8, yaw: -0.4, dy: 0.2, ly: -1.4 }), (lt) => {
  put(teacher, "court", -3, 0, 6, -0.2); dribble(teacher, ball(), lt, 2.6); teacher.face({ eyes: "happy", mouth: "laugh" });
});
// 39 — even grandma (on her porch)
S(c("even") - 0.06, "town", "morning", 40, F(grandma, { d: 6.6, d1: 6.0, yaw: 0.25, dy: 1.8, ly: -2.0 }), (lt) => {
  const h = REF.houseN6.position; put(grandma, "town", h.x - 2.6, 1.1, h.z + 4.5 + 0.5, 0); dribble(grandma, ball(), lt, 1.8, 1, 1.1); grandma.face({ eyes: "happy", mouth: "grin" });
});
// 40-42 — HUSS x3: a storm cloud pops over each of them
const hussers = [mayor, teacher, grandma];
for (const [k, n] of [[0, 11], [1, 12], [2, 13]]) S(c("huss", n) - 0.06, "town", k ? "rain" : "morning", 52, Cm("town", [[3, 9, -3][k] + 1.2, 4.0, 11.2], [[3, 9, -3][k], 5.6, 2], [[3, 9, -3][k] + 1.0, 3.8, 10.6], [[3, 9, -3][k], 6.0, 2]), (lt, d) => {
  const ch = hussers[k]; put(ch, "town", [3, 9, -3][k], 0.03, 2, 0.1); dribble(ch, ball(), lt, 2.6); ch.face({ eyes: "wide", mouth: "o", brows: "up" }); ch.neck.rotation.x = -0.3;
  cloudOver(ch, 1.2 * eout(sweep(lt, 0.3)) + 0.01); ENV.rain = k * 0.5;
});
// 43 — now it rains so much (aerial flooded town, boats)
S(c("now") - 0.06, "town", "rain", 50, Cm("town", [0, 30, 12], [3, 0, -3], [2, 29, 11.5], [5, 0, -3]), (lt) => {
  const w = 3.0; ENV.water = w; ENV.rain = 1;
  const B = [[-8, 1.5, 0.2], [0, -2.2, -0.3], [9, 2.0, 0.4], [17, -1.5, 0.1], [-16, -2.4, 0.5]];
  B.forEach(([x, z, r], i) => { const b = floatBoat(take(BOATS), "town", x + lt * 0.6, w, z, Math.PI / 2 + r, lt, i); inBoat(townies[i], b, -1.5, 0); townies[i].face({ eyes: "happy", mouth: "smile" }); });
  dogSwim(lt, w, X.town + 4, 4.5, Math.PI / 2, 0.8);
});
// 44 — everybody lives on a boat (close: mom, mayor, teacher waving)
S(c("everybody") - 0.06, "town", "rain", 66, Cm("town", [1.2, 6.6, 11.4], [0, 3.6, -4], [0.8, 6.4, 10.8], [0, 3.6, -4]), (lt) => {
  const w = 3.0; ENV.water = w; ENV.rain = 1;
  [[mom, -3.1, -3.0, 0.15], [mayor, 0.1, -5.6, -0.1], [teacher, 3.3, -2.6, 0.2]].forEach(([ch, x, z, r], i) => { const b = floatBoat(take(BOATS), "town", x, w, z, r, lt, i * 1.7); inBoat(ch, b, 0.9, 0); ch.arms[1].rotation.set(-2.7 + Math.sin(lt * 8 + i) * 0.3, 0, 0.3); ch.face({ eyes: "happy", mouth: "grin" }); });
});
// 45 — and the only one who's happy is the dog
S(c("and", 2) - 0.06, "town", "rain", 42, (u) => { const p = dog.position; return { pos: V(p.x + 5.2, 5.4, p.z + 8.6).lerp(V(p.x + 4.4, 5.1, p.z + 7.6), u), look: V(p.x - 1.0, 3.6, p.z + 0.6) }; }, (lt) => {
  const w = 3.0; ENV.water = w; ENV.rain = 1; dogSwim(lt, w, X.town + 2 + lt * 0.8, 2, 0.6);
  const b = floatBoat(take(BOATS), "town", -5, w, -4, 0.5, lt, 2); inBoat(hero, b, 0.9, Math.PI, 0.8); hero.face({ eyes: "sad", mouth: "frown", brows: "sad" }); holdUmb(hero, 1);
});
// 46 — HUSS! (the dog dribbles with his nose in the water)
S(c("huss", 14) - 0.06, "town", "rain", 44, (u) => { const p = dog.position; return { pos: V(p.x - 3.6, 5.0, p.z + 8.2), look: V(p.x, 3.6, p.z + 1.2) }; }, (lt) => {
  const w = 3.0; ENV.water = w; ENV.rain = 1; dogSwim(lt, w, X.town + 2, 2, -0.5);
  const ph = Math.abs(Math.sin(lt * 7)); dog.userData.head.rotation.x = -0.3 * ph; dog.updateMatrixWorld(true); const n = dog.userData.head.localToWorld(tmp.set(0, 0, 2.1)).clone();
  const b = ball(); b.position.set(n.x, w - 0.6 + ph * 2.2, n.z);
});
SH.sort((a, b) => a.t - b.t);
// ---------------- captions: one word at a time; "Huss" at sentence start = "HUSS!" ----------------
const capEl = document.getElementById("cap");
const W2 = []; for (const w of W) { const raw = w.w.trim(); if (/^,\d/.test(raw) && W2.length) { W2[W2.length - 1] ={ ...W2[W2.length - 1], w: W2[W2.length - 1].w + raw, e: w.e }; } else W2.push(w); }
const words = W2.map((w) => { const raw = w.w.trim(); let t = raw.replace(/[.!?;:"]/g, "").replace(/,$/, ""); if (/^Huss[.!]?$/.test(raw)) t = "HUSS!"; else if (/^bro,?$/i.test(raw)) t = "bro,"; return { s: w.s, e: w.e, t }; });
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
  dog.visible = false; dog.scale.setScalar(1); dog.rotation.set(0, 0, 0); for (const l of dog.userData.legs) l.rotation.set(0, 0, 0); dog.userData.head.rotation.set(0, 0, 0);
  for (const p of POOLS) { for (const o of p) o.visible = false; p.i = 0; }
  board.visible = wav.visible = leash.visible = false; ENV.rain = 0; ENV.water = null; ENV.rainY = 0;
  for (const k of ["townWater", "courtWater", "gymWater"]) REF[k].visible = false;
  REF.crowdW.userData.setPose(0, 0); REF.crowdE.userData.setPose(0, 0); REF.crowdW.visible = REF.crowdE.visible = false; REF.scoreboard.userData.set(0, 0, 1, "8:00");
  REF.courtCrowd.userData.setPose(t, 0.2); if (sh.t >= c("then") - 0.2) REF.courtScore.userData.set(59, 60, 4, "0:05"); else REF.courtScore.userData.set(0, 0, 1, "8:00");
  lightRig(renderer, scene, hemi, key, sh.set, sh.mode); shadowBox(sh.set === "gym" ? 45 : sh.set === "town" || sh.set === "court" ? 40 : 22);
  const res = sh.fn(lt, d) || [];
  if (ENV.water !== null) { const w = REF[sh.set + "Water"]; w.visible = true; w.position.y = ENV.water; w.userData.set(t); }
  const vis = CH.filter((c2) => c2.root.visible);
  for (const ch of vis) ch.root.updateMatrixWorld(true);
  const solids = SETS[sh.set].userData.solids || [];
  for (const ch of vis) if (ch.scale >= 0.5) resolveLimbs(ch, [...solids, ...vis.filter((o) => o !== ch && o.scale >= 0.5).flatMap((o) => [new THREE.Box3().setFromObject(o.torso), new THREE.Box3().setFromObject(o.head.children[0])])]);
  const u = eio(clamp(lt / d, 0, 1)), cm = sh.cam(u);
  camera.fov = sh.fov; camera.position.copy(cm.pos); camera.position.x += Math.sin(t * 1.3) * 0.015; camera.position.y += Math.sin(t * 1.7 + 1) * 0.012;
  camera.lookAt(cm.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); key.target.updateMatrixWorld();
  rainFx.visible = ENV.rain > 0; if (rainFx.visible) { rainFx.position.set(cm.look.x * 0.5 + camera.position.x * 0.5, ENV.rainY || 0, cm.look.z * 0.5 + camera.position.z * 0.5); rainFx.userData.set(t, ENV.rain, camera.position); }
  for (const m of MINIRAIN) if (m.visible) m.userData.set(t);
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
(async () => { await buildSets(scene); await document.fonts.ready; ready = true; renderAt(window.__hfThreeTime || 0); window.__sceneReady && window.__sceneReady(); window.__sceneReadyDone = true; })();
