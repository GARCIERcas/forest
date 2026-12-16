import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const $=s=>document.querySelector(s), hud=$('#hud'), cover=$('#cover'), speedEl=$('#speed'), distEl=$('#dist');
const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.12,540);
const r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
r.setPixelRatio(Math.min(devicePixelRatio,1.65)); r.setClearColor(0,0); r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.25;
$('#view').append(r.domElement);scene.fog=new T.FogExp2(0x989084,.0103);
scene.add(new T.HemisphereLight(0xffe6ca,0x41464a,2.1));
const sun=new T.DirectionalLight(0xffcc8b,2.5);sun.position.set(-55,35,-65);scene.add(sun);
const bounce=new T.DirectionalLight(0xa6c8c0,.46);bounce.position.set(13,11,30);scene.add(bounce);
function size(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();r.setSize(innerWidth,innerHeight)}addEventListener('resize',size);size();
const xAt=s=>20*Math.sin(s*.009)+7*Math.sin(s*.021)+25*Math.sin(s*.0023);
const yAt=s=>2.1*Math.sin(s*.018)+1.2*Math.sin(s*.037);
const roadAng=s=>Math.atan2(xAt(s+.5)-xAt(s-.5),1);
const N=64, step=4, mat=(color)=>new T.MeshStandardMaterial({color,roughness:.96,flatShading:true});
const roadMat=mat(0x393e3d), edgeMat=mat(0x655e4c), groundMat=mat(0x51412e), paintMat=mat(0xe4cdb0);
const barkMat=mat(0xffffff), leavesMat=mat(0xffffff), stoneMat=mat(0xffffff);
const dashG=new T.BoxGeometry(1,1,1), trunkG=new T.CylinderGeometry(.12,.29,1,6), rockG=new T.IcosahedronGeometry(1,0), bushG=new T.IcosahedronGeometry(1,0);
const gPine=new T.BufferGeometry();
gPine.setAttribute('position',new T.Float32BufferAttribute([-.77,-.15,.26, 0,1.24,0, .66,-.24,.24, 0,-.52,.88, -.77,-.15,.26, .66,-.24,.24, .66,-.24,.24,0,1.24,0,.03,-.20,-.68, -.77,-.15,.26,.03,-.20,-.68,0,1.24,0, 0,-.52,.88,.66,-.24,.24,.03,-.20,-.68, -.77,-.15,.26,0,-.52,.88,.03,-.20,-.68],3));{const a=gPine.attributes.position.array;for(let i=0;i<a.length;i+=9)for(let j=0;j<3;j++){const v=a[i+3+j];a[i+3+j]=a[i+6+j];a[i+6+j]=v}}gPine.computeVertexNormals();
const o=new T.Object3D(), col=new T.Color(), chunks=new Map(), greens=[0x263e34,0x334a36,0x3e5440,0x4d5a39], gold=[0xca812d,0xaf5b27,0xd78e33,0x8c4825,0xe5ae4b,0xb46929];
function batch(group,geom,material,items){if(!items.length)return;const m=new T.InstancedMesh(geom,material,items.length);items.forEach(([x,y,z,sx,sy,sz,a,c],i)=>{o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(0,a,0);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(c)m.setColorAt(i,col.setHex(c))});group.add(m)}
function rand(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
function ribbons(group,across,material){const v=[],idx=[];for(let i=0;i<across.length;i++){let p=across[i];for(let j=0;j<p.length;j++)v.push(...p[j]);if(i)for(let j=0;j<p.length-1;j++){let a=(i-1)*p.length+j,b=a+p.length;idx.push(a,a+1,b,b,a+1,b+1)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();group.add(new T.Mesh(g,material))}
function h(s,d){return yAt(s)-.12+Math.max(0,Math.abs(d)-7)*(.075+.064*Math.sin(s*.040+d*.032))+.23*Math.sin(d*.8+s*.21)*Math.min(1,Math.max(0,Math.abs(d)-6)/3)}
function make(k){const a=k*N, group=new T.Group();group.position.z=-a;scene.add(group);const rng=rand(k*9371+105), ground=[],edges=[],road=[],paint=[], tr=[], cn=[], dc=[], rs=[], grass=[];
for(let dz=0;dz<=N;dz+=step){const s=a+dz,x=xAt(s),y=yAt(s);
ground.push([-190,-100,-55,-28,-14,-6.5,6.5,14,28,55,100,190].map(d=>[x+d,h(s,d),-dz]));
edges.push([-6.6,-5.7,5.7,6.6].map(d=>[x+d,y-.05,-dz]));
road.push([-5.8,0,5.8].map(d=>[x+d,y,-dz]));
}
ribbons(group,ground,groundMat);ribbons(group,edges,edgeMat);ribbons(group,road,roadMat);
for(const lane of [-5.25,5.25]){ribbons(group,Array.from({length:17},(_,i)=>{const s=a+i*step;return [lane-.055,lane+.055].map(d=>[xAt(s)+d,yAt(s)+.023,-i*step])}),paintMat)}
for(let dz=0;dz<N;dz+=8){const t=dz+1.55;paint.push([xAt(a+t),yAt(a+t)+.020,-t,.12,.028,3.10,-roadAng(a+t),0xffffff])}batch(group,dashG,paintMat,paint);
for(let j=0;j<82;j++){
const z=rng()*N,s=a+z,side=j%2?1:-1,d=side*(8.4+Math.pow(rng(),1.7)*92),x=xAt(s)+d,y=h(s,d),H=9+rng()*21;
const con=rng()<.72, turn=rng()*6.28;
tr.push([x,y+H*.48,-z,H*.082,H*.96,H*.082,turn,con?0x503b29:0x68462e]);
if(con){
const tiers=6+Math.floor(rng()*4);
for(let i=0;i<tiers;i++){const t=i/tiers,w=H*(.205-.17*t)*(rng()*.23+.80), cy=y+H*(.25+.71*t),ct=turn+i*2.39;
for(let p=0;p<3;p++){const q=ct+p*2.094,rr=w*(.3+rng()*.16);cn.push([x+Math.cos(q)*rr,cy+rng()*H*.037,-z+Math.sin(q)*rr,w*.91,H*(.122-.037*t),w*.85,-q+1.5,greens[(i+p+Math.floor(rng()*2))%4]])}}
}else{
for(let i=0;i<12;i++){const t=i/11, ang=i*2.399+turn, spread=H*(.12+.09*Math.sin(t*3.1)), rr=spread*(.55+rng()*.70), cy=y+H*(.55+.4*t)+(rng()-.5)*2;
dc.push([x+Math.cos(ang)*rr,cy,-z+Math.sin(ang)*rr,H*(.12+rng()*.035),H*(.10+rng()*.068),H*(.12+rng()*.045),ang,gold[(i+Math.floor(rng()*3)+j)%gold.length]])}
}}
for(let i=0;i<220;i++){const z=rng()*N,s=a+z,d=(i%2?1:-1)*(6.1+Math.pow(rng(),1.6)*39),x=xAt(s)+d,y=h(s,d),f=rng();if(f<.20){const sc=.24+rng()*1.25;rs.push([x,y+.10,-z,sc,sc*.62,sc*.77,rng()*6.28,[0x777367,0x645f52,0x857a66][i%3]])}else{const sc=.12+rng()*.52;grass.push([x,y-.025,-z,sc*1.5,sc*.6,sc*.95,rng()*6.28,[0x6e5f38,0x95602d,0xaa733e,0x506347,0x484739][i%5]])}}
batch(group,trunkG,barkMat,tr);batch(group,gPine,leavesMat,cn);batch(group,bushG,leavesMat,dc);batch(group,rockG,stoneMat,rs);batch(group,bushG,leavesMat,grass);return group}
function maintain(s){let k=Math.floor(s/N);for(let i=k-1;i<=k+4;i++)if(!chunks.has(i))chunks.set(i,make(i));for(const [i,g] of chunks)if(i<k-1||i>k+4){g.traverse(m=>{if(m.isInstancedMesh)m.dispose();else if(m.isMesh)m.geometry.dispose()});g.removeFromParent();chunks.delete(i)}}
const car=new T.Group();scene.add(car);
let wheels=[],body;
const uri=document.getElementById('model').textContent.trim();
const loader=new GLTFLoader();loader.load('data:model/gltf-binary;base64,'+uri,g=>{
body=g.scene;body.rotation.y=Math.PI;car.add(body);body.traverse(n=>{if(/wheel/i.test(n.name)&&!n.isMesh&&n.children.some(v=>v.isMesh))wheels.push(n)});$('#start').disabled=false;
},undefined,e=>{$('#start').textContent='Ошибка 3D-модели';console.error(e)});
const shade=new T.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(10,9,7,.82)');g.addColorStop(.5,'rgba(10,9,7,.55)');g.addColorStop(1,'rgba(10,9,7,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return c})());
const shadow=new T.Mesh(new T.PlaneGeometry(4.5,6.9),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);
const flakes=Array.from({length:66},(_,i)=>{const q=rand(i*38191+42);return [q()*64-32,q()*16,q()*87,q(),q()*6]});
const fl=new T.InstancedMesh(new T.PlaneGeometry(.14,.08),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),flakes.length);fl.frustumCulled=false;flakes.forEach((v,i)=>fl.setColorAt(i,col.setHex(gold[i%gold.length])));scene.add(fl);
let on=false, started=false, s=12,lane=1.65,vel=0,turn=0,time=0,previous=performance.now(),keys=new Set(),touch=new Set(),lastChunk=Infinity;const p=new T.Vector3(),look=new T.Vector3();
const pressed=(...codes)=>codes.some(k=>keys.has(k)||touch.has(k));
function setRun(v){if(v&&$('#start').disabled)return;on=v;keys.clear();touch.clear();if(v)started=true;cover.hidden=v;hud.dataset.play=v?'1':'0';$('#start').textContent=started?'Продолжить':'На дорогу';$('#restart').hidden=!started;cover.dataset.paused=started?'1':'0'}
$('#start').onclick=()=>setRun(true);$('#pause').onclick=()=>setRun(false);
$('#restart').onclick=()=>{s=12;lane=1.65;vel=0;time=0;lastChunk=Infinity;setRun(true)};
addEventListener('keydown',e=>{if(['Space','ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].includes(e.code))e.preventDefault();if(!e.repeat&&e.code==='Escape'&&started)setRun(!on);else keys.add(e.code)});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{if(on)setRun(false)});document.addEventListener('visibilitychange',()=>{if(document.hidden&&on)setRun(false)});
document.querySelectorAll('[data-key]').forEach(b=>{const key=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch.add(key);b.classList.add('down')};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{touch.delete(key);b.classList.remove('down')}});
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-previous)/1000);previous=now;
if(on){time+=dt;const throttle=pressed('KeyW','ArrowUp')?1:0,brake=pressed('KeyS','ArrowDown','Space'), off=Math.abs(lane)>5.0, goal=brake?0:off?9:throttle?39:19;
vel+=T.MathUtils.clamp(goal-vel,-26*dt,(throttle?9:5)*dt);s+=vel*dt;
const steer=Number(pressed('KeyD','ArrowRight'))-Number(pressed('KeyA','ArrowLeft'));turn=T.MathUtils.lerp(turn,steer,1-Math.exp(-7*dt));
lane=T.MathUtils.clamp(lane+turn*dt*(1.15+vel*.142)*(vel>.3?1:0),-7.15,7.15);for(const w of wheels)w.rotateX(-vel*dt/.33);
}
let k=Math.floor(s/N);if(k!==lastChunk){maintain(s);lastChunk=k}
const x=xAt(s)+lane,y=yAt(s),angle=roadAng(s);
car.position.set(x,y+.045,-s);car.rotation.set(Math.atan2(yAt(s+1)-yAt(s-1),2),-angle-turn*.18,turn*.046);
shadow.position.set(x,y+.026,-s);shadow.rotation.z=angle;
const mobile=camera.aspect<.82, back=mobile?9.4:8.0, off=on||started?0:2.6;
p.set(xAt(s-back)+lane+off,y+3.20+Number(mobile)*.55,-s+back);
look.set(xAt(s+11)+lane*.47,y+.84,-s-11);
camera.position.lerp(p,previous===now&& !on&&time===0?.12:1-Math.exp(-9*dt));camera.lookAt(look);
flakes.forEach(([a,b,c,d,e],i)=>{o.position.set(x+a+2*Math.sin(time*(.5+d)+e),((b-time*(.9+d))%15+15)%15+y,-s-((c-s*.32)%87+87)%87);o.rotation.set(time*(.7+d)+e,e+time*d,e);o.scale.setScalar(.6+d);o.updateMatrix();fl.setMatrixAt(i,o.matrix)});fl.instanceMatrix.needsUpdate=true;
speedEl.textContent=Math.round(vel*3.6);distEl.textContent=(Math.max(0,s-12)/1000).toFixed(2);
r.render(scene,camera)
}
camera.position.set(xAt(4)+4,3.8,-4);requestAnimationFrame(frame);
