import { blocks } from "./voxel.js";
import * as T from "three";

// In the supplied mesh the irises share the face material. Resample the two
// eye openings independently after morphing, before applying the head tilt.
export function eyePass(renderer, size) {
  const target = new T.WebGLRenderTarget(size, size, { samples: 2 });
  target.depthTexture = new T.DepthTexture(size,size);
  let cells, wasVoxel=false;
  const offset = new T.Vector2(),
    scene = new T.Scene(),
    camera = new T.Camera();
  const material = new T.ShaderMaterial({
    uniforms: {
      portrait: { value: target.texture },
      look: { value: offset },
      lids: { value: new T.Vector2() },
    },
    vertexShader:
      "varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
 varying vec2 v;
 uniform sampler2D portrait;
 uniform vec2 look;
 uniform vec2 lids;
 vec4 sampleAt(vec2 p){return texture2D(portrait,vec2(p.x,322.-p.y)/322.);}
 void main(){
 vec2 p=vec2(v.x,1.-v.y)*322.;
 vec4 base=sampleAt(p);
 float side=sign(p.x-161.);
 float closure=side<0.?lids.x:lids.y;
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
 // The model's Blink morph also flattens the iris. Keep the original eye
 // texture stationary and move the lid boundaries over it instead.
 float seam=corner+(5.4+2.*u)*arch;
 float upper=mix(top,seam,closure);
 float lower=mix(bottom,seam,closure);
 if(closure>0. && abs(local.x)<32. && abs(local.y)<29.){
   float reveal=smoothstep(0.,.16,closure);
   float zone=1.-smoothstep(1.,1.23,length(vec2((local.x-.7)/26.,(local.y-.5)/20.)));
   zone=max(zone,smoothstep(-5.,-2.,min(lid,22.6-abs(local.x))));
   // Use fixed skin anchors so specular flecks don't stretch into stripes.
   float across=smoothstep(-1.2,1.2,u);
   vec3 skin=mix(sampleAt(vec2(161.+side*29.,179.)).rgb,
                 sampleAt(vec2(161.+side*53.,179.)).rgb,across);
   vec3 cheek=mix(sampleAt(vec2(161.+side*30.,221.)).rgb,
                  sampleAt(vec2(161.+side*53.,221.)).rgb,across);
   float h=clamp((local.y-top+4.)/max(1.,bottom-top+8.),0.,1.);
   vec3 cover=mix(skin,cheek,h);
   cover*=.97+.065*cos(u*2.)-.13*exp(-abs(local.y-upper)*.46);
   cover+=vec3(.115,.082,.067)*exp(-.023*(local.y+5.)*(local.y+5.)-3.*u*u);
   base.rgb=mix(base.rgb,cover,zone*reveal);
   float gap=min(local.y-upper,lower-local.y);
   aperture*=smoothstep(-.55,.65,gap)*(1.-smoothstep(.96,1.,closure));
 }
 if(aperture>0.){
   vec2 iris=local-vec2(-1.1+side*look.x,look.y);
   float edge=1.-smoothstep(11.3,12.6,length(iris));
   vec2 src=vec2(161.+side*(34.55+iris.x*1.04),199.45+iris.y*1.04);
   vec3 pupil=sampleAt(src).rgb;
   vec2 catchlight=iris-vec2(-side*4.,-5.);
   pupil+=vec3(.95,.98,1.)*(.93*exp(-dot(catchlight,catchlight)/3.1)+.38*exp(-dot(iris-vec2(side*5.,3.),iris-vec2(side*5.,3.))/1.4));
   // Shade a continuous eye white in linear light, with a soft upper-lid
   // shadow and a subtle warm reflection near the inside corner.
   float shade=.94-.21*u*u-.00065*local.y*local.y;
   shade-=.34*exp(-max(0.,local.y-upper)*.36);
   shade-=.08*exp(-max(0.,lower-local.y)*.46);
   vec3 sclera=mix(vec3(.94,.94,1.),vec3(1.,.89,.86),smoothstep(.15,.98,-u))*shade;
   base.rgb=mix(base.rgb,mix(sclera,pupil,edge),aperture);
 }
 if(closure>0. && abs(u)<1.){
   float width=(.46+.75*arch)*smoothstep(0.,.55,arch);
   float lash=1.-smoothstep(width-.48,width+.48,abs(local.y-upper+.5));
   base.rgb=mix(base.rgb,vec3(.019,.011,.012),lash*smoothstep(0.,.16,closure));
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
  return (model, view, x, y, blink, pose, wink = 0, fx) => {
    const left = Math.max(blink, -wink), right = Math.max(blink, wink);
    const lids = material.uniforms.lids.value;
    if (
      !fx && !wasVoxel && pose === lastPose &&
      left === lids.x && right === lids.y &&
      Math.abs(x - lastX) < 0.0005 &&
      Math.abs(y - lastY) < 0.0005
    )
      return;
    lastX = x;
    lastY = y;
    offset.set(x * 8.04, y * (y > 0 ? 4.025 : 1.46));
    lids.set(left, right);
    if (pose !== lastPose) {
      renderer.setRenderTarget(target);
      renderer.render(model, view);
      lastPose = pose;
    }
    wasVoxel=!!fx;
    if(fx){
      cells ??= blocks(renderer,size,target.depthTexture);
      cells(fx,scene,camera);
      return;
    }
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  };
}
