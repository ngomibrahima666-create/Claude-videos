<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <title>prop preview</title>
    <script src="assets/vendor/gsap.min.js"></script>
    <script type="importmap">
      { "imports": { "three": "./assets/vendor/three/build/three.module.js", "three/addons/": "./assets/vendor/three/addons/" } }
    </script>
    <style>
      * { margin: 0; padding: 0; } html, body { width: 1080px; height: 1920px; overflow: hidden; background: #000; }
      #root { position: relative; width: 1080px; height: 1920px; }
      .clip { position: absolute; inset: 0; }
      #lab { position: absolute; left: 0; right: 0; top: 60px; text-align: center; font: 700 54px sans-serif; color: #223; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="__DUR__" data-width="1080" data-height="1920">
      <div id="world" class="clip" data-start="0" data-duration="__DUR__" data-track-index="0"><canvas id="gl" width="1080" height="1920"></canvas></div>
      <div id="ui" class="clip" data-start="0" data-duration="__DUR__" data-track-index="1"><div id="lab"></div></div>
    </div>
    <script>
      window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {};
      window.__hf.buildReady["prev"] = new Promise((r) => (window.__sceneReady = r));
      const tl = gsap.timeline({ paused: true }); tl.set({}, {}, __DUR__);
      window.__timelines = { main: tl };
    </script>
    <script type="module">
      import * as THREE from "three";
      import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
      import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
      import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
      import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
      import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
      import * as P from "./assets/props/__MODULE__";
      const LIST = __LIST__; // [[label, factoryName, argsArray, yaw]]
      const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("gl"), antialias: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95; renderer.outputColorSp
ace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      const scene = new THREE.Scene();
      scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.en
vironmentIntensity = 0.35;
      { const c = document.createElement("canvas"); c.width = 16; c.height = 512; const g = c.getContext("2d"); const 
gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#c9d6e6"); gr.addColorStop(1, "#eef2f7"); g.fillStyle = gr; g.fillRect(0, 0, 16, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.bac
kground = t; }
      const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: "#dfe5ec", roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
      scene.add(new THREE.HemisphereLight("#f4f8ff", "#9a9080", 1.15));
      const key = new THREE.DirectionalLight("#fff3e2", 1.7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.03;
      Object.assign(key.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 120 }); scene.add(key); scene.add(key.target);
      const camera = new THREE.PerspectiveCamera(32, 1080 / 1920, 0.05, 500);
      const composer = new EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(1080, 1920);
      composer.addPass(new RenderPass(scene, camera));
      const gtao = new GTAOPass(scene, camera, 1080, 1920); gtao.blendIntensity = 0.7; gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1, samples: 12 }); composer.addPass(gtao);
      composer.addPass(new OutputPass());
      const objs = LIST.map(([lab, fn, args]) => { const r = P[fn](...(args || [])); const o = r.root || r; if (r.face) r.face({ eyes: "happy", mouth: "grin" }); o.visible = false; scene.add(o); return o; });
      const lab = document.getElementById("lab");
      function renderAt(t) {
        const i = Math.min(LIST.length - 1, Math.floor(t)), u = t - i;
        objs.forEach((o, k) => (o.visible = k === i));
        const o = objs[i]; o.rotation.y = (LIST[i][3] || 0.6) + (u - 0.5) * 0.9; o.position.y = 0;
        let b = new THREE.Box3().setFromObject(o); if (b.min.y < 0) { o.position.y = -b.min.y + 0.3; b = new THREE.Box3().setFromObject(o); }
        if (o.userData.setPose) o.userData.setPose(t * 3, 0.8);
        const s = b.getBoundingSphere(new THREE.Sphere());
        const d = (s.radius / Math.sin((32 * Math.PI) / 360)) * 1.25 / 0.5625 ** 0.5 * 0.62;
        camera.position.set(s.center.x + d * 0.55, s.center.y + d * 0.42, s.center.z + d * 0.72); camera.lookAt(s.center); camera.updateMatrixWorld();
        key.position.set(s.center.x + 14, s.center.y + 30, s.center.z + 18); key.target.position.copy(s.center); key.target.updateMatrixWorld();
        lab.textContent = LIST[i][0];
        composer.render();
      }
      window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
      renderAt(0.5); window.__sceneReady();
    </script>
  </body>
</html>
