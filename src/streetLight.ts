import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { depthAmount, parallax, relief, updateRelief } from "./relief";
import { butterfly } from "./atmosphere";
import { d, profile, presets } from "./day";

export function pavement(
  g: T.BufferGeometry,
  sidewalk: boolean,
  distance: number,
) {
  const n = 256,
    c = document.createElement("canvas");
  c.width = c.height = n;
  const ctx = c.getContext("2d")!,
    pixels = ctx.createImageData(n, n);
  let state = 83;
  for (let i = 0; i < n * n; i++) {
    state = (state * 16807) % 2147483647;
    const x = i % n,
      y = Math.floor(i / n);
    const seam =
      sidewalk && (y % 64 < 2 || (x + (Math.floor(y / 64) % 2) * 64) % 128 < 2);
    const k = seam ? 93 : sidewalk ? 190 + (state % 58) : 139 + (state % 107);
    pixels.data.set([k, k, k, 255], i * 4);
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  map.repeat.set(sidewalk ? 1 : 3, distance / (sidewalk ? 1.62 : 2.64));
  const uv: number[] = [];
  for (let i = 0; i <= 320; i++) uv.push(0, i / 320, 1, i / 320);
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("uv1", g.attributes.uv);
  // Bake diffuse contribution from lamps at both curbs into a separate UV set.
  const data = new Uint8Array(32 * 512 * 4);
  for (let j = 0; j < 512; j++)
    for (let i = 0; i < 32; i++) {
      const x = (i / 31 - 0.5) * 8,
        z = (((j / 511) * distance) % 17) - 8.5;
      const light =
        104 *
        (1 / (1 + ((x - 4) ** 2 + z * z) / 12) +
          1 / (1 + ((x + 4) ** 2 + z * z) / 12));
      data.set([light, light * 0.79, light * 0.54, 255], 4 * (32 * j + i));
    }
  const baked = new T.DataTexture(data, 32, 512);
  baked.channel = 1;
  baked.magFilter = baked.minFilter = T.LinearFilter;
  baked.needsUpdate = true;
  const mat = new T.MeshStandardMaterial({
    map,
    lightMap: baked,
    lightMapIntensity: 1.6,
    color: sidewalk ? "#e0cbb0" : "#686a76",
    roughness: 0.77,
    side: T.DoubleSide,
  });
  relief(mat, sidewalk ? "paving" : "asphalt", map);
  mat.normalScale.setScalar(sidewalk ? 0.33 : 0.18);
  mat.onBeforeCompile = (s) => {
    s.uniforms.reliefScale = depthAmount;
    s.fragmentShader = parallax(s.fragmentShader);
  };
  return mat;
}
export function streetscape(
  scene: T.Scene,
  sun: T.DirectionalLight,
  fill: T.HemisphereLight,
) {
  const daylight = { value: 1 },
    elapsed = { value: 0 };
  scene.add(sun.target);
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    bottom: -14,
    top: 14,
    near: 0.4,
    far: 75,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.02;
  sun.shadow.bias = -0.0004;
  const atlas = butterfly();
  const swarm = Array.from({ length: 5 }, (_, i) => {
    const map = atlas.clone();
    map.needsUpdate = true;
    const o = new T.Sprite(
      new T.SpriteMaterial({
        map,
        alphaTest: 0.43,
        transparent: false,
        color: i % 2 ? "#ffbb84" : "#fff9e2",
      }),
    );
    o.scale.setScalar(0.24);
    scene.add(o);
    return o;
  });
  const puddle = new Reflector(new T.CircleGeometry(1, 42), {
    textureWidth: 256,
    textureHeight: 128,
    multisample: 0,
    color: 0x95b4ce,
    clipBias: 0.001,
  });
  puddle.rotation.x = -Math.PI / 2;
  puddle.scale.set(1.12, 2.7, 1);
  const mat = puddle.material as T.ShaderMaterial;
  mat.transparent = true;
  mat.depthWrite = false;
  mat.fragmentShader = mat.fragmentShader
    .replace(
      "#include <opaque_fragment>",
      "#include <opaque_fragment>\n gl_FragColor.a=.43;",
    )
    .replace(
      "#include <tonemapping_fragment>",
      "gl_FragColor.a=.43;\n#include <tonemapping_fragment>",
    );
  scene.add(puddle);
  const lamp = new T.PointLight("#ffe5ad", 0, 13, 1.6);
  scene.add(lamp);
  const drops = new Float32Array(600 * 6);
  const lines = new T.BufferGeometry();
  lines.setAttribute("position", new T.BufferAttribute(drops, 3));
  const rain = new T.LineSegments(
    lines,
    new T.LineBasicMaterial({
      color: "#cbe7ff",
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
  );
  rain.frustumCulled = false;
  scene.add(rain);
  const glass = new Set<T.MeshStandardMaterial>();
  const surfaces: T.MeshStandardMaterial[] = [];
  scene.traverse((o) => {
    if (
      o instanceof T.Mesh &&
      !(o instanceof Reflector) &&
      o.material.isMeshStandardMaterial
    ) {
      if (
        ["395669", "4d686e", "497084"].includes(
          o.material.color.getHexString(),
        )
      ) {
        o.material = o.material.clone();
        glass.add(o.material);
      }
      o.receiveShadow = true;
      if (o.material.lightMap) surfaces.push(o.material);
      else o.castShadow = true;
    }
  });
  return {
    daylight,
    elapsed,
    puddle,
    update(position: T.Vector3, dir: number, s: number, t: number) {
      updateRelief();
      elapsed.value = t;
      const minutes = (300 + d.t + t) % 1440;
      const day = (daylight.value =
        0.12 +
        0.88 *
          T.MathUtils.smoothstep(
            Math.sin(((minutes - 360) * Math.PI) / 720),
            -0.17,
            0.28,
          ));
      const wet = (d.t + t) % 720 > 480;
      rain.visible = wet;
      if (wet) {
        rain.position.copy(position);
        for (let j = 0; j < drops.length; j += 6) {
          const x = ((j * 1.314) % 20) - 10,
            z = ((j * 0.397) % 20) - 10,
            y = 9 - ((j * 0.813 + t * 9) % 10);
          drops[j] = x;
          drops[j + 1] = y;
          drops[j + 2] = z;
          drops[j + 3] = x + 0.03;
          drops[j + 4] = y - 0.21;
          drops[j + 5] = z;
        }
        lines.attributes.position.needsUpdate = true;
      }
      for (const m of glass)
        m.emissive
          .setRGB(0.86, 0.43, 0.15)
          .multiplyScalar((1 - day) ** 3 * 0.56);
      for (const m of surfaces) m.roughness = wet ? 0.24 : 0.82;
      if (wet) daylight.value *= 0.68;
      sun.intensity = day * (wet ? 0.75 : 2.48);
      fill.intensity = 0.56 + day * 1.09;
      fill.color.set("#819ad1").lerp(new T.Color("#fff6e8"), day);
      sun.color.set("#ffba7e").lerp(new T.Color("#fff0dc"), day);
      (scene.fog as T.Fog).color
        .set("#283758")
        .lerp(new T.Color("#d9e9ea"), day);
      const size = presets[profile.graphics].shadow;
      sun.castShadow = size > 0;
      if (size && sun.shadow.mapSize.x !== size) {
        sun.shadow.dispose();
        sun.shadow.map = null;
        sun.shadow.mapSize.set(size, size);
      }
      sun.target.position.copy(position);
      sun.target.position.x -= Math.sin(dir) * 6;
      sun.target.position.z -= Math.cos(dir) * 6;
      sun.target.position
        .multiplyScalar(24)
        .round()
        .multiplyScalar(1 / 24);
      sun.position
        .copy(sun.target.position)
        .add(new T.Vector3(-14, 13 + day * 10, 10));
      lamp.position.copy(position);
      lamp.position.y += 2;
      lamp.intensity = (1 - day) * 9;
      for (const m of surfaces) m.lightMapIntensity = 1 + (1 - day) * 6;
      swarm.forEach((o, i) => {
        const a = i * 2.15;
        o.position.set(
          position.x -
            5 * Math.cos(dir) -
            Math.sin(dir) * (3 + i * 1.6) +
            Math.cos(a + t),
          position.y + 1 + Math.sin(t * 2 + i) * 0.38,
          position.z +
            5 * Math.sin(dir) -
            Math.cos(dir) * (3 + i * 1.6) +
            Math.sin(a + t),
        );
        o.material.map!.offset.x = (Math.floor(t * 22 + i) % 8) / 8;
        o.visible = !wet && day > 0.38 && profile.graphics > 0;
      });
      puddle.visible = profile.graphics >= 2 && Math.abs(s - 23) < 25;
    },
    dispose() {
      lines.dispose();
      rain.material.dispose();
      sun.shadow.dispose();
      atlas.dispose();
      swarm.forEach((o) => {
        o.material.map?.dispose();
        o.material.dispose();
      });
      puddle.dispose();
      for (const m of surfaces) {
        m.lightMap?.dispose();
        m.normalMap?.dispose();
      }
    },
  };
}
