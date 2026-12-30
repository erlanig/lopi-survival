import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { profile } from "./day";
export function butterfly() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const c = canvas.getContext("2d")!;
  for (let frame = 0; frame < 8; frame++) {
    c.save();
    c.translate(64 + 128 * frame, 67);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side * (0.16 + 0.84 * Math.sin((frame * Math.PI) / 8) ** 2), 1);
      for (const lower of [false, true]) {
        c.beginPath();
        c.moveTo(0, 0);
        if (!lower) c.bezierCurveTo(63, -91, 81, -10, 4, 5);
        else c.bezierCurveTo(75, -5, 31, 75, 0, 11);
        c.fillStyle = lower ? "#ffa326" : "#ff7924";
        c.fill();
        c.strokeStyle = "#482339";
        c.lineWidth = 6;
        c.stroke();
      }
      for (let j = 0; j < 3; j++) {
        c.fillStyle = "#fff1c6";
        c.beginPath();
        c.arc(32 + j * 7, -29 + j * 5, 3, 0, 7);
        c.fill();
      }
      c.restore();
    }
    c.fillStyle = "#411e29";
    c.fillRect(-3, -16, 6, 39);
    c.restore();
  }
  const atlas = new T.CanvasTexture(canvas);
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.repeat.x = 1 / 8;
  return atlas;
}
// Each card is a small branch, cut out before depth and shadow writes.
function hedges() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(64, 125);
  ctx.strokeStyle = "#735127";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -97);
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    ctx.save();
    ctx.translate(0, -10 - 12 * i);
    ctx.rotate(i === 6 ? 0 : (i % 2 ? 1 : -1) * (0.67 + (6 - i) * 0.1));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-16, -7, -12, -28, 0, -43);
    ctx.bezierCurveTo(14, -27, 15, -11, 0, 0);
    const grad = ctx.createLinearGradient(-9, 0, 10, 0);
    grad.addColorStop(0, "#9fb36f");
    grad.addColorStop(0.5, "#d8ee9d");
    grad.addColorStop(1, "#fcffca");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = "#fbefad";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -36);
    ctx.stroke();
    ctx.restore();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshStandardMaterial({
      map,
      alphaTest: 0.44,
      side: T.DoubleSide,
      roughness: 0.84,
    }),
    20 * 135,
  );
  const o = new T.Object3D(),
    normal = new T.Vector3(),
    color = new T.Color();
  for (let i = 0; i < 20; i++) {
    const x = i < 10 ? -5.48 : 9.48,
      z = 14.52 + (i % 10) * 1.07;
    for (let j = 0; j < 135; j++) {
      const k = i * 135 + j,
        a = k * 2.39996,
        y = (j / 135) * 1.55 - 0.56,
        r = Math.sqrt(1 - y * y);
      normal.set(r * Math.cos(a), y, r * Math.sin(a));
      o.position.set(
        x + 0.695 * normal.x,
        0.62 + y * 0.935,
        z + 0.845 * normal.z,
      );
      o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal);
      o.rotateZ(Math.sin(k * 6.14) * 1.4);
      o.rotateX(0.49);
      o.scale.setScalar(0.34 + 0.075 * Math.cos(k * 7));
      o.updateMatrix();
      mesh.setMatrixAt(k, o.matrix);
      color
        .set(i % 2 ? "#70ac6a" : "#94b552")
        .multiplyScalar(0.71 + y * 0.24 + 0.18 * Math.sin(k * 5));
      mesh.setColorAt(k, color);
    }
  }
  mesh.receiveShadow = true;
  return mesh;
}
export function atmosphere(scene: T.Scene) {
  const foliage = hedges();
  scene.add(foliage);
  const clock = { value: 0 },
    tint = { value: new T.Color() },
    luma = { value: 1 };
  const dome = new T.Mesh(
    new T.SphereGeometry(29, 40, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { clock, tint, luma },
      vertexShader: `varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
      fragmentShader: `uniform float clock,luma;
 uniform vec3 tint;varying vec3 ray;
 float rnd(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise2d(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+1.),f.x),f.y);}
 void main(){
 vec3 v=normalize(ray);
 float h=smoothstep(-.03,.8,v.y);
 vec3 color=tint*mix(vec3(1.35,1.09,.91),vec3(.34,.68,1.),h);
 if(v.y>.015){
 vec2 p=v.xz/(v.y+.15)*2.3+vec2(clock*.009,0.)+cameraPosition.xz*.018;
 float f=.57*noise2d(p)+.29*noise2d(p*2.1)+.14*noise2d(p*4.7);
 color=mix(color,vec3(1.36,1.26,1.13),smoothstep(.53,.73,f)*smoothstep(.02,.22,v.y)*.84*luma);
 float a=max(0.,dot(v,normalize(vec3(4.,6.,2.))));
 color+=vec3(1.,.76,.49)*luma*(.7*pow(a,13.)+4.*smoothstep(.998,.999,a));
 }
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = 10;
  scene.add(dome);
  const atlas = butterfly();
  const flock = Array.from({ length: 7 }, (_, i) => {
    const map = atlas.clone();
    map.needsUpdate = true;
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map,
        alphaTest: 0.47,
        transparent: false,
        color: i % 3 ? "#fff7cd" : "#ffaddb",
      }),
    );
    sprite.scale.setScalar(0.15 + (i % 3) * 0.025);
    scene.add(sprite);
    return sprite;
  });
  let pool: Reflector | undefined;
  const water = new T.PlaneGeometry(2.71, 1.976);
  function mirror() {
    const r = new Reflector(water, {
      textureWidth: 384,
      textureHeight: 256,
      multisample: 0,
      clipBias: 0.002,
      color: 0x9dbac0,
    });
    r.rotation.x = -Math.PI / 2;
    r.position.set(-3.48, 0.295, 18.1);
    const m = r.material as T.ShaderMaterial;
    m.transparent = true;
    m.depthWrite = false;
    m.uniforms.clock = clock;
    m.fragmentShader =
      "uniform float clock;\n" +
      m.fragmentShader
        .replace(
          "texture2DProj( tDiffuse, vUv )",
          "texture2D(tDiffuse,vUv.xy/vUv.w+vec2(.004,.002)*sin(vUv.yx/vUv.w*126.+clock*2.))",
        )
        .replace("color ), 1.0 );", "color ), 0.33 );");
    scene.add(r);
    return r;
  }
  return {
    update(camera: T.Camera, dt: number) {
      const p = camera.position;
      foliage.visible = profile.graphics >= 1 && p.z > 5 && p.z < 32;
      clock.value += dt;
      dome.position.copy(p);
      tint.value.copy(scene.background as T.Color);
      luma.value = T.MathUtils.smoothstep(tint.value.r, 0.04, 0.39);
      if (scene.fog) scene.fog.color.copy(tint.value);
      flock.forEach((sprite, i) => {
        const t = clock.value + i * 4.17;
        const z = i < 3 ? 7.7 : 18.4;
        sprite.visible =
          profile.graphics >= 1 && Math.abs(z - p.z) < 12 && luma.value > 0.28;
        if (!sprite.visible) return;
        sprite.position.set(
          -1.65 + Math.cos(t * 0.86) * 1.36,
          0.76 + 0.32 * Math.sin(2.1 * t) + 0.11 * Math.sin(4.8 * t),
          z + Math.sin(t * 0.64) * 1.56,
        );
        sprite.material.rotation = 0.47 * Math.sin(t * 3);
        sprite.material.map!.offset.x = (Math.floor(t * 28) % 8) / 8;
      });
      const nearby =
        profile.graphics >= 2 &&
        p.y > 0.31 &&
        Math.hypot(p.x + 3.48, p.z - 18.1) < (profile.graphics === 3 ? 9 : 6);
      if (nearby && !pool) pool = mirror();
      if (pool) pool.visible = nearby;
    },
    dispose() {
      for (const s of flock) {
        s.material.map?.dispose();
        s.material.dispose();
        scene.remove(s);
      }
      scene.remove(foliage);
      foliage.dispose();
      foliage.geometry.dispose();
      foliage.material.map?.dispose();
      foliage.material.dispose();
      atlas.dispose();
      scene.remove(dome);
      dome.geometry.dispose();
      dome.material.dispose();
      if (pool) {
        scene.remove(pool);
        pool.dispose();
      }
      water.dispose();
    },
  };
}
