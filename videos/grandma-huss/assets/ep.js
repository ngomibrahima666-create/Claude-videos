// GRANDMA HUSS — "In this town, grandma is the best hooper" (@synelite1 format)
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
import * as GM from "./props/gma.js";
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
// ---------------- cast ----------------
const hero = C.hero(), friend = C.friend(), coach = C.coach(), ref = C.referee(), mayor = C.mayor(), teacher = C.teacher(), grandma = C.grandma(), gpro = C.grandmaPro();
const TOWNIE = [["#e53935", "#2f4b7a", "short", "#2b1a10"], ["#fdd835", "#3a3a3a", "long", "#e0b04a"], ["#8e24aa", "#2c2c35", "curly", "#111"], ["#00897b", "#4a3f35", "spiky", "#5b3421"], ["#fb8c00", "#2f4b7a", "pigtails", "#8a3a1a"], ["#ec407a", "#33363f", "bun", "#2b1a10"], ["#1e88e5", "#2c2c35", "short", "#9a9aa2"], ["#43a047", "#4a5a8a", "long", "#111"]];
const SKINS = ["#f2c8a0", "#d9a57c", "#8a5a3c", "#f6d5b5", "#b97a50", "#efc39b", "#a86a45", "#f2c8a0"];
const townies = TOWNIE.map(([sh, pa, hr, hc], i) => makeChar({ skin: SKINS[i], hair: hr, hairColor: hc, shirtColor: sh, pants: pa, shoes: ["#fff", "#222", "#d23b3b"][i % 3], lashes: hr === "long" || hr === "pigtails" || hr === "bun", seed: 40 + i }));
const CH = [hero, friend, coach, ref, mayor, teacher, grandma, gpro, ...townies];
for (const c of CH) scene.add(c.root);
const dog = L.dog(); scene.add(dog);
const BALLS = Array.from({ length: 16 }, () => { const b = L.basketball(); scene.add(b); return b; });
let ballIdx = 0; const ball = () => { const b = BALLS[ballIdx++]; b.visible = true; return b; };
// cane: hangs from the right hand (arms[1]); grip in the hand, tip pointing along the arm
function mkCane(ch) { const cn = GM.cane(); const g = cn.userData.grip; cn.position.set(-g.x, -2.05 - g.y, 0.1); cn.visible = false; ch.arms[1].add(cn); return cn; }
const CANE = { grandma: mkCane(grandma), gpro: mkCane(gpro) };
// gold key held by the mayor (right hand)
const KEY = GM.giantKey(); KEY.visible = false; scene.add(KEY);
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
// cane dribble: the ball bounces under the cane tip (cane = CANE.grandma|gpro, arm swings with the bounce)
function caneDribble(ch, cn, b, t, f = 2.0) {
  const ph = Math.abs(Math.cos(Math.PI * t * f));
  cn.visible = true; ch.arms[1].rotation.set(-0.55 - 0.3 * ph, 0, 0.12);
  ch.root.updateMatrixWorld(true); cn.updateMatrixWorld(true);
  const tip = cn.localToWorld(new THREE.Vector3(0, 0, 0));
  const r = 0.62 * b.scale.x, fy = ch.root.position.y;
  b.position.set(tip.x, fy + Math.max(0, tip.y - 2 * r - fy) * ph, tip.z); b.userData.ball.rotation.x = t * 8;
  return b;
}
// sit in the rocking chair (chair faces its +z, rotated by ry)
function sitIn(ch, chair, rock = 0) {
  const ry = chair.rotation.y, p = chair.getWorldPosition(new THREE.Vector3()).add(V(Math.sin(ry) * 0.15, 0, Math.cos(ry) * 0.15));
  chair.userData.rock.rotation.x = rock;
  ch.root.position.set(p.x, chair.userData.seatY - 1.5, p.z); ch.root.rotation.y = ry; ch.root.visible = true; ch.scale = 1;
  ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2 + 0.05;
  ch.arms[0].rotation.set(-0.5, 0, 0.1); ch.arms[1].rotation.set(-0.5, 0, -0.1);
}
const shootArc = (b, p0, p1, u, h = 4) => { b.position.copy(p0).lerp(p1, u); b.position.y += Math.sin(Math.PI * u) * h; b.userData.ball.rotation.x = u * 12; return b; };
const crowd = (lt, k = 1) => { REF.crowdW.userData.setPose(lt + 3, k); REF.crowdE.userData.setPose(lt, k); };
const street = (lt, s = 1, mode = "dribble") => { // townsfolk all dribbling along the road
  const lanes = [[-14, -2.2], [-9, 1.8], [-4, -1.4], [2, 2.4], [7, -2.6], [12, 1.2], [17, -1.0], [22, 2.0]];
  townies.forEach((p, i) => { const [x, z] = lanes[i]; put(p, "town", x + lt * 2.2, 0.03, z, Math.PI / 2, (i % 3 === 1 ? 0.8 : 1) * s); walk(p, lt + i * 0.3, 0.8); dribble(p, ball(), lt + i * 0.17, 2.4); p.face({ eyes: "happy", mouth: "grin" }); });
};

// ===================== P1 =====================
// 1 — "In this town": aerial town, everybody dribbling, grandma leads the street
S(0, "town", "day", 50, Cm("town", [8, 21, 13], [5, 0, -3], [11, 19, 12], [8, 0, -3]), (lt) => {
  street(lt); put(grandma, "town", 4 + lt * 2.2, 0.03, 0, Math.PI / 2); walk(grandma, lt, 0.8); dribble(grandma, ball(), lt, 2.4); grandma.face({ eyes: "happy", mouth: "grin" });
});
// 2 — "grandma": close on grandma, smirk, dribbling on her driveway
S(c("grandma") - 0.1, "yard", "day", 40, F(grandma, { d: 6.0, d1: 5.4, yaw: 0.35, dy: -0.6, ly: -1.6 }), (lt) => {
  put(grandma, "yard", 10, 0, 0, -0.15); dribble(grandma, ball(), lt, 2.6); grandma.face({ eyes: "squint", mouth: "smirk", brows: "angry" }); idle(grandma, lt);
});
// 3 — "is the best hooper": grandma dunks at the outdoor court
S(c("best") - 0.08, "court", "day", 46, Cm("court", [7.5, 6, -9], [0, 8, -20.5], [6.5, 6.8, -10.5], [0, 8.6, -20.5]), (lt, d) => {
  const j = Math.sin(Math.min(1, lt / d) * Math.PI); put(grandma, "court", 0, j * 4.6, -18.3, Math.PI); grandma.arms[1].rotation.set(-3.0, 0, 0.1); grandma.arms[0].rotation.set(-0.6, 0, -0.4); grandma.legs[0].rotation.x = 0.4; grandma.legs[1].rotation.x = -0.3; grandma.face({ eyes: "happy", mouth: "grin" });
  const h = handOf(grandma); const b = ball(); b.position.set(h.x, h.y - 0.62, h.z);
});
// 4-6 — HUSS x3: HUSS dribbling, quick angles
for (const [k, n] of [[0, 1], [1, 2], [2, 3]]) S(c("huss", n) - 0.06, "court", "day", 40 + k * 6, F(hero, { d: [3.2, 4.4, 3.6][k], yaw: [0.5, -0.6, 0.15][k], dy: [-0.4, 0.4, 1.4][k], ly: -0.9 }), (lt) => {
  put(hero, "court", 0, 0, 4, [0.3, -0.4, 0][k], 0.8); dribble(hero, ball(), lt + k * 0.2, 3.0, k === 1 ? -1 : 1); hero.face({ eyes: "squint", mouth: "grin" }); hero.hips.position.y = 2 - 0.12;
});
// 7 — "You see, I'm the best dribbler in town": HUSS talks to camera, dribbling
S(c("you") - 0.05, "town", "day", 40, F(hero, { d: 5.6, d1: 5.0, yaw: 0.25, dy: -0.4, ly: -1.4 }), (lt) => {
  put(hero, "town", -20, 0.03, 1.5, 0.15, 0.8); dribble(hero, ball(), lt, 2.6); talk(hero, lt, { eyes: "happy", mouth: "smile" }); idle(hero, lt);
});
// 8 — "dribbler in town": fast between-the-legs dribble, wide
S(c("dribbler") - 0.05, "court", "day", 44, Cm("court", [-9, 5.5, 14], [0, 2.4, 3], [-7, 5, 12], [0, 2.4, 3]), (lt) => {
  put(hero, "court", Math.sin(lt * 3) * 1.5, 0, 3, -0.5, 0.8); run(hero, lt, 1.2); dribble(hero, ball(), lt, 4.2, Math.sin(lt * 3) > 0 ? 1 : -1); hero.face({ eyes: "squint", mouth: "grin" });
});
// 9 — "Everybody says I dribble too much": friends roll their eyes around HUSS
S(c("everybody") - 0.06, "court", "day", 50, Cm("court", [0.5, 5.0, 17.5], [0, 3.0, 2.5], [0.2, 4.8, 16.5], [0, 3.0, 2.5]), (lt) => {
  put(hero, "court", 0, 0, 3, 0, 0.8); dribble(hero, ball(), lt, 3.0); hero.face({ eyes: "happy", mouth: "grin" });
  put(friend, "court", -3.4, 0, 2.2, 0.5); friend.face({ eyes: "squint", mouth: "flat", brows: "angry" }); friend.arms[0].rotation.set(-0.9, 0, 0.6); friend.arms[1].rotation.set(-0.9, 0, -0.6);
  put(coach, "court", 3.5, 0, 2.0, -0.5); talk(coach, lt, { eyes: "squint", mouth: "frown", brows: "angry" }, "open"); coach.arms[1].rotation.set(-1.4 + Math.sin(lt * 8) * 0.2, 0, -0.2);
  return [{ who: coach, text: "Just SHOOT!", at: 0.15, size: 42 }];
});
// 10 — "but grandma is different": grandma on her porch, sunglasses-free smirk, slow push-in
S(c("but") - 0.06, "yard", "day", 50, F(grandma, { d: 8.5, d1: 7.8, yaw: -0.45, dy: 0.2, ly: -1.4 }), (lt) => {
  const h = REF.gHouse.position; put(grandma, "yard", h.x - 2.6, 1.1, h.z + 5.0, 0); grandma.face({ eyes: "squint", mouth: "smirk", brows: "up" }); idle(grandma, lt);
  CANE.grandma.visible = true; grandma.arms[1].rotation.set(-0.35, 0, 0.12);
});
// 11 — "She dribbles with her cane"
S(c("she") - 0.06, "yard", "day", 46, Cm("yard", [12, 4.2, 9.5], [2.6, 2.0, 3.6], [11.2, 4.0, 8.8], [2.6, 2.0, 3.6]), (lt) => {
  put(grandma, "yard", 2, 0, 2.5, 0.25); caneDribble(grandma, CANE.grandma, ball(), lt, 2.2); grandma.face({ eyes: "happy", mouth: "grin" });
});
// 12 — "She crosses up the dog": crossover, the dog spins and falls
S(c("she", 2) - 0.06, "yard", "morning", 44, Cm("yard", [8, 4.6, 13], [-1, 2.0, 3], [7.4, 4.4, 12.2], [-1, 2.0, 3]), (lt, d) => {
  const side = lt < 0.45 ? 1 : -1; put(grandma, "yard", lerp(0.8, -2.4, seg(lt, 0.35, 0.4)), 0, 2.6, 0); run(grandma, lt, 0.8); dribble(grandma, ball(), lt, 3.0, side); grandma.face({ eyes: "squint", mouth: "smirk" });
  dog.visible = true; dog.position.set(X.yard - 2.6, 0, 5.0); dog.rotation.set(0, Math.PI * 0.85 + lerp(0, 2.4, eio(seg(lt, 0.35, 0.5))), lerp(0, 1.45, eio(seg(lt, 0.8, 0.35)))); dog.position.y = lerp(0, 0.6, seg(lt, 0.8, 0.35)); dog.userData.head.rotation.x = 0.2; dog.userData.tail.rotation.z = Math.sin(lt * 18) * 0.6;
});
// 13 — "every morning": sunrise wide of the yard, grandma already dribbling, dog dizzy
S(c("every") - 0.06, "yard", "morning", 50, Cm("yard", [-12, 8, 16], [2, 2, -2], [-10.5, 7.4, 14.5], [2, 2, -2]), (lt) => {
  put(grandma, "yard", 3, 0, 1, 0.6); dribble(grandma, ball(), lt, 2.4); grandma.face({ eyes: "happy", mouth: "grin" });
  dog.visible = true; dog.position.set(X.yard - 1.5, 0.6, 3.5); dog.rotation.set(0, 0.6, 1.45); dog.userData.head.rotation.x = 0.2;
});
// 14 — "She dunks over the mailbox": takeoff from the road, over the mailbox, dunk on the driveway hoop
S(c("she", 3) - 0.06, "yard", "morning", 54, Cm("yard", [25, 6.0, -1.5], [7.5, 5.0, -1.5], [24, 6.2, -1.8], [8.2, 5.6, -2.5]), (lt, d) => {
  const u = clamp(lt / 0.62, 0, 1), z = lerp(6.5, -7.2, u), x = lerp(6.6, 9.8, u), y = 5.6 * Math.sin(Math.min(1, u * 1.12) * Math.PI / 2);
  put(grandma, "yard", x, y, z, Math.PI); grandma.legs[0].rotation.x = 0.5; grandma.legs[1].rotation.x = -0.4; grandma.arms[0].rotation.set(-0.8, 0, -0.4); grandma.arms[1].rotation.set(-2.6 - 0.4 * u, 0, 0.1); grandma.face({ eyes: "squint", mouth: "grin", brows: "angry" });
  const r = REF.yardRim, b = ball(), k = seg(lt, 0.62, 0.3);
  if (k <= 0) { const h = handOf(grandma); b.position.set(h.x, h.y - 0.62, h.z); }
  else { b.position.set(X.yard + r.x, r.y - 0.5 - k * k * 9.4, r.z); if (b.position.y < 0) b.position.y = 0; }
});
// 15 — "before breakfast": kitchen, grandma at the table with her cereal, ball on the chair
S(c("before") - 0.06, "kitchen", "morning", 46, Cm("kitchen", [11.5, 5.8, 11.4], [5.2, 3.2, 6.8], [11.1, 5.6, 11.0], [5.2, 3.2, 6.8]), (lt) => {
  put(grandma, "kitchen", 5.8, 0, 7.4, 0.94); grandma.face({ eyes: "happy", mouth: "grin" }); grandma.arms[1].rotation.set(-1.3 + Math.sin(lt * 6) * 0.15, 0, 0); idle(grandma, lt);
  const b = ball(); b.position.set(X.kitchen + 7.6, 0, 6.0);
  return [{ who: grandma, text: "Just a warm-up.", at: 0.15, size: 42 }];
});
// 16 — "Coach tried to guard her once": defensive stance, empty gym
S(c("coach") - 0.08, "gym", "day", 44, Cm("gym", [9, 4.6, 14], [0, 3, 2.6], [8.4, 4.4, 13.2], [0, 3, 2.6]), (lt) => {
  put(coach, "gym", 0, 0, 0.8, Math.PI); coach.face({ eyes: "squint", mouth: "flat", brows: "angry" }); coach.hips.position.y = 1.75; coach.legs[0].rotation.z = -0.25; coach.legs[1].rotation.z = 0.25; coach.arms[0].rotation.set(-0.3, 0, -1.2); coach.arms[1].rotation.set(-0.3, 0, 1.2); coach.root.position.x = X.gym + Math.sin(lt * 5) * 0.4;
  put(gpro, "gym", 0, 0, 4.4, 0); dribble(gpro, ball(), lt, 2.4); gpro.face({ eyes: "squint", mouth: "smirk" });
});
// 17 — "He's still on the floor": coach flat on his back, dizzy, grandma walks away
S(c("he's") - 0.06, "gym", "day", 46, Cm("gym", [7, 9, 6], [-0.5, 0.6, -2.4], [6.4, 8.6, 5.4], [-0.5, 0.6, -2.4]), (lt) => {
  put(coach, "gym", 0, 0.5, 0, 0); coach.root.rotation.x = -Math.PI / 2; coach.face({ eyes: "closed", mouth: "wobble", brows: "sad" }); coach.arms[0].rotation.set(0, 0, -0.7); coach.arms[1].rotation.set(0, 0, 0.7);
  put(gpro, "gym", -2.5 - lt * 1.6, 0, 3.5, -Math.PI / 2); walk(gpro, lt, 0.8); dribble(gpro, ball(), lt, 2.4); gpro.face({ eyes: "happy", mouth: "smile" });
  return [{ fixed: [540, 700], text: "x_x", at: 0.2, size: 56 }];
});
// 18 — "The mayor even gave her the key to the gym"
S(c("the", 6) - 0.04, "gym", "day", 46, Cm("gym", [-1, 5.4, 17], [-1, 4.2, 4], [-1, 5.2, 16], [-1, 4.2, 4]), (lt) => {
  put(mayor, "gym", -3.4, 0, 4, Math.PI / 2 - 0.3); mayor.face({ eyes: "happy", mouth: "grin" }); mayor.arms[1].rotation.set(-1.45, 0, 0);
  put(gpro, "gym", 1.4, 0, 4, -Math.PI / 2 + 0.3); gpro.face({ eyes: "sparkle", mouth: "laugh" }); gpro.arms[0].rotation.set(-1.4, 0, 0);
  const h = handOf(mayor); KEY.visible = true; KEY.position.set(h.x + 1.05, h.y - 0.1, h.z + 0.33); KEY.rotation.set(0, -0.3, 0);
  crowd(lt, 0);
});
// 19 — "key": close on the giant gold key
S(c("key") - 0.06, "gym", "day", 36, (u) => { const k = KEY.position; return { pos: k.clone().add(V(0.4, 1.0, 8.5 - u * 0.8)), look: k.clone() }; }, (lt) => {
  put(mayor, "gym", -3.4, 0, 4, Math.PI / 2 - 0.3); mayor.arms[1].rotation.set(-1.45, 0, 0); mayor.face({ eyes: "happy", mouth: "grin" });
  put(gpro, "gym", 1.4, 0, 4, -Math.PI / 2 + 0.3); gpro.arms[0].rotation.set(-1.4, 0, 0); gpro.face({ eyes: "sparkle", mouth: "laugh" });
  const h = handOf(mayor); KEY.visible = true; KEY.position.set(h.x + 1.05, h.y - 0.1 + Math.sin(lt * 3) * 0.05, h.z + 0.33); KEY.rotation.set(0, -0.3, Math.sin(lt * 2) * 0.05);
});
// 20-21 — HUSS HUSS: HUSS practising alone, determined
for (const [k, n] of [[0, 4], [1, 5]]) S(c("huss", n) - 0.06, "gym", "day", 42, F(hero, { d: [3.4, 4.0][k], yaw: [0.6, -0.5][k], dy: [-0.5, 0.6][k], ly: -0.9 }), (lt) => {
  put(hero, "gym", 4, 0, 8, [0.4, -0.4][k], 0.8); dribble(hero, ball(), lt + k * 0.3, 3.2, k ? -1 : 1); hero.face({ eyes: "squint", mouth: "smirk", brows: "angry" }); hero.hips.position.y = 1.88;
});

// ===================== P2 =====================
// 22 — "Then came the big game": packed gym at night
S(c("then") - 0.08, "gym", "night", 52, Cm("gym", [18, 15, 30], [0, 3, -2], [15, 13.5, 26], [0, 3.5, -3]), (lt) => {
  crowd(lt, 1); REF.scoreboard.userData.set(0, 0, 1, "8:00");
  put(hero, "gym", 0, 0, 3, Math.PI, 0.8); put(gpro, "gym", 0, 0, -1, 0); dribble(gpro, ball(), lt, 2.2); idle(hero, lt);
  put(ref, "gym", 4, 0, 1, -Math.PI / 2);
});
// 23 — "Me against grandma": face-off over HUSS' shoulder
S(c("me") - 0.06, "gym", "night", 40, (u) => { const p = headC(hero); return { pos: p.clone().add(V(3.0, 0.2, 3.8 - u * 0.4)), look: headC(gpro).add(V(0, -1.4, 0)) }; }, (lt) => {
  crowd(lt, 0.4); put(hero, "gym", 0, 0, 2.6, Math.PI, 0.8); hero.face({ eyes: "squint", mouth: "smirk", brows: "angry" }); dribble(hero, ball(), lt, 2.6);
  put(gpro, "gym", 0, 0, -1.6, 0); gpro.face({ eyes: "squint", mouth: "smirk", brows: "angry" }); gpro.hips.position.y = 1.8; gpro.arms[0].rotation.set(-0.4, 0, -0.9); gpro.arms[1].rotation.set(-0.4, 0, 0.9);
});
// 24 — "One on one": side two-shot, low
S(c("one") - 0.06, "gym", "night", 44, Cm("gym", [15, 3.4, 0.5], [0, 2.8, 0.5], [14, 3.2, 0.6], [0, 2.8, 0.5]), (lt) => {
  crowd(lt, 0.6); put(hero, "gym", 0, 0, 2.6, Math.PI, 0.8); hero.face({ eyes: "squint", mouth: "smirk" }); dribble(hero, ball(), lt, 2.6, -1);
  put(gpro, "gym", 0, 0, -1.6, 0); gpro.face({ eyes: "squint", mouth: "grin" }); gpro.hips.position.y = 1.8; gpro.arms[0].rotation.set(-0.4, 0, -0.9); gpro.arms[1].rotation.set(-0.4, 0, 0.9);
});
// 25 — "The whole town came to watch": crowd wide
S(c("the", 10) - 0.06, "gym", "night", 50, Cm("gym", [10, 9, 14], [-22, 6, 0], [8.5, 8.4, 12], [-22, 6, -3]), (lt) => {
  crowd(lt * 1.3, 1);
  put(mayor, "gym", -15.5, 0, -2, Math.PI / 2); mayor.face({ eyes: "happy", mouth: "laugh" }); mayor.arms[1].rotation.set(-2.8 + Math.sin(lt * 9) * 0.3, 0, 0.2);
  put(teacher, "gym", -15.5, 0, 1.5, Math.PI / 2); teacher.face({ eyes: "happy", mouth: "grin" }); teacher.arms[0].rotation.set(-2.8 + Math.sin(lt * 8) * 0.3, 0, -0.2);
});
// 26 — "Bro, she's ninety years old": friend in the front row
S(c("bro") - 0.06, "gym", "night", 40, F(friend, { d: 6.2, d1: 5.6, yaw: 0.5, dy: -0.2, ly: -1.0 }), (lt) => {
  crowd(lt, 0.5); put(friend, "gym", -15.5, 0, 0, Math.PI / 2); talk(friend, lt, { eyes: "wide", mouth: "o", brows: "up" }, "open"); friend.arms[1].rotation.set(-1.3, 0, -0.4);
  return [{ who: friend, text: "Bro, she's 90!", at: 0.1, size: 44 }];
});
// 27 — "Then she scored": grandma's jump shot from deep
S(c("then", 2) - 0.06, "gym", "night", 58, Cm("gym", [5, 5.5, 2], [-0.5, 5.5, -12], [4.6, 6, 1], [-0.5, 7, -14]), (lt, d) => {
  crowd(lt, 0.4); put(gpro, "gym", 0, lerp(0, 1.2, Math.sin(Math.PI * seg(lt, 0, 0.5))), -9, Math.PI); gpro.arms[0].rotation.set(-2.9, 0, -0.1); gpro.arms[1].rotation.set(-2.9, 0, 0.1); gpro.face({ eyes: "squint", mouth: "smirk" });
  const r = REF.gymRim, b = ball(), u = seg(lt, 0.12, 0.55);
  if (u <= 0) { const h = handOf(gpro); b.position.set(h.x, h.y, h.z); } else if (u < 1) shootArc(b, handOf(gpro), V(X.gym + r.x, r.y + 0.2, r.z), u, 4.5); else b.position.set(X.gym + r.x, Math.max(0, r.y - (lt - 0.67) * 9), r.z);
});
// 28 — "ten in a row": scoreboard 0-10
S(c("row") - 0.06, "gym", "night", 40, Cm("gym", [0, 16.5, 22], [0, 21.5, 0], [0, 16.8, 20.5], [0, 21.5, 0]), (lt) => {
  crowd(lt, 1); REF.scoreboard.userData.set(0, Math.min(10, 7 + Math.floor(lt * 6)), 4, "7:55");
});
// 29 — "The whole gym laughed at me": HAHAHA
S(c("the", 11) - 0.06, "gym", "night", 44, Cm("gym", [8, 8, 10], [-24, 9, 2], [7, 7.6, 8.5], [-24, 9, 0]), (lt) => {
  crowd(lt * 1.4, 1);
  return [{ fixed: [540, 760], text: "HAHAHA", at: 0.1, size: 70 }];
});
// 30 — "That's when I saw it": HUSS smirks
S(c("that's") - 0.06, "gym", "night", 40, F(hero, { d: 5.2, d1: 4.6, yaw: 0.25, dy: 0.0, ly: -1.0 }), (lt) => {
  crowd(lt, 0.3); put(hero, "gym", 0, 0, 2.6, Math.PI + 0.3, 0.8); hero.face({ eyes: "squint", mouth: "smirk", brows: "angry" }); idle(hero, lt);
  const b = ball(); const h = handOf(hero); b.position.set(h.x, h.y - 1.2, h.z);
});
// 31 — "Grandma goes to bed at eight": grandma asleep in her bed, clock on 8
S(c("grandma", 4) - 0.06, "bed", "night", 50, Cm("bed", [2.5, 11.5, 6], [9.5, 3.0, -5.5], [3.0, 11, 5.4], [9.5, 3.0, -5.5]), (lt) => {
  const bb = new THREE.Box3().setFromObject(REF.bed), cx = (bb.min.x + bb.max.x) / 2; const top = topAt(REF.bed, cx, (bb.min.z + bb.max.z) / 2) ?? bb.max.y;
  const fz = bb.min.z + 7.0; put(grandma, "bed", 0, 0, 0, 0); grandma.root.rotation.x = -Math.PI / 2; grandma.root.position.set(cx, top + 0.5, fz); grandma.face({ eyes: "closed", mouth: "o" });
  return [{ who: grandma, text: "Zzz...", at: 0.2, size: 46 }];
});
// 32 — "So I didn't shoot": HUSS holds the ball, shakes his head
S(c("so") - 0.06, "gym", "night", 40, F(hero, { d: 5.6, d1: 5.0, yaw: -0.3, dy: -0.2, ly: -1.2 }), (lt) => {
  crowd(lt, 0.3); put(hero, "gym", 0, 0, 2.6, Math.PI - 0.2, 0.8); hero.face({ eyes: "happy", mouth: "smirk" }); hero.neck.rotation.y = Math.sin(lt * 9) * 0.35;
  hero.arms[0].rotation.set(-1.2, 0, 0.35); hero.arms[1].rotation.set(-1.2, 0, -0.35); hero.root.updateMatrixWorld(true);
  const h = handOf(hero), h2 = handOf(hero, -1); const b = ball(); b.position.set((h.x + h2.x) / 2, (h.y + h2.y) / 2 - 0.9, (h.z + h2.z) / 2);
});
// 33 — "I just dribbled": slow dribble, grandma waits, clock 7:58 on the wall
S(c("i", 4) - 0.06, "gym", "night", 48, Cm("gym", [10, 4.4, 0.4], [1, 2.8, 0.3], [9.4, 4.2, 0.4], [1, 2.8, 0.3]), (lt) => {
  crowd(lt, 0.2); put(hero, "gym", 1, 0, 2, Math.PI, 0.8); dribble(hero, ball(), lt, 1.4); hero.face({ eyes: "happy", mouth: "smirk" });
  put(gpro, "gym", 1, 0, -1.5, 0); gpro.face({ eyes: "squint", mouth: "flat" }); gpro.hips.position.y = 1.85; gpro.arms[0].rotation.set(-0.4, 0, -0.9); gpro.arms[1].rotation.set(-0.4, 0, 0.9);
  REF.gymClock.userData.set(7, 58);
});
// 34 — HUSS! "around the bench": HUSS circles the bench, grandma follows slower
S(c("huss", 6) - 0.06, "gym", "night", 50, Cm("gym", [-2, 14, 24], [-14.2, 1.0, 8], [-2.6, 13.5, 23], [-14.2, 1.0, 8]), (lt) => {
  crowd(lt, 0.5); const a = lt * 2.4; put(hero, "gym", -14.2 + Math.cos(a) * 2.6, 0, 8 + Math.sin(a) * 5.2, -a, 0.8); run(hero, lt); dribble(hero, ball(), lt, 3.0); hero.face({ eyes: "squint", mouth: "grin" });
  const a2 = a - 1.1; put(gpro, "gym", -14.2 + Math.cos(a2) * 2.6, 0, 8 + Math.sin(a2) * 5.2, -a2, 1); walk(gpro, lt, 0.6); gpro.face({ eyes: "squint", mouth: "wobble", brows: "sad" });
});
// 35 — HUSS! "behind the referee": HUSS hides behind the ref, grandma yawns
S(c("huss", 7) - 0.06, "gym", "night", 50, Cm("gym", [4.5, 4.6, 13], [4.5, 2.6, 0], [4.5, 4.4, 12], [4.5, 2.6, 0]), (lt) => {
  crowd(lt, 0.4); put(ref, "gym", 4, 0, 0, Math.PI / 2); ref.face({ eyes: "wide", mouth: "o", brows: "up" }); ref.arms[0].rotation.set(-0.3, 0, -0.3);
  put(hero, "gym", 4 - 2.4, 0, 0.6 + Math.sin(lt * 4) * 0.8, Math.PI / 2, 0.8); dribble(hero, ball(), lt, 2.6); hero.face({ eyes: "squint", mouth: "grin" });
  put(gpro, "gym", 7.5, 0, -1, -Math.PI / 2 - 0.4); gpro.face({ eyes: "closed", mouth: "o" }); gpro.arms[1].rotation.set(-2.4, 0, -0.3); gpro.neck.rotation.x = -0.2;
});
// 36 — HUSS! "at eight o'clock": the gym clock hits 8:00
S(c("huss", 8) - 0.06, "gym", "night", 36, (u) => { const k = REF.gymClock.getWorldPosition(new THREE.Vector3()); return { pos: k.clone().add(V(-1.5, -2.5, 15 - u * 2)), look: k.clone() }; }, (lt) => {
  const m = Math.min(60, 58 + lt * 4); REF.gymClock.userData.set(7, m);
});
// 37 — "grandma fell asleep in her chair": rocking chair, Zzz
S(c("grandma", 5) - 0.06, "gym", "night", 42, (u) => { const p = REF.rocker.getWorldPosition(new THREE.Vector3()); return { pos: p.clone().add(V(11.5 - u * 0.8, 6.2, 4.2)), look: p.clone().add(V(0, 3.4, 0)) }; }, (lt) => {
  crowd(lt, 0.2); sitIn(gpro, REF.rocker, Math.sin(lt * 2.2) * 0.08); gpro.face({ eyes: "closed", mouth: "o" }); gpro.neck.rotation.x = 0.35;
  return [{ who: gpro, text: "Zzz...", at: 0.35, size: 46 }];
});
// 38 — "I took one shot": HUSS shoots, swish
S(c("i", 5) - 0.06, "gym", "night", 52, Cm("gym", [3.5, 5.5, 1], [0, 5.5, -18], [3.2, 6, 0], [0, 6.5, -19]), (lt) => {
  crowd(lt, 0.4); put(hero, "gym", 0, lerp(0, 1.0, Math.sin(Math.PI * seg(lt, 0, 0.45))), -12, Math.PI, 0.8); hero.arms[0].rotation.set(-2.9, 0, -0.1); hero.arms[1].rotation.set(-2.9, 0, 0.1); hero.face({ eyes: "squint", mouth: "smirk" });
  const r = REF.gymRim, b = ball(), u = seg(lt, 0.12, 0.5);
  if (u <= 0) { const h = handOf(hero); b.position.set(h.x, h.y, h.z); } else if (u < 1) shootArc(b, handOf(hero), V(X.gym + r.x, r.y + 0.2, r.z), u, 3.5); else b.position.set(X.gym + r.x, Math.max(0, r.y - (lt - 0.62) * 9), r.z);
});
// 39 — "and won the game": crowd erupts, HUSS celebrates, scoreboard 11-10
S(c("and") - 0.06, "gym", "night", 46, Cm("gym", [0, 6, 14], [0, 4, 0], [0, 5.6, 12.5], [0, 4.4, 0]), (lt) => {
  crowd(lt * 1.5, 1); REF.scoreboard.userData.set(11, 10, 4, "8:00");
  put(hero, "gym", 0, Math.abs(Math.sin(lt * 6)) * 0.8, 2, 0, 0.8); hero.arms[0].rotation.set(-2.9, 0, -0.3); hero.arms[1].rotation.set(-2.9, 0, 0.3); hero.face({ eyes: "happy", mouth: "laugh" });
  put(friend, "gym", -3, Math.abs(Math.sin(lt * 6 + 1)) * 0.6, 1, 0.4); friend.arms[0].rotation.set(-2.8, 0, -0.3); friend.arms[1].rotation.set(-2.8, 0, 0.3); friend.face({ eyes: "happy", mouth: "laugh" });
  put(coach, "gym", 3, 0, 0.5, -0.4); coach.arms[1].rotation.set(-2.8 + Math.sin(lt * 9) * 0.3, 0, 0.3); coach.face({ eyes: "happy", mouth: "grin" });
});

// ===================== P3 =====================
// 40 — "The next morning, everybody copied my trick": aerial town, everyone dribbling
S(c("the", 15) - 0.06, "town", "morning", 50, Cm("town", [-2, 16, 9], [10, 1.6, -1], [0, 15, 9], [12, 1.6, -1]), (lt) => { street(lt); });
// 41 — "The mayor dribbled"
S(c("the", 16) - 0.04, "town", "morning", 40, F(mayor, { d: 6.6, d1: 6.0, yaw: 0.35, dy: -0.4, ly: -1.8 }), (lt) => {
  put(mayor, "town", -4, 0.31, 6.2, 0.2); dribble(mayor, ball(), lt, 2.2); mayor.face({ eyes: "happy", mouth: "grin" }); idle(mayor, lt);
});
// 42 — "the teacher dribbled"
S(c("the", 17) - 0.04, "court", "morning", 40, F(teacher, { d: 6.4, d1: 5.8, yaw: -0.4, dy: -0.4, ly: -1.8 }), (lt) => {
  put(teacher, "court", -3, 0, 6, -0.2); dribble(teacher, ball(), lt, 2.6); teacher.face({ eyes: "happy", mouth: "laugh" });
});
// 43 — "Even the dog": the dog bounces the ball with its nose
S(c("even", 2) - 0.06, "yard", "morning", 44, (u) => { const p = dog.position; return { pos: V(p.x - 5, 5, p.z + 12), look: V(p.x, 2.2, p.z + 1.2) }; }, (lt) => {
  dog.visible = true; dog.scale.setScalar(1.4); dog.position.set(X.yard + 2, 0, 2); dog.rotation.set(0, -0.5, 0); dog.userData.tail.rotation.z = Math.sin(lt * 18) * 0.7; const ph = Math.abs(Math.sin(lt * 7)); dog.userData.head.rotation.x = -0.3 * ph;
  dog.updateMatrixWorld(true); const n = dog.userData.head.localToWorld(tmp.set(0, 0, 1.6)).clone(); const b = ball(); b.position.set(n.x, ph * (n.y + 0.4), n.z + 0.4);
});
// 44-46 — HUSS x3: mayor / teacher / dog, quick
const trio = [mayor, teacher, null];
for (const [k, n] of [[0, 9], [1, 10], [2, 11]]) S(c("huss", n) - 0.05, "court", "morning", 42, k < 2 ? F(trio[k], { d: 6.0, yaw: [0.6, -0.6][k], dy: [0.6, -0.5][k], ly: -1.6 }) : (u) => { const p = dog.position; return { pos: V(p.x + 6, 3.5, p.z + 8), look: V(p.x, 1.8, p.z) }; }, (lt) => {
  if (k < 2) { const ch = trio[k]; put(ch, "court", [-3, 3][k], 0, 5, [0.3, -0.3][k]); dribble(ch, ball(), lt, 3.2, k ? -1 : 1); ch.face({ eyes: "squint", mouth: "grin" }); }
  else { dog.visible = true; dog.position.set(X.court, 0, 6); dog.rotation.set(0, 0.6, 0); const ph = Math.abs(Math.sin(lt * 9)); dog.userData.head.rotation.x = -0.3 * ph; dog.userData.tail.rotation.z = Math.sin(lt * 18) * 0.7; dog.updateMatrixWorld(true); const nn = dog.userData.head.localToWorld(tmp.set(0, 0, 1.6)).clone(); const b = ball(); b.position.set(nn.x, ph * (nn.y + 0.4), nn.z + 0.4); }
});
// 47 — "Now nobody in town ever shoots": everyone dribbles under an empty hoop
S(c("now") - 0.06, "court", "day", 50, Cm("court", [12, 10, -2], [0, 4, -16], [11, 9.4, -3], [0, 4.6, -16]), (lt) => {
  townies.forEach((p, i) => { const a = (i / 8) * Math.PI * 2 + lt * 0.6; put(p, "court", Math.cos(a) * 5, 0, -13 + Math.sin(a) * 4, -a, i % 3 === 1 ? 0.8 : 1); walk(p, lt + i * 0.2, 0.7); dribble(p, ball(), lt + i * 0.13, 2.4); p.face({ eyes: "happy", mouth: "grin" }); });
  put(mayor, "court", 0, 0, -13, 0); dribble(mayor, ball(), lt, 2.2); mayor.face({ eyes: "happy", mouth: "grin" });
});
// 48 — "Every game lasts all night": same court under the moon, everyone exhausted, still dribbling
S(c("every", 2) - 0.06, "court", "night", 50, Cm("court", [10, 7, 9], [0, 3, -6], [9, 6.5, 8], [0, 3, -6]), (lt) => {
  townies.forEach((p, i) => { const a = (i / 8) * Math.PI * 2 + lt * 0.2; put(p, "court", Math.cos(a) * 5, 0, -6 + Math.sin(a) * 4, -a + Math.PI / 2, i % 3 === 1 ? 0.8 : 1); dribble(p, ball(), lt + i * 0.13, 1.2); p.face({ eyes: "sad", mouth: "wobble", brows: "sad" }); p.neck.rotation.x = 0.3; });
  put(hero, "court", 0, 0, -6, 0, 0.8); dribble(hero, ball(), lt, 1.2); hero.face({ eyes: "sad", mouth: "flat", brows: "sad" }); hero.neck.rotation.x = 0.3;
});
// 49 — "And grandma?": sunrise, grandma walks onto the empty court, everybody asleep on the floor
S(c("and", 2) - 0.06, "court", "morning", 52, Cm("court", [11, 6.5, 14], [0, 2.2, -2], [10.4, 6.2, 12.2], [0, 2.2, -2]), (lt) => {
  townies.slice(0, 5).forEach((p, i) => { put(p, "court", -6 + i * 3, 0.5, -1 + (i % 2) * 3, 0); p.root.rotation.x = -Math.PI / 2; p.root.rotation.z = (i % 2 ? 0.4 : -0.3); p.face({ eyes: "closed", mouth: "o" }); const b = ball(); b.position.set(X.court - 6 + i * 3 + 1.4, 0, -3 + (i % 2) * 3); });
  put(gpro, "court", 3.5 - lt * 0.8, 0, 5.2, -0.5); walk(gpro, lt, 0.7); dribble(gpro, ball(), lt, 2.2); gpro.face({ eyes: "happy", mouth: "smirk" });
});
// 50 — "She only plays in the morning now": grandma dunks at sunrise, alone
S(c("she", 5) - 0.06, "court", "morning", 46, Cm("court", [7.5, 6, -9], [0, 8, -20.5], [6.5, 6.8, -10.5], [0, 8.6, -20.5]), (lt, d) => {
  const j = Math.sin(Math.min(1, lt / d) * Math.PI); put(gpro, "court", 0, j * 4.6, -18.3, Math.PI); gpro.arms[1].rotation.set(-3.0, 0, 0.1); gpro.arms[0].rotation.set(-0.6, 0, -0.4); gpro.legs[0].rotation.x = 0.4; gpro.legs[1].rotation.x = -0.3; gpro.face({ eyes: "happy", mouth: "grin" });
  const h = handOf(gpro); const b = ball(); b.position.set(h.x, h.y - 0.62, h.z);
});
// 51 — final HUSS!: grandma winks to camera, ball spinning on her finger
S(c("huss", 12) - 0.06, "court", "morning", 40, F(gpro, { d: 5.0, d1: 4.5, yaw: 0.2, dy: -0.2, ly: -0.6 }), (lt) => {
  put(gpro, "court", 0, 0, 2, 0); gpro.face({ eyes: "squint", mouth: "grin", brows: "up" }); gpro.arms[1].rotation.set(-2.9, 0, 0.1);
  const h = handOf(gpro); const b = ball(); b.position.set(h.x, h.y + 0.3, h.z); b.userData.ball.rotation.y = lt * 20;
});
SH.sort((a, b) => a.t - b.t);
// ---------------- captions: one word at a time; "Huss" at sentence start = "HUSS!" ----------------
const capEl = document.getElementById("cap");
const W2 = []; for (const w of W) { const raw = w.w.trim(); if (/^,\d/.test(raw) && W2.length) { W2[W2.length - 1] = { ...W2[W2.length - 1], w: W2[W2.length - 1].w + raw, e: w.e }; } else W2.push(w); }
const words = W2.map((w) => { const raw = w.w.trim(); let t = raw.replace(/[.!?;:"]/g, "").replace(/,$/, ""); if (/^huss[.!,]?$/i.test(raw)) t = "HUSS!"; else if (/^bro,?$/i.test(raw)) t = "bro,"; return { s: w.s, e: w.e, t }; });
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
  dog.visible = false; dog.scale.setScalar(1); dog.rotation.set(0, 0, 0); dog.position.y = 0; KEY.visible = false; for (const k in CANE) CANE[k].visible = false;
  REF.blanket.visible = false; REF.blanket.scale.set(1, 1, 1); REF.rocker.userData.rock.rotation.x = 0; REF.gymClock.userData.set(7, 30); REF.bedClock.userData.set(8, 0);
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
