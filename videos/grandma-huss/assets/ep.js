// TINY HUSS â€” "In this town, every huss makes you one inch shorter" (@synelite1 format)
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
import { buildSets, lightRig, SETS, REF, X } from "./sets.js";
const { W, cue, DUR } = window.EP;
// ---------------- renderer (crisp: exposure 0.95, GTAO) ----------------
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("gl"), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environm
entIntensity = 0.35;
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
// ---------------- cast ----------------
const hero = C.hero(), friend = C.friend(), coach = C.coach(), mom = C.mom(), ref = C.referee(), mayor = C.mayor(), t
eacher = C.teacher(), grandma = C.grandma();
const giants = ["21", "7", "11", "3", "9"].map((n) => C.giant(n));
const TOWNIE = [["#e53935", "#2f4b7a", "short", "#2b1a10"], ["#fdd835", "#3a3a3a", "long", "#e0b04a"], ["#8e24aa", "#2c2c35", "curly", "#111"], ["#00897b", "#4a3f35", "spiky", "#5b3421"], ["#fb8c00", "#2f4b7a", "pigtails", "#8a3a1a"], ["#ec407a", "#33363f", "bun", "#2b1a10"], ["#1e88e5", "#2c2c35", "short", "#9a9aa2"], ["#43a047", "#4a5a8a", "long", "#111"]];
const SKINS = ["#f2c8a0", "#d9a57c", "#8a5a3c", "#f6d5b5", "#b97a50", "#efc39b", "#a86a45", "#f2c8a0"];
const townies = TOWNIE.map(([sh, pa, hr, hc], i) => makeChar({ skin: SKINS[i], hair: hr, hairColor: hc, shirtColor: sh, pants: pa, shoes: ["#fff", "#222", "#d23b3b"][i % 3], lashes: hr === "long" || hr === "pigtails" || hr === "bun", seed: 40 + i }));
const CH = [hero, friend, coach, mom, ref, mayor, teacher, grandma, ...giants, ...townies];
for (const c of CH) scene.add(c.root);
const dog = L.dog(); scene.add(dog);
const BALLS = Array.from({ length: 14 }, () => { const b = L.basketball(); scene.add(b); return b; });
const bell = L.bell(); scene.add(bell);
let ballIdx = 0; const ball = () => { const b = BALLS[ballIdx++]; b.visible = true; return b; };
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
const street = (lt, s = 1) => { // townsfolk all dribbling along the road
  const lanes = [[-14, -2.2], [-9, 1.8], [-4, -1.4], [2, 2.4], [7, -2.6], [12, 1.2], [17, -1.0], [22, 2.0]];
  townies.forEach((p, i) => { const [x, z] = lanes[i]; put(p, "town", x + lt * 2.2, 0.03, z, Math.PI / 2, (i % 3 === 1 ? 0.8 : 1) * s); walk(p, lt + i * 0.3, 0.8); dribble(p, ball(), lt + i * 0.17, 2.4); p.face({ eyes: "happy", mouth: "grin" }); });
};
// 1 â€” aerial town, everybody dribbling
S(0, "town", "day", 50, Cm("town", [8, 21, 13], [5, 0, -3], [11, 19, 12], [8, 0, -3]), (lt) => {
  street(lt); put(hero, "town", 4 + lt * 2.2, 0.03, 0, Math.PI / 2, 0.8); walk(hero, lt, 0.8); dribble(hero, ball(), lt, 2.4); hero.face({ eyes: "open", mouth: "smile" });
});
// 2 â€” every huss: close on the ball hitting the asphalt
S(c("every") - 0.08, "town", "day", 40, (u) => { const p = headC(hero); const q = hero.root.position; return { pos: q.clone().add(V(4.6, 2.4, 5.4)), look: q.clone().add(V(0.5, 1.7, 0.2)) }; }, (lt) => {
  put(hero, "town", 0, 0.03, 0, 0.3, 0.8); dribble(hero, ball(), lt, 2.6); hero.face({ eyes: "squint", mouth: "smirk" 
});
});
// 3 â€” one inch shorter: hero shrinks against the height chart
S(c("one") - 0.1, "town", "day", 42, (u) => { const b = REF.chartPos; return { pos: V(b.x + 1.2, 3.6, b.z + 8.5), look: V(b.x - 0.4, 2.8, b.z) }; }, (lt, d) => {
  const b = REF.chartPos; put(hero, "town", b.x - X.town, 0.31, b.z, 0.15, shrink(lt, 0.8, 0.62, 0.1, d - 0.2)); hero.face({ eyes: "wide", mouth: "o", brows: "up" }); idle(hero, lt);
});
// 4-6 â€” HUSS x3 (quick angles)
for (const [k, n] of [[0, 1], [1, 2], [2, 3]]) S(c("huss", n + 1) - 0.06, "court", "day", 40 + k * 6, F(hero, { d: [3.2, 4.4, 3.6][k], yaw: [0.5, -0.6, 0.15][k], dy: [-0.4, 0.4, 1.4][k], ly: -0.9 }), (lt) => {
  put(hero, "court", 0, 0, 4, [0.3, -0.4, 0][k], 0.8); dribble(hero, ball(), lt + k * 0.2, 3.0, k === 1 ? -1 : 1); hero.face({ eyes: "squint", mouth: "grin" }); hero.hips.position.y = 2 - 0.12;
  return [{ word: true }];
});
// 7 â€” best hooper in town: dunk-ish jump at the outdoor hoop
S(c("you", 2) - 0.05, "court", "day", 46, Cm("court", [7.5, 6, -9], [0, 8, -20.5], [6.5, 6.8, -10.5], [0, 8.6, -20.5]), (lt, d) => {
  const j = Math.sin(Math.min(1, lt / d) * Math.PI); put(hero, "court", 0, j * 4.6, -18.3, Math.PI, 0.8); hero.arms[1].rotation.set(-3.0, 0, 0.1); hero.arms[0].rotation.set(-0.6, 0, -0.4); hero.legs[0].rotation.x = 0.4; hero.legs[1].rotation.x = -0.3; hero.face({ eyes: "happy", mouth: "grin" });
  hero.root.updateMatrixWorld(true); const b = ball(); const h = hero.arms[1].localToWorld(tmp.set(0, -2.3, 0)); b.position.set(h.x, h.y - 0.62, h.z);
});
// 8 â€” ten thousand husses a day: wide court, golden afternoon, fast dribble
S(c("10") - 0.1, "court", "morning", 44, Cm("court", [-12, 7, 18], [0, 2.4, 2], [-9, 6, 14], [0, 2.4, 2]), (lt) => {
  put(hero, "court", 0, 0, 2, -0.5, 0.8); run(hero, lt, 1.2); hero.root.position.x = X.court + Math.sin(lt * 2) * 2.5; dribble(hero, ball(), lt, 4.0); hero.face({ eyes: "squint", mouth: "grin" });
  for (let i = 0; i < 5; i++) { const b = ball(); b.position.set(X.court - 8 + i * 1.6, 0, 8 + (i % 2) * 1.3); }
});
// 9 â€” smaller than my own basketball (low camera)
S(c("now") - 0.08, "court", "day", 42, (u) => { const p = hero.root.position; return { pos: V(p.x + 2.4, 0.9, p.z + 3.4).lerp(V(p.x + 1.9, 0.8, p.z + 2.8), u), look: V(p.x + 0.4, 0.7, p.z) }; }, (lt) => {
  put(hero, "court", 0, 0, 2, 0.4, 0.2); hero.face({ eyes: "sad", mouth: "frown" }); idle(hero, lt);
  const b = ball(); b.position.set(hero.root.position.x + 1.0, 0, hero.root.position.z + 0.2);
});
// 10 â€” mom rings a bell to find me (kitchen)
S(c("my", 2) - 0.06, "kitchen", "day", 52, Cm("kitchen", [-4.6, 5.0, 11.3], [-9.0, 3.9, 6.0], [-5.0, 4.9, 11.0], [-9.0, 3.9, 6.0]), (lt) => {
  put(mom, "kitchen", -9.5, 0, 6.2, 0.45); mom.face({ eyes: "open", mouth: "open", brows: "up", look: [Math.sin(lt * 3), 0] }); mom.neck.rotation.y = Math.sin(lt * 3) * 0.5;
  mom.arms[1].rotation.set(-2.4 + Math.sin(lt * 18) * 0.15, 0, 0.2); mom.root.updateMatrixWorld(true);
  const h = mom.arms[1].localToWorld(tmp.set(0, -2.05, 0.1)); bell.visible = true; bell.position.set(h.x, h.y - 1.45, h.z); bell.rotation.set(0, 0, Math.sin(lt * 18) * 0.25);
  put(hero, "kitchen", -8.3, 0, 7.0, Math.PI - 0.5, 0.2); hero.face({ eyes: "happy", mouth: "laugh" }); hero.arms[1].rotation.set(-2.8 + Math.sin(lt * 10) * 0.3, 0, 0.3);
  return [{ who: hero, text: "I'm down here!", at: 0.35, size: 40 }];
});
// 11 â€” the dog thinks I'm his new toy
S(c("the", 2) - 0.06, "kitchen", "day", 42, (u) => { const p = dog.position; return { pos: V(p.x + 4.2, 3.6, p.z + 6.5).lerp(V(p.x + 3.4, 3.4, p.z + 5.6), u), look: V(p.x, 2.6, p.z + 1.2) }; }, (lt) => {
  dog.visible = true; dog.position.set(X.kitchen - 6, 0, 4.5); dog.rotation.y = 0.5; dog.userData.tail.rotation.z = Math.sin(lt * 18) * 0.6; dog.userData.head.rotation.x = Math.sin(lt * 4) * 0.06;
  dog.updateMatrixWorld(true); const m = dog.userData.head.localToWorld(tmp.set(0, -0.75, 1.15)).clone();
  put(hero, "kitchen", 0, 0, 0, 0.5 + Math.PI / 2, 0.2); hero.root.position.set(m.x, m.y - 0.9, m.z); hero.root.rotation.z = Math.sin(lt * 6) * 0.25; hero.face({ eyes: "wide", mouth: "o", brows: "up" }); hero.arms[0].rotation.set(-2.8, 0, -0.4); hero.arms[1].rotation.set(-2.8, 0, 0.4);
});
// 12 â€” school in my best friend's pocket
S(c("i", 1) - 0.08, "town", "morning", 40, (u) => { const p = headC(friend); return { pos: p.clone().add(V(3.4, -1.2, 5.8)), look: p.clone().add(V(0, -1.8, 0)) }; }, (lt) => {
  put(friend, "town", 6 + lt * 2, 0.31, 6.0, Math.PI / 2 - 0.3); walk(friend, lt, 0.8); friend.face({ eyes: "happy", mouth: "smile" });
  friend.root.updateMatrixWorld(true); const a = friend.pocket.getWorldPosition(new THREE.Vector3());
  put(hero, "town", 0, 0, 0, friend.root.rotation.y, 0.2); const ff = fwd(friend); hero.root.position.set(a.x + ff.x * 0.02, a.y - 0.55, a.z + ff.z * 0.02); hero.face({ eyes: "happy", mouth: "grin" }); hero.arms[1].rotation.set(-2.6, 0, 0.3);
});
// 13 â€” coach begged me to stop (gym, empty practice)
S(c("coach") - 0.08, "gym", "day", 40, Cm("gym", [0.6, 3.6, 13.6], [-2.2, 2.4, 4], [0.2, 3.4, 12.8], [-2.2, 2.4, 4]), (lt) => {
  put(coach, "gym", -2.6, 0, 3.4, 0.25); coach.face({ eyes: "sad", mouth: "wobble", brows: "sad" }); coach.neck.rotation.x = 0.35;
  coach.arms[0].rotation.set(-0.95, 0, 0.45); coach.arms[1].rotation.set(-0.95, 0, -0.45);
  put(hero, "gym", -1.9, 0, 5.6, Math.PI + 0.2, 0.2); tinyDribble(hero, ball(), lt); hero.face({ eyes: "squint", mouth: "grin" });
  return [{ who: coach, text: "Please... stop.", at: 0.3, size: 42 }];
});
// 14 â€” one more huss and we'll need a microscope
S(c("one", 2) - 0.08, "gym", "day", 46, Cm("gym", [-6.8, 6.6, 19.2], [-12.6, 3.4, 13.4], [-7.3, 6.4, 18.5], [-12.6, 3.4, 13.4]), (lt) => {
  put(coach, "gym", -13.9, 0, 13.2, Math.PI / 2); coach.neck.rotation.x = 0.55; coach.face({ eyes: "squint", mouth: "flat", brows: "angry" }); coach.arms[0].rotation.set(-1.1, 0, 0.2); coach.arms[1].rotation.set(-1.1, 0, -0.2);
  put(hero, "gym", -11.0, 1.2, 14.2, 0.6, 0.15); hero.face({ eyes: "happy", mouth: "grin" }); hero.arms[1].rotation.set(-2.8 + Math.sin(lt * 9) * 0.3, 0, 0.2);
});
// 15 â€” but I couldn't stop (tiny dribble, ball bigger than him)
S(c("but") - 0.06, "gym", "day", 40, (u) => { const p = hero.root.position; return { pos: V(p.x - 2.6, 1.0, p.z + 3.6), look: V(p.x + 0.5, 0.9, p.z) }; }, (lt) => {
  put(hero, "gym", 2, 0, 6, 0.6, 0.2); tinyDribble(hero, ball(), lt); hero.face({ eyes: "squint", mouth: "grin" });
});
// 16-17 â€” HUSS HUSS
for (const [k, n] of [[0, 6], [1, 7]]) S(c("huss", n) - 0.06, "gym", "day", 42, (u) => { const p = hero.root.position; const f = fwd(hero), rg = V(f.z, 0, -f.x).multiplyScalar(k ? -3.6 : 3.6); return { pos: p.clone().add(rg).addScaledVector(f, 0.6).add(V(0, k ? 1.8 : 0.9, 0)), look: p.clone().addScaledVector(f, 0.55).add(V(0, 0.8, 0)) }; }, (lt) => {
  put(hero, "gym", 2, 0, 6, 0.6, 0.2); tinyDribble(hero, ball(), lt + 0.3, 2.8); hero.face({ eyes: "squint", mouth: "laugh" });
});
// 18 â€” then came the final (packed gym)
S(c("then") - 0.08, "gym", "night", 52, Cm("gym", [18, 15, 30], [0, 3, -2], [15, 13.5, 26], [0, 3.5, -3]), (lt) => {
  REF.crowdW.userData.setPose(lt + 3, 1); REF.crowdE.userData.setPose(lt, 1); REF.scoreboard.userData.set(58, 60, 4, "0:12");
  giants.forEach((g, i) => { put(g, "gym", -6 + i * 3, 0, -6 - (i % 2) * 2, 0, 1.7); idle(g, lt + i); g.face({ eyes: "squint", mouth: "smirk", brows: "angry" }); });
  put(hero, "gym", 0, 0, 6, Math.PI, 0.2);
});
// 19 â€” the tallest team in the state (giants walk in)
S(c("other") - 0.08, "gym", "night", 46, Cm("gym", [9, 4.2, 15], [0, 5.6, -3], [8, 4.4, 13.5], [0, 5.8, -3]), (lt) => {
  REF.crowdW.userData.setPose(lt, 0.4); REF.crowdE.userData.setPose(lt, 0.4);
  giants.forEach((g, i) => { put(g, "gym", -6 + i * 3, 0, -6 + lt * 1.2 - (i % 2) * 1.5, 0, 1.7); walk(g, lt + i * 0.2, 0.6); g.face({ eyes: "squint", mouth: "smirk", brows: "angry" }); });
});
// 20 â€” their center was eight feet tall (low angle, tiny hero at his foot)
S(c("their") - 0.06, "gym", "night", 50, Cm("gym", [3.4, 0.6, 8.0], [0.4, 4.6, -0.5], [3.0, 0.6, 7.2], [0.4, 5.6, -0.5]), (lt) => {
  REF.crowdW.userData.setPose(lt, 0.3); REF.crowdE.userData.setPose(lt, 0.3);
  put(giants[0], "gym", 0, 0, -0.5, 0, 2.0); idle(giants[0], lt); giants[0].face({ eyes: "squint", mouth: "smirk", brows: "angry" }); giants[0].arms[1].rotation.set(-0.4, 0, 0.3);
  dribble(giants[0], ball(), lt, 1.6);
  put(hero, "gym", 1.1, 0, 2.2, Math.PI + 0.3, 0.2); hero.face({ eyes: "wide", mouth: "o" }); hero.neck.rotation.x = -0.6;
});
// 21 â€” the whole gym laughed at me
S(c("the", 7) - 0.06, "gym", "night", 44, Cm("gym", [8, 8, 10], [-24, 9, 2], [7, 7.6, 8.5], [-24, 9, 0]), (lt) => {
  REF.crowdW.userData.setPose(lt * 1.4, 1); REF.crowdE.userData.setPose(lt, 1);
  return [{ fixed: [540, 760], text: "HAHAHA", at: 0.1, size: 70 }];
});
// 22 â€” "Bro, where is he? I can't even see him."
S(c("bro") - 0.06, "gym", "night", 40, F(giants[0], { d: 4.6, d1: 4.1, yaw: 0.6, dy: -0.8, ly: -0.3, abs: true, k: 2.2 }), (lt) => {
  put(giants[0], "gym", 0, 0, -0.5, 0, 2.0); talk(giants[0], lt, { eyes: "squint", mouth: "smirk", brows: "angry", look: [Math.sin(lt * 4), 0.6] }); giants[0].neck.rotation.set(0.45, Math.sin(lt * 4) * 0.5, 0); giants[0].arms[1].rotation.set(-0.35, 0, 0.35); giants[0].arms[0].rotation.set(-0.35, 0, -0.35);
  return [{ who: giants[0], text: "Bro, where is he?", at: 0.1, size: 44 }];
});
// 23 â€” that's when I got it (tiny hero smirk)
S(c("that's") - 0.06, "gym", "night", 40, F(hero, { d: 3.6, d1: 3.0, yaw: 0.25, dy: 0.3, k: 1.45, min: 0.2 }), (lt) => {
  put(hero, "gym", 1.1, 0, 2.2, Math.PI + 0.3, 0.2); hero.face({ eyes: "squint", mouth: "smirk", brows: "angry" }); hero.neck.rotation.x = -0.2; idle(hero, lt);
});
// 24 â€” nobody can guard what they can't see (giants searching from above)
S(c("nobody") - 0.06, "gym", "night", 48, Cm("gym", [0.6, 15, 3.2], [0.4, 0, 0.2], [0.4, 14, 2.8], [0.4, 0, 0.4]), (lt) => {
  giants.slice(0, 4).forEach((g, i) => { const a = (i / 4) * Math.PI * 2 + 0.4; put(g, "gym", Math.cos(a) * 3.6, 0, Math.sin(a) * 3.6, -a - Math.PI / 2, 1.7); g.neck.rotation.set(0.6, Math.sin(lt * 3 + i) * 0.6, 0); g.face({ eyes: "squint", mouth: "o", brows: "up" }); });
  put(hero, "gym", 0.4 + lt * 0.5, 0, 0.2, Math.PI / 2, 0.2); run(hero, lt); hero.face({ eyes: "squint", mouth: "grin" });
  const b = ball(); b.position.set(hero.root.position.x + 0.9, 0, 0.6); b.userData.ball.rotation.z = -lt * 6;
});
// 25 â€” I ran between his legs
S(c("i", 5) - 0.04, "gym", "night", 46, Cm("gym", [0, 1.0, 7], [0, 1.6, -2], [0, 0.9, 6], [0, 1.6, -2]), (lt, d) => {
  put(giants[0], "gym", 0, 0, 0, Math.PI, 2.0); giants[0].legs[0].rotation.z = -0.28; giants[0].legs[1].rotation.z = 0.28; giants[0].root.position.y = -0.15; giants[0].face({ eyes: "wide", mouth: "o" });
  put(hero, "gym", 0, 0, lerp(4, -4, lt / d), Math.PI, 0.2); run(hero, lt, 2);
  const b = ball(); b.position.set(X.gym + 0.5, 0, hero.root.position.z - 0.8); b.userData.ball.rotation.x = -lt * 8;
});
// 26 â€” under the bench
S(c("under") - 0.06, "gym", "night", 44, Cm("gym", [-11.2, 1.7, 0.2], [-14.2, 1.0, -7.5], [-11.4, 1.6, -0.6], [-14.2, 1.0, -8.5]), (lt, d) => {
  put(hero, "gym", -14.2, 0, lerp(-3.0, -12.0, lt / d), Math.PI, 0.2); run(hero, lt, 2); hero.face({ eyes: "squint", mouth: "grin" });
  const b = ball(); b.position.set(X.gym - 14.9, 0, hero.root.position.z - 0.5); b.userData.ball.rotation.x = -lt * 8;
  giants.slice(1, 4).forEach((g, i) => { put(g, "gym", -7.4, 0, -12 + i * 3.4, -Math.PI / 2, 1.7); g.face({ eyes: "wide", mouth: "o" }); g.neck.rotation.x = 0.5; });
});
// 27 â€” up the referee's back
S(c("up") - 0.06, "gym", "night", 42, (u) => { const p = headC(ref); return { pos: p.clone().add(V(-3.2, -0.6, -5.2)), look: p.clone().add(V(0, -1.4, 0)) }; }, (lt, d) => {
  put(ref, "gym", 6, 0, -4, 0.2); ref.face({ eyes: "wide", mouth: "o", brows: "up" }); ref.arms[0].rotation.set(-0.3, 0, -0.3);
  ref.root.updateMatrixWorld(true); const p = ref.root.localToWorld(tmp.set(0.3, lerp(1.4, 3.6, eout(lt / d)), -0.62)).clone();
  put(hero, "gym", 0, 0, 0, 0.2 + Math.PI, 0.2); hero.root.position.copy(p); hero.arms[0].rotation.set(-3.0 + Math.sin(lt * 12) * 0.4, 0, -0.2); hero.arms[1].rotation.set(-3.0 - Math.sin(lt * 12) * 0.4, 0, 0.2); hero.legs[0].rotation.
x = Math.sin(lt * 12) * 0.5; hero.legs[1].rotation.x = -Math.sin(lt * 12) * 0.5; hero.face({ eyes: "squint", mouth: "grin" });
});
// 28 â€” I climbed the net and dropped the ball right in
S(c("then", 2) - 0.06, "gym", "night", 44, (u) => { const r = REF.gymRim; return { pos: V(X.gym + r.x + 3.0, r.y + 1.3, r.z + 6.0).lerp(V(X.gym + r.x + 2.5, r.y + 1.0, r.z + 5.2), u), look: V(X.gym + r.x, r.y - 0.2, r.z + 0.3) }; }, (lt, d) => {
  const r = REF.gymRim; put(hero, "gym", r.x, r.y + 0.07, r.z + 0.98, Math.PI, 0.2); hero.face({ eyes: "happy", mouth: "grin" });
  const u = seg(lt, d * 0.35, d * 0.55); hero.arms[0].rotation.set(-2.2 + u * 1.2, 0, -0.3); hero.arms[1].rotation.set(-2.2 + u * 1.2, 0, 0.3);
  const b = ball(); b.position.set(X.gym + r.x, r.y + 0.25 - u * u * 3.4, r.z);
  REF.crowdW.userData.setPose(lt, 0.4); REF.crowdE.userData.setPose(lt, 0.4);
});
// 29 â€” we won by one point (scoreboard + crowd)
S(c("we", 1) - 0.06, "gym", "night", 44, Cm("gym", [0, 17, 15], [0, 21.5, 0], [0, 17.4, 13.5], [0, 21.5, 0]), (lt) => {
  REF.scoreboard.userData.set(61, 60, 4, "0:00"); REF.crowdW.userData.setPose(lt, 1); REF.crowdE.userData.setPose(lt, 1);
});
// 30 â€” next morning, the whole town started hussing
S(c("the", 12) - 0.06, "town", "morning", 50, Cm("town", [-1, 10, 1.5], [10, 1.6, -1], [1, 9.4, 1.5], [12, 1.6, -1]), (lt) => { street(lt); });
// 31 â€” the mayor
S(c("mayor") - 0.1, "town", "morning", 40, F(mayor, { d: 4.6, d1: 4.1, yaw: 0.35, dy: -0.2, ly: -1.2 }), (lt) => {
  put(mayor, "town", -4, 0.31, 6.2, 0.2); dribble(mayor, ball(), lt, 2.2); mayor.face({ eyes: "happy", mouth: "grin" }); idle(mayor, lt);
});
// 32 â€” the teacher
S(c("teacher") - 0.08, "court", "morning", 40, F(teacher, { d: 4.4, d1: 4.0, yaw: -0.4, dy: -0.2, ly: -1.2 }), (lt) => {
  put(teacher, "court", -3, 0, 6, -0.2); dribble(teacher, ball(), lt, 2.6); teacher.face({ eyes: "happy", mouth: "laugh" });
});
// 33 â€” even grandma (on her porch)
S(c("even", 2) - 0.06, "town", "morning", 40, F(grandma, { d: 6.4, d1: 5.8, yaw: 0.04, dy: -0.4, ly: -1.9 }), (lt) => {
  const h = REF.houseN6.position; put(grandma, "town", h.x - 2.6, 1.1, h.z + 4.5 + 0.5, 0); dribble(grandma, ball(), lt, 1.8, 1, 1.1); grandma.face({ eyes: "happy", mouth: "grin" });
});
// 34-36 â€” HUSS x3: each of them shrinks
const shrinkers = [mayor, teacher, grandma];
for (const [k, n] of [[0, 11], [1, 12], [2, 13]]) S(c("huss", n) - 0.06, "town", "morning", 44, Cm("town", [3 + k * 6 + 1.5, 4.4, 13.5], [3 + k * 6, 2.0, 2], [3 + k * 6 + 1.2, 3.6, 12.5], [3 + k * 6, 1.2, 2]), (lt, d) => {
  const ch = shrinkers[k]; put(ch, "town", 3 + k * 6, 0.03, 2, 0.1, shrink(lt, 1, 0.3, 0, d)); dribble(ch, ball(), lt, 2.6); ch.face({ eyes: "wide", mouth: "o", brows: "up" });
});
// 37 â€” now everybody in town is tiny (low camera, giant car and houses)
S(c("now", 2) - 0.06, "town", "morning", 50, Cm("town", [3.4, 1.3, 9.6], [0.8, 1.6, -3], [2.9, 1.2, 9.0], [0.8, 1.8, -3]), (lt) => {
  townies.forEach((p, i) => { put(p, "town", -2 + i * 0.9, 0.31, 5.4 + (i % 3) * 0.6, -0.3 + i * 0.2, 0.2); walk(p, lt + i * 0.2, 1.4); p.face({ eyes: "happy", mouth: "grin" }); });
  put(hero, "town", 2.2, 0.31, 6.4, 0.2, 0.2); hero.face({ eyes: "happy", mouth: "grin" }); hero.arms[1].rotation.set(-2.8, 0, 0.3);
});
// 38 â€” we all live in my old dollhouse
S(c("we", 2) - 0.06, "bed", "day", 44, Cm("bed", [3.5, 7.5, 10], [-2, 6, -5.6], [2.4, 7.0, 8.6], [-2, 6, -5.6]), (lt) => {
  const rooms = REF.dollhouse.userData.rooms; const dh = REF.dollhouse.position;
  const ppl = [hero, mayor, teacher, grandma, townies[0], townies[1]];
  ppl.forEach((p, i) => { const r = rooms[i]; put(p, "bed", dh.x + r.x - 0.6 + (i % 2) * 0.8, dh.y + r.y + 0.3, dh.z + r.z - 0.6, 0, 0.4); p.face({ eyes: "happy", mouth: "grin" }); p.arms[1].rotation.set(-2.7 + Math.sin(lt * 8 + i) * 0.3, 0, 0.3); });
});
// 39 â€” the only giant left is the dog
S(c("and", 3) - 0.06, "bed", "day", 46, Cm("bed", [-2, 6.2, -6.9], [-2, 5.5, 6], [-2, 6.4, -6.6], [-2, 5.8, 6]), (lt) => {
  const rooms = REF.dollhouse.userData.rooms; const dh = REF.dollhouse.position;
  [hero, townies[0]].forEach((p, i) => { const r = rooms[2 + i]; put(p, "bed", dh.x + r.x, dh.y + r.y + 0.3, dh.z + r.z - 0.4, Math.PI, 0.4); p.face({ eyes: "wide", mouth: "o", brows: "up" }); });
  dog.visible = true; dog.scale.setScalar(2.2); dog.position.set(X.bed - 2, 0, 5.5 - lt * 0.4); dog.rotation.y = Math.PI; dog.userData.tail.rotation.z = Math.sin(lt * 18) * 0.6; dog.userData.head.rotation.x = 0.25;
});
// 40 â€” HUSS (dog bounces the ball with his nose)
S(c("huss", 14) - 0.06, "bed", "day", 44, (u) => { const p = dog.position; return { pos: V(p.x - 3.2, 4.4, p.z + 8.2), look: V(p.x, 3.0, p.z + 1.2) }; }, (lt) => {
  dog.visible = true; dog.scale.setScalar(1.4); dog.position.set(X.bed + 2, 0, 3); dog.rotation.y = -0.5; dog.userData.tail.rotation.z = Math.sin(lt * 18) * 0.7; const ph = Math.abs(Math.sin(lt * 7)); dog.userData.head.rotation.x = -0.3 * ph;
  dog.updateMatrixWorld(true); const n = dog.userData.head.localToWorld(tmp.set(0, 0, 1.6)).clone(); const b = ball(); b.position.set(n.x, ph * (n.y + 0.4), n.z + 0.4);
});
SH.sort((a, b) => a.t - b.t);
// ---------------- captions: one word at a time; "Huss" at sentence start = "HUSS!" ----------------
const capEl = document.getElementById("cap");
const W2 = []; for (const w of W) { const raw = w.w.trim(); if (/^,\d/.test(raw) && W2.length) { W2[W2.length - 1] = { ...W2[W2.length - 1], w: W2[W2.length - 1].w + raw, e: w.e }; } else W2.push(w); }
const words = W2.map((w) => { const raw = w.w.trim(); let t = raw.replace(/[.!?;:"]/g, "").replace(/,$/, ""); if (/^Huss[.!]?$/.test(raw)) t = "HUSS!"; else if (/^bro,?$/i.test(raw)) t = "bro,"; return { s: w.s, e: w.e, t }; });
function caption(t) { let g = null; for (const x of words) { if (x.s - 0.03 <= t) g = x; else break; } capEl.textCont
ent = g && t < g.e + 0.6 ? g.t : g ? g.t : ""; capEl.style.fontSize = g && g.t === "HUSS!" ? "70px" : "58px"; }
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
  dog.visible = false; dog.scale.setScalar(1); bell.visible = false;
  REF.crowdW.userData.setPose(0, 0); REF.crowdE.userData.setPose(0, 0); const practice = sh.t < c("then") - 0.1; REF.crowdW.visible = REF.crowdE.visible = !practice; REF.scoreboard.userData.set(0, 0, 1, "8:00");
  lightRig(renderer, scene, hemi, key, sh.set, sh.mode); shadowBox(sh.set === "gym" ? 45 : sh.set === "town" || sh.set === "court" ? 40 : 22);
  const res = sh.fn(lt, d) || [];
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
