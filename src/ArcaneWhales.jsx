import { useEffect, useRef } from "react";
import * as THREE from "three";

/* ────────────────────────────── helpers ────────────────────────────── */

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function sampleKeys(keys, u) {
  if (u <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (u >= last[0]) return last[1];
  let i = 0;
  while (i < keys.length - 2 && u > keys[i + 1][0]) i += 1;
  const p0 = keys[Math.max(0, i - 1)][1];
  const p1 = keys[i][1];
  const p2 = keys[i + 1][1];
  const p3 = keys[Math.min(keys.length - 1, i + 2)][1];
  const t = (u - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/* ────────────────────────────── whale profiles ────────────────────────────── */

const BODY_RY = [
  [0, 0.024],
  [0.03, 0.066],
  [0.1, 0.118],
  [0.22, 0.172],
  [0.38, 0.188],
  [0.52, 0.168],
  [0.66, 0.12],
  [0.78, 0.076],
  [0.88, 0.05],
  [0.95, 0.038],
  [1, 0.034],
];

const BODY_RZ = [
  [0, 0.032],
  [0.03, 0.088],
  [0.1, 0.152],
  [0.22, 0.204],
  [0.38, 0.222],
  [0.52, 0.196],
  [0.66, 0.14],
  [0.78, 0.086],
  [0.88, 0.056],
  [0.95, 0.044],
  [1, 0.038],
];

const BODY_CY = [
  [0, -0.016],
  [0.04, -0.022],
  [0.12, -0.02],
  [0.24, -0.006],
  [0.38, 0.006],
  [0.52, 0.008],
  [0.66, 0.004],
  [0.78, -0.004],
  [0.88, -0.008],
  [0.96, -0.004],
  [1, 0],
];

const TAIL_CHORD = [
  [0, 0.028],
  [0.14, 0.066],
  [0.3, 0.098],
  [0.58, 0.08],
  [0.84, 0.04],
  [1, 0.006],
];

const TAIL_THICK = [
  [0, 0.02],
  [0.14, 0.022],
  [0.38, 0.016],
  [0.7, 0.009],
  [0.9, 0.004],
  [1, 0.0015],
];

const X_STRETCH = 1.15;
const LOCAL_LENGTH = 1.37;

const FIN_CHORD = [
  [0, 0.07],
  [0.28, 0.108],
  [0.6, 0.092],
  [0.85, 0.052],
  [1, 0.017],
];

const FIN_THICK = [
  [0, 0.031],
  [0.35, 0.026],
  [0.72, 0.015],
  [1, 0.006],
];

const DORSAL_CHORD = [
  [0, 0.07],
  [0.35, 0.052],
  [0.7, 0.027],
  [1, 0.005],
];

const DORSAL_THICK = [
  [0, 0.021],
  [0.5, 0.011],
  [1, 0.002],
];

function bodyPoint(u, theta, lift = 1) {
  const ry = sampleKeys(BODY_RY, u);
  const rz = sampleKeys(BODY_RZ, u);
  const cy = sampleKeys(BODY_CY, u);
  const st = Math.sin(theta);
  const ct = Math.cos(theta);
  const sy = Math.sign(st) * Math.pow(Math.abs(st), 0.88) || 0;
  const sz = Math.sign(ct) * Math.pow(Math.abs(ct), 0.88) || 0;
  const x = 0.55 - u;
  const y = cy + ry * (sy < 0 ? 0.9 : 1.04) * sy * lift;
  const z = rz * sz * lift;
  return [x, y, z];
}

/* ────────────────────────────── geometry builder ────────────────────────────── */

class GeoBuilder {
  constructor() {
    this.positions = [];
    this.spines = [];
    this.fins = [];
    this.sides = [];
    this.indices = [];
  }

  pushVertex(p, spine, fin, side) {
    const index = this.positions.length / 3;
    this.positions.push(p.x, p.y, p.z);
    this.spines.push(spine);
    this.fins.push(fin);
    this.sides.push(side);
    return index;
  }

  addGrid(rows, cols, pointFn, attrFn, wrap = true) {
    const start = this.positions.length / 3;
    for (let i = 0; i < rows; i += 1) {
      for (let j = 0; j < cols; j += 1) {
        const p = pointFn(i, j);
        const [spine, fin, side] = attrFn(i, j);
        this.pushVertex(p, spine, fin, side);
      }
    }
    const jMax = wrap ? cols : cols - 1;
    for (let i = 0; i < rows - 1; i += 1) {
      for (let j = 0; j < jMax; j += 1) {
        const a = start + i * cols + j;
        const b = start + i * cols + ((j + 1) % cols);
        const c = start + (i + 1) * cols + j;
        const d = start + (i + 1) * cols + ((j + 1) % cols);
        this.indices.push(a, c, b, b, c, d);
      }
    }
    return start;
  }

  addLobe({ tSeg, rSeg, centerFn, radiusFn, refFn, spineFn, finFn = () => 0, side = 0, capRoot = true }) {
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    const tmpT = new THREE.Vector3();
    const tmpRef = new THREE.Vector3();
    const tmpC = new THREE.Vector3();
    const pointFn = (i, j) => {
      const t = i / tSeg;
      const c = centerFn(t);
      const tA = Math.min(1, t + 0.004);
      const tB = Math.max(0, t - 0.004);
      const cA = centerFn(tA);
      const cB = centerFn(tB);
      tmpT.copy(cA).sub(cB);
      if (tmpT.lengthSq() < 1e-9) tmpT.set(0, 0, 1);
      tmpT.normalize();
      tmpRef.copy(refFn(t));
      tmpA.crossVectors(tmpT, tmpRef);
      if (tmpA.lengthSq() < 1e-6) tmpA.set(0, 0, 1);
      tmpA.normalize();
      tmpB.crossVectors(tmpT, tmpA).normalize();
      const [rA, rB] = radiusFn(t);
      const phi = (j / rSeg) * Math.PI * 2;
      const ca = Math.cos(phi) * rA;
      const cb = Math.sin(phi) * rB;
      tmpC.copy(c);
      tmpC.addScaledVector(tmpA, ca);
      tmpC.addScaledVector(tmpB, cb);
      return tmpC.clone();
    };
    const start = this.addGrid(
      tSeg + 1,
      rSeg,
      pointFn,
      (i) => {
        const t = i / tSeg;
        return [spineFn(t), finFn(t), side];
      },
      true,
    );
    if (capRoot) {
      const center = this.addPoint(centerFn(0), spineFn(0), finFn(0), side);
      for (let j = 0; j < rSeg; j += 1) {
        this.indices.push(center, start + ((j + 1) % rSeg), start + j);
      }
    }
  }

  addPoint(p, spine = 0, fin = 0, side = 0) {
    return this.pushVertex(p, spine, fin, side);
  }

  build() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("aSpine", new THREE.Float32BufferAttribute(this.spines, 1));
    geo.setAttribute("aFin", new THREE.Float32BufferAttribute(this.fins, 1));
    geo.setAttribute("aSide", new THREE.Float32BufferAttribute(this.sides, 1));
    geo.setIndex(this.indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }
}

function buildWhaleGeometry() {
  const b = new GeoBuilder();

  // Body: smooth lofted whale volume from blunt nose to peduncle
  const U = 52;
  const R = 32;
  const bodyCenterNose = new THREE.Vector3(0.557, sampleKeys(BODY_CY, 0), 0);
  const bodyCenterTail = new THREE.Vector3(-0.452, sampleKeys(BODY_CY, 1), 0);

  const noseIdx = b.addPoint(bodyCenterNose, 0, 0, 0);
  const tailIdx = b.addPoint(bodyCenterTail, 1, 0, 0);
  const ringStart = b.positions.length / 3;
  for (let i = 0; i <= U; i += 1) {
    const u = i / U;
    for (let j = 0; j < R; j += 1) {
      const theta = (j / R) * Math.PI * 2;
      const [x, y, z] = bodyPoint(u, theta, 1);
      b.pushVertex(new THREE.Vector3(x, y, z), u, 0, 0);
    }
  }
  for (let j = 0; j < R; j += 1) {
    const next = (j + 1) % R;
    const a = ringStart + j;
    const c = ringStart + next;
    b.indices.push(noseIdx, c, a);
    const tailRow = ringStart + U * R;
    const ta = tailRow + j;
    const tc = tailRow + next;
    b.indices.push(tailIdx, ta, tc);
  }
  for (let i = 0; i < U; i += 1) {
    for (let j = 0; j < R; j += 1) {
      const next = (j + 1) % R;
      const a = ringStart + i * R + j;
      const c = ringStart + i * R + next;
      const d = ringStart + (i + 1) * R + j;
      const e = ringStart + (i + 1) * R + next;
      b.indices.push(a, d, c, c, d, e);
    }
  }

  // Tail flukes (two sweeping horizontal lobes joined at the peduncle)
  for (const s of [-1, 1]) {
    b.addLobe({
      tSeg: 16,
      rSeg: 12,
      centerFn: (t) =>
        new THREE.Vector3(
          -0.418 - 0.215 * Math.pow(t, 1.24),
          -0.002 - 0.02 * Math.pow(t, 1.4) + 0.004 * Math.sin(Math.PI * t),
          s * (0.003 + 0.315 * t),
        ),
      radiusFn: (t) => [sampleKeys(TAIL_CHORD, t), sampleKeys(TAIL_THICK, t)],
      refFn: () => new THREE.Vector3(0, 1, 0),
      spineFn: (t) => 0.985 + 0.055 * t,
      finFn: () => 0,
      side: 0,
    });
  }

  // Pectoral fins (long curved humpback flippers)
  for (const s of [-1, 1]) {
    const p0 = new THREE.Vector3(0.168, -0.09, s * 0.125);
    const p1 = new THREE.Vector3(-0.005, -0.155, s * 0.235);
    const p2 = new THREE.Vector3(-0.225, -0.3, s * 0.305);
    b.addLobe({
      tSeg: 18,
      rSeg: 14,
      centerFn: (t) => {
        const it = 1 - t;
        return new THREE.Vector3()
          .copy(p0)
          .multiplyScalar(it * it)
          .addScaledVector(p1, 2 * it * t)
          .addScaledVector(p2, t * t);
      },
      radiusFn: (t) => [sampleKeys(FIN_CHORD, t), sampleKeys(FIN_THICK, t)],
      refFn: () => new THREE.Vector3(0, 1, 0),
      spineFn: (t) => 0.39 + 0.075 * t,
      finFn: (t) => t,
      side: s,
    });
  }

  // Dorsal fin
  {
    const p0 = new THREE.Vector3(-0.016, 0.188, 0);
    const p1 = new THREE.Vector3(-0.046, 0.266, 0);
    const p2 = new THREE.Vector3(-0.126, 0.302, 0);
    b.addLobe({
      tSeg: 12,
      rSeg: 10,
      centerFn: (t) => {
        const it = 1 - t;
        return new THREE.Vector3()
          .copy(p0)
          .multiplyScalar(it * it)
          .addScaledVector(p1, 2 * it * t)
          .addScaledVector(p2, t * t);
      },
      radiusFn: (t) => [sampleKeys(DORSAL_CHORD, t), sampleKeys(DORSAL_THICK, t)],
      refFn: () => new THREE.Vector3(0, 0, 1),
      spineFn: () => 0.585,
      finFn: () => 0,
      side: 0,
    });
  }

  return b.build();
}

/* ────────────────────────────── stars / constellation lines ────────────────────────────── */

const NODES = [
  { u: 0.1, th: 40, size: 0.017, color: 0 },
  { u: 0.215, th: 58, size: 0.02, color: 0 },
  { u: 0.345, th: 57, size: 0.016, color: 2 },
  { u: 0.475, th: 50, size: 0.019, color: 0 },
  { u: 0.605, th: 46, size: 0.015, color: 2 },
  { u: 0.735, th: 37, size: 0.017, color: 0 },
  { u: 0.86, th: 25, size: 0.014, color: 2 },
  { u: 0.3, th: 12, size: 0.015, color: 1 },
  { u: 0.56, th: 10, size: 0.014, color: 1 },
];

const EDGES = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [1, 7],
  [3, 8],
];

const STAR_COLORS = [
  [1.0, 0.95, 0.85],
  [0.95, 0.8, 0.52],
  [0.64, 0.82, 1.0],
  [1.0, 0.9, 0.7],
];

function buildWhaleStarGeometry(isBig) {
  const rand = seededRandom(isBig ? 7031 : 4419);
  const positions = [];
  const colors = [];
  const sizes = [];
  const twinkles = [];
  const spines = [];

  const addStar = (p, spine, size, colorIdx, twinkle) => {
    positions.push(p[0], p[1], p[2]);
    const c = STAR_COLORS[colorIdx % STAR_COLORS.length];
    colors.push(c[0], c[1], c[2]);
    sizes.push(size);
    twinkles.push(twinkle);
    spines.push(spine);
  };

  // Constellation nodes mirrored on both flanks
  for (const side of [1, -1]) {
    NODES.forEach((node, i) => {
      const theta = side === 1 ? (node.th * Math.PI) / 180 : Math.PI - (node.th * Math.PI) / 180;
      const p = bodyPoint(node.u, theta, 1.024);
      addStar(p, node.u, node.size, node.color, 1.1 + i * 0.23 + (side === 1 ? 0 : 0.9));
    });
  }

  // Scattered micro stars across the skin
  const count = isBig ? 78 : 46;
  for (let i = 0; i < count; i += 1) {
    const u = 0.05 + rand() * 0.88;
    const theta = rand() * Math.PI * 2;
    const p = bodyPoint(u, theta, 1.022);
    addStar(
      p,
      u,
      0.0038 + Math.pow(rand(), 1.8) * 0.008,
      rand() < 0.58 ? 0 : rand() < 0.65 ? 2 : 1,
      0.6 + rand() * 1.9,
    );
  }

  // Eyes + arcane orbital ring stars on the large whale
  for (const side of [1, -1]) {
    addStar([0.378, 0.018, side * 0.198], 0.175, 0.0155, 3, 2.4);
    addStar([0.36, 0.032, side * 0.196], 0.175, 0.0048, 0, 1.3);
    if (isBig) {
      const ringSpine = 0.52;
      const gy = sampleKeys(BODY_CY, ringSpine);
      const ry = 0.245;
      const rz = 0.285;
      const tilt = 0.22;
      [0.42, 1.08, 1.78, 2.48, 3.62, 4.36, 5.22, 5.86].forEach((a, k) => {
        addStar(
          [
            0.024 + Math.sin(a) * rz * Math.sin(tilt),
            gy + Math.cos(a) * ry,
            Math.sin(a) * rz * Math.cos(tilt),
          ],
          ringSpine,
          0.012 + (k % 2) * 0.004,
          k % 3 === 0 ? 3 : k % 3 === 1 ? 1 : 0,
          1.2 + k * 0.37,
        );
      });
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("aColor", new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
  geo.setAttribute("aTwinkle", new THREE.Float32BufferAttribute(twinkles, 1));
  geo.setAttribute("aSpine", new THREE.Float32BufferAttribute(spines, 1));
  geo.computeBoundingSphere();
  return geo;
}

function buildWhaleLineGeometry(isBig) {
  const positions = [];
  const spines = [];

  const addLine = (a, b, subdiv = 8, lift = 1.016) => {
    for (let s = 0; s < subdiv; s += 1) {
      const t0 = s / subdiv;
      const t1 = (s + 1) / subdiv;
      const u0 = a.u + (b.u - a.u) * t0;
      const u1 = a.u + (b.u - a.u) * t1;
      const th0 = a.th + (b.th - a.th) * t0;
      const th1 = a.th + (b.th - a.th) * t1;
      const p0 = bodyPoint(u0, th0, lift);
      const p1 = bodyPoint(u1, th1, lift);
      positions.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
      spines.push(u0, u1);
    }
  };

  const pushSeg = (p0, p1, spine) => {
    positions.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
    spines.push(spine, spine);
  };

  for (const side of [1, -1]) {
    const mapNode = (n) => ({
      u: n.u,
      th: side === 1 ? (n.th * Math.PI) / 180 : Math.PI - (n.th * Math.PI) / 180,
    });
    EDGES.forEach(([ai, bi]) => {
      addLine(mapNode(NODES[ai]), mapNode(NODES[bi]), 8, 1.016);
    });

    // Delicate mouth line that gives the head an expression
    let prev = null;
    const mouthSteps = 10;
    for (let k = 0; k <= mouthSteps; k += 1) {
      const t = k / mouthSteps;
      const u = 0.015 + 0.14 * t;
      const deg = -8 - 30 * t;
      const theta = side === 1 ? (deg * Math.PI) / 180 : Math.PI - (deg * Math.PI) / 180;
      const p = bodyPoint(u, theta, 1.012);
      if (prev) pushSeg(prev, p, u);
      prev = p;
    }
  }

  if (isBig) {
    // Tilted orbital rune hoop encircling the body
    const ringSpine = 0.52;
    const gy = sampleKeys(BODY_CY, ringSpine);
    const ry = 0.245;
    const rz = 0.285;
    const tilt = 0.22;
    const cx = 0.024;
    const ringPoint = (a) => [
      cx + Math.sin(a) * rz * Math.sin(tilt),
      gy + Math.cos(a) * ry,
      Math.sin(a) * rz * Math.cos(tilt),
    ];
    const arcs = [
      [0.34, 2.5],
      [3.26, 5.42],
    ];
    arcs.forEach(([a0, a1]) => {
      const steps = 26;
      for (let s = 0; s < steps; s += 1) {
        const p0 = ringPoint(a0 + ((a1 - a0) * s) / steps);
        const p1 = ringPoint(a0 + ((a1 - a0) * (s + 1)) / steps);
        pushSeg(p0, p1, ringSpine);
      }
    });
    // Rune ticks across the hoop
    [0.34, 1.12, 1.78, 2.5, 3.26, 4.1, 4.78, 5.42].forEach((a) => {
      const dirY = -Math.cos(a);
      const dirZ = Math.sin(a);
      const len = 0.024;
      const p0 = ringPoint(a);
      const p1 = [p0[0], p0[1] + dirY * len * -0.9, p0[2] + dirZ * len * 0.7];
      pushSeg(p0, p1, ringSpine);
    });
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("aSpine", new THREE.Float32BufferAttribute(spines, 1));
  geo.computeBoundingSphere();
  return geo;
}

function stretchGeometry(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    pos.setX(i, pos.getX(i) * X_STRETCH);
  }
  pos.needsUpdate = true;
  if (geo.attributes.normal) geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/* ────────────────────────────── shaders ────────────────────────────── */

const BODY_VERTEX = /* glsl */ `
  uniform float uPhase;
  uniform float uWaveAmp;
  uniform float uFinSwing;
  attribute float aSpine;
  attribute float aFin;
  attribute float aSide;

  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vObjNormal;
  varying vec3 vObjPos;
  varying float vSpine;
  varying float vFin;

  void main() {
    vec3 p = position;
    float bend = pow(clamp(aSpine, 0.0, 1.1), 1.55);
    p.y += sin(uPhase - aSpine * 4.3) * bend * uWaveAmp;
    p.z += cos(uPhase * 0.85 - aSpine * 3.3) * pow(clamp(aSpine, 0.0, 1.1), 1.9) * uWaveAmp * 0.22;

    float fsw = sin(uPhase * 1.35 + 0.55) * uFinSwing;
    float f2 = aFin * aFin;
    p.y += fsw * f2;
    p.z += aSide * sin(uPhase * 1.35 + 1.15) * f2 * 0.24;

    vec3 n = normal;
    float slope = -cos(uPhase - aSpine * 4.3) * 4.3 * pow(clamp(aSpine, 0.0, 1.1), 1.55) * uWaveAmp;
    float c = cos(slope * 0.55);
    float s = sin(slope * 0.55);
    n.xy = mat2(c, -s, s, c) * n.xy;
    n = normalize(n);

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vNormalView = normalize(normalMatrix * n);
    vViewPos = mvPos.xyz;
    vObjNormal = normal;
    vObjPos = position;
    vSpine = aSpine;
    vFin = aFin;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BODY_FRAGMENT = /* glsl */ `
  uniform float uPhase;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uWarm;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uRimCool;
  uniform vec3 uRimWarm;
  uniform vec3 uGold;

  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vObjNormal;
  varying vec3 vObjPos;
  varying float vSpine;
  varying float vFin;

  void main() {
    vec3 N = normalize(vNormalView);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(-vViewPos);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fres = pow(1.0 - ndv, 2.25);

    vec3 objN = normalize(vObjNormal);
    float underside = smoothstep(0.1, 0.82, -objN.y);
    float topside = smoothstep(0.05, 0.85, objN.y);

    // Deep cosmic body with a lit azure back and a violet arcane sheen
    float appendage = clamp(
      max(smoothstep(0.06, 0.38, vFin), smoothstep(0.962, 1.0, vSpine)),
      0.0,
      1.0
    );
    float patternFade = 1.0 - 0.88 * appendage;
    float grain = sin(vObjPos.x * 6.0 + vObjPos.y * 4.5 - uPhase * 0.2) * 0.5 + 0.5;
    vec3 body = mix(uDeep, uMid, clamp(0.42 + topside * 0.42 + grain * 0.08 * patternFade, 0.0, 1.0));
    body += vec3(0.2, 0.09, 0.36) * smoothstep(-0.02, 0.18, vObjPos.y) * 0.2;
    body += uRimCool * 0.07 * smoothstep(0.45, 0.95, 1.0 - vSpine);

    // Soft luminous currents drifting along the spine
    float flow = sin(vSpine * 14.0 - uPhase * 0.7 + vObjPos.z * 4.0 + vObjPos.y * 3.0);
    float vein = smoothstep(0.9, 1.0, flow);
    body += uGold * vein * 0.26 * patternFade;

    // Subtle throat glow along the real underside
    float ventral = smoothstep(0.42, 0.92, -objN.y);
    body += uGold * ventral * 0.05 * (1.0 - appendage);

    // Fresnel rim: cool starlight on the back, warm gold along the belly
    vec3 rimCol = mix(uRimCool, uRimWarm, clamp(underside * 0.95 + uWarm * 0.2, 0.0, 1.0));
    body = mix(body, rimCol, fres * 0.92);

    // Soft sheen that sells the 3D volume
    float spec = pow(clamp(dot(N, normalize(vec3(-0.32, 0.58, 0.74))), 0.0, 1.0), 10.0);
    body += vec3(0.82, 0.92, 1.0) * spec * 0.42;
    float underSheen = pow(clamp(dot(N, normalize(vec3(0.1, -0.8, 0.55))), 0.0, 1.0), 2.6);
    body += uGold * underSheen * underside * 0.34;

    float backFade = gl_FrontFacing ? 1.0 : 0.7;
    float alpha = (0.095 + fres * 0.74 + underside * 0.15 + vein * 0.07 + spec * 0.22) * backFade;

    float depthDist = -vViewPos.z;
    float fogT = smoothstep(uFogNear, uFogFar, depthDist);
    float fog = 1.0 - 0.36 * fogT;
    alpha *= uOpacity * fog;
    body = mix(body, vec3(0.12, 0.22, 0.4), 0.2 * fogT);

    gl_FragColor = vec4(body, clamp(alpha, 0.0, 0.94));
  }
`;

const STAR_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aSpine;
  attribute float aTwinkle;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPhase;
  uniform float uWaveAmp;
  uniform float uPointScale;
  uniform float uPxFactor;
  uniform float uOpacity;
  uniform float uFogNear;
  uniform float uFogFar;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    p.y += sin(uPhase - aSpine * 4.3) * pow(clamp(aSpine, 0.0, 1.1), 1.55) * uWaveAmp;
    p.z += cos(uPhase * 0.85 - aSpine * 3.3) * pow(clamp(aSpine, 0.0, 1.1), 1.9) * uWaveAmp * 0.22;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float twinkle = 0.56 + 0.44 * sin(uTime * 1.55 * aTwinkle + dot(position, vec3(13.0, 17.0, 11.0)) + uPhase);
    float fog = 1.0 - 0.55 * smoothstep(uFogNear, uFogFar, -mvPos.z);
    gl_PointSize = clamp(
      aSize * uPointScale * uPxFactor / max(1.0, -mvPos.z),
      1.0,
      44.0
    );
    vColor = aColor;
    vAlpha = uOpacity * fog * twinkle;
  }
`;

const STAR_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float core = pow(smoothstep(0.5, 0.0, d), 3.2);
    float halo = smoothstep(0.5, 0.06, d);
    float a = (core + halo * 0.4) * vAlpha;
    vec3 col = vColor * (0.75 + core * 1.1);
    gl_FragColor = vec4(col, a);
  }
`;

const LINE_VERTEX = /* glsl */ `
  attribute float aSpine;
  uniform float uPhase;
  uniform float uWaveAmp;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uOpacity;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    p.y += sin(uPhase - aSpine * 4.3) * pow(clamp(aSpine, 0.0, 1.1), 1.55) * uWaveAmp;
    p.z += cos(uPhase * 0.85 - aSpine * 3.3) * pow(clamp(aSpine, 0.0, 1.1), 1.9) * uWaveAmp * 0.22;
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float fog = 1.0 - 0.5 * smoothstep(uFogNear, uFogFar, -mvPos.z);
    vAlpha = uOpacity * fog;
  }
`;

const LINE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    gl_FragColor = vec4(uColor, vAlpha);
  }
`;

function buildGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(150, 196, 255, 0.75)");
  grad.addColorStop(0.35, "rgba(84, 136, 216, 0.34)");
  grad.addColorStop(0.7, "rgba(42, 84, 152, 0.1)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ────────────────────────────── main component ────────────────────────────── */

export default function ArcaneWhales({ className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return undefined;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motionQuery.matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let running = true;
    let startedAt = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const bodyGeo = stretchGeometry(buildWhaleGeometry());
    const bigStarGeo = stretchGeometry(buildWhaleStarGeometry(true));
    const calfStarGeo = stretchGeometry(buildWhaleStarGeometry(false));
    const bigLineGeo = stretchGeometry(buildWhaleLineGeometry(true));
    const calfLineGeo = stretchGeometry(buildWhaleLineGeometry(false));
    const glowTexture = buildGlowTexture();

    const FOV_RAD = (42 * Math.PI) / 180;

    const createWhaleMaterial = ({ phase, waveAmp, finSwing, opacity, warm }) =>
      new THREE.ShaderMaterial({
        vertexShader: BODY_VERTEX,
        fragmentShader: BODY_FRAGMENT,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        blending: THREE.NormalBlending,
        uniforms: {
          uPhase: { value: phase },
          uTime: { value: 0 },
          uWaveAmp: { value: waveAmp },
          uFinSwing: { value: finSwing },
          uOpacity: { value: opacity },
          uWarm: { value: warm },
          uFogNear: { value: 7 },
          uFogFar: { value: 13 },
          uDeep: { value: new THREE.Vector3(0.024, 0.068, 0.158) },
          uMid: { value: new THREE.Vector3(0.09, 0.345, 0.66) },
          uRimCool: { value: new THREE.Vector3(0.68, 0.87, 1.0) },
          uRimWarm: { value: new THREE.Vector3(1.0, 0.82, 0.52) },
          uGold: { value: new THREE.Vector3(0.98, 0.8, 0.46) },
        },
      });

    const createStarMaterial = ({ phase, waveAmp, pointScale, opacity }) =>
      new THREE.ShaderMaterial({
        vertexShader: STAR_VERTEX,
        fragmentShader: STAR_FRAGMENT,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: phase },
          uWaveAmp: { value: waveAmp },
          uPointScale: { value: pointScale },
          uPxFactor: { value: 1000 },
          uOpacity: { value: opacity },
          uFogNear: { value: 7 },
          uFogFar: { value: 13 },
        },
      });

    const createLineMaterial = ({ phase, waveAmp, opacity, color }) =>
      new THREE.ShaderMaterial({
        vertexShader: LINE_VERTEX,
        fragmentShader: LINE_FRAGMENT,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: phase },
          uWaveAmp: { value: waveAmp },
          uOpacity: { value: opacity },
          uFogNear: { value: 7 },
          uFogFar: { value: 13 },
          uColor: { value: color },
        },
      });

    const allMaterials = [];

    const makeWhale = ({ isBig, phase, waveAmp, finSwing, opacity, warm, lineColor }) => {
      const group = new THREE.Group();
      const bodyMat = createWhaleMaterial({ phase, waveAmp, finSwing, opacity, warm });
      const starMat = createStarMaterial({ phase, waveAmp, pointScale: 1, opacity: 1 });
      const lineMat = createLineMaterial({ phase, waveAmp, opacity: 1, color: lineColor });
      allMaterials.push(bodyMat, starMat, lineMat);

      const mesh = new THREE.Mesh(bodyGeo, bodyMat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 2;
      group.add(mesh);

      const points = new THREE.Points(isBig ? bigStarGeo : calfStarGeo, starMat);
      points.frustumCulled = false;
      points.renderOrder = 3;
      group.add(points);

      const lines = new THREE.LineSegments(isBig ? bigLineGeo : calfLineGeo, lineMat);
      lines.frustumCulled = false;
      lines.renderOrder = 3;
      group.add(lines);

      // Soft volumetric aura
      const auraMat = new THREE.SpriteMaterial({
        map: glowTexture,
        color: 0x7fa9e8,
        transparent: true,
        opacity: isBig ? 0.42 : 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
      });
      const aura = new THREE.Sprite(auraMat);
      aura.scale.set(isBig ? 2.35 : 2.75, isBig ? 1.36 : 1.52, 1);
      aura.position.set(0, 0, -0.05);
      aura.renderOrder = 1;
      group.add(aura);

      group.userData = { bodyMat, starMat, lineMat, auraMat, phase, isBig };
      return group;
    };

    const bigWhale = makeWhale({
      isBig: true,
      phase: 0,
      waveAmp: 0.105,
      finSwing: 0.12,
      opacity: 1,
      warm: 0,
      lineColor: new THREE.Vector3(0.95, 0.79, 0.5),
    });
    const calf1 = makeWhale({
      isBig: false,
      phase: 1.7,
      waveAmp: 0.09,
      finSwing: 0.16,
      opacity: 0.94,
      warm: 0.15,
      lineColor: new THREE.Vector3(0.72, 0.84, 1.0),
    });
    const calf2 = makeWhale({
      isBig: false,
      phase: 3.25,
      waveAmp: 0.082,
      finSwing: 0.18,
      opacity: 0.9,
      warm: 0.1,
      lineColor: new THREE.Vector3(0.95, 0.79, 0.5),
    });

    const whaleRoot = new THREE.Group();
    whaleRoot.add(calf2, calf1, bigWhale);
    scene.add(whaleRoot);

    // Ambient 3D stardust (two depth layers)
    const buildDustGeometry = (count, seed, sizeMin, sizeMax, zMin, zMax, xSpan, ySpan) => {
      const rand = seededRandom(seed);
      const positions = [];
      const colors = [];
      const sizes = [];
      const twinkles = [];
      for (let i = 0; i < count; i += 1) {
        positions.push((rand() - 0.5) * xSpan, (rand() - 0.5) * ySpan, zMin + rand() * (zMax - zMin));
        const c = STAR_COLORS[Math.floor(rand() * STAR_COLORS.length)];
        colors.push(c[0], c[1], c[2]);
        sizes.push(sizeMin + Math.pow(rand(), 2.0) * (sizeMax - sizeMin));
        twinkles.push(0.5 + rand() * 1.8);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute("aColor", new THREE.Float32BufferAttribute(colors, 3));
      geo.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
      geo.setAttribute("aTwinkle", new THREE.Float32BufferAttribute(twinkles, 1));
      geo.setAttribute("aSpine", new THREE.Float32BufferAttribute(new Float32Array(count), 1));
      return geo;
    };

    const dustFarMat = createStarMaterial({ phase: 0, waveAmp: 0, pointScale: 1, opacity: 0.62 });
    allMaterials.push(dustFarMat);
    const dustFar = new THREE.Points(buildDustGeometry(220, 9921, 0.012, 0.042, -8, 4, 26, 15), dustFarMat);
    dustFar.frustumCulled = false;
    dustFar.renderOrder = 0;
    scene.add(dustFar);

    const dustNearMat = createStarMaterial({ phase: 0, waveAmp: 0, pointScale: 1, opacity: 0.55 });
    allMaterials.push(dustNearMat);
    const dustNear = new THREE.Points(buildDustGeometry(34, 8821, 0.028, 0.085, 6.6, 8.8, 16, 9), dustNearMat);
    dustNear.frustumCulled = false;
    dustNear.renderOrder = 5;
    scene.add(dustNear);

    // Star-dust wake trailing behind the whale family along the path
    const WAKE_BIG = 72;
    const WAKE_CALF1 = 32;
    const WAKE_CALF2 = 24;
    const wakeCount = WAKE_BIG + WAKE_CALF1 + WAKE_CALF2;
    const wakeRand = seededRandom(55103);
    const wakeDefs = [];
    const wakePalette = [STAR_COLORS[1], STAR_COLORS[3], STAR_COLORS[0], STAR_COLORS[2]];
    const pushWakeDefs = (count, member, backMax, sizeMax) => {
      for (let i = 0; i < count; i += 1) {
        wakeDefs.push({
          member,
          back: 0.25 + Math.pow(wakeRand(), 0.8) * backMax,
          radial: 0.04 + wakeRand() * 0.3,
          angle: wakeRand() * Math.PI * 2,
          spin: (wakeRand() - 0.5) * 1.5,
          size: 0.012 + Math.pow(wakeRand(), 1.8) * sizeMax,
          twinkle: 0.7 + wakeRand() * 1.7,
          color: wakePalette[Math.floor(wakeRand() * wakePalette.length)],
          drift: wakeRand() * 0.35,
        });
      }
    };
    pushWakeDefs(WAKE_BIG, 0, 3.8, 0.038);
    pushWakeDefs(WAKE_CALF1, 1, 2.0, 0.03);
    pushWakeDefs(WAKE_CALF2, 2, 1.6, 0.026);

    const wakePositions = new Float32Array(wakeCount * 3);
    const wakeColors = new Float32Array(wakeCount * 3);
    const wakeSizes = new Float32Array(wakeCount);
    const wakeTwinkles = new Float32Array(wakeCount);
    const wakeSpines = new Float32Array(wakeCount);
    wakeDefs.forEach((d, i) => {
      wakeColors.set(d.color, i * 3);
      wakeSizes[i] = d.size;
      wakeTwinkles[i] = d.twinkle;
    });
    const wakeGeo = new THREE.BufferGeometry();
    wakeGeo.setAttribute("position", new THREE.BufferAttribute(wakePositions, 3));
    wakeGeo.setAttribute("aColor", new THREE.BufferAttribute(wakeColors, 3));
    wakeGeo.setAttribute("aSize", new THREE.BufferAttribute(wakeSizes, 1));
    wakeGeo.setAttribute("aTwinkle", new THREE.BufferAttribute(wakeTwinkles, 1));
    wakeGeo.setAttribute("aSpine", new THREE.BufferAttribute(wakeSpines, 1));
    const wakeMat = createStarMaterial({ phase: 0, waveAmp: 0, pointScale: 1, opacity: 1.0 });
    allMaterials.push(wakeMat);
    const wakePoints = new THREE.Points(wakeGeo, wakeMat);
    wakePoints.frustumCulled = false;
    wakePoints.renderOrder = 1;
    scene.add(wakePoints);

    let curve = null;
    let curveLength = 1;
    const bigScale = 3.1;
    let loopDuration = 58;
    let nearDist = 6;
    let startU = 0;
    const upVec = new THREE.Vector3(0, 1, 0);
    const tmpPoint = new THREE.Vector3();
    const tmpPoint2 = new THREE.Vector3();
    const tmpTan = new THREE.Vector3();
    const tmpTan2 = new THREE.Vector3();
    const tmpSide = new THREE.Vector3();
    const tmpUp = new THREE.Vector3();
    const tmpTurn = new THREE.Vector3();
    const tmpBankAxis = new THREE.Vector3(1, 0, 0);
    const tmpMat = new THREE.Matrix4();
    const tmpQuat = new THREE.Quaternion();
    const tmpQuatBank = new THREE.Quaternion();

    const rebuildScene = () => {
      const aspect = width / Math.max(1, height);
      const fovFactor = Math.tan(FOV_RAD / 2);
      const worldLength = LOCAL_LENGTH * bigScale;
      const targetFrac = aspect < 0.8 ? 0.84 : 0.62;
      nearDist = worldLength / (2 * fovFactor * aspect * targetFrac);
      const nearZ = 5.6;
      const camZ = nearZ + nearDist;
      camera.aspect = aspect;
      camera.fov = 42;
      camera.position.set(0, 1.24, camZ);
      camera.lookAt(0, 1.16, -0.4);
      camera.updateProjectionMatrix();

      const nearHalfW = fovFactor * nearDist * aspect;
      const bigHalfLen = worldLength * 0.5;
      const xExtent = nearHalfW + bigHalfLen * 0.96;
      const xScale = xExtent / 8.4;

      const pts = [
        new THREE.Vector3(8.4, 1.85, 5.0),
        new THREE.Vector3(4.5, 1.98, 5.5),
        new THREE.Vector3(0.0, 1.82, 5.65),
        new THREE.Vector3(-4.6, 1.45, 5.15),
        new THREE.Vector3(-8.0, 0.8, 2.4),
        new THREE.Vector3(-6.2, 0.56, 0.0),
        new THREE.Vector3(-1.4, 0.92, -0.6),
        new THREE.Vector3(3.9, 1.3, -0.2),
        new THREE.Vector3(7.8, 1.58, 2.0),
      ].map((p) => new THREE.Vector3(p.x * xScale, p.y, p.z));
      curve = new THREE.CatmullRomCurve3(pts, true, "centripetal", 0.5);
      curve.arcLengthDivisions = 500;
      curveLength = curve.getLength();
      loopDuration = width < 700 ? 48 : 58;
      startU = 0.05;

      const fogNear = nearDist + 1.3;
      const fogFar = camZ + 2.4;
      const pxFactor = ((height * dpr) / 2) / fovFactor;

      allMaterials.forEach((mat) => {
        if (mat.uniforms.uFogNear) mat.uniforms.uFogNear.value = fogNear;
        if (mat.uniforms.uFogFar) mat.uniforms.uFogFar.value = fogFar;
        if (mat.uniforms.uPxFactor) mat.uniforms.uPxFactor.value = pxFactor;
      });
    };

    const setWhaleTransform = (group, u, scaleFactor, extra, time) => {
      u = ((u % 1) + 1) % 1;
      const p = curve.getPointAt(u, tmpPoint);
      const tan = curve.getTangentAt(u, tmpTan).normalize();
      const tanB = curve.getTangentAt((u + 0.012) % 1, tmpTan2).normalize();
      tmpSide.crossVectors(tan, upVec);
      if (tmpSide.lengthSq() < 1e-6) tmpSide.set(0, 0, 1);
      tmpSide.normalize();
      tmpUp.crossVectors(tmpSide, tan).normalize();
      tmpMat.makeBasis(tan, tmpUp, tmpSide);
      tmpQuat.setFromRotationMatrix(tmpMat);

      const turn = tmpTurn.crossVectors(tan, tanB).dot(tmpUp);
      const bank =
        Math.max(-0.52, Math.min(0.52, -turn * 9.5)) +
        Math.sin(time * 0.42 + extra.phase) * 0.055;
      tmpQuatBank.setFromAxisAngle(tmpBankAxis, bank + extra.roll);
      tmpQuat.multiply(tmpQuatBank);
      group.quaternion.copy(tmpQuat);

      group.position.copy(p);
      if (extra.offsetUp) group.position.addScaledVector(tmpUp, extra.offsetUp);
      if (extra.offsetSide) group.position.addScaledVector(tmpSide, extra.offsetSide);
      group.scale.setScalar(bigScale * scaleFactor);
    };

    const updateWhales = (time) => {
      if (!curve) return;

      const uBig = (startU + time / loopDuration) % 1;
      const lag1 = 3.35 / curveLength;
      const lag2 = 5.4 / curveLength;
      const u1 = (((uBig - lag1) % 1) + 1) % 1;
      const u2 = (((uBig - lag2) % 1) + 1) % 1;

      const bob1 = Math.sin(time * 0.72 + 1.1) * 0.22;
      const bob2 = Math.sin(time * 0.62 + 2.4) * 0.26;

      setWhaleTransform(
        bigWhale,
        uBig,
        1,
        {
          phase: 0,
          roll: Math.sin(time * 0.4) * 0.035,
          offsetUp: Math.sin(time * 0.55) * 0.08,
          offsetSide: 0,
        },
        time,
      );
      setWhaleTransform(
        calf1,
        u1,
        0.46,
        {
          phase: 1.7,
          roll: Math.sin(time * 0.6 + 1.0) * 0.07,
          offsetUp: -0.55 + bob1,
          offsetSide: 0.16,
        },
        time,
      );
      setWhaleTransform(
        calf2,
        u2,
        0.35,
        {
          phase: 3.25,
          roll: Math.sin(time * 0.54 + 2.3) * 0.08,
          offsetUp: 0.36 + bob2,
          offsetSide: -0.14,
        },
        time,
      );

      // Update shader phases & rune breathing
      const pulse = 0.86 + 0.14 * Math.sin(time * 0.9);
      bigWhale.userData.bodyMat.uniforms.uPhase.value = time * 2.35;
      calf1.userData.bodyMat.uniforms.uPhase.value = time * 3.1 + 1.7;
      calf2.userData.bodyMat.uniforms.uPhase.value = time * 3.45 + 3.25;
      bigWhale.userData.starMat.uniforms.uPhase.value = time * 2.35;
      calf1.userData.starMat.uniforms.uPhase.value = time * 3.1 + 1.7;
      calf2.userData.starMat.uniforms.uPhase.value = time * 3.45 + 3.25;
      bigWhale.userData.lineMat.uniforms.uPhase.value = time * 2.35;
      calf1.userData.lineMat.uniforms.uPhase.value = time * 3.1 + 1.7;
      calf2.userData.lineMat.uniforms.uPhase.value = time * 3.45 + 3.25;
      bigWhale.userData.lineMat.uniforms.uOpacity.value = 0.6 * pulse;
      calf1.userData.lineMat.uniforms.uOpacity.value = 0.46 * pulse;
      calf2.userData.lineMat.uniforms.uOpacity.value = 0.42 * pulse;

      allMaterials.forEach((mat) => {
        if (mat.uniforms.uTime) mat.uniforms.uTime.value = time;
      });

      bigWhale.userData.starMat.uniforms.uPointScale.value = bigScale;
      calf1.userData.starMat.uniforms.uPointScale.value = bigScale * 0.46 * 1.22;
      calf2.userData.starMat.uniforms.uPointScale.value = bigScale * 0.35 * 1.28;

      // Wake particles follow the 3D curve behind each whale
      const memberU = [uBig, u1, u2];
      for (let i = 0; i < wakeDefs.length; i += 1) {
        const d = wakeDefs[i];
        const uu = (((memberU[d.member] - d.back / curveLength) % 1) + 1) % 1;
        curve.getPointAt(uu, tmpPoint2);
        const ang = d.angle + time * d.spin * 0.35;
        const rr = d.radial * (0.85 + 0.25 * Math.sin(time * 0.55 + d.angle));
        const ox = Math.cos(ang) * rr;
        const oy = Math.sin(ang) * rr + Math.sin(time * 0.45 + d.angle) * 0.08 + d.back * 0.035;
        const oz = Math.sin(ang * 0.7 + d.drift) * rr * 0.65;
        wakePositions[i * 3] = tmpPoint2.x + ox;
        wakePositions[i * 3 + 1] = tmpPoint2.y + oy;
        wakePositions[i * 3 + 2] = tmpPoint2.z + oz;
      }
      wakeGeo.attributes.position.needsUpdate = true;
    };

    const renderFrame = (time) => {
      updateWhales(time);
      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;
      camera.position.x = pointer.x * 0.42;
      camera.position.y = 1.24 - pointer.y * 0.22;
      camera.lookAt(0, 1.16, -0.4);
      renderer.render(scene, camera);
    };

    const tick = (now) => {
      if (!running) return;
      if (!startedAt) startedAt = now;
      const time = (now - startedAt) / 1000;
      renderFrame(time);
      rafId = window.requestAnimationFrame(tick);
    };

    const drawStatic = () => {
      if (!curve) return;
      renderFrame(loopDuration * 0.168);
    };

    const start = () => {
      window.cancelAnimationFrame(rafId);
      if (reduced) {
        drawStatic();
        return;
      }
      startedAt = 0;
      running = true;
      rafId = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      running = false;
      window.cancelAnimationFrame(rafId);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      rebuildScene();
      if (reduced) drawStatic();
    };

    const onPointerMove = (event) => {
      pointer.tx = (event.clientX / width - 0.5) * 2;
      pointer.ty = (event.clientY / height - 0.5) * 2;
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    const onMotionChange = () => {
      reduced = motionQuery.matches;
      start();
    };

    resize();
    // Pre-warm wake positions once before first render
    updateWhales(0);
    start();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    motionQuery.addEventListener("change", onMotionChange);

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery.removeEventListener("change", onMotionChange);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      glowTexture.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className={`arcane-whales ${className}`.trim()} aria-hidden="true" />;
}