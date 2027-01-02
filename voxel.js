import * as T from "three";

// Only arm on the Home portrait. Let pointer capture and the brush keep
// handling short taps, strokes and rubs until a stationary hold wins.
export function gestures(box) {
  let down, taps=[], held=false, phase=0, surprise=-Infinity, last=0;
  const origin=new T.Vector2(.5,.5);
  const eligible=()=>!document.hidden && !box.matches(".mini,.bio,.away") &&
    document.querySelector("main > .home.ready:last-child:not([inert])");
  function clear(){
    down=null; taps=[]; held=false; phase=0; surprise=-Infinity;
    delete box.dataset.voxel;
  }
  for(const event of ["blur","hashchange","pagehide"])window.addEventListener(event,clear);
  document.addEventListener("visibilitychange",clear);
  box.addEventListener("contextmenu",e=>{if(down||held)e.preventDefault()});
  box.addEventListener("pointerdown",e=>{
    if(!eligible()||e.button!==0||!e.isPrimary||performance.now()-surprise<2900)return;
    const r=box.getBoundingClientRect();
    down={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()};
    if(!phase)origin.set((e.clientX-r.left)/r.width,1-(e.clientY-r.top)/r.height);
  });
  box.addEventListener("pointermove",e=>{
    if(down && e.pointerId===down.id && !held &&
      Math.hypot(e.clientX-down.x,e.clientY-down.y)>8){down=null;taps=[]}
  });
  function release(e){
    if(!down||e.pointerId!==down.id)return;
    const t=performance.now();
    if(e.type==="pointerup"&&!held&&t-down.t<330){
      taps=taps.filter(time=>t-time<1900);
      taps.push(t);
      if(taps.length>=5){surprise=t;taps=[];phase=0}
    }else taps=[];
    if(held)last=t;
    down=null;held=false;
  }
  for(const event of ["pointerup","lostpointercapture","pointercancel"])
    box.addEventListener(event,release);
  return (ms,enabled)=>{
    ms=performance.now();
    let dt=Math.max(0,ms-last);last=ms;
    if(!enabled){clear();return}
    if(down&&ms-down.t>=420&&!held){held=true;taps=[];dt=Math.min(dt,ms-down.t-420)}
    phase=T.MathUtils.clamp(phase+dt*(held?1/1180:-1/880),0,1);
    const age=ms-surprise;
    const smooth=T.MathUtils.smoothstep;
    const weight=smooth(age,0,520)*(1-smooth(age,2050,2780));
    if(!phase&&!weight){delete box.dataset.voxel;return}
    box.dataset.voxel=weight?"puzzled":held?"scatter":"return";
    const glance=smooth(age,740,1010)-smooth(age,1470,1810);
    return {origin,phase,weight,time:ms*.001,
      tilt:weight*(.14-.26*glance),
      expression:weight?{weight,side:-1,x:-.72+1.52*glance,y:-.43,
        smile:.025,smirk:.03,brow:.86,furrow:.36,wink:0,
        blink:smooth(age,1140,1220)*(1-smooth(age,1240,1380))}:null};
  };
}

// Read the animated eye pass and the mesh's orthographic depth directly
// on the GPU. Each cell is one independently rotating, depth-tested box.
export function blocks(renderer,size,depth){
  const surface=new T.WebGLRenderTarget(size,size,{depthBuffer:false});
  const layer=new T.WebGLRenderTarget(size,size,{samples:2});
  const scene=new T.Scene(),camera=new T.Camera();
  const grid=44;
  const uniforms={
    faceMap:{value:surface.texture},zMap:{value:depth},grid:{value:grid},
    origin:{value:new T.Vector2()},phase:{value:0},tilt:{value:0},
    puzzled:{value:0},clock:{value:0}
  };
  const mat=new T.ShaderMaterial({uniforms,
    vertexShader:`
    uniform sampler2D faceMap,zMap;
    uniform float grid,phase,puzzled,tilt,clock;
    uniform vec2 origin;
    varying vec3 tint,N;
    varying vec2 tile;
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
    void main(){
      float id=float(gl_InstanceID);
      vec2 st=(vec2(mod(id,grid),floor(id/grid))+.5)/grid;
      vec4 base=texture2D(faceMap,st);
      if(base.a<.55){gl_Position=vec4(2.,2.,2.,1.);return;}
      float h=hash(st*grid),j=hash(st.yx*grid+9.);
      float z=clamp((2.9-9.9*texture2D(zMap,st).r)/1.1,-.35,.35);
      vec3 center=vec3(st-.5,z);
      float lag=.38*distance(origin,st)+.12*h;
      float q=smoothstep(.15+lag,.91+.08*j,phase);
      float lift=sin(q*3.14159);
      vec2 radial=normalize(center.xy+.001);
      vec2 drift=vec2(sin(clock*1.6+h*39.),cos(clock*1.4+j*33.));
      float ang=tilt*.91+.18*q*(j-.25);
      center.xy=rot(ang)*center.xy;
      center.x+=tilt*(z-.16)*.42;
      center.xy+=q*(radial*(-.055+.205*j)+.036*drift+
        vec2(-radial.y,radial.x)*(h-.5)*.19);
      center.xy+=lift*(st-origin)*.063;
      center.xy=mix(center.xy,center.xy*(.48*tanh(length(center.xy)*3.05)/max(.001,length(center.xy))) * (.78+.22*h),q);
      center.z+=q*(h-.5)*.59;
      float size=mix(.975,.43+.42*h,q);
      vec3 v=position*size/grid;
      N=normal;
      mat2 rx=rot(.13+q*(h-.5)*5.+puzzled*.09);
      mat2 ry=rot(-.15+tilt+q*(j-.5)*6.);
      v.yz=rx*v.yz; N.yz=rx*N.yz;
      v.xz=ry*v.xz; N.xz=ry*N.xz;
      v.xy=rot(ang)*v.xy; N.xy=rot(ang)*N.xy;
      vec3 p=center+v;
      gl_Position=vec4(p.xy*2.,-p.z,1.);
      tile=uv; tint=base.rgb;
    }`,
    fragmentShader:`
      varying vec3 tint,N;
      varying vec2 tile;
      void main(){
        vec3 n=normalize(N);
        float light=.55+.54*max(0.,dot(n,normalize(vec3(-.45,.6,1.))));
        float edge=smoothstep(.41,.5,max(abs(tile.x-.5),abs(tile.y-.5)));
        float glint=pow(max(0.,dot(n,normalize(vec3(-.16,.22,1.)))),22.);
        gl_FragColor=vec4(tint*light+vec3(.86,.94,1.)*(.065*edge+.023)*glint,1.);
      }`
  });
  const cubes=new T.InstancedMesh(new T.BoxGeometry(),mat,grid*grid);
  cubes.frustumCulled=false;scene.add(cubes);
  const final=new T.Scene();
  const blend=new T.ShaderMaterial({
    uniforms:{original:{value:surface.texture},tiles:{value:layer.texture},amount:{value:0}},
    vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader:`varying vec2 v;uniform sampler2D original,tiles;uniform float amount;
    void main(){
      gl_FragColor=mix(texture2D(original,v),texture2D(tiles,v),amount);
      #include <colorspace_fragment>
    }`
  });
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),blend);
  plane.frustumCulled=false;final.add(plane);
  return (fx,eyes,view)=>{
    uniforms.origin.value.copy(fx.origin);
    uniforms.phase.value=fx.phase;uniforms.tilt.value=fx.tilt;
    uniforms.puzzled.value=fx.weight;uniforms.clock.value=fx.time;
    blend.uniforms.amount.value=Math.max(fx.weight,T.MathUtils.smoothstep(fx.phase,0,.29));
    renderer.setRenderTarget(surface);renderer.render(eyes,view);
    renderer.setRenderTarget(layer);renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.render(final,camera);
  }
}
