import * as T from 'three';
import {roadWeatherGLSL} from './surfaces.mjs';
import alpineRadiance from '../assets/autumn-hill-radiance.jpg';

// Both the visible sky and the material reflections use the same local photograph.
// A direct lat-long sample avoids allocating a second full-resolution sky cubemap.
export function installAlpineSky(renderer,scene,initialMaterials){
 const waiting=new Map();let probe=null,loaded=false;
 const floatTarget=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
 const attach=(material,gain=2.05)=>{
  if(Array.isArray(material)){for(const m of material)attach(m,gain);return}
  if(!floatTarget||!material?.isMeshStandardMaterial)return;
  if(!loaded){waiting.set(material,gain);return}
  if(material.envMap===probe&&material.envMapIntensity===gain)return;
  material.envMap=probe;material.envMapIntensity=gain;material.needsUpdate=true;
 };
 for(const [m,gain] of initialMaterials)attach(m,gain);
 scene.background=new T.Color(0xa6b8bf);
 new T.TextureLoader().load(alpineRadiance,texture=>{
  texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping;
  const sky=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
   name:'Photographic sky',uniforms:{panorama:{value:texture}},side:T.BackSide,depthWrite:false,depthTest:false,
   vertexShader:`varying vec3 ray;void main(){ray=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
   fragmentShader:`#include <common>
    varying vec3 ray;uniform sampler2D panorama;
    void main(){gl_FragColor=vec4(3.35*texture2D(panorama,equirectUv(normalize(ray))).rgb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`
  }));sky.name='Autumn sky';sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky);
  if(floatTarget){
   // Reflections of the sky on rough paint and asphalt need far less resolution
   // than the directly visible sky. PMREM is generated once, not every frame.
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
   canvas.getContext('2d').drawImage(texture.image,0,0,canvas.width,canvas.height);
   probe=new T.CanvasTexture(canvas);probe.colorSpace=T.SRGBColorSpace;probe.mapping=T.EquirectangularReflectionMapping;
  }
  loaded=true;for(const [m,gain] of waiting)attach(m,gain);waiting.clear();
 });
 return {attach};
}

// Depth-aware aerial perspective and sun scattering use the same shadow map as the surfaces.
export function makeAtmosphere(renderer, scene, camera, sun) {
 const target=new T.WebGLRenderTarget(1,1,{
  type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
  depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
 });
 const uniforms={tColor:{value:target.texture},tDepth:{value:target.depthTexture},sunDepth:{value:null},
  eye:{value:new T.Vector3()},iVP:{value:new T.Matrix4()},viewProjection:{value:new T.Matrix4()},sunMatrix:{value:new T.Matrix4()},
  pixel:{value:new T.Vector2()},sunDir:{value:new T.Vector3(-.704,.249,-.665).normalize()},
  floorY:{value:0},elapsed:{value:0},mood:{value:1},nearZ:{value:camera.near},farZ:{value:camera.far},
  exposure:{value:1.09},steps:{value:11},reflections:{value:1},reflectSteps:{value:15}};
 const screen=new T.Scene(),lens=new T.Camera();
 const mat=new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:`
 out vec2 texcoord;
 void main(){texcoord=uv;gl_Position=vec4(position.xy,0.,1.);}
 `,
 fragmentShader:`
 precision highp float;
 precision highp sampler2DShadow;
 uniform sampler2D tColor,tDepth;
 uniform sampler2DShadow sunDepth;
 uniform mat4 iVP,viewProjection,sunMatrix;
 uniform vec3 eye,sunDir;
 uniform vec2 pixel;
 uniform float floorY,elapsed,mood,nearZ,farZ,exposure,steps,reflections,reflectSteps;
 in vec2 texcoord;
 out vec4 result;
 vec3 unproject(vec2 uv,float depth){vec4 p=iVP*vec4(uv*2.-1.,depth*2.-1.,1.);return p.xyz/p.w;}
 float lin(float d){return nearZ*farZ/(farZ-d*(farZ-nearZ));}
 float bright(vec3 k){return dot(k,vec3(.2126,.7152,.0722));}
 vec3 sampleAA(vec2 uv){
  vec3 C=texture(tColor,uv).rgb,N=texture(tColor,uv+vec2(0.,pixel.y)).rgb,S=texture(tColor,uv-vec2(0.,pixel.y)).rgb;
  vec3 E=texture(tColor,uv+vec2(pixel.x,0.)).rgb,W=texture(tColor,uv-vec2(pixel.x,0.)).rgb;
  float n=bright(N),s=bright(S),e=bright(E),w=bright(W),c=bright(C),d=max(max(n,s),max(e,w))-min(min(n,s),min(e,w));
  vec2 axis=abs(n+s-2.*c)>abs(e+w-2.*c)?vec2(0.,pixel.y):vec2(pixel.x,0.);
  return mix(C,(texture(tColor,uv+axis*.65).rgb+texture(tColor,uv-axis*.65).rgb)*.5,smoothstep(.03,.24,d)*.58);
 }
 float sunlit(vec3 at){
  vec3 q=(sunMatrix*vec4(at,1.)).xyz;
  if(any(lessThan(q,vec3(.003)))||any(greaterThan(q,vec3(.997))))return .86;
  return texture(sunDepth,vec3(q.xy,q.z-.0012));
 }
 float AO(vec2 uv,float z){
  if(z>85.)return 0.;
  float accum=0.;
  for(int i=0;i<8;i++){
   float a=float(i)*.785398, radius=mod(float(i),2.)<.5?2.3:5.1;
   float n=lin(texture(tDepth,uv+vec2(cos(a),sin(a))*pixel*radius).r);
   float dz=z-n;
   accum+=smoothstep(.055,.29,dz)*(1.-smoothstep(.65,2.1,dz));
  }
  return accum*.125*(1.-smoothstep(27.,81.,z));
 }
 // Sample an actual reflected ray against the rasterized depth. Missing rays fall back to the material sky tint.
 ${roadWeatherGLSL}
 float highwayY(float s){return 2.1*sin(s*.018)+1.2*sin(s*.037);}
 vec3 traceRoad(vec3 at,vec3 ray,float z,vec3 src){
  float s=-at.z;
  if(reflections<.5||z>90.||z<2.||abs(at.x-forestDrivingLine(at.z))>5.62||abs(at.y-highwayY(s))>.105)return src;
  float slope=.0378*cos(s*.018)+.0444*cos(s*.037);
  vec3 norm=normalize(vec3(0.,1.,slope));
  vec3 reflected=normalize(reflect(ray,norm));
  if(reflected.y<.024)return src;
  float fres=pow(max(0.,1.-max(0.,dot(-ray,norm))),2.8);
  vec3 start=at+norm*.063;vec2 hit=vec2(0.); float prev=-1.,prevT=.18;bool found=false;
  for(int i=0;i<15;i++){
   if(float(i)>=reflectSteps)break;
   float t=.34+float(i)*( .48+float(i)*.18);
   vec4 q=viewProjection*vec4(start+reflected*t,1.);
   if(q.w<=0.)break;
   vec2 xy=q.xy/q.w*.5+.5;
   if(any(lessThan(xy,vec2(.016)))||any(greaterThan(xy,vec2(.984))))break;
   float rd=texture(tDepth,xy).r;
   float dif=q.w-lin(rd);
   if(rd<.999998&&dif>=0.&&dif<1.38+q.w*.038&&prev<0.){
    float low=prevT,hi=t;hit=xy;
    for(int j=0;j<4;j++){
     float m=(hi+low)*.5;vec4 p=viewProjection*vec4(start+reflected*m,1.);
     vec2 st=p.xy/p.w*.5+.5;
     if(p.w>lin(texture(tDepth,st).r)){hi=m;hit=st;}else low=m;
    }
    found=true;break;
   }
   prev=dif;prevT=t;
  }
  if(!found)return src;
  vec2 edgeV=min(hit,1.-hit);float edge=smoothstep(.017,.13,min(edgeV.x,edgeV.y));
  vec2 sm=vec2(2.2,1.3)*pixel;
  vec3 ref=texture(tColor,hit).rgb*.44+texture(tColor,hit+sm).rgb*.28+texture(tColor,hit-sm).rgb*.28;
  float damp=forestWetness(at.xz);
  float amt=(.035+fres*.34)*edge*mix(.08,1.,damp)*(1.-smoothstep(42.,90.,z));
  return mix(src,ref*vec3(.69,.78,.85),amt);
 }
 vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){
  vec2 uv=texcoord;float d=texture(tDepth,uv).r,z=lin(d);
  vec3 endpoint=unproject(uv,min(d,.999999)),delta=endpoint-eye;
  vec3 dir=normalize(delta);
  float span=min(126.,length(delta)), stride=span/steps;
  float align=clamp(dot(dir,sunDir),0.,1.);
  float phase=.26+1.23*pow(align,5.);
  vec3 scatter=vec3(0.); float trans=1.;
  float pattern=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<11;i++){
   if(float(i)>=steps)break;
   vec3 p=eye+dir*(float(i)+.33+pattern*.32)*stride;
   float ground=exp(-max(0.,p.y-floorY-1.10)*.115);
   float low=.79+.17*sin(p.x*.081+p.z*.043+elapsed*.074)+.09*sin(p.z*.12-p.y*.29);
   float rho=(.00065+ground*.0035)*low;
   float part=1.-exp(-rho*stride);
   float V=sunlit(p);
   vec3 mist=vec3(.21,.25,.29)+vec3(1.02,.76,.49)*V*phase;
   scatter+=trans*part*mist;trans*=1.-part;
  }
  vec3 base=traceRoad(endpoint,dir,z,sampleAA(uv))*(1.-AO(uv,z)*.25);
  vec3 rgb=mix(base,base*trans+scatter,mood);
  float halo=pow(align,39.)*(.018+.046*smoothstep(.93,1.,align));
  // The photograph already contains the solar disc.
  rgb+=vec3(1.,.67,.43)*halo*mood;
  vec3 spill=vec3(0.);
  spill+=max(vec3(0.),texture(tColor,uv+pixel*vec2(3.1,2.2)).rgb-vec3(.91));
  spill+=max(vec3(0.),texture(tColor,uv-pixel*vec2(3.1,2.2)).rgb-vec3(.91));
  rgb+=spill*.032;
  float lum=bright(rgb);
  rgb=mix(vec3(lum),rgb,.96);
  rgb*=mix(vec3(.977,.996,1.025),vec3(1.014,1.,.98),smoothstep(.045,.85,lum));
  rgb=film(rgb*exposure);
  rgb=mix(12.92*rgb,1.055*pow(rgb,vec3(1./2.4))-.055,step(vec3(.0031308),rgb));
  vec2 cent=(uv-.5)*vec2(1.1,.96);
  rgb*=1.-.115*smoothstep(.25,.68,length(cent));
  result=vec4(rgb,1.);
 }`
 });
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);quad.frustumCulled=false;screen.add(quad);
 let tick=-99,lastX=Infinity,lastZ=Infinity;
 function size(w,h){if(target.width!==w||target.height!==h)target.setSize(w,h);uniforms.pixel.value.set(1/w,1/h);}
 function render(x,y,z,time,force=false){
  if(!renderer.shadowMap.enabled){renderer.render(scene,camera);return}
  if(!sun.shadow.map||force||Math.hypot(x-lastX,z-lastZ)>2.0||time-tick>.43){
    sun.target.position.set(x,y-1.,z-20.);
    sun.position.copy(sun.target.position).addScaledVector(uniforms.sunDir.value,110);
    sun.shadow.needsUpdate=true;
    lastX=x;lastZ=z;tick=time;
  }
  renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);
  camera.updateMatrixWorld();
  uniforms.iVP.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
  uniforms.viewProjection.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  uniforms.sunMatrix.value.copy(sun.shadow.matrix);
  uniforms.sunDepth.value=sun.shadow.map.depthTexture;
  uniforms.eye.value.copy(camera.position);uniforms.elapsed.value=time;uniforms.floorY.value=y-.6;
  renderer.render(screen,lens);
 }
 return {target,render,size,uniforms};
}
