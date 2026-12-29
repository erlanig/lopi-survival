import * as T from "three";
import { profile } from "./day";
const maps = new Map<string, T.DataTexture>();
// The alpha channel carries linear height. Wrap the finite differences at tile seams.
export function relief(
  mat: T.MeshStandardMaterial,
  kind: string,
  map: T.CanvasTexture,
) {
  let base = maps.get(kind);
  if (!base) {
    const c = map.image as HTMLCanvasElement,
      n = c.width,
      p = c.getContext("2d")!.getImageData(0, 0, n, n).data;
    const out = new Uint8Array(n * n * 4);
    const height = (x: number, y: number) =>
      p[4 * (((x + n) % n) + ((y + n) % n) * n)] / 255;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const dx = (height(x - 1, y) - height(x + 1, y)) * 2.3,
          dy = (height(x, y + 1) - height(x, y - 1)) * 2.3;
        const inv = 127 / Math.hypot(dx, dy, 1),
          j = 4 * (x + n * y);
        out[j] = 128 + dx * inv;
        out[j + 1] = 128 + dy * inv;
        out[j + 2] = 128 + inv;
        out[j + 3] = Math.min(255, Math.max(0, (height(x, y) - 0.58) * 680));
      }
    base = new T.DataTexture(out, n, n);
    base.wrapS = base.wrapT = T.RepeatWrapping;
    base.flipY = true;
    base.generateMipmaps = true;
    base.minFilter = T.LinearMipmapLinearFilter;
    base.magFilter = T.LinearFilter;
    base.anisotropy = 4;
    base.needsUpdate = true;
    maps.set(kind, base);
  }
  mat.normalMap = base.clone();
  mat.normalMap.repeat.copy(map.repeat);
  mat.normalMap.needsUpdate = true;
  mat.normalScale.setScalar(kind === "wood" ? 0.44 : 0.62);
}
export const depthAmount = { value: 0 };
export function updateRelief() {
  depthAmount.value = profile.graphics >= 2 ? 0.009 : 0;
}
export function parallax(source: string) {
  return (
    "uniform float reliefScale;\n" +
    source
      .replace(
        "#include <map_fragment>",
        `
 vec2 offsetUV=vec2(0.);
 if(reliefScale>0.){
 vec3 V=normalize(vViewPosition);
 mat3 basis=getTangentFrame(-vViewPosition,normalize(vNormal),vNormalMapUv);
 vec3 eye=V*basis;
 float h=texture2D(normalMap,vNormalMapUv).a-.5;
 offsetUV=eye.xy/max(.42,abs(eye.z))*reliefScale*h*(1.-smoothstep(1.5,5.,length(vViewPosition)));
 }
 ` + T.ShaderChunk.map_fragment.replace("vMapUv", "(vMapUv+offsetUV)"),
      )
      .replace(
        "#include <normal_fragment_maps>",
        T.ShaderChunk.normal_fragment_maps.replace(
          "vNormalMapUv",
          "(vNormalMapUv+offsetUV)",
        ),
      )
  );
}
let baked: T.DataTexture | undefined;
// Static diffuse window bounce, integrated across each pane and occluded by room partitions.
export function bakeFloor() {
  if (baked) return baked;
  const w = 128,
    h = 144,
    data = new Uint8Array(w * h * 4);
  for (let v = 0; v < h; v++)
    for (let u = 0; u < w; u++) {
      const x = (u + 0.5) / 16 - 4,
        z = (v + 0.5) / 16 - 5;
      let e = 0;
      for (let j = -3; j <= 3; j++) {
        const a = j * 0.26;
        const sample = (dx: number, dz: number, cos: number) =>
          (0.95 * Math.max(0, cos)) / (dx * dx + dz * dz + 2.1) ** 2;
        if (z > -0.65)
          e +=
            sample(4 - x, z - 0.36 - a, 4 - x) +
            sample(x - 1.97 - a, 4 - z, 4 - z);
        else e += sample(x - (x < 0 ? -2 : 2) - a, z + 5, z + 5);
      }
      const value = Math.min(1, e * 1.55);
      data.set([255 * value, 196 * value, 129 * value, 255], 4 * (v * w + u));
    }
  baked = new T.DataTexture(data, w, h);
  baked.channel = 1;
  baked.magFilter = baked.minFilter = T.LinearFilter;
  baked.needsUpdate = true;
  return baked;
}
export function floorUV(obj: T.Mesh) {
  obj.geometry = obj.geometry.clone();
  const p = obj.geometry.attributes.position,
    uv = new Float32Array(p.count * 2);
  obj.updateMatrix();
  const v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(obj.matrix);
    uv[2 * i] = (v.x + 4) / 8;
    uv[2 * i + 1] = (v.z + 5) / 9;
  }
  obj.geometry.setAttribute("uv1", new T.BufferAttribute(uv, 2));
}
