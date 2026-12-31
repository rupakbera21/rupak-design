// The GLB shares one skin and hair surface. Light it in linear RGB before
// the separate pupil pass. The reflected panels follow the surface normals.
export function studioFinish(material, shift) {
  material.normalScale?.setScalar(0.18);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.panelShift = { value: shift };
    shader.fragmentShader =
      "uniform vec2 panelShift;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec3 raw = outgoingLight;
      float tone = dot(raw,vec3(.3,.58,.12));
      float skin = smoothstep(.065,.36,raw.r-raw.b)*smoothstep(.07,.29,raw.r);
      vec3 balanced = mix(raw,vec3(tone),.305)*vec3(1.015,1.03,1.095);
      balanced += vec3(.01,.02,.02)*skin;
      outgoingLight=mix(raw,balanced,skin);
      vec3 V = normalize(vViewPosition);
      vec3 N = normalize(normal);
      vec3 R = reflect(-V,N);
      vec2 uv=R.xy+panelShift;
      float front=smoothstep(-.28,.35,R.z);
      vec2 key=(uv-vec2(-.38,.54))/vec2(.36,.105);
      vec2 strip=(uv-vec2(.86,.14))/vec2(.045,.56);
      float keyLight=exp(-dot(key,key)*1.6)*front;
      float edgeLight=exp(-dot(strip,strip))*smoothstep(-.6,.25,R.z);
      float broad=pow(max(dot(R,normalize(vec3(-.51,.6,.66))),0.),10.);
      float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
      float glaze=(.64*keyLight+.22*edgeLight+.085*broad+.085*rim);
      outgoingLight+=vec3(.94,.97,1.)*glaze*mix(.6,1.,skin);
      #include <opaque_fragment>
    `,
      );
  };
}
