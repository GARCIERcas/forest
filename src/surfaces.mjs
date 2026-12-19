import * as T from 'three';
import {makeFieldTiles} from './field-tiles.mjs';

// Shared between the PBR material and the SSR pass. Coordinates are absolute
// metres, never per-chunk UVs: wet patches continue across a stream boundary.
export const roadWeatherGLSL=`
float forestDrivingLine(float z){float s=-z;return 20.*sin(s*.009)+7.*sin(s*.021)+25.*sin(s*.0023);}
float forestWheelTrack(vec2 xz){
 float lane=abs(abs(xz.x-forestDrivingLine(xz.y))-2.62);
 return 1.-smoothstep(.15,.43,abs(lane-.78));
}
float forestWetness(vec2 xz){
 vec2 q=xz*vec2(.36,.14);
 float a=sin(q.x+sin(q.y*.69))*.46+sin(q.y+q.x*.44)*.35+sin(q.x*2.83-q.y*1.53)*.19;
 return smoothstep(-.46,.51,a-.33*forestWheelTrack(xz));
}`;
const posV=`varying vec3 fieldP;`;
const project=`#include <project_vertex>
 vec4 fp=vec4(transformed,1.);
 #ifdef USE_INSTANCING
  fp=instanceMatrix*fp;
 #endif
 fieldP=(modelMatrix*fp).xyz;`;
const pars=`${posV}
 uniform sampler2D fieldStone;
 uniform sampler2D fieldSoil;
 // Derivatives in metres, not texels. LOD filtering and the distance fade keep
 // tiny stones from flashing at the horizon, even with no multisampling.
 vec3 fieldRelief(vec3 n,float h){
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  vec3 u=cross(dy,n),v=cross(n,dx);
  float det=dot(dx,u);vec3 g=(dFdx(h)*u+dFdy(h)*v)*sign(det);
  return normalize(n-g/max(abs(det),1.e-7));
 }
 vec2 rotateField(vec2 p){return mat2(.8,.6,-.6,.8)*p;}
`;
const road=`
 vec2 p=fieldP.xz;vec3 eyeDir=normalize(cameraPosition-fieldP);
 float closeDetail=1.-smoothstep(8.,34.,length(cameraPosition-fieldP));
 vec2 st=p*1.18;
 // Single height-based parallax offset at grazing angles. Never march into
 // unresolved texels or allow the small aggregate to swim at a distance.
 float h=texture2D(fieldStone,st).r-.5;
 st-=eyeDir.xz/max(.24,eyeDir.y)*h*.0032*closeDetail;
 vec4 aggregate=texture2D(fieldStone,st);
 float weather=texture2D(fieldStone,rotateField(p)*.078).b;
 float fissure=1.-smoothstep(.008,.028,abs(texture2D(fieldStone,p*.098).b-.435));
 float laneWear=forestWheelTrack(p),wet=forestWetness(p);
 float cracks=fissure*smoothstep(.53,.71,weather)*(1.-laneWear*.62);
 diffuseColor.rgb*=mix(.67,1.36,aggregate.g)*mix(.77,1.15,weather)*mix(1.,.57,wet)*(1.-.33*cracks)*(1.-.12*laneWear);
 diffuseColor.rgb+=vec3(.017,.015,.013)*smoothstep(.68,.92,aggregate.g)*(1.-.65*wet);
 roughnessFactor=clamp(mix(.87,.285,wet)+.15*(aggregate.r-.5)-.055*laneWear,.23,.96);
 float fieldHeight=(.0033*aggregate.r*(1.-wet*.66)-.003*cracks)*closeDetail;`;
const paint=`
 vec2 p=fieldP.xz;vec4 grit=texture2D(fieldStone,p*1.08);float patchNoise=texture2D(fieldStone,rotateField(p)*.56).b;
 float chip=smoothstep(.60,.78,grit.g*.58+patchNoise*.42);
 diffuseColor.rgb=mix(diffuseColor.rgb*.76,vec3(.045,.048,.045),chip*.87);
 roughnessFactor=mix(.78,.45,forestWetness(p));float fieldHeight=.002*grit.r;`;
const shoulder=`
 vec2 p=fieldP.xz;vec4 stones=texture2D(fieldStone,rotateField(p)*.39);float shade=texture2D(fieldStone,p*.12).b;
 vec3 grit=mix(vec3(.067,.051,.035),vec3(.30,.265,.205),smoothstep(.25,.78,stones.g));
 diffuseColor.rgb=grit*(.63+.55*shade);roughnessFactor=.94-.14*stones.r;
 float fieldHeight=.017*stones.r*(1.-smoothstep(14.,55.,length(cameraPosition-fieldP)));`;
const soil=`
 vec2 p=fieldP.xz;float patchNoise=texture2D(fieldStone,p*.081).b;
 vec4 layerA=texture2D(fieldSoil,p*.37),layerB=texture2D(fieldSoil,rotateField(p)*.43+vec2(.24,.51));
 vec4 duff=mix(layerA,layerB,smoothstep(.36,.65,patchNoise));
 // Keep broad, authored land colour while leaves, twigs and moss own the
 // small scale. The floor plate is sampled as sRGB, heights as linear alpha.
 float lightGain=clamp(dot(diffuseColor.rgb,vec3(.20,.70,.10))/.102,.64,1.35);
 diffuseColor.rgb=mix(diffuseColor.rgb,duff.rgb*lightGain,.86)*(.80+.36*patchNoise);
 roughnessFactor=.98-.17*duff.a;float fieldHeight=duff.a*.018*(1.-smoothstep(15.,60.,length(cameraPosition-fieldP)));`;
const bark=`
 vec3 w=fieldP;vec3 wn=normalize(cross(dFdx(w),dFdy(w)));float blend=abs(wn.x)/(abs(wn.x)+abs(wn.z)+.0001);
 vec4 a=texture2D(fieldStone,w.xy*vec2(.53,.085)),b=texture2D(fieldStone,w.zy*vec2(.53,.085));
 vec4 line=mix(a,b,blend);float furrow=smoothstep(.41,.59,line.a),mottle=texture2D(fieldStone,vec2(w.x+w.z,w.y)*.17).b;
 diffuseColor.rgb*=mix(.52,1.19,furrow)*(.82+.36*mottle);
 roughnessFactor=mix(.94,.80,furrow);float fieldHeight=(furrow*.013+line.g*.002)*(1.-smoothstep(13.,48.,length(cameraPosition-w)));`;
const rock=`
 vec3 w=fieldP;vec3 wn=normalize(cross(dFdx(w),dFdy(w)));
 vec2 stoneP=vec2(w.x+.49*w.y,w.z+.67*w.y);vec4 grain=texture2D(fieldStone,stoneP*.63);float mineral=texture2D(fieldStone,rotateField(stoneP)*.18).b;
 float moss=smoothstep(.54,.77,wn.y)*smoothstep(.42,.64,mineral);
 diffuseColor.rgb*=mix(.70,1.32,grain.g)*(.76+.46*mineral);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.116,.048)*(.71+.69*grain.g),moss*.71);
 roughnessFactor=mix(.84+.11*grain.r,.97,moss);float fieldHeight=.010*grain.r*(1.-smoothstep(12.,46.,length(cameraPosition-w)));`;
function makeTexture(data,size,anisotropy,srgb){
 const t=new T.DataTexture(data,size,size,T.RGBAFormat,T.UnsignedByteType);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=anisotropy;
 if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;
}
export function installFieldMaterials(materials,renderer){
 const {road:stone,floor,size}=makeFieldTiles();const aniso=Math.max(1,Math.min(4,renderer.capabilities.getMaxAnisotropy()));
 const uniforms={fieldStone:{value:makeTexture(stone,size,aniso,false)},fieldSoil:{value:makeTexture(floor,size,aniso,true)}};
 const profiles={road,paint,shoulder,soil,bark,rock};materials.road.color.setHex(0x51534f);
 for(const [name,material] of Object.entries(materials)){
  const profile=profiles[name];material.customProgramCacheKey=()=>`field-v1-${name}`;
  material.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,uniforms);
   sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\n${posV}`).replace('#include <project_vertex>',project);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>\n${pars}\n${name==='road'||name==='paint'?roadWeatherGLSL:''}`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${profile}`)
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=fieldRelief(normal,fieldHeight);');
  };
 }
}
