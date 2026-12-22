/*! © 2026 Ahmed Elsabbagh. All rights reserved. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeCan, sharedAssets, studioEnv, bigFont, TURNS } from './can.js';
import { makeFruit } from './fruit.js';
import { bag } from './bag.js';

// Short helpers: $ / $$ find elements, clamp and mix are maths, ss is a smooth step
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => {
  x = clamp((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};
// calm = the visitor asked for less motion, touch = phone or tablet
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
  touch = matchMedia('(pointer: coarse)').matches;

// Colours, words and can pose of each flavour
export const FLAVOURS = [
  {
    id: 'pomegranate',
    name: 'Pomegranate',
    accent: '#E3122B',
    ui: '#ff3147',
    word: 'TART',
    rot: [0.32, -0.2],
    spin: 1,
    pose: { flare: 0.03, power: 1.5, max: 2.4, tilt: 0.25, fall: 0.34, gap: 1.7 },
  },
  {
    id: 'kiwi',
    name: 'Kiwi',
    accent: '#86CF14',
    ui: '#a4ec35',
    word: 'SOUR',
    rot: [0.2, 0.3],
    spin: 1.35,
    pose: { flare: 0.05, power: 1.2, max: 1.2, tilt: 0.25, fall: 0.04, gap: 1.75 },
  },
  {
    id: 'grape',
    name: 'Black Grape',
    accent: '#6A2BFF',
    ui: '#a184ff',
    word: 'DEEP',
    rot: [0.24, -1.18],
    spin: 0.8,
    pose: { flare: 0.04, power: 1.35, max: 2, tilt: 0.3, fall: 0.2, gap: 1.9 },
  },
];

let R;
try {
  R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
} catch {
  document.documentElement.classList.add('no-gl');
}
if (R) start();

async function start() {
  await Promise.all([
    document.fonts.load('900 100px Archivo'),
    document.fonts.load('600 20px Archivo'),
  ]);
  R.toneMapping = THREE.NeutralToneMapping;
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFShadowMap;
  $('#stage').append(R.domElement);
  const S = new THREE.Scene();
  S.background = new THREE.Color(0);
  S.environment = studioEnv(R);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  cam.position.set(0, 0.35, 15.5);
  cam.lookAt(0, 0, 0);
  S.add(cam);
  const key = new THREE.SpotLight(0xffffff, 0, 40, 0.5, 0.8);
  key.position.set(-6, 7, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  S.add(key);

  const shared = sharedAssets(touch ? 1536 : 2560);
  const cans = [],
    fruits = [];
  let W, HGT, tall, view;
  const addCan = (i) => {
    const f = FLAVOURS[i];
    cans[i] = makeCan({
      accent: f.accent,
      flavour: f.name.toUpperCase(),
      shared,
      segments: touch ? 420 : 640,
    });
    cans[i].group.visible = false;
    S.add(cans[i].group);
    fruits[i] = makeFruit(f.id, f.accent, 11 + i * 7);
    fruits[i].visible = false;
    S.add(fruits[i]);
  };
  FLAVOURS.forEach((_, i) => addCan(i));

  // ---- giant word behind the can, and the coloured haze
  const words = {};
  const wordTex = (w) =>
    (words[w + tall] ??= (() => {
      const c = document.createElement('canvas');
      c.width = tall ? 1024 : 2048;
      c.height = tall ? 1536 : 1024;
      const x = c.getContext('2d');
      x.fillStyle = '#000';
      x.fillRect(0, 0, c.width, c.height);
      const pair = [w.slice(0, 2), w.slice(2)];
      bigFont(x, 1000);
      const m = pair.map((t) => x.measureText(t)),
        asc = x.measureText('H').actualBoundingBoxAscent;
      x.save();
      x.globalCompositeOperation = 'source-over';
      x.fillStyle = '#fff';
      if (tall)
        pair.forEach((t, i) => {
          x.save();
          const k = 980 / m[i].width;
          x.translate(22, 768 + (i ? 700 : -60));
          x.scale(k, 640 / asc);
          x.fillText(t, -m[i].actualBoundingBoxLeft * -1, 0);
          x.restore();
        });
      else {
        const gap = 560,
          tot = m[0].width + m[1].width + gap,
          k = 2000 / tot,
          ky = 480 / asc;
        x.translate(24, 512 + 240);
        x.scale(k, ky);
        x.fillText(pair[0], 0, 0);
        x.fillText(pair[1], m[0].width + gap, 0);
      }
      x.restore();
      x.globalCompositeOperation = 'multiply';
      const g = x.createRadialGradient(
        c.width / 2,
        c.height / 2,
        60,
        c.width / 2,
        c.height / 2,
        c.width * (tall ? 0.9 : 0.54),
      );
      g.addColorStop(0, '#fff');
      g.addColorStop(0.5, '#a4a4a4');
      g.addColorStop(1, '#474747');
      x.fillStyle = g;
      x.fillRect(0, 0, c.width, c.height);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    })());
  const word = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
    }),
  );
  word.position.z = -5;
  S.add(word);
  const haze = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { c: { value: new THREE.Color() } },
      vertexShader:
        'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 u;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}void main(){float d=max(0.,1.-length(u));gl_FragColor=vec4(c*(d*d*d+(h(gl_FragCoord.xy)-.5)*.012*d),1.);}',
    }),
  );
  haze.position.z = -5.2;
  S.add(haze);

  // ---- the ribbon that crosses the whole screen between flavours
  const sweep = (() => {
    const N = 120,
      M = 36,
      K = 12,
      g = new THREE.Group(),
      grid = (m, mat) => {
        const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, N, m), mat);
        o.frustumCulled = false;
        g.add(o);
        return o;
      };
    const print = (tall) => {
        const w = tall ? 700 : 2048,
          h = tall ? 2200 : 1900,
          c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const x = c.getContext('2d');
        x.fillStyle = '#0c0c0d';
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#4b4a4b';
        bigFont(x, 1000);
        const m = x.measureText('KOYL'),
          asc = x.measureText('H').actualBoundingBoxAscent,
          k = (w * (tall ? 0.72 : 0.62)) / m.width,
          rows = tall ? 7 : 4,
          step = h / rows;
        for (let i = 0; i < rows; i++)
          for (let j = -1; j < 2; j++) {
            x.save();
            x.translate(
              w * 0.5 + (j + (i % 2 ? 0.25 : -0.25)) * m.width * k * 1.12 - (m.width * k) / 2,
              step * (i + 0.5) + (asc * k * 1.15) / 2,
            );
            x.scale(k, k * 1.15);
            x.fillText('KOYL', 0, 0);
            x.restore();
          }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      },
      prints = {};
    const skin = new THREE.MeshPhysicalMaterial({
        map: (prints.false = print(false)),
        roughness: 0.44,
        metalness: 0.35,
        envMapIntensity: 1.5,
      }),
      band = grid(M, skin);
    const under = () =>
        new THREE.MeshPhysicalMaterial({
          roughness: 0.5,
          metalness: 0.2,
          envMapIntensity: 0.7,
          emissiveIntensity: 0.16,
          side: THREE.DoubleSide,
        }),
      a = grid(K, under()),
      b = grid(K, under());
    const shine = new THREE.PointLight(0xffffff, 0, 0, 1.6);
    cam.add(shine);
    g.position.z = -6;
    cam.add(g);
    g.set = (t, from, to) => {
      g.visible = t > 0 && t < 1;
      shine.intensity = g.visible ? 9 : 0;
      if (!g.visible) return;
      skin.map = prints[tall] ??= print(tall);
      const vh = 2 * 6 * Math.tan((cam.fov * Math.PI) / 360),
        vw = vh * cam.aspect,
        hw = vh * 1.1,
        y0 = mix(-2.35, 2.35, t) * vh,
        rr = vh * 0.062;
      shine.position.set(mix(-0.55, 0.55, t) * vw, vh * 0.12, vh * 0.62 - 6);
      const at = (u, v) => {
        const bend = Math.sin(u * 3.1 + t * 2.2) * 0.26 * vh + (u - 0.5) * vh * (tall ? 0.22 : 0.5);
        return [
          (u - 0.5) * vw * 1.5,
          y0 + v * hw + bend + v * Math.sin(u * 5 - t * 3) * 0.1 * vh,
          (Math.sin(v * 5.2 + u * 2.4 + t * 4) * 0.34 +
            Math.sin(u * 4 + t * 5) * 0.2 -
            Math.pow(Math.abs(v), 8) * 0.5) *
            vh *
            0.42,
        ];
      };
      const fill = (o, rows, fn) => {
        const p = o.geometry.attributes.position;
        for (let j = 0; j <= rows; j++)
          for (let i = 0; i <= N; i++) p.setXYZ(j * (N + 1) + i, ...fn(i / N, j / rows));
        p.needsUpdate = true;
        o.geometry.computeVertexNormals();
      };
      fill(band, M, (u, s) => at(u, 1 - 2 * s));
      // both edges roll towards the viewer and show the coloured underside
      const roll = (v) => (u, s) => {
        const q = at(u, v),
          w = rr * (1 + 0.45 * Math.sin(u * 4 + t * 6 + v)),
          an = s * 4.4;
        q[1] += v * Math.sin(an) * w;
        q[2] += (1 - Math.cos(an)) * w;
        return q;
      };
      fill(a, K, roll(1));
      fill(b, K, roll(-1));
      for (const [o, c] of [
        [a, from],
        [b, to],
      ]) {
        o.material.color.set(c).multiplyScalar(0.6);
        o.material.emissive.set(c);
      }
    };
    return g;
  })();

  const rt = new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType,
    samples: touch ? 2 : 4,
  });
  const C = new EffectComposer(R, rt);
  C.addPass(new RenderPass(S, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.24, 0.7, 0.8);
  C.addPass(bloom);
  C.addPass(new OutputPass());

  // ---- layout
  const secs = $$('main > section');
  let tops = [];
  let dpr = Math.min(devicePixelRatio, touch ? 1.6 : 1.5);
  function resize() {
    const el = $('#stage');
    W = el.clientWidth;
    HGT = el.clientHeight;
    tall = W / HGT < 0.9;
    cam.aspect = W / HGT;
    cam.updateProjectionMatrix();
    R.setPixelRatio(dpr);
    R.setSize(W, HGT);
    C.setPixelRatio(dpr);
    C.setSize(W, HGT);
    bloom.resolution.set(W / 2, HGT / 2);
    const h = 2 * 20.5 * Math.tan((cam.fov * Math.PI) / 360),
      w = h * cam.aspect;
    view = { w, h, u: 2 * 15.5 * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect };
    if (tall) word.scale.set(w * 0.98, w * 0.98 * 1.5, 1);
    else word.scale.set(w * 0.96, w * 0.48, 1);
    haze.scale.set(Math.max(w, h) * 1.05, h * 1.25, 1);
    // each button sits under its own can
    const css = document.documentElement.style,
      hh = 15.5 * Math.tan((cam.fov * Math.PI) / 360);
    css.setProperty(
      '--sp',
      (tall ? 0.31 * W : ((3.05 / (hh * cam.aspect)) * W) / 2).toFixed(1) + 'px',
    );
    css.setProperty(
      '--py',
      ((HGT / 2) * (1 + (tall ? 0.37 * 2.42 + 0.2 : 0.64 * 2.5 + 0.12) / hh) + 34).toFixed(0) +
        'px',
    );
    tops = secs.map((s) => [s.offsetTop, s.offsetHeight]);
  }
  addEventListener('resize', resize);
  resize();
  // links jump behind a short blackout instead of racing through every scene
  addEventListener('click', (e) => {
    const l = e.target.closest?.('a[href^="#"]');
    if (!l) return;
    e.preventDefault();
    const el = $('#stage');
    el.classList.add('cut');
    setTimeout(
      () => {
        const to = $(l.hash);
        scrollTo({
          top: l.hash === '#top' ? 0 : to.getBoundingClientRect().top + scrollY,
          behavior: 'instant',
        });
        y = scrollY;
        if (l.hash !== '#top') $('#pick [aria-pressed=true]').focus({ preventScroll: true });
        el.classList.remove('cut');
      },
      calm ? 0 : 260,
    );
  });

  // ---- flavour picker
  const SP = 3.05; // distance between the three cans, in world units
  let pick = 0;
  const lit = [0, 0, 0];
  const setPick = (i) => {
    pick = i;
    const f = FLAVOURS[i];
    $$('#pick button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    $$('[data-flavour]').forEach((e) => (e.textContent = f.name));
  };
  $$('#pick button').forEach((b, i) => b.addEventListener('click', () => setPick(i)));
  setPick(0);
  $('#add').addEventListener('click', () => bag.add(FLAVOURS[pick].name));
  const ray = new THREE.Raycaster(),
    hit = (e) => {
      ray.setFromCamera(new THREE.Vector2((e.clientX / W) * 2 - 1, 1 - (e.clientY / HGT) * 2), cam);
      return cans.findIndex((c) => c.group.visible && ray.intersectObject(c.body).length);
    };
  addEventListener('click', (e) => {
    if (scene().i !== 4 || e.target.closest('a,button,dialog')) return;
    const k = hit(e);
    if (k >= 0) setPick(k);
  });
  addEventListener(
    'pointermove',
    (e) => {
      if (!touch)
        $('#stage').parentElement.style.cursor = scene().i === 4 && hit(e) >= 0 ? 'pointer' : '';
    },
    { passive: true },
  );

  // ---- timeline
  let y = scrollY,
    time = 0;
  const col = new THREE.Color(),
    grey = new THREE.Color(0x77777c),
    tmp = new THREE.Color();
  // Which section is on screen (i) and how far through it the page is (t, 0..1)
  const scene = () => {
    let i = 0;
    tops.forEach(([a], k) => {
      if (y >= a - 1) i = k;
    });
    return { i, t: clamp((y - tops[i][0]) / tops[i][1]) };
  };
  // Hide fruit where the text needs the space
  const keepOut = (v) => {
    v.project(cam);
    return (
      (1 - ss(0.56, 0.74, v.y)) *
      (tall ? ss(-0.42, -0.2, v.y) : 1 - (1 - ss(-0.46, -0.22, v.x)) * (1 - ss(-0.6, -0.25, v.y)))
    );
  };
  const ribbonHome = (p) => (tall ? { ...p, max: Math.min(p.max, 1) } : p);
  // Put one can in the scene: position, rotation, how far it is peeled and how much it glows
  function place(
    c,
    {
      x = 0,
      y = 0,
      z = 0,
      s = 1,
      rx = 0.2,
      ry = -1.571,
      rz = 0,
      front = 0,
      pose,
      fly = 0,
      glow = 0,
    },
  ) {
    c.group.visible = true;
    c.group.position.set(x, y, z);
    c.group.scale.setScalar(s);
    c.group.rotation.set(rx, ry, rz, 'ZXY');
    c.peel(front, ribbonHome(pose));
    c.skin.visible = fly < 0.995;
    c.skin.position.set(fly * 1.5, -fly * fly * 11, fly * 2);
    c.skin.rotation.set(0, -fly * 2, 0);
    c.materials.metal.emissiveIntensity = 0.04 + 0.2 * glow;
    c.materials.inner.emissiveIntensity = 0.1 * glow;
  }
  // One flavour's chapter: the can peels, the skin drops away and the fruit flies in
  function chapter(k, t, hero) {
    // hero: 0..1 while the page is still on the opening screen
    const f = FLAVOURS[k],
      half = 4.6,
      done = TURNS;
    const front =
        t < 0.36
          ? mix(0, half, ss(-0.06, 0.36, t) - ss(-0.06, 0.36, 0) * (1 - ss(0, 0.36, t)))
          : mix(half, done, ss(0.36, 0.56, t)),
      fr = hero >= 0 && t <= 0 ? 0 : clamp(front, 0, done);
    const fly = ss(0.53, 0.68, t),
      glow = ss(0.02, 0.3, t),
      settle = ss(0.5, 0.75, t);
    const turn = -1.571 - (fr - half) * Math.PI * 2 + (hero >= 0 ? (1 - hero) * -1.2 : 0),
      rest = -1.571 - 2.5 * Math.PI * 2,
      ry = mix(turn, rest - (t - 0.75) * 1.1, settle);
    const s = (tall ? 0.6 : 1) * (1 + 0.05 * settle) * (k === 2 ? 0.93 : 1),
      bob = calm ? 0 : Math.sin(time * 0.8) * 0.03;
    const [rx, rz] = f.rot,
      lean = hero >= 0 && t <= 0 ? 0.35 + 0.65 * hero : 1;
    place(cans[k], {
      y: (tall ? 0.55 : k === 2 ? 0.15 : -0.4) + bob + (k === 2 ? 0 : settle * 0.25),
      s,
      rx,
      rz: rz * lean * (tall && k === 2 ? 0.8 : 1),
      ry,
      front: fr,
      pose: f.pose,
      fly,
      glow,
    });
    fruits[k].position.y = tall ? 0.5 : 0;
    fruits[k].update(
      ss(0.46, 0.74, t),
      (t - 0.5) * 3 * f.spin,
      calm ? 0 : time,
      tall ? 0.55 : 1.12,
      tall ? 0.72 : 1,
      keepOut,
    );
    const w = t < 0.55 ? 'KOYL' : f.word,
      dip = 1 - ss(0.5, 0.545, t) + ss(0.555, 0.62, t);
    word.material.map = wordTex(w);
    col.set(f.accent);
    word.material.color
      .copy(grey)
      .lerp(tmp.copy(col).multiplyScalar(0.62), glow)
      .multiplyScalar(dip * (hero >= 0 ? 0.55 + 0.45 * hero : 1));
    haze.material.uniforms.c.value.copy(col).multiplyScalar(0.42 * glow);
    haze.position.x = 0;
    key.intensity = mix(60, 250, glow);
    return f;
  }
  // The three cans side by side, then the chosen one alone
  function trio(t) {
    const go = ss(0.72, 1.0, t.pick),
      f = FLAVOURS[pick];
    word.material.map = wordTex('KOYL');
    col.set(f.accent);
    const L = lit[pick];
    FLAVOURS.forEach((g, i) => {
      const o = i - 1,
        me = i === pick ? 1 : 0,
        sp = tall ? view.u * 0.31 : SP,
        s0 = tall ? 0.37 : 0.64;
      const side = i < pick ? -1 : 1;
      const x0 = o * sp,
        x1 = me ? (tall ? 0 : 2.55) : side * view.u * (me ? 0 : 0.95),
        sc = mix(s0 * (1 + 0.1 * lit[i]), me ? (tall ? 0.56 : 1) : s0, go);
      if (!me && go > 0.98) {
        cans[i].group.visible = false;
        return;
      }
      place(cans[i], {
        x: mix(x0, x1, go),
        y: mix(tall ? -0.2 : -0.12, tall ? 0.75 : -0.1, go),
        z: me * 0.4 * (1 - go),
        s: sc,
        rx: mix(0.16, 0.3, go * me),
        rz: mix(0, -0.16, go * me),
        ry:
          -1.571 -
          lit[i] * Math.PI * 4 -
          (me ? go * 0.25 : 0) +
          (calm ? 0 : Math.sin(time * 0.5 + i) * 0.08),
        front: lit[i] * TURNS,
        pose: g.pose,
        fly: ss(0.8, 1, lit[i]),
        glow: lit[i],
      });
    });
    fruits.forEach((fr, i) => {
      fr.position.set(tall ? 0 : 2.55 * go, tall ? 0.7 : 0, 0);
      fr.update(
        i === pick ? go * 0.95 : 0,
        t.pick * 2,
        calm ? 0 : time,
        tall ? 0.52 : 0.62,
        tall ? 0.66 : 0.8,
        keepOut,
      );
    });
    word.material.color
      .copy(grey)
      .lerp(tmp.copy(col).multiplyScalar(0.5), L)
      .multiplyScalar(0.6 * (1 - go));
    haze.position.x = 1.32 * mix((pick - 1) * (tall ? view.u * 0.31 : SP), tall ? 0 : 2.55, go);
    haze.material.uniforms.c.value.copy(col).multiplyScalar(0.34 * L);
    key.intensity = 160;
    return f;
  }
  // Text blocks. data-in holds four points: fade in from, to, fade out from, to.
  const overlays = $$('[data-in]').map((e) => ({
    e,
    sec: secs.indexOf(e.closest('section')),
    a: e.dataset.in.split(',').map(Number),
  }));

  let prev = performance.now(),
    busy = 0,
    n = 0,
    since = 0;
  // Draw one frame for the current scroll position
  function draw(dt) {
    const { i, t } = scene(),
      vh = innerHeight;
    cans.forEach((c) => (c.group.visible = false));
    fruits.forEach((f) => (f.visible = false));
    lit.forEach((v, k) => {
      const to = i >= 4 && k === pick ? 1 : 0;
      lit[k] = clamp(v + Math.sign(to - v) * Math.min(Math.abs(to - v), dt * (calm ? 9 : 1.05)));
      if (i < 3) lit[k] = 0;
    });
    let f;
    if (i === 0) f = chapter(0, 0, t);
    else if (i < 4) f = chapter(i - 1, t, i === 1 ? 1 : -1);
    else
      f = trio({
        pick:
          i === 4
            ? t < 0.62
              ? (t / 0.62) * 0.72
              : 0.72 + ((t - 0.62) / 0.38) * 0.14
            : 0.86 + clamp(t * 2.2) * 0.14,
      });
    // sweeping ribbon, centred on each boundary
    let sw = 0;
    [2, 3, 4].forEach((k) => {
      const w = (y - tops[k][0]) / (vh * 0.75) + 0.5;
      if (w > 0 && w < 1) {
        sw = w;
        sweep.set(
          w,
          FLAVOURS[k - 2].accent,
          k < 4 ? FLAVOURS[k - 1].accent : FLAVOURS[pick].accent,
        );
      }
    });
    if (!sw) sweep.set(0);
    overlays.forEach(({ e, sec, a }) => {
      const u = (y - tops[sec][0]) / tops[sec][1],
        o = Math.min(a[0] < 0 ? 1 : ss(a[0], a[1], u), a[2] > 1 ? 1 : 1 - ss(a[2], a[3], u));
      e.style.opacity = o.toFixed(3);
      e.style.transform = `translate3d(0,${((1 - (a[0] < 0 ? 1 : ss(a[0], a[1], u))) * 34).toFixed(1)}px,0)`;
      e.style.visibility = o < 0.01 ? 'hidden' : '';
    });
    document.documentElement.style.setProperty('--ui', i === 0 ? '#f1eeee' : f.ui);
    C.render(dt);
  }
  // Animation loop
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) {
      prev = now;
      return;
    }
    const ms = now - prev,
      dt = Math.min(0.05, ms / 1000);
    prev = now;
    time += dt;
    y += (scrollY - y) * (calm ? 1 : 1 - Math.exp(-dt * 7));
    if (Math.abs(scrollY - y) < 0.3) y = scrollY;
    // only a machine that stays slow gets a lower resolution; one-off hiccups never cost sharpness
    since += ms;
    if (since > 2500) {
      n++;
      if (ms > 23) busy++;
      if (n === 60) {
        if (busy > 30 && dpr > 1) {
          dpr = Math.max(1, dpr - 0.25);
          resize();
          since = 0;
        }
        n = busy = 0;
      }
    }
    draw(dt);
  }

  // a lost graphics context cannot be rebuilt in place: reload, the browser keeps the scroll position and the bag is stored
  R.domElement.addEventListener('webglcontextrestored', () => location.reload());
  const gl = R.getContext(),
    px = new Uint8Array(4),
    bar = $('#load');
  FLAVOURS.forEach((f) => R.initTexture(wordTex(f.word)));
  R.initTexture(wordTex('KOYL'));
  // Visit every kind of scene once before the page appears, one per frame,
  // so nothing is left to prepare mid-scroll.
  const stops = [
    [0, 0.01],
    [1, 0.06],
    [1, 0.3],
    [1, 0.55],
    [1, 0.7],
    [1, 0.97],
    [2, 0.01],
    [2, 0.3],
    [2, 0.55],
    [2, 0.7],
    [2, 0.97],
    [3, 0.01],
    [3, 0.3],
    [3, 0.55],
    [3, 0.7],
    [3, 0.97],
    [4, 0.2],
    [4, 0.8],
    [5, 0.4],
  ];
  for (let k = 0; k < stops.length; k++) {
    const [i, t] = stops[k];
    y = tops[i][0] + tops[i][1] * t;
    if (i > 3) lit.fill(0.4);
    draw(0);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    bar.style.transform = `scaleX(${(k + 1) / stops.length})`;
    await new Promise(requestAnimationFrame);
  }
  lit.fill(0);
  resize();
  y = scrollY;
  prev = performance.now();
  window.__ready = 1;
  window.__koyl = {
    cam,
    word,
    res: (v) => {
      dpr = v;
      resize();
    },
  }; // handles for taking stills and video
  window.__t = Math.round(performance.now());
  requestAnimationFrame(frame);
  document.documentElement.classList.add('on');
}
