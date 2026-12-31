import * as T from "three";

// In the supplied mesh the irises share the face material. Resample the two
// eye openings independently after morphing, before applying the head tilt.
export function eyePass(renderer, size) {
  const target = new T.WebGLRenderTarget(size, size, { samples: 2 });
  const offset = new T.Vector2(),
    scene = new T.Scene(),
    camera = new T.Camera();
  const material = new T.ShaderMaterial({
    uniforms: {
      portrait: { value: target.texture },
      look: { value: offset },
      open: { value: 1 },
    },
    vertexShader:
      "varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
 varying vec2 v;
 uniform sampler2D portrait;
 uniform vec2 look;
 uniform float open;
 vec4 sampleAt(vec2 p){return texture2D(portrait,vec2(p.x,322.-p.y)/322.);}
 void main(){
 vec2 p=vec2(v.x,1.-v.y)*322.;
 vec4 base=sampleAt(p);
 float side=sign(p.x-161.);
 vec2 local=vec2(abs(p.x-161.)-40.5,p.y-199.5);
 float aperture=1.-smoothstep(.87,1.045,length(vec2(local.x/22.2,(local.y+local.x*.075)/14.1)));
 if(aperture>0. && open>.001){
   vec2 iris=local-vec2(-1.1+side*look.x,look.y);
   float edge=1.-smoothstep(11.3,12.6,length(iris));
   vec2 src=vec2(161.+side*(34.55+iris.x*1.04),199.45+iris.y*1.04);
   vec3 pupil=sampleAt(src).rgb;
   vec2 catchlight=iris-vec2(-side*4.,-5.);
   pupil+=vec3(.95,.98,1.)*(.93*exp(-dot(catchlight,catchlight)/3.1)+.38*exp(-dot(iris-vec2(side*5.,3.),iris-vec2(side*5.,3.))/1.4));
   float shade=clamp(.98-.00062*local.x*local.x-.0012*local.y*local.y-.009*local.y*-1.,.49,1.);
   vec3 sclera=vec3(1.,.925,.89)*shade;
   float old=1.-smoothstep(13.,15.,length(local+vec2(6.,0.)));
   vec3 clean=mix(base.rgb,sclera,old);
   base.rgb=mix(base.rgb,mix(clean,pupil,edge),aperture*open);
 }
 gl_FragColor=base;
 #include <colorspace_fragment>
 }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);
  let lastPose,
    lastX = Infinity,
    lastY = Infinity;
  return (model, view, x, y, blink, pose) => {
    if (
      pose === lastPose &&
      Math.abs(x - lastX) < 0.0005 &&
      Math.abs(y - lastY) < 0.0005
    )
      return;
    lastX = x;
    lastY = y;
    offset.set(x * 8.04, y * (y > 0 ? 4.025 : 1.46));
    material.uniforms.open.value = 1 - T.MathUtils.smoothstep(blink, 0, 0.48);
    if (pose !== lastPose) {
      renderer.setRenderTarget(target);
      renderer.render(model, view);
      lastPose = pose;
    }
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  };
}
