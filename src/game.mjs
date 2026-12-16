import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {treeNames,groundNames,buildTree,buildGround,buildRock} from './flora.mjs';
import {makeAtmosphere} from './cinematic.mjs';
const $=s=>document.querySelector(s), hud=$('#hud'), cover=$('#cover'), speedEl=$('#speed'), distEl=$('#dist');
const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.12,1450);
const r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
r.setPixelRatio(Math.min(devicePixelRatio,1.35)); r.setClearColor(0,0); r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.20;
$('#view').append(r.domElement);scene.fog=new T.FogExp2(0x9b9e8e,.0042);
scene.add(new T.HemisphereLight(0xc0d9eb,0x817264,1.56));
const sun=new T.DirectionalLight(0xffce85,2.92);
sun.position.set(-71,41,-70);scene.add(sun,sun.target);
const low=matchMedia('(pointer:coarse)').matches||innerWidth<700;
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=true;
sun.castShadow=true;sun.shadow.autoUpdate=false;sun.shadow.mapSize.setScalar(low?768:1536);
Object.assign(sun.shadow.camera,{left:-52,right:52,top:50,bottom:-50,near:.5,far:196});
sun.shadow.camera.updateProjectionMatrix();sun.shadow.radius=2.2;sun.shadow.bias=-.00030;sun.shadow.normalBias=.085;
const fx=makeAtmosphere(r,scene,camera,sun);let quality=1,frameBudget=.016;
fx.uniforms.steps.value=low?7:10;fx.uniforms.reflectSteps.value=low?9:15;
const bounce=new T.DirectionalLight(0xcbd4db,.52);bounce.position.set(13,11,30);scene.add(bounce);
function size(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();r.setPixelRatio(Math.min(devicePixelRatio,1.35,1640/Math.max(1,innerWidth))*quality);r.setSize(innerWidth,innerHeight);const d=r.getDrawingBufferSize(new T.Vector2());fx.size(d.x,d.y)}addEventListener('resize',size);size();
const xAt=s=>20*Math.sin(s*.009)+7*Math.sin(s*.021)+25*Math.sin(s*.0023);
const yAt=s=>2.1*Math.sin(s*.018)+1.2*Math.sin(s*.037);
const roadAng=s=>Math.atan2(xAt(s+.5)-xAt(s-.5),1);
const N=64, step=4, END=702, mat=(color)=>new T.MeshStandardMaterial({color,roughness:.96,flatShading:true});
const roadMat=mat(0x393e3d), edgeMat=mat(0x655e4c), groundMat=mat(0xffffff), paintMat=mat(0xe4cdb0);
const barkMat=mat(0xffffff), leavesMat=mat(0xffffff), stoneMat=mat(0xffffff);
const dashG=new T.BoxGeometry(1,1,1), trunkG=new T.CylinderGeometry(.12,.29,1,6), rockG=new T.IcosahedronGeometry(1,0), bushG=new T.IcosahedronGeometry(1,0);
const gPine=new T.BufferGeometry();
gPine.setAttribute('position',new T.Float32BufferAttribute([-.77,-.15,.26, 0,1.24,0, .66,-.24,.24, 0,-.52,.88, -.77,-.15,.26, .66,-.24,.24, .66,-.24,.24,0,1.24,0,.03,-.20,-.68, -.77,-.15,.26,.03,-.20,-.68,0,1.24,0, 0,-.52,.88,.66,-.24,.24,.03,-.20,-.68, -.77,-.15,.26,0,-.52,.88,.03,-.20,-.68],3));{const a=gPine.attributes.position.array;for(let i=0;i<a.length;i+=9)for(let j=0;j<3;j++){const v=a[i+3+j];a[i+3+j]=a[i+6+j];a[i+6+j]=v}}gPine.computeVertexNormals();
groundMat.vertexColors=true;
roadMat.color.setHex(0x323836);roadMat.roughness=.57;
roadMat.onBeforeCompile=sh=>{
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 roadP;').replace('#include <begin_vertex>','#include <begin_vertex>\nroadP=(modelMatrix*vec4(position,1.)).xyz;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 roadP;').replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  vec3 viewP=normalize(cameraPosition-roadP);
  vec2 au=roadP.xz*4.2;
  vec2 stepP=(viewP.xz/max(.22,abs(viewP.y)))*.012*clamp(1.-length(cameraPosition-roadP)/38.,0.,1.);
  for(int n=0;n<6;n++){
   vec2 ai=floor(au*3.);float hh=fract(sin(dot(ai,vec2(12.9898,78.233)))*43758.5453)*.52+.22;
   if(float(n)/6.>hh)break;
   au-=stepP;
  }
  float grain=fract(sin(dot(floor(au*3.),vec2(12.9898,78.233)))*43758.5453);
  diffuseColor.rgb*=mix(.985,1.015,grain);
  vec2 rp=au/4.2;
  float damp=sin(rp.x*1.67+sin(rp.y*.15)*1.13)*.5+.5;
  damp=smoothstep(.30,.87,damp*.62+(sin(roadP.z*.37+roadP.x*.91)*.5+.5)*.38);
  roughnessFactor=mix(.72,.31,damp);`).replace('#include <opaque_fragment>',`
  vec3 eyeRay=normalize(cameraPosition-roadP);
  float grazing=pow(1.-clamp(eyeRay.y,0.,1.),4.);
  float band=pow(clamp(dot(normalize(vec3(eyeRay.x,0.,eyeRay.z)),normalize(vec3(.55,0.,.86))),0.,1.),5.);
  outgoingLight+=grazing*(.07+.17*damp)*mix(vec3(.23,.32,.39),vec3(.57,.48,.32),band);
  #include <opaque_fragment>`);
};
// Geometric botanical assets: full cut-out silhouettes at the road, economical meshes deeper in the forest.
const botanicalBark=mat(0xffffff), botanicalLeaf=mat(0xffffff), botanicalGround=mat(0xffffff), boulderMat=mat(0xffffff);
for(const m of [botanicalBark,botanicalLeaf,botanicalGround,boulderMat])m.vertexColors=true;
botanicalLeaf.side=T.DoubleSide;botanicalGround.side=T.DoubleSide;botanicalLeaf.roughness=.91;
const geomCache=new Map(), florets=groundNames.map((_,i)=>buildGround(i)), boulders=[0,1,2,3].map(buildRock);
function specimen(id,lod,v){
 const k=id+'-'+lod+'-'+v;
 if(!geomCache.has(k))geomCache.set(k,buildTree(id,lod,v));
 return geomCache.get(k);
}
function enqueue(map,key,value){if(!map.has(key))map.set(key,[]);map.get(key).push(value)}
const breeze={value:0};
botanicalLeaf.onBeforeCompile=sh=>{
 sh.uniforms.breezeT=breeze;
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float breezeT;').replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 vec3 anchor=instanceMatrix[3].xyz;
 float sway=sin(breezeT*1.26+anchor.x*.31+anchor.z*.19)+.47*sin(breezeT*.62-anchor.z*.131);
 transformed.x+=sway*.0058*pow(max(0.,position.y),1.33);
 transformed.z+=sway*.0034*pow(max(0.,position.y),1.25);
 #endif
 `);
};

const sky=document.createElement('canvas');sky.width=2;sky.height=256;
const sc=sky.getContext('2d'),sg=sc.createLinearGradient(0,0,0,256);
for(const [v,c] of [[0,'#75929f'],[.32,'#a4b8bd'],[.54,'#d7cdb5'],[.70,'#e7c499'],[1,'#b49777']])sg.addColorStop(v,c);
sc.fillStyle=sg;sc.fillRect(0,0,2,256);const sk=new T.CanvasTexture(sky);sk.colorSpace=T.SRGBColorSpace;scene.background=sk;
const o=new T.Object3D(), col=new T.Color(), chunks=new Map(), greens=[0x263e34,0x334a36,0x3e5440,0x4d5a39], gold=[0xca812d,0xaf5b27,0xd78e33,0x8c4825,0xe5ae4b,0xb46929];
function batch(group,geom,material,items){if(!items.length)return;const m=new T.InstancedMesh(geom,material,items.length);items.forEach(([x,y,z,sx,sy,sz,a,c],i)=>{o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(0,a,0);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(c)m.setColorAt(i,col.setHex(c))});m.receiveShadow=true;m.userData.isCanopy=(material===leavesMat||material===barkMat||material===botanicalBark||material===botanicalLeaf||material===boulderMat||geom===rockG);group.add(m)}
function rand(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
function ribbons(group,across,material){const v=[],idx=[];for(let i=0;i<across.length;i++){let p=across[i];for(let j=0;j<p.length;j++)v.push(...p[j]);if(i)for(let j=0;j<p.length-1;j++){let a=(i-1)*p.length+j,b=a+p.length;idx.push(a,a+1,b,b,a+1,b+1)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();if(material===groundMat){const co=[],c=new T.Color(), pal=[0x675338,0x775735,0x5f5335,0x54583b,0x885d37];for(let n=0;n<v.length;n+=3){const q=(Math.sin(v[n]*.135+v[n+2]*.23+group.position.z*.12)+Math.sin(v[n]*.33-v[n+2]*.07))*.5;const t=Math.min(3.99,(q+1)*1.99),i=Math.floor(t);c.setHex(pal[i]).lerp(new T.Color(pal[i+1]),t-i);co.push(c.r,c.g,c.b)}g.setAttribute('color',new T.Float32BufferAttribute(co,3))}const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;group.add(mesh)}
const views=[[178,-1,50],[343,1,55],[512,-1,65],[523,1,53],[660,1,38]];
const glade=(s,side)=>Math.max(0,...views.filter(x=>x[1]===side).map(([m,_,w])=>Math.exp(-(((s-m)/w)**2))));
function h(s,d){const t=Math.abs(d),side=Math.sign(d),damp=1-.77*glade(s,side);return yAt(s)-.12+Math.max(0,t-7)*(.055+damp*(.045+.060*Math.sin(s*.024+d*.035)))+.27*Math.sin(d*.8+s*.21)*Math.min(1,Math.max(0,t-6)/3)+damp*Math.sin(s*.021-d*.025)*6.8*Math.min(1,Math.max(0,t-12)/50)}
const mulchG=new T.CircleGeometry(1,5);mulchG.rotateX(-Math.PI/2);
const logG=new T.CylinderGeometry(.65,1,1,6);logG.rotateZ(Math.PI/2);
const fernG=new T.BufferGeometry(),fv=[];
for(let i=0;i<7;i++){const a=i*2.399,dx=Math.cos(a),dz=Math.sin(a),len=.45+(i%3)*.17;for(let j=0;j<4;j++){const t=j/4,u=(j+1)/4,w=(1-t)*.15;let m=(t+u)*.5;const y=t=>.06+Math.sin(t*2.02)*.37;fv.push(dx*t*len,y(t),dz*t*len,dx*m*len-dz*w,y(m)-.026,dz*m*len+dx*w,dx*u*len,y(u),dz*u*len,dx*t*len,y(t),dz*t*len,dx*u*len,y(u),dz*u*len,dx*m*len+dz*w,y(m)-.026,dz*m*len-dx*w)}}
fernG.setAttribute('position',new T.Float32BufferAttribute(fv,3));fernG.computeVertexNormals();
const fernMat=mat(0xffffff);fernMat.side=T.DoubleSide;
function make(k){const a=k*N, group=new T.Group();group.position.z=-a;scene.add(group);const rng=rand(k*9371+105), ground=[],edges=[],road=[],paint=[], tr=[], cn=[], dc=[], rs=[], grass=[], moss=[], wood=[], ferns=[], needles=[], treeShadows=[],treeBatches=new Map(),plantBatches=new Map(),rockBatches=new Map();
for(let dz=0;dz<=N;dz+=step){const s=a+dz,x=xAt(s),y=yAt(s);
ground.push([-190,-100,-55,-28,-14,-6.5,6.5,14,28,55,100,190].map(d=>[x+d,h(s,d),-dz]));
edges.push([-6.6,-5.7,5.7,6.6].map(d=>[x+d,y-.05,-dz]));
road.push([-5.8,0,5.8].map(d=>[x+d,y,-dz]));
}
ribbons(group,ground,groundMat);ribbons(group,edges,edgeMat);ribbons(group,road,roadMat);
for(const lane of [-5.25,5.25]){ribbons(group,Array.from({length:17},(_,i)=>{const s=a+i*step;return [lane-.055,lane+.055].map(d=>[xAt(s)+d,yAt(s)+.023,-i*step])}),paintMat)}
for(let dz=0;dz<N;dz+=8){const t=dz+1.55;paint.push([xAt(a+t),yAt(a+t)+.020,-t,.12,.028,3.10,-roadAng(a+t),0xffffff])}batch(group,dashG,paintMat,paint);
const occupied=[[],[]];
for(let j=0;j<196;j++){
 const z=rng()*N,s=a+z,side=j%2?1:-1,near=j<70,field=(Math.sin(s*.076+side*2.3)+Math.sin(s*.037-side)*.7);
 const d=side*(near?8.7+Math.pow(rng(),1.7)*21:24+Math.pow(rng(),1.8)*95),t=Math.abs(d),gap=glade(s,side);
 const pass=s>475&&s<573;if(pass&&t<34+(side<0?14:7)&&rng()<(gap>.80?.994:.80))continue;
 if(gap>.43&&t<74&&rng()<gap*(t<23?.88:.98))continue;
 if(near&&rng()<Math.max(0,-field*.35))continue;
 let other=occupied[side===1?1:0];if(other.some(([q,e])=>(q-z)**2+(e-d)**2<(near?8.4:10.8)))continue;
 other.push([z,d]);const x=xAt(s)+d,y=h(s,d),H=near?13+Math.pow(rng(),.85)*20:8+rng()*23;
 const con=rng()<(.64+.22*Math.sin(s*.034+side*1.6)+.09*Math.sin(d*.11)), turn=rng()*6.28,spread=.77+rng()*.39;
 const pocket=Math.sin(s*.035+side*.84)*.5+.5, draw=rng();
 const id=con?(draw<.61?3:draw<.86?4:5):(draw<.39+.29*pocket?0:draw<.80?1:2);
 const lod=t<22&&!low&&(j%3===0||(j%7===1&&id===0))?0:t<38?1:2;
 const v=(j+k+37)%2, key=[id,lod,v].join('-'),hue=.82+rng()*.27;
 const c=new T.Color(hue,hue*(.97+rng()*.07),hue*(.91+rng()*.14)).getHex();
 enqueue(treeBatches,key,[x,y,-z,H*spread,H,H*spread,turn,c]);
 if(t<37)treeShadows.push([x,y+.065,-z,H*.14,1,H*.11,turn,0xffffff]);
}
for(let i=0;i<370;i++){
 const z=rng()*N,s=a+z,d=(i%2?1:-1)*(6.45+Math.pow(rng(),2.0)*43),x=xAt(s)+d,y=h(s,d),f=rng(),turn=rng()*6.28;
 if(f<.16){const sc=.25+rng()*(i%9===1?2.45:1.04); const kind=(i+k+40)%4;
 enqueue(rockBatches,kind,[x,y-.035,-z,sc,sc*(.68+rng()*.28),sc*.85,turn,0xffffff]);
 if(sc>.98){enqueue(rockBatches,(kind+1)%4,[x+.62*sc,y-.027,-z-.28*sc,sc*.45,sc*.41,sc*.51,turn+1.6,0xffffff]);moss.push([x-.20,y+sc*.48,-z+.08,sc*.33,sc*.115,sc*.31,turn,0x62633c]);}}
 else if(f<.50&&Math.abs(d)<33){const pick=rng(), id=pick<.16?0:pick<.27?1:pick<.34?2:pick<.52?3:pick<.73?4:pick<.81?5:pick<.90?6:pick<.98?7:8;
 const scale=(id===6?.59:id===4?.65:1.08)*(.50+rng()*.63);
 enqueue(plantBatches,id,[x,y,-z,scale,scale,scale,turn,0xffffff]);}
 else if(f<.54&&Math.abs(d)>8){const w=.64+rng()*2.2;wood.push([x,y+.07,-z,w,.085,.085,turn,0x624a35],[x+w*.21,y+.055,-z-.17,w*.48,.049,.049,turn+.48,0x806344])}
 else if(f<.64&&Math.abs(d)<19){let sc=.45+rng()*.48;enqueue(plantBatches,4,[x,y,-z,sc,sc,sc,turn,0xffffff]);}
 else if(f>.72){for(let q=0;q<3;q++){const dx=(rng()-.5)*1.25,dz=(rng()-.5)*1.25,yy=h(s-dz,d+dx);let w=.04+rng()*.13;needles.push([x+dx,yy+.035,-z+dz,w,1,w*.6,turn+i,gold[i%6]])}}
}
for(const [key,items] of treeBatches){const [id,lod,v]=key.split('-').map(Number),mesh=specimen(id,lod,v);
 const n=group.children.length;batch(group,mesh.wood,botanicalBark,items);batch(group,mesh.leaves,botanicalLeaf,items);
 group.children[n].name=treeNames[id]+': trunk · LOD '+lod;group.children[n+1].name=treeNames[id]+': crown · LOD '+lod;
 group.children[n].userData.botanicalLod=lod;group.children[n+1].userData.botanicalLod=lod;
}
for(const [id,items] of plantBatches)batch(group,florets[id],botanicalGround,items);
for(const [id,items] of rockBatches)batch(group,boulders[id],boulderMat,items);
batch(group,bushG,leavesMat,moss);batch(group,logG,barkMat,wood);batch(group,mulchG,fernMat,needles);batch(group,shadowDisk,treeShade,treeShadows);return group}
function maintain(s){let k=Math.floor(s/N);for(let i=k-1;i<=k+3;i++)if(!chunks.has(i))chunks.set(i,make(i));for(const [i,g] of chunks)if(i<k-1||i>k+3){g.traverse(m=>{if(m.isInstancedMesh)m.dispose();else if(m.isMesh)m.geometry.dispose()});g.removeFromParent();chunks.delete(i)}}
const skylines=[];
function ridge(id,z,base,span,summits,tones,foot=false){
 const r=rand(id),verts=[],idx=[],colors=[],cols=48,rows=7,c=new T.Color();
 function peak(x){return summits.reduce((h,[m,w,a])=>h+a*Math.exp(-(((x-m)/w)**2)),0)}
 for(let j=0;j<rows;j++)for(let i=0;i<=cols;i++){
 const u=i/cols;let x=(u-.5)*span+(i&&i<cols?(r()-.5)*span/cols*.62:0),jitter=(r()-.5)*6;
 const t=j/(rows-1), height=peak(x)*(Math.sin(t*Math.PI*.82)**1.17);
 const depth=(t-.46)*115;verts.push(x,base+height*(foot?1:1.77)+jitter*(foot?.48:1.30),z-depth);
 const w=r(), snow=!foot&&height>83+12*Math.sin(x*.077+j);
 c.setHex(snow?tones[3]:tones[Math.min(2,Math.floor(w*3))]);colors.push(c.r,c.g,c.b);
 }
 for(let j=0;j<rows-1;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;if((i+j)%3===0)idx.push(a,a+1,b+1,a,b+1,b);else idx.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));const ridgeGroup=new T.Group();scene.add(ridgeGroup);ridgeGroup.add(m);skylines.push([ridgeGroup,z]);
 if(foot){const pines=[];for(let i=0;i<715;i++){const x=(r()-.5)*span*.99,t=.31+r()*.48, h=peak(x)*Math.sin(t*Math.PI*.82)**1.17;const hh=1.4+r()*4.1;pines.push([x,base+h+hh*.24,z-(t-.46)*115,hh*.55,hh,hh*.55,r()*6.28,[0x798778,0x839184,0x708477][i%3]])}
 const bg=new T.MeshBasicMaterial({color:0xffffff,fog:false,side:T.DoubleSide});batch(ridgeGroup,gPine,bg,pines);}
}
for(const [id,z,b] of [[7,-500,0],[11,-820,34],[15,-1130,-46]]){
 ridge(id,z-149,-25,880,[[b-215,73,71],[b-89,46,124],[b-41,33,78],[b+68,57,98],[b+169,42,128],[b+238,76,71]],[0xa8a5a2,0xa0a5a5,0x949e9f,0xc6c5b9]);
 ridge(id+1,z,-32,680,[[b-220,89,79],[b-115,65,57],[b-49,31,34],[b+133,71,64],[b+197,72,48]],[0x94988a,0x8e9789,0x859286],true);
}
const car=new T.Group();scene.add(car);
let wheels=[],body;
const uri=document.getElementById('model').textContent.trim();
const loader=new GLTFLoader();loader.load('data:model/gltf-binary;base64,'+uri,g=>{
body=g.scene;body.rotation.y=Math.PI;car.add(body);body.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true}if(/wheel/i.test(n.name)&&!n.isMesh&&n.children.some(v=>v.isMesh))wheels.push(n)});$('#start').disabled=false;
},undefined,e=>{$('#start').textContent='Ошибка 3D-модели';console.error(e)});
const shade=new T.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(10,9,7,.82)');g.addColorStop(.5,'rgba(10,9,7,.55)');g.addColorStop(1,'rgba(10,9,7,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return c})());
const shadowDisk=new T.PlaneGeometry(2,2);shadowDisk.rotateX(-Math.PI/2);
const treeShade=new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
const shadow=new T.Mesh(new T.PlaneGeometry(4.5,6.9),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);
const flakes=Array.from({length:94},(_,i)=>{const q=rand(i*38191+42);return [q()*64-32,q()*16,q()*87,q(),q()*6]});
const fl=new T.InstancedMesh(new T.PlaneGeometry(.14,.08),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),flakes.length);fl.frustumCulled=false;flakes.forEach((v,i)=>fl.setColorAt(i,col.setHex(gold[i%gold.length])));scene.add(fl);
let on=false, started=false, s=12,lane=1.65,vel=0,turn=0,time=0,previous=performance.now(),keys=new Set(),touch=new Set(),lastChunk=Infinity;const p=new T.Vector3(),look=new T.Vector3();
const pressed=(...codes)=>codes.some(k=>keys.has(k)||touch.has(k));
function setRun(v){if(v&&$('#start').disabled)return;on=v;keys.clear();touch.clear();if(v)started=true;cover.hidden=v;hud.dataset.play=v?'1':'0';$('#start').textContent=started?'Продолжить':'На дорогу';$('#restart').hidden=!started;cover.dataset.paused=started?'1':'0'}
const rayButton=$('#ray');function setRays(on){fx.uniforms.reflections.value=on?1:0;rayButton.setAttribute('aria-pressed',String(on));rayButton.textContent=on?'Отражения · вкл':'Отражения · выкл'}
rayButton.onclick=()=>setRays(!Boolean(fx.uniforms.reflections.value));setRays(true);
$('#start').onclick=()=>setRun(true);$('#pause').onclick=()=>setRun(false);
$('#restart').onclick=()=>{s=12;lane=1.65;vel=0;time=0;lastChunk=Infinity;setRun(true)};
addEventListener('keydown',e=>{if(['Space','ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].includes(e.code))e.preventDefault();if(!e.repeat&&e.code==='Escape'&&started)setRun(!on);else keys.add(e.code)});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{if(on)setRun(false)});document.addEventListener('visibilitychange',()=>{if(document.hidden&&on)setRun(false)});
document.querySelectorAll('[data-key]').forEach(b=>{const key=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch.add(key);b.classList.add('down')};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{touch.delete(key);b.classList.remove('down')}});
function frame(now,manual=false){if(!manual)requestAnimationFrame(frame);if(held&&!manual)return;const elapsed=(now-previous)/1000;const dt=Math.min(.05,elapsed);previous=now;
if(on&&!review&&elapsed<.5){frameBudget=frameBudget*.975+elapsed*.025;if(frameBudget>.039&&quality>.68&&time>2){quality=Math.max(.65,quality-.12);frameBudget=.023;fx.uniforms.steps.value=Math.min(fx.uniforms.steps.value,8);fx.uniforms.reflectSteps.value=Math.min(fx.uniforms.reflectSteps.value,10);size()}}
if(on){time+=dt;const throttle=pressed('KeyW','ArrowUp')?1:0,brake=pressed('KeyS','ArrowDown','Space'), off=Math.abs(lane)>5.0, goal=s>=END?0:brake?0:off?9:throttle?39:19;
vel+=T.MathUtils.clamp(goal-vel,-26*dt,(throttle?9:5)*dt);s=Math.min(END,s+vel*dt);
const steer=Number(pressed('KeyD','ArrowRight'))-Number(pressed('KeyA','ArrowLeft'));turn=T.MathUtils.lerp(turn,steer,1-Math.exp(-7*dt));
lane=T.MathUtils.clamp(lane+turn*dt*(1.15+vel*.142)*(vel>.3?1:0),-7.15,7.15);for(const w of wheels)w.rotateX(-vel*dt/.33);
}
let k=Math.floor(s/N);if(k!==lastChunk){maintain(s);lastChunk=k}
const x=xAt(s)+lane,y=yAt(s),angle=roadAng(s);
car.position.set(x,y+.045,-s);car.rotation.set(Math.atan2(yAt(s+1)-yAt(s-1),2),-angle-turn*.18,turn*.046);
shadow.position.set(x,y+.026,-s);shadow.rotation.z=angle;
const mobile=camera.aspect<.82, back=mobile?10.3:10.7, off=(on||started?.35:2.6)-turn*.37;
p.set(xAt(s-back)+lane+off,y+3.40+Number(mobile)*.55,-s+back);
look.set(xAt(s+11)+lane*.47,y+2.35,-s-11);
if(pending)camera.position.copy(p);else camera.position.lerp(p,!on&&time===0?.12:1-Math.exp(-9*dt));camera.lookAt(look);
flakes.forEach(([a,b,c,d,e],i)=>{o.position.set(x+a+(1.5+2*d)*Math.sin(time*(.29+d*.38)+e),((b-time*(.32+d*.37))%15+15)%15+y,-s-((c-s*.32)%87+87)%87);o.rotation.set(time*(.7+d)+e,e+time*d,e);o.scale.setScalar(.6+d);o.updateMatrix();fl.setMatrixAt(i,o.matrix)});fl.instanceMatrix.needsUpdate=true;
speedEl.textContent=Math.round(vel*3.6);distEl.textContent=(Math.max(0,s-12)/1000).toFixed(2);
for(const [ridge,z] of skylines)ridge.visible=-z-s>280;
for(const [k,g] of chunks){const casts=k>=Math.floor(s/N)-1&&k<=Math.floor(s/N)+1;for(const m of g.children)if(m.userData.isCanopy)m.castShadow=casts&&(m.userData.botanicalLod??0)<2;}
breeze.value=time;
fx.render(x,y,-s,time,Boolean(pending));

}
const review=new URLSearchParams(location.search).has('review');let pending=false,held=false;
if(review)window.previewFrame=(at,roll=24,ssr=true)=>{fx.uniforms.reflections.value=ssr?1:0;s=Math.max(12,Math.min(END,at));vel=roll;time=at/33;started=true;on=false;cover.hidden=true;hud.dataset.play='0';held=pending=true;frame(performance.now(),true);pending=false;return r.domElement.toDataURL('image/jpeg',.94)};
camera.position.set(xAt(4)+4,3.8,-4);requestAnimationFrame(frame);
