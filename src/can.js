/*! © 2026 Ahmed Elsabbagh. All rights reserved. */
// KOYL can: metal body + a black skin cut as one helical strip that unwinds.
import * as THREE from 'three';

export const DIM = { R: 1, yt: 2.02, yb: -2.02, pitch: 0.66 };
const H = DIM.yt - DIM.yb,
  TAU = Math.PI * 2,
  SKIN = 1.024,
  THICK = 0.018;
// Number of turns the strip makes around the can
export const TURNS = H / DIM.pitch + 1;
// Smooth step: 0 before a, 1 after b, eased in between
const smooth = (a, b, x) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

// Small helpers: a canvas with its context, and a texture made from a canvas
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}
function tex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 16;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function bigFont(ctx, px, stretch = 'ultra-expanded', weight = 900) {
  ctx.fontStretch = stretch;
  ctx.font = `${weight} ${px}px Archivo`;
}

// Artwork shared by skin and can, so letters continue across the cut.
function artwork(ctx, W, HH, ink, small, flavour, sub) {
  for (const cx of [W * 0.25, W * 0.75]) {
    ctx.save();
    ctx.translate(cx, HH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    bigFont(ctx, 1000);
    const m = ctx.measureText('KOYL'),
      k = (HH * 0.86) / m.width;
    ctx.scale(k, k * 1.28);
    ctx.fillText('KOYL', 0, m.actualBoundingBoxAscent / 2);
    ctx.restore();
  }
  if (!flavour) return;
  for (const cx of [0, W * 0.5, W]) {
    ctx.save();
    ctx.translate(cx, HH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = small;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    bigFont(ctx, HH * 0.036, 'expanded', 800);
    ctx.fillText(flavour, 0, -HH * 0.026);
    bigFont(ctx, HH * 0.021, 'normal', 600);
    ctx.fillText(sub, 0, HH * 0.022);
    ctx.restore();
  }
}

function dropsNormal() {
  // Condensation as a height map turned into a normal map.
  const S = 1024,
    h = new Float32Array(S * S);
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) {
    const rad = 2 + Math.pow(r(), 5) * 15,
      cx = r() * S,
      cy = r() * S,
      ry = rad * (1 + r() * 0.35);
    for (let y = -Math.ceil(ry); y <= ry; y++)
      for (let x = -Math.ceil(rad); x <= rad; x++) {
        const q = (x * x) / (rad * rad) + (y * y) / (ry * ry);
        if (q >= 1) continue;
        const k = (((cy + y + S) % S) | 0) * S + (((cx + x + S) % S) | 0);
        h[k] = Math.max(h[k], Math.sqrt(1 - q) * rad * 0.55);
      }
  }
  const [c, ctx] = canvas(S, S),
    im = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = h[y * S + ((x + 1) % S)] - h[y * S + ((x + S - 1) % S)],
        dy = h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x];
      const l = Math.hypot(dx, dy, 2),
        i = (y * S + x) * 4;
      im.data[i] = 127 - (dx / l) * 127;
      im.data[i + 1] = 127 + (dy / l) * 127;
      im.data[i + 2] = 127 + (2 / l) * 127;
      im.data[i + 3] = 255;
    }
  ctx.putImageData(im, 0, 0);
  const t = tex(c, false);
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  return t;
}

// Spin a profile of points around the can's axis: neck, lid and foot
function lathe(pts, mat) {
  const m = new THREE.Mesh(
    new THREE.LatheGeometry(
      pts.map((p) => new THREE.Vector2(...p)),
      160,
    ),
    mat,
  );
  m.castShadow = m.receiveShadow = true;
  return m;
}

// Draw a full label that wraps once around the can
const label = (W, bg, ink, small, name, sub, srgb) => {
  const h = Math.round((W * H) / TAU),
    [c, x] = canvas(W, h);
  x.fillStyle = bg;
  x.fillRect(0, 0, W, h);
  artwork(x, W, h, ink, small, name, sub);
  return tex(c, srgb);
};
/** Everything the three cans have in common: the black skin gives no flavour away. */
export function sharedAssets(W = 2048) {
  return {
    W,
    drops: dropsNormal(),
    skin: label(W, '#0a0a0b', '#5c5b5b', '#b5b3b3', 'PEEL THE DARK', 'KOYL   330 ML', true),
    rough: label(
      1024,
      'rgb(0,84,0)',
      'rgb(0,60,0)',
      'rgb(0,90,0)',
      'PEEL THE DARK',
      'KOYL   330 ML',
      false,
    ),
  };
}

// Build one can. Returns the group and peel(), which moves the skin.
export function makeCan({ accent, flavour, shared, segments = 700 }) {
  const g = new THREE.Group(),
    col = new THREE.Color(accent);

  // --- metal can
  const bodyMap = label(
    shared.W,
    accent,
    '#0b0506',
    '#0b0506',
    flavour,
    'SPARKLING JUICE   330 ML',
    true,
  );
  const metal = new THREE.MeshPhysicalMaterial({
    map: bodyMap,
    metalness: 0.72,
    roughness: 0.3,
    clearcoat: 0.7,
    clearcoatRoughness: 0.12,
    emissive: 0xffffff,
    emissiveMap: bodyMap,
    emissiveIntensity: 0.2,
    envMapIntensity: 0.7,
    normalMap: shared.drops,
    normalScale: new THREE.Vector2(0.55, 0.55),
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, H, 200, 1, true), metal);
  body.receiveShadow = true;
  const alu = new THREE.MeshPhysicalMaterial({ color: 0x77787d, metalness: 1, roughness: 0.3 });
  const neckMat = new THREE.MeshPhysicalMaterial({
    color: 0x262525,
    metalness: 0.5,
    roughness: 0.42,
    clearcoat: 0.3,
    clearcoatRoughness: 0.35,
  });
  const T = DIM.yt,
    B = DIM.yb;
  g.add(
    body,
    lathe(
      [
        [1.004, T - 0.012],
        [1.027, T - 0.006],
        [1.024, T + 0.02],
        [0.975, T + 0.1],
        [0.92, T + 0.2],
        [0.85, T + 0.3],
        [0.815, T + 0.35],
        [0.81, T + 0.38],
      ],
      neckMat,
    ),
    lathe(
      [
        [0.81, T + 0.37],
        [0.845, T + 0.385],
        [0.862, T + 0.415],
        [0.855, T + 0.445],
        [0.83, T + 0.455],
        [0.81, T + 0.44],
        [0.795, T + 0.4],
        [0.775, T + 0.31],
        [0.755, T + 0.3],
        [0.735, T + 0.33],
        [0.0, T + 0.33],
      ],
      alu,
    ),
    lathe(
      [
        [0, B - 0.2],
        [0.55, B - 0.22],
        [0.68, B - 0.34],
        [0.73, B - 0.35],
        [0.77, B - 0.31],
        [0.8, B - 0.27],
      ],
      alu,
    ),
    lathe(
      [
        [0.8, B - 0.27],
        [0.88, B - 0.18],
        [0.95, B - 0.09],
        [1.0, B - 0.03],
        [1.026, B - 0.004],
        [1.004, B + 0.01],
      ],
      neckMat,
    ),
  );
  // pull tab
  const sh = new THREE.Shape();
  sh.absellipse(0, 0, 0.2, 0.34, 0, TAU);
  const ho = new THREE.Path();
  ho.absellipse(0, -0.13, 0.1, 0.11, 0, TAU);
  sh.holes.push(ho);
  const tab = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sh, {
      depth: 0.02,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      bevelSegments: 3,
      curveSegments: 32,
    }),
    alu,
  );
  tab.rotation.x = -Math.PI / 2;
  tab.position.set(0, T + 0.35, 0.12);
  g.add(tab);

  // --- black skin
  const outer = new THREE.MeshPhysicalMaterial({
    map: shared.skin,
    roughnessMap: shared.rough,
    roughness: 1,
    metalness: 0.35,
  });
  const inner = new THREE.MeshPhysicalMaterial({
    color: col.clone().multiplyScalar(0.42),
    roughness: 0.62,
    metalness: 0.25,
    envMapIntensity: 0.6,
    emissive: col,
    emissiveIntensity: 0.1,
    side: THREE.DoubleSide,
  });
  const edge = new THREE.MeshBasicMaterial({
    color: col.clone().multiplyScalar(1.5),
    side: THREE.DoubleSide,
  });
  const NU = segments,
    NW = 8;
  // Empty strip of triangles; unwind() fills in the positions
  const grid = (cols, mat, flip) => {
    const geo = new THREE.BufferGeometry(),
      n = (NU + 1) * cols,
      idx = [];
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (let i = 0; i < NU; i++)
      for (let j = 0; j < cols - 1; j++) {
        const a = i * cols + j,
          b = a + cols;
        flip ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.castShadow = true;
    m.receiveShadow = mat !== edge;
    return m;
  };
  const mo = grid(NW + 1, outer),
    mi = grid(NW + 1, inner, true),
    e1 = grid(2, edge),
    e2 = grid(2, edge);
  const skin = new THREE.Group();
  skin.add(mo, mi, e1, e2);
  g.add(skin);

  const P = new THREE.Vector3(),
    Wd = new THREE.Vector3(),
    Nn = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0),
    rad = new THREE.Vector3();
  /** front = turns already unwound (0..TURNS); shape tunes the free ribbon */
  let last = '';
  function peel(front, o = {}) {
    const k = front.toFixed(3) + JSON.stringify(o);
    if (k === last) return;
    last = k;
    body.visible = mi.visible = e1.visible = e2.visible = front > 0.001;
    unwind(front, o);
  }
  // Place every point of the strip: tight on the can past the front, a loose spiral before it
  function unwind(
    front,
    {
      flare = 0.085,
      power = 1.2,
      max = 1.5,
      tilt = 0.5,
      fall = 0.16,
      drift = [0, 0],
      gap = 1,
    } = {},
  ) {
    const du = TURNS / NU,
      st = new Array(NU + 1),
      p = DIM.pitch;
    // walk outwards from the front into the freed part
    let th = front * TAU,
      y = T + p / 2 - p * front,
      d = 0;
    const iF = Math.min(NU, Math.floor(front / du));
    for (let i = NU; i > iF; i--) {
      const u = i * du;
      st[i] = [u * TAU, T + p / 2 - p * u, SKIN, 0];
    }
    for (let i = iF; i >= 0; i--) {
      const nd = (front - i * du) * TAU,
        dl = nd - d;
      d = nd;
      const r = SKIN + max * (1 - Math.exp((-flare * Math.pow(d, power)) / max));
      th -= dl / r;
      y += dl * ((p / TAU) * gap - fall * smooth(3, 13, d));
      st[i] = [th, y, r, d];
    }
    const A = [mo, mi, e1, e2].map((m) => [
      m.geometry.attributes.position.array,
      m.geometry.attributes.uv.array,
    ]);
    for (let i = 0; i <= NU; i++) {
      const u = i * du,
        yc = T + p / 2 - p * u,
        [t, yy, r, dd] = st[i];
      const lo = Math.max(-p / 2, B - yc),
        hi = Math.max(lo, Math.min(p / 2, T - yc)),
        hi2 = Math.max(hi, lo);
      rad.set(Math.sin(t), 0, Math.cos(t));
      const a = tilt * smooth(0, 7, dd);
      Wd.copy(up).multiplyScalar(Math.cos(a)).addScaledVector(rad, Math.sin(a));
      Nn.copy(rad).multiplyScalar(Math.cos(a)).addScaledVector(up, -Math.sin(a));
      const q = (dd * dd) / 100;
      const put = (k, idx, w, off) => {
        P.copy(rad)
          .multiplyScalar(r)
          .addScaledVector(up, yy)
          .addScaledVector(Wd, w)
          .addScaledVector(Nn, off);
        P.x += drift[0] * q;
        P.z += drift[1] * q;
        P.toArray(A[k][0], idx * 3);
        A[k][1][idx * 2] = u;
        A[k][1][idx * 2 + 1] = (yc + w - B) / H;
      };
      for (let j = 0; j <= NW; j++) {
        const w = lo + ((hi2 - lo) * j) / NW,
          c = i * (NW + 1) + j,
          curl = -0.03 * smooth(0, 5, dd) * Math.pow((2 * j) / NW - 1, 2);
        put(0, c, w, curl);
        put(1, c, w, curl - THICK);
      }
      const cu = -0.03 * smooth(0, 5, dd),
        ed = THICK * smooth(0, 0.4, dd); // cut edge only shows once lifted
      put(2, i * 2, lo, cu);
      put(2, i * 2 + 1, lo, cu - ed);
      put(3, i * 2, hi2, cu);
      put(3, i * 2 + 1, hi2, cu - ed);
    }
    for (const m of [mo, mi, e1, e2]) {
      m.geometry.attributes.position.needsUpdate = m.geometry.attributes.uv.needsUpdate = true;
      if (m.material !== edge) m.geometry.computeVertexNormals();
    }
  }
  peel(0);
  return { group: g, peel, skin, body, materials: { metal, outer, inner, edge, alu } };
}

// Studio light boxes, baked into an environment map for the reflections
export function studioEnv(renderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x020203);
  const box = (w, h, pos, c, i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(i),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  box(0.9, 13, [-9, 1, -0.6], '#ffffff', 42); // long left rim
  box(0.7, 13, [9, 0, -1.6], '#ffffff', 40); // right rim
  box(0.9, 10, [-4.2, 2, 8], '#e8ebff', 2.6); // faint front fill
  box(7, 3, [0, 9, 2], '#ffffff', 3.5); // top
  box(5, 1.2, [0, -8, 4], '#ffffff', 2.2); // keeps the foot of the can readable
  const pm = new THREE.PMREMGenerator(renderer),
    rt = pm.fromScene(s, 0, 0.1, 100);
  pm.dispose();
  return rt.texture;
}
