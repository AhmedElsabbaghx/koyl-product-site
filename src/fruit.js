/*! © 2026 Ahmed Elsabbagh. All rights reserved. */
// Fruit built from code: pomegranate arils, kiwi slices, black grapes, plus loose juice drops.
import * as THREE from 'three';
// Seeded random numbers, so the fruit looks the same on every visit
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

function gel(mat, rim, power = 2) {
  // light collecting at the edges, as in wet fruit
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = { value: new THREE.Color(rim) };
    sh.fragmentShader =
      'uniform vec3 uRim;\n' +
      sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n totalEmissiveRadiance += uRim * pow(1. - abs(dot(normal, normalize(vViewPosition))), ${power.toFixed(1)});`,
      );
  };
  return mat;
}
// Pomegranate seed: a sphere flattened on a few sides and pulled to a point
function arilGeo() {
  const g = new THREE.SphereGeometry(1, 40, 28),
    p = g.attributes.position,
    v = new THREE.Vector3();
  const f = [
    [1, 0.2, 0.1],
    [-0.7, 0.1, 0.8],
    [-0.4, -0.2, -1],
    [0.3, 0.5, 0.9],
    [0.1, -0.6, 0.8],
    [0.7, -0.4, -0.7],
    [-0.9, 0.4, -0.3],
  ].map((a) => new THREE.Vector3(...a).normalize());
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (const n of f) {
      const d = v.dot(n) - 0.84;
      if (d > 0) v.addScaledVector(n, -d * 0.8);
    }
    const k = v.y > 0 ? 1 - 0.55 * v.y * v.y : 1;
    p.setXYZ(i, v.x * k * 0.8, v.y * (v.y > 0 ? 1.35 : 0.95), v.z * k * 0.72);
  }
  g.computeVertexNormals();
  return g;
}
// Kiwi slice drawn on a canvas: flesh, fibres and seeds
function kiwiFace() {
  const S = 512,
    c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d'),
    r = rng(5);
  x.translate(S / 2, S / 2);
  let g = x.createRadialGradient(0, 0, 0, 0, 0, S / 2);
  [
    [0, '#eef0c0'],
    [0.17, '#e6ecb0'],
    [0.27, '#a6cf3a'],
    [0.5, '#74b017'],
    [0.86, '#5c9a10'],
    [0.95, '#a9c95a'],
    [1, '#6b5a2c'],
  ].forEach((a) => g.addColorStop(...a));
  x.fillStyle = g;
  x.beginPath();
  x.arc(0, 0, S / 2, 0, 7);
  x.fill();
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * 6.283 + r() * 0.04;
    x.strokeStyle = `rgba(226,240,160,${0.12 + r() * 0.3})`;
    x.lineWidth = 1 + r() * 3;
    x.beginPath();
    x.moveTo(Math.cos(a) * 52, Math.sin(a) * 52);
    x.lineTo(Math.cos(a) * (150 + r() * 80), Math.sin(a) * (150 + r() * 80));
    x.stroke();
  }
  for (let i = 0; i < 74; i++) {
    const a = (i / 74) * 6.283 + r() * 0.05,
      d = 82 + r() * 48;
    x.save();
    x.rotate(a);
    x.translate(d, 0);
    x.fillStyle = '#120d08';
    x.beginPath();
    x.ellipse(0, 0, 9 + r() * 3, 4.2, 0, 0, 7);
    x.fill();
    x.fillStyle = 'rgba(255,255,255,.35)';
    x.fillRect(-3, -2.4, 4, 1.3);
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function grapeSkin() {
  // near-black skin, dusty bloom rubbed off in places
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const x = c.getContext('2d'),
    r = rng(9);
  x.fillStyle = '#12041f';
  x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 300; i++) {
    const px = r() * 512,
      py = r() * 256,
      q = 6 + r() * 30,
      g = x.createRadialGradient(px, py, 0, px, py, q),
      l = r() > 0.5;
    g.addColorStop(0, l ? 'rgba(112,92,168,.15)' : 'rgba(10,1,20,.4)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(px - q, py - q, 2 * q, 2 * q);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// Curved stem for the grapes
const stem = () => {
  const g = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      [
        [0, 1.02, 0],
        [0.03, 1.25, 0.02],
        [0.12, 1.5, 0.03],
        [0.27, 1.68, 0],
      ].map((p) => new THREE.Vector3(...p)),
    ),
    14,
    0.055,
    8,
  );
  return g;
};
// Shape, material, amount and size range of each fruit
const KIND = {
  pomegranate: () => ({
    geo: arilGeo(),
    mat: gel(
      new THREE.MeshPhysicalMaterial({
        color: 0x9c0518,
        roughness: 0.12,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        emissive: 0x5a0210,
        emissiveIntensity: 0.6,
      }),
      0xff2440,
      1.6,
    ),
    n: 40,
    size: [0.13, 0.27],
  }),
  kiwi: () => {
    const m = kiwiFace(),
      f = new THREE.MeshPhysicalMaterial({
        map: m,
        roughness: 0.8,
        specularIntensity: 0.35,
        clearcoat: 0.08,
        clearcoatRoughness: 0.5,
        envMapIntensity: 0.45,
        emissive: 0xffffff,
        emissiveMap: m,
        emissiveIntensity: 0.1,
      });
    return {
      geo: new THREE.CylinderGeometry(1, 0.97, 0.2, 64),
      mat: [new THREE.MeshStandardMaterial({ color: 0x5b4a22, roughness: 0.9 }), f, f],
      n: 13,
      size: [0.38, 0.74],
    };
  },
  grape: () => ({
    geo: new THREE.SphereGeometry(1, 48, 32).scale(1, 1.14, 1),
    mat: gel(
      new THREE.MeshPhysicalMaterial({
        map: grapeSkin(),
        roughness: 0.5,
        clearcoat: 0.55,
        clearcoatRoughness: 0.2,
        envMapIntensity: 0.55,
        emissive: 0x3a0f8c,
        emissiveIntensity: 0.07,
      }),
      0x1d0862,
      3.5,
    ),
    extra: [stem(), new THREE.MeshStandardMaterial({ color: 0x6b5a34, roughness: 0.8 })],
    n: 34,
    bunch: 7,
    size: [0.2, 0.36],
  }),
};

// A cloud of fruit and drops around the can. update() moves it.
export function makeFruit(kind, dropColour, seed) {
  const g = new THREE.Group(),
    k = KIND[kind](),
    r = rng(seed),
    o = new THREE.Object3D();
  const mesh = new THREE.InstancedMesh(k.geo, k.mat, k.n),
    drops = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 20, 14),
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(dropColour).multiplyScalar(0.5),
        roughness: 0.06,
        clearcoat: 1,
        emissive: dropColour,
        emissiveIntensity: 0.25,
      }),
      60,
    );
  mesh.frustumCulled = drops.frustumCulled = false;
  g.add(mesh, drops);
  const extra = k.extra && new THREE.InstancedMesh(...k.extra, k.n);
  if (extra) {
    extra.frustumCulled = false;
    g.add(extra);
  }
  const off = new THREE.Vector3(),
    eu = new THREE.Euler();
  // Random starting values for n pieces: angle, distance, height, size and rotation
  const mk = (n, s0, s1, pow, r0, r1) =>
    Array.from({ length: n }, (_, i) => ({
      a: ((i + r() * 0.8) / n) * 6.283 * 2.4,
      d: r0 + r() * (r1 - r0),
      y: (r() - 0.5) * 5.6,
      s: s0 + Math.pow(r(), pow) * (s1 - s0),
      rx: r() * 6,
      rz: r() * 6,
      w: 0.4 + r(),
      e: r() * 0.45,
      st: 1 + r() * 0.9,
    }));
  const F = mk(k.n, k.size[0], k.size[1], 1.4, 2.5, 4.7),
    D = mk(60, 0.012, 0.1, 4, 1.6, 4.4);
  // the first three groups of grapes hang together as small bunches
  if (k.bunch)
    F.forEach((f, i) => {
      f.sx = 0.9 + r() * 0.2;
      f.sz = 0.9 + r() * 0.2;
      const b = Math.floor(i / k.bunch);
      if (b > 2) return;
      const h = F[b * k.bunch];
      if (i % k.bunch === 0) {
        h.d = 3.75;
        h.a = [0.8, -2, 2.1][b];
        h.y = [-0.9, 1.5, 2.1][b];
      }
      const j = i % k.bunch,
        a = j * 2.4,
        y = -0.34 * Math.floor((j + 1) / 2.4);
      Object.assign(f, {
        a: h.a,
        d: h.d + 0.35 * (j === 0),
        y: h.y * 0.8,
        w: h.w * 0.5,
        e: h.e,
        s: 0.25 + r() * 0.07,
        off: [Math.sin(a) * 0.27 * (j ? 1 : 0), y + 0.4, Math.cos(a) * 0.27 * (j ? 1 : 0)],
      });
      f.d = h.d;
    });
  g.update = (enter, turn, time, spread, scale, clear) => {
    // clear(point): 0 where text needs the space
    g.visible = enter > 0.002;
    if (!g.visible) return;
    for (const [m, L, wild] of [
      [mesh, F, 1],
      [drops, D, 0],
    ]) {
      L.forEach((f, i) => {
        const q = Math.min(1, Math.max(0, (enter - f.e) / 0.55)),
          e = 1 - Math.pow(1 - q, 3),
          a = f.a + turn * 0.9 + time * 0.03 /* one speed for all, or they bunch up on one side */,
          d = f.d * (0.25 + 0.75 * e);
        const D0 = d * spread;
        o.position.set(
          Math.sin(a) * D0,
          (f.y * (0.4 + 0.6 * e) + Math.sin(time * 0.5 + f.a) * 0.06) * (wild ? 1 : 0.8),
          Math.cos(a) * d * 0.78,
        );
        o.rotation.set(f.rx + turn * f.w * 1.4 + time * 0.12, a, f.rz + turn * f.w);
        const cl = clear(off.copy(o.position).add(g.position)),
          s = Math.max(1e-4, f.s * e * scale * cl);
        if (f.off) {
          eu.set(0, turn * 0.6 + f.a, 0.25 * Math.sin(f.a + turn));
          o.position.add(
            off
              .set(...f.off)
              .multiplyScalar(scale * Math.max(e * cl, 0.001))
              .applyEuler(eu),
          );
          o.rotation.set(eu.x + f.off[2] * 1.4, eu.y, eu.z - f.off[0] * 1.4);
        }
        o.scale.set(s * (f.sx || 1), wild ? s : s * f.st, s * (f.sz || 1));
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        if (wild && extra) {
          if (f.off) {
            if (f.off[1] < 0.4) o.scale.setScalar(1e-4);
            else o.scale.multiplyScalar(1.35);
            o.updateMatrix();
          }
          extra.setMatrixAt(i, o.matrix);
        }
      });
      m.instanceMatrix.needsUpdate = true;
      if (wild && extra) extra.instanceMatrix.needsUpdate = true;
    }
  };
  return g;
}
