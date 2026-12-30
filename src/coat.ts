import * as T from "three";
import { profile as prefs, presets } from "./day";

// A shared set of bind poses keeps the hair roots on the deforming skin.
function spine(
  surface: T.BufferGeometry,
  coat: T.BufferGeometry,
  material: T.MeshStandardMaterial,
  parent: T.Group,
) {
  const hips = new T.Bone(),
    middle = new T.Bone(),
    chest = new T.Bone();
  hips.name = "Pelvis";
  middle.name = "Spine";
  chest.name = "Shoulders";
  hips.position.z = 0.12;
  middle.position.z = -0.12;
  chest.position.z = -0.12;
  hips.add(middle);
  middle.add(chest);
  function weighted(g: T.BufferGeometry) {
    const p = g.attributes.position,
      weights = new Float32Array(p.count * 4),
      bones = new Uint16Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i);
      const front = T.MathUtils.smoothstep(-z, 0, 0.14),
        back = T.MathUtils.smoothstep(z, 0, 0.14);
      weights.set([back, 1 - front - back, front, 0], i * 4);
      bones.set([0, 1, 2, 0], i * 4);
    }
    g.setAttribute("skinIndex", new T.Uint16BufferAttribute(bones, 4));
    g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
    const mesh = new T.SkinnedMesh(g, material);
    mesh.frustumCulled = false;
    return mesh;
  }
  const skin = weighted(surface),
    fuzz = weighted(coat);
  skin.add(hips);
  parent.add(skin, fuzz);
  skin.bind(new T.Skeleton([hips, middle, chest]));
  fuzz.bind(skin.skeleton, skin.bindMatrix);
  function bend(roll: number, arch: number, turn: number) {
    hips.rotation.set(-arch * 0.32, turn * 0.38, roll * 0.58);
    middle.rotation.set(arch, -turn * 0.84, -roll);
    chest.rotation.set(-arch * 0.87, turn * 0.64, -roll * 0.63);
  }
  return { skin, fuzz, bend };
}

const tau = Math.PI * 2;
type Part = "body" | "head" | "tail";
const textures = new Map<string, T.CanvasTexture>();
function furMap(part: Part, cow = false) {
  const key = part + String(cow);
  if (textures.has(key)) return textures.get(key)!;
  const c = document.createElement("canvas"),
    w = (c.width = 1024),
    h = (c.height = 512);
  const ctx = c.getContext("2d")!,
    image = ctx.createImageData(w, h);
  let seed = 15;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  // Circumference is continuous across the belly seam. Patterns live in coat coordinates.
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const z = (2 * i) / w - 1,
        a = tau * (j / h - 0.5),
        x = Math.sin(a),
        y = Math.cos(a);
      const u =
        z +
        0.016 * Math.sin(a * 11 + z * 21) +
        0.008 * Math.sin(a * 18 - z * 39);
      const v = y + 0.027 * Math.sin(z * 17 + a * 6) + 0.017 * Math.cos(z * 42);
      let edge = 0,
        stripe = 0;
      if (part === "body") {
        if (x < 0) {
          const heartX = (u - 0.14) / 0.415,
            heartY = (v - 0.08) / 0.56;
          edge =
            1 -
            heartX ** 2 -
            (heartY - 0.57 * Math.pow(Math.abs(heartX), 0.61)) ** 2;
        } else
          edge = Math.max(
            1 - ((u + 0.12) / 0.29) ** 2 - ((v - 0.07) / 0.56) ** 2,
            1 - ((u - 0.34) / 0.31) ** 2 - ((v - 0.16) / 0.55) ** 2,
          );
        edge = Math.max(
          edge,
          1 - ((u + 0.56) / 0.18) ** 2 - ((v - 0.8) / 0.36) ** 2,
          1 - ((u - 0.69) / 0.24) ** 2 - ((v - 1) / 0.28) ** 2,
        );
        stripe = Math.sin(38 * u + v * 2.8 + Math.sin(9 * u + v * 3));
      } else if (part === "head") {
        edge = Math.min(
          (v - 0.31 + u * 0.33) * 3.5,
          (Math.abs(x) - 0.245 + u * 0.08) * 5,
          (u + 0.86) * 8,
        );
        stripe = Math.sin(
          14 * a +
            3 * z +
            1.2 * Math.sin(8 * u + a) +
            0.58 * Math.sin(17 * u + 2 * a),
        );
      } else {
        edge = 1;
        stripe = Math.cos(
          u * 14 + 0.45 * Math.sin(a * 2) + 0.35 * Math.sin(u * 6),
        );
      }
      if (cow) {
        if (part === "head")
          edge = Math.min(
            (v - 0.62) * 6,
            (1 -
              ((u - 0.29) / 0.67) ** 2 -
              ((x - 0.018 * Math.sin(u * 14)) / 0.31) ** 2) *
              1.65,
          );
        else if (part === "body")
          edge =
            Math.max(
              1 - ((u - 0.45) / 0.38) ** 2 - ((v - 0.48) / 0.82) ** 2,
              1 - ((u + 0.4) / 0.328) ** 2 - ((v + 0.06) / 0.64) ** 2,
              1 - ((u + 0.06) / 0.22) ** 2 - ((v - 0.97) / 0.4) ** 2,
            ) +
            0.15 * Math.cos(13 * a - 9 * u);
      }
      const blend = T.MathUtils.smoothstep(
        edge + (rnd() - 0.5) * 0.42,
        -0.32,
        0.32,
      );
      const tabby = cow
        ? 36 + 4 * Math.sin(28 * u)
        : part === "tail" && u > 0.78
          ? 39
          : 121 -
            55 * T.MathUtils.smoothstep(stripe, -0.34, 0.83) +
            11 * Math.cos(70 * u + 6 * v);
      const noise = (rnd() - 0.5) * (15 + blend * 46) - Math.max(0, -y) * 22;
      const pos = (j * w + i) * 4;
      for (let m = 0; m < 3; m++)
        image.data[pos + m] =
          (1 - blend) * [255, 249, 240][m] +
          blend * (tabby - (cow ? [4, 5, 0] : [0, 14, 25])[m]) +
          noise;
      image.data[pos + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
  // Overlapping tapered colour strokes soften boundaries along the direction of growth.
  for (let n = 0; n < 68000; n++) {
    const i = Math.floor(rnd() * w),
      j = Math.floor(rnd() * h),
      pos = (j * w + i) * 4;
    const length = 5 + rnd() * 30,
      drift =
        (j / h - 0.5) * 12 +
        Math.sin(i * 0.032 + j * 0.07) * 1.8 +
        (rnd() - 0.5) * 4;
    ctx.strokeStyle =
      "rgba(" +
      image.data[pos] +
      "," +
      image.data[pos + 1] +
      "," +
      image.data[pos + 2] +
      ",.56)";
    ctx.lineWidth = 0.28 + rnd() * 0.54;
    ctx.beginPath();
    ctx.moveTo(i, j);
    ctx.lineTo(i + length, j + drift);
    ctx.stroke();
  }
  const map = new T.CanvasTexture(c);
  map.flipY = false;
  map.colorSpace = T.SRGBColorSpace;
  map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  textures.set(key, map);
  return map;
}
// Seamless fine ridges follow the long axis of the coat. Mip levels filter
// individual fibres at a distance instead of sparkling as the camera turns.
let grain: T.DataTexture | undefined;
export function furNormals() {
  if (grain) return grain;
  const n = 256,
    data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = (tau * x) / n,
        v = (tau * y) / n;
      const a =
        39 * v +
        1.25 * Math.sin(3 * u + 4 * v) +
        0.52 * Math.sin(8 * u - 7 * v);
      const b =
        79 * v + 2 * Math.sin(5 * u + v) + 0.7 * Math.cos(11 * u - 6 * v);
      const dy =
        0.42 * Math.sin(a) +
        0.33 * Math.sin(b) +
        0.1 * Math.cos(19 * v + 5 * u);
      const dx = 0.1 * Math.sin(a + u) + 0.055 * Math.cos(b - 3 * u);
      const i = (y * n + x) * 4;
      data[i] = 128 + 126 * dx;
      data[i + 1] = 128 + 126 * dy;
      data[i + 2] = 128 + 126 * Math.sqrt(1 - dy * dy - dx * dx);
      data[i + 3] = 255;
    }
  grain = new T.DataTexture(data, n, n);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.generateMipmaps = true;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.anisotropy = 4;
  grain.needsUpdate = true;
  return grain;
}
export function coat(
  parent: T.Group,
  part: "body" | "head",
  cow = false,
  lopi = false,
) {
  const torso = part === "body";
  // Longitudinal profiles describe the neck, shoulder, flank, haunch and skull.
  const profile = torso
    ? [
        [-0.209, 0, 0, 0.02],
        [-0.189, 0.055, 0.074, 0.018],
        [-0.133, 0.088, 0.112, 0.003],
        [-0.068, 0.083, 0.099, 0.002],
        [0.025, 0.081, 0.092, 0.003],
        [0.116, 0.098, 0.108, 0.006],
        [0.166, 0.081, 0.088, 0.006],
        [0.2, 0.042, 0.047, 0.005],
        [0.209, 0, 0, 0.006],
      ]
    : [
        [-0.125, 0, 0, -0.03],
        [-0.111, 0.046, 0.046, -0.024],
        [-0.088, 0.084, 0.073, -0.011],
        [-0.056, 0.109, 0.092, 0.001],
        [-0.005, 0.12, 0.104, 0.005],
        [0.049, 0.112, 0.096, 0.007],
        [0.089, 0.077, 0.068, 0.006],
        [0.111, 0, 0, 0.005],
      ];
  if (torso && lopi) {
    // Lift the underside more than the back, retaining the shoulder and hip joints.
    for (const row of profile) {
      const waist = Math.exp(-(((row[0] - 0.015) / 0.102) ** 2));
      row[1] *= 1 - 0.12 * waist;
      const tuck = row[2] * 0.105 * waist;
      row[2] -= tuck;
      row[3] += tuck * 0.82;
    }
  }
  const g = new T.PlaneGeometry(1, 1, 80, 80),
    pos = g.attributes.position,
    uv = g.attributes.uv;
  const curve = new T.CatmullRomCurve3(
    profile.map(([z, r, h]) => new T.Vector3(z, r, h)),
  );
  const centers = new T.CatmullRomCurve3(
    profile.map(([z, , , y]) => new T.Vector3(z, y, 0)),
  );
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i),
      a = (v - 0.5) * tau,
      p = curve.getPoint(u),
      y = centers.getPoint(u).y;
    if (cow && !torso)
      p.z +=
        0.009 *
        Math.exp(-((Math.sin(a) / 0.2) ** 2) - ((u - 0.62) / 0.28) ** 4) *
        Math.max(0, Math.cos(a));
    const cheek = torso ? 1 : 1 - 0.09 * Math.cos(a);
    pos.setXYZ(i, p.y * Math.sin(a) * cheek, p.z * Math.cos(a) + y, p.x);
  }
  g.computeVertexNormals();
  const map = furMap(part, cow),
    mat = new T.MeshStandardMaterial({
      map,
      roughness: 0.88,
      side: T.DoubleSide,
    });
  let seed = cow ? 13 : 31;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wetDelta: number[] = [];

  // Fine edge hairs share the coat UVs so even a close side view keeps the tabby pattern.
  const coords: number[] = [],
    normals: number[] = [],
    tex: number[] = [],
    normal = g.attributes.normal;
  for (let k = 0; k < 23000; k++) {
    const i = Math.floor(rnd() * (pos.count - 82)),
      u = uv.getX(i),
      v = uv.getY(i);
    if (u < 0.08 || u > 0.95 || (!torso && u < 0.34)) continue;
    const p = new T.Vector3()
      .fromBufferAttribute(pos, i)
      .lerp(new T.Vector3().fromBufferAttribute(pos, i + 1), rnd());
    const n = new T.Vector3().fromBufferAttribute(normal, i);
    if (n.x * p.x + n.y * p.y < 0) n.negate();
    const tangent = new T.Vector3(-n.y, n.x, 0);
    p.addScaledVector(tangent, (rnd() - 0.5) * 0.009);
    for (const j of [-1, 1, 0]) {
      const q = p.clone().addScaledVector(tangent, j * 0.00068);
      if (!j) {
        q.addScaledVector(n, 0.001 + rnd() * 0.004);
        q.z += 0.003 + rnd() * 0.006;
      }
      wetDelta.push(
        (p.x - q.x) * 0.62,
        (p.y - q.y) * 0.62 - (j ? 0 : 0.0016),
        0,
      );
      coords.push(q.x, q.y, q.z);
      normals.push(n.x, n.y, n.z);
      tex.push(u, v);
    }
  }
  const hair = new T.BufferGeometry();
  for (const [key, arr, size] of [
    ["position", coords, 3],
    ["normal", normals, 3],
    ["uv", tex, 2],
  ] as const)
    hair.setAttribute(key, new T.Float32BufferAttribute(arr, size));
  hair.morphTargetsRelative = true;
  hair.morphAttributes.position = [new T.Float32BufferAttribute(wetDelta, 3)];
  const rig = torso ? spine(g, hair, mat, parent) : null;
  const skin = rig?.skin ?? new T.Mesh(g, mat),
    fuzz = rig?.fuzz ?? new T.Mesh(hair, mat);
  if (!rig) parent.add(skin, fuzz);
  // The normals on both sides of a hair point away from the skin. Flipping
  // them with the triangle winding creates tiny black flashes on white fur.
  const fibre = mat.clone();
  fibre.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      T.ShaderChunk.normal_fragment_begin.replace(
        "normal *= faceDirection;",
        "",
      ),
    );
  };
  fuzz.material = fibre;
  if (prefs.graphics > 0) {
    mat.normalMap = furNormals();
    mat.normalScale.setScalar(0.25);
  }
  skin.castShadow = skin.receiveShadow = true;
  const count = Math.floor(coords.length / 9);
  return {
    bend: rig?.bend,
    finish(wet: number) {
      const amount = presets[prefs.graphics].fur;
      fuzz.visible = amount > 0;
      hair.setDrawRange(0, Math.floor(count * amount) * 3);
      fuzz.morphTargetInfluences![0] = wet;
      mat.color.setRGB(1 - 0.31 * wet, 1 - 0.28 * wet, 1 - 0.24 * wet);
      mat.roughness = 0.88 - 0.53 * wet;
      fibre.color.copy(mat.color);
      fibre.roughness = 0.94 - 0.38 * wet;
    },
  };
}
export function tail(body: T.Group, cow = false) {
  const g = new T.PlaneGeometry(1, 1, 40, 18),
    pos = g.attributes.position;
  const mesh = new T.SkinnedMesh(
    g,
    new T.MeshStandardMaterial({
      map: furMap("tail", cow),
      normalMap: prefs.graphics > 0 ? furNormals() : null,
      normalScale: new T.Vector2(0.21, 0.21),
      side: T.DoubleSide,
    }),
  );
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  body.add(mesh);
  const q = new T.Vector3(),
    across = new T.Vector3(),
    up = new T.Vector3(),
    tangent = new T.Vector3(),
    center = new T.Vector3();
  const rings = Array.from({ length: 19 }, (_, i) => [
    Math.cos((tau * i) / 18),
    Math.sin((tau * i) / 18),
  ]);
  const normal = g.attributes.normal;
  // Ring pairs share a joint. Intermediate vertices blend between adjacent bones.
  const joints = Array.from({ length: 21 }, (_, i) => {
    const joint = new T.Bone();
    joint.name = "Tail." + i;
    return joint;
  });
  joints.forEach((bone, i) => (i ? joints[i - 1] : mesh).add(bone));
  const indices = new Uint16Array(pos.count * 4),
    weights = new Float32Array(pos.count * 4);
  for (let i = 0; i <= 40; i++) {
    const radius =
      (0.026 - (0.006 * i) / 40) *
      Math.sqrt(1 - Math.max(0, (i - 37) / 3) ** 2);
    for (let j = 0; j <= 18; j++) {
      const k = j * 41 + i,
        [x, y] = rings[j];
      normal.setXYZ(k, x, y, 0);
      pos.setXYZ(k, x * radius, y * radius, i * 0.01);
      indices.set([i >> 1, Math.min(20, (i >> 1) + 1)], 4 * k);
      weights.set([1 - (i % 2) * 0.5, (i % 2) * 0.5], 4 * k);
    }
  }
  g.setAttribute("skinIndex", new T.BufferAttribute(indices, 4));
  g.setAttribute("skinWeight", new T.BufferAttribute(weights, 4));
  mesh.bind(
    new T.Skeleton(
      joints,
      joints.map((_, i) => new T.Matrix4().makeTranslation(0, 0, -i * 0.02)),
    ),
    new T.Matrix4(),
  );
  const parentInverse = new T.Quaternion(),
    rotation = new T.Quaternion(),
    basis = new T.Matrix4();
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0, 0.023, 0.15),
    new T.Vector3(0.027, 0.064, 0.229),
    new T.Vector3(),
    new T.Vector3(),
    new T.Vector3(),
  ]);
  path.arcLengthDivisions = 52;
  return (
    t: number,
    low: number,
    speed: number,
    turn: number,
    wet: number,
    sway: number,
    mood: number,
  ) => {
    mesh.material.roughness = 0.91 - 0.51 * wet;
    mesh.material.color.setScalar(1 - 0.28 * wet);
    mesh.rotation.y =
      -sway * 0.38 + (1 - low) * (1 - mood) * 0.26 * Math.sin(t * 6);
    low = Math.min(1, low + 0.42 * (1 - mood));
    path.points[2].set(
      0.062 + 0.05 * Math.sin(t * 2),
      0.19 - low * 0.172 - speed * 0.032,
      0.265 + low * 0.043,
    );
    path.points[3].set(
      0.047 + 0.085 * Math.sin(t * 2 - 0.52) + low * 0.117,
      0.285 - low * 0.322 - speed * 0.054,
      0.239 + low * 0.056,
    );
    path.points[4].set(
      0.006 + 0.1 * Math.sin(t * 2 - 1) + low * 0.192 - turn * 0.05,
      0.278 - low * 0.35 - speed * 0.05,
      0.166 + low * 0.014,
    );
    path.updateArcLengths();
    across.set(1, 0, 0);
    q.set(0, 0, 0);
    parentInverse.identity();
    joints.forEach((joint, i) => {
      path.getPointAt(i / 20, center);
      path.getTangentAt(i / 20, tangent);
      up.crossVectors(tangent, across).normalize();
      across.crossVectors(up, tangent).normalize();
      rotation.setFromRotationMatrix(basis.makeBasis(across, up, tangent));
      joint.position.copy(center).sub(q).applyQuaternion(parentInverse);
      joint.quaternion.multiplyQuaternions(parentInverse, rotation);
      q.copy(center);
      parentInverse.copy(rotation).invert();
    });
    mesh.scale.x = mesh.scale.y = 1 - 0.1 * wet;
  };
}
