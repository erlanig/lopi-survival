import {
  bakeFloor,
  depthAmount,
  floorUV,
  parallax,
  relief,
  updateRelief,
} from "./relief";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const library = new Map<string, T.CanvasTexture>();
export function texture(type: string) {
  if (library.has(type)) return library.get(type)!;
  const canvas = document.createElement("canvas"),
    size = (canvas.width = canvas.height = 512);
  const ctx = canvas.getContext("2d")!,
    data = ctx.createImageData(size, size);
  let seed = 77;
  function noise() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const lines = Array.from({ length: 512 }, () => noise());
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const a = x * 0.012272,
        b = y * 0.012272;
      const swirl =
        b +
        0.02 * Math.sin(a * 2 + b * 3) +
        0.012 * Math.cos(a + 9 * b) +
        0.041 * Math.sin(a + 4 * b) ** 7;
      const i = (y * size + x) * 4;
      const weft = Math.sin(a * 88) * Math.cos(b * 90);
      let l = 238 + noise() * 16;
      if (type === "wood")
        l =
          218 +
          8 * Math.sin(swirl * 19) +
          5 * Math.sin(swirl * 42) +
          6 * Math.cos(swirl * 6) +
          18 * lines[Math.floor(swirl * 81.49 + 512) % 512] +
          noise() * 17;
      if (type === "linen" || type === "check")
        l = 205 + weft * 23 + noise() * 46 + lines[y] * 11;
      if (type === "rug")
        l =
          164 +
          noise() * 82 +
          Math.sin(21 * a + Math.sin(13 * b)) * 9 +
          lines[x] * 17;
      const gingham =
        type === "check" ? (x % 128 < 64 ? 1 : 0) + (y % 128 < 64 ? 1 : 0) : 0;
      data.data[i] = l;
      data.data[i + 1] = l * (1 - gingham * 0.22);
      data.data[i + 2] = l * (1 - gingham * 0.17);
      data.data[i + 3] = 255;
    }
  ctx.putImageData(data, 0, 0);
  if (type === "rug")
    for (let n = 0; n < 31000; n++) {
      const x = noise() * size,
        y = noise() * size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + noise() * 6 - 2, y + noise() * 7);
      ctx.strokeStyle = noise() > 0.52 ? "#ffffff77" : "#8f4d4240";
      ctx.lineWidth = 1.24;
      ctx.stroke();
    }
  if (type === "sky") {
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, "#8bc5e1");
    sky.addColorStop(0.48, "#ffefd0");
    sky.addColorStop(1, "#7d9344");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 512);
    ctx.filter = "blur(7px)";
    for (let i = 0; i < 750; i++) {
      const x = noise() * 512,
        y = noise() * 512;
      if (y < 310 && x > 122 && x < 420) continue;
      ctx.fillStyle = [
        "#7c9a47bb",
        "#e8e58a88",
        "#56875ebb",
        "#e0b45c88",
        "#fffbceaa",
      ][i % 5];
      ctx.beginPath();
      ctx.arc(x, y, noise() * 24, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  library.set(type, map);
  return map;
}
export function contact(
  s: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  l: number,
  opacity = 0.44,
) {
  if (!library.has("shade")) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const c = canvas.getContext("2d")!;
    const grad = c.createRadialGradient(64, 64, 1, 64, 64, 64);
    grad.addColorStop(0, "#fff");
    grad.addColorStop(0.44, "#ffffffad");
    grad.addColorStop(1, "#ffffff00");
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
    library.set("shade", new T.CanvasTexture(canvas));
  }
  const shade = new T.Mesh(
    new T.PlaneGeometry(w, l),
    new T.MeshBasicMaterial({
      map: library.get("shade"),
      color: "#3f1820",
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.set(x, y, z);
  s.add(shade);
  return shade;
}
export function finish(scene: T.Scene) {
  const light = { value: 1 },
    drift = { value: 0 };
  const materials = new Map<string, T.MeshStandardMaterial>();
  scene.traverse((obj) => {
    if (
      !(obj instanceof T.Mesh) ||
      !(obj.material instanceof T.MeshStandardMaterial)
    )
      return;
    const m = obj.material,
      color = m.color.getHexString();
    const size = new T.Box3().setFromObject(obj).getSize(new T.Vector3());
    const isBoard = obj.position.y === -0.04 && obj.scale.x === 8;
    if (isBoard) floorUV(obj);
    const kind =
      isBoard || ["bd7853", "6b4340", "d3995b"].includes(color)
        ? "wood"
        : color === "ffeab3"
          ? "sky"
          : ["da607d", "ffbbbe", "f98ea4", "ffbcbd"].includes(color)
            ? "rug"
            : color === "fff1d7" && obj.position.y === 0.68
              ? "check"
              : ["87b2a0", "ef89a0", "efa08b", "ffc0a4", "e62b62"].includes(
                    color,
                  )
                ? "linen"
                : "wall";
    const rx = isBoard
      ? 4
      : kind === "wood" || kind === "sky" || kind === "check"
        ? 1
        : Math.max(1, Math.ceil(size.x * 1.85));
    const ry =
      kind === "wood" || kind === "sky" || kind === "check"
        ? 1
        : Math.max(1, Math.ceil(Math.max(size.z, size.y) * 1.85));
    const key = [color, kind, rx, ry, isBoard].join("_");
    if (!materials.has(key)) {
      const mat = m.clone(),
        map = texture(kind).clone();
      map.needsUpdate = true;
      map.repeat.set(rx, ry);
      mat.map = map;
      if (kind === "sky") {
        mat.emissiveMap = map;
        mat.emissive.set("#fff4cf");
        mat.emissiveIntensity = 1.16;
      }
      if (kind !== "sky" && kind !== "wall") {
        relief(mat, kind, map);
        mat.roughness = kind === "wood" ? 0.48 : 0.92;
      }
      if (isBoard) {
        mat.lightMap = bakeFloor();
        mat.lightMapIntensity = 1.18;
      }
      mat.onBeforeCompile = (shader) => {
        if (mat.normalMap) {
          shader.uniforms.reliefScale = depthAmount;
          shader.fragmentShader = parallax(shader.fragmentShader);
        }
        shader.uniforms.daylight = light;
        shader.uniforms.drift = drift;
        shader.vertexShader =
          "varying vec3 roomPoint;\n" +
          shader.vertexShader.replace(
            "#include <project_vertex>",
            "#include <project_vertex>\nroomPoint=(modelMatrix*vec4(transformed,1.)).xyz;",
          );
        shader.fragmentShader =
          "uniform float daylight, drift; varying vec3 roomPoint;\n" +
          shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
 vec3 p=roomPoint;
 float floorShade=smoothstep(0.,.49,p.y);
 float edge=min(4.-abs(p.x),4.5-abs(p.z+.5));
 float ao=.64+.36*smoothstep(0.,.55,edge+floorShade*.43);
 float distanceToWindow=3.9-p.x;
 vec2 pane=vec2(p.z-.36-(.29+drift)*distanceToWindow,p.y+.41*distanceToWindow-1.53);
 float blur=.024+.011*distanceToWindow;
 vec2 beam=smoothstep(vec2(.03-blur),vec2(.04+blur),abs(pane))*(1.-smoothstep(vec2(.92,.7)-blur,vec2(.92,.7)+blur,abs(pane)));
 float warmth=beam.x*beam.y*daylight;
 outgoingLight*=ao*(vec3(.83,.79,.79)+warmth*vec3(1.21,.83,.48));
 outgoingLight+=warmth*vec3(.085,.047,.015);
 #include <opaque_fragment>`,
          );
      };
      materials.set(key, mat);
    }
    obj.material = materials.get(key)!;
  });
  // Batch stationary repeated pieces without combining camera obstacles like the sofa and walls.
  const batches = new Map<T.Material, T.Mesh[]>();
  for (const obj of scene.children) {
    if (
      !(obj instanceof T.Mesh) ||
      ![
        "ded1db",
        "ffbcbd",
        "dc9e70",
        "dfa675",
        "e3aa7c",
        "d99c6a",
        "894330",
        "cfb7a7",
      ].includes(obj.material.color.getHexString())
    )
      continue;
    const batch = batches.get(obj.material) || [];
    batch.push(obj);
    batches.set(obj.material, batch);
  }
  for (const [mat, batch] of batches) {
    if (batch.length < 3) continue;
    const geom = mergeGeometries(
      batch.map((o) => {
        o.updateMatrix();
        return o.geometry.clone().applyMatrix4(o.matrix);
      }),
    );
    const merged = new T.Mesh(geom, mat);
    merged.receiveShadow = true;
    merged.castShadow = batch[0].castShadow;
    scene.remove(...batch);
    scene.add(merged);
  }
  for (const [x, z, w, l] of [
    [-1.6, 2.92, 3.64, 1.83],
    [-1.6, 2.12, 1, 0.83],
    [2.3, -3.87, 3.44, 2.51],
    [-0.86, -3.36, 2.02, 2.12],
    [-2.91, -4.21, 0.78, 0.68],
    [-2.02, -4.21, 0.78, 0.68],
    [2.94, 1.05, 1.4, 1.2],
    [1.54, -2.82, 1.4, 1.2],
    [0.58, -0.12, 0.88, 0.88],
    [-3.49, 3.35, 1, 0.95],
    [3.45, 3.37, 1, 0.95],
  ])
    contact(scene, x, 0.011, z, w, l);
  contact(scene, 0.93, 0.033, 1.7, 0.48, 0.38);
  const windows = [...materials.values()].filter((m) => m.emissiveMap);
  const warm = new T.Color("#fff4cf"),
    dusk = new T.Color("#526085");
  return (level: number, t: number, closed = false) => {
    drift.value = Math.sin(t * 0.008) * 0.07;
    updateRelief();
    light.value = T.MathUtils.lerp(
      light.value,
      level * (closed ? 0.12 : 1),
      0.16,
    );
    for (const pane of windows) {
      pane.emissive.copy(dusk).lerp(warm, level);
      pane.color.setRGB(
        0.075 + 0.925 * level,
        0.1 + 0.72 * level,
        0.19 + 0.29 * level,
      );
      pane.emissiveIntensity = 0.38 + level * 0.78;
    }
    for (const mat of materials.values())
      if (mat.lightMap) mat.lightMapIntensity = 1.18 * level;
  };
}
