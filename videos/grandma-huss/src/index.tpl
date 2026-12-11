<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <title>__TITLE__</title>
    <script src="assets/vendor/gsap.min.js"></script>
    <script type="importmap">
      { "imports": { "three": "./assets/vendor/three/build/three.module.js", "three/addons/": "./assets/vendor/three/addons/" } }
    </script>
    <style>
      @font-face { font-family: "Montserrat"; src: url("assets/fonts/Montserrat.ttf"); font-weight: 100 900; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1080px; height: 1920px; overflow: hidden; background: #000; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; font-family: "Montserrat", sans-serif; 
}
      .clip { position: absolute; inset: 0; overflow: hidden; }
      #gl { display: block; width: 1080px; height: 1920px; }
      /* @synelite1 caption: ONE word at a time, bold white, soft shadow, a bit below centre */
      #cap { position: absolute; left: 60px; width: 960px; top: 1090px; text-align: center; font-weight: 800; font-size: 58px; line-height: 1.15;
        color: #fff; letter-spacing: 0.01em; text-shadow: 0 0 3px rgba(0,0,0,0.85), 0 3px 6px rgba(0,0,0,0.6), 0 0 18px rgba(0,0,0,0.35); }
      /* Roblox chat bubble */
      .bub { position: absolute; left: 0; top: 0; transform-origin: 50% 100%; opacity: 0; }
      .bub .b { background: rgba(255,255,255,0.96); color: #111; font-weight: 800; border-radius: 34px; padding: 22px 36px; text-align: center;
        box-shadow: 0 8px 22px rgba(0,0,0,0.25); white-space: nowrap; }
      .bub .tail { position: absolute; left: 50%; bottom: -22px; margin-left: -20px; width: 0; height: 0; border-left: 20px solid transparent;
        border-right: 20px solid transparent; border-top: 24px solid rgba(255,255,255,0.96); }
      #flash { position: absolute; inset: 0; background: #fff; opacity: 0; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="__DUR__" data-width="1080" data-height="1920">
      <div id="world" class="clip" data-start="0" data-duration="__DUR__" data-track-index="0"><canvas id="gl" width="1080" height="1920"></canvas></div>
      <div id="bubbles" class="clip" data-start="0" data-duration="__DUR__" data-track-index="1"></div>
      <div id="caps" class="clip" data-start="0" data-duration="__DUR__" data-track-index="2"><div id="cap"></div></div>
      <div id="fx" class="clip" data-start="0" data-duration="__DUR__" data-track-index="3"><div id="flash"></div></div>
      <audio id="mix" src="assets/audio/mix.wav" data-start="0" data-duration="__DUR__" data-track-index="10" data-volume="1"></audio>
    </div>
    <script>
      window.EP = (function () {
        const W = __WORDS__;
        // accents removed so cue("deja") matches "déjà" (FR/ES/PT...). cue words: lowercase, no accents, no punctuation.
        const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’]/g, "'").replace(/[^a-z0-9']/gi, "").toLowerCase();
        function cue(word, n) { n = n || 1; let k = 0; for (const w of W) if (norm(w.w) === word && ++k === n) return w.s; throw new Error("cue " + word + " " + n); }
        return { W, cue, DUR: __DUR__ };
      })();
      window.__hf = window.__hf || {};
      window.__hf.buildReady = window.__hf.buildReady || {};
      window.__hf.buildReady["sb-3d"] = new Promise((r) => (window.__sceneReady = r));
      const tl = gsap.timeline({ paused: true });
      tl.set({}, {}, window.EP.DUR);
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = tl;
    </script>
    <script type="module" src="assets/ep.js"></script>
  </body>
</html>
