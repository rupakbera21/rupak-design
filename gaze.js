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
 // The inner corner sits lower than the outer corner. Use separate lid
 // curves so the whole baked iris is covered without painting the lashes.
 float u=local.x/22.6;
 float arch=sqrt(max(0.,1.-u*u));
 float corner=3.7-3.4*u;
 float top=corner-(17.5-3.4*u)*arch;
 float bottom=corner+(12.+2.1*u)*arch;
 float lid=min(local.y-top,bottom-local.y);
 float aperture=smoothstep(-.6,1.1,min(lid,22.6-abs(local.x)));
 if(aperture>0. && open>.001){
   vec2 iris=local-vec2(-1.1+side*look.x,look.y);
   float edge=1.-smoothstep(11.3,12.6,length(iris));
   vec2 src=vec2(161.+side*(34.55+iris.x*1.04),199.45+iris.y*1.04);
   vec3 pupil=sampleAt(src).rgb;
   vec2 catchlight=iris-vec2(-side*4.,-5.);
   pupil+=vec3(.95,.98,1.)*(.93*exp(-dot(catchlight,catchlight)/3.1)+.38*exp(-dot(iris-vec2(side*5.,3.),iris-vec2(side*5.,3.))/1.4));
   // Shade a continuous eye white in linear light, with a soft upper-lid
   // shadow and a subtle warm reflection near the inside corner.
   float shade=.94-.21*u*u-.00065*local.y*local.y;
   shade-=.34*exp(-max(0.,local.y-top)*.36);
   shade-=.08*exp(-max(0.,bottom-local.y)*.46);
   vec3 sclera=mix(vec3(.94,.94,1.),vec3(1.,.89,.86),smoothstep(.15,.98,-u))*shade;
   base.rgb=mix(base.rgb,mix(sclera,pupil,edge),aperture*open);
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
