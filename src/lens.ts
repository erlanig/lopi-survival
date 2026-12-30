import * as T from "three";
import { profile } from "./day";
export function lens() {
  const size = new T.Vector2(),
    point = new T.Vector3();
  const screen = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const u = {
    colorTex: { value: null as T.Texture | null },
    zTex: { value: null as T.Texture | null },
    pixel: { value: new T.Vector2() },
    clip: { value: new T.Vector2() },
    focus: { value: 0 },
  };
  let target: T.WebGLRenderTarget | undefined;
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: u,
    vertexShader: `varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D colorTex,zTex;
 uniform vec2 clip,pixel;uniform float focus;varying vec2 q;
 float distanceAt(vec2 p){
 float z=texture2D(zTex,p).r;return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
 }
 void main(){
 float d=distanceAt(q);
 vec3 sum=texture2D(colorTex,q).rgb;float weight=1.;
 float radius=3.6*smoothstep(.45,4.6,d-focus);
 if(radius>.15){
 vec2 dir=vec2(1.,0.);
 for(int i=0;i<12;i++){
 dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
 vec2 sampleUV=q+dir*sqrt((float(i)+.5)/12.)*pixel*radius;
 float w=smoothstep(.15,.72,distanceAt(sampleUV)-focus);
 sum+=texture2D(colorTex,sampleUV).rgb*w;weight+=w;
 }
 }
 gl_FragColor=vec4(sum/weight,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  screen.add(quad);
  return {
    render(
      gl: T.WebGLRenderer,
      scene: T.Scene,
      camera: T.Camera,
      subject: T.Object3D,
      dt: number,
      enabled: boolean,
      preserveProjection = false,
    ) {
      if (!(camera instanceof T.PerspectiveCamera))
        return gl.render(scene, camera);
      const fov = profile.fov + Math.max(0, 1.32 - camera.aspect) * 16;
      if (!preserveProjection && Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      if (profile.graphics < 2 || !profile.dof || !enabled) {
        if (target) {
          target.dispose();
          target = undefined;
          u.focus.value = 0;
        }
        return gl.render(scene, camera);
      }
      gl.getDrawingBufferSize(size);
      if (!target)
        target = new T.WebGLRenderTarget(size.x, size.y, {
          type: gl.extensions.has("EXT_color_buffer_float")
            ? T.HalfFloatType
            : T.UnsignedByteType,
          depthTexture: new T.DepthTexture(size.x, size.y),
          samples: Math.min(4, gl.capabilities.maxSamples),
        });
      target.setSize(size.x, size.y);
      camera.updateMatrixWorld();
      subject.getWorldPosition(point).applyMatrix4(camera.matrixWorldInverse);
      const z = T.MathUtils.clamp(-point.z, 0.35, 24);
      u.focus.value = u.focus.value
        ? T.MathUtils.damp(u.focus.value, z, 12, dt)
        : z;
      u.clip.value.set(camera.near, camera.far);
      u.pixel.value
        .set(1 / size.x, 1 / size.y)
        .multiplyScalar(Math.max(1, size.y / 900));
      u.colorTex.value = target.texture;
      u.zTex.value = target.depthTexture;
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      gl.setRenderTarget(null);
      gl.render(screen, ortho);
    },
    dispose() {
      target?.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}
