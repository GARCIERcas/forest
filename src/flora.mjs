import * as T from 'three';
const TAU=Math.PI*2;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>a.clone().lerp(b,t);
function seeded(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
class MeshDraft{
 constructor(){this.xyz=[];this.col=[];}
 tri(a,b,c,shade){this.xyz.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);this.col.push(shade.r,shade.g,shade.b,shade.r,shade.g,shade.b,shade.r,shade.g,shade.b)}
 geometry(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(this.col,3));g.computeVertexNormals();g.computeBoundingBox();return g;}
}
const C=a=>new T.Color(a);
function tube(mesh,pts,radii,colors,rand,n=6){
 const rings=[];
 for(let i=0;i<pts.length;i++){
  const t=pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(0,i-1)]).normalize();
  const u=t.clone().cross(Math.abs(t.y)>.93?V(0,0,1):V(0,1,0)).normalize(),v=t.clone().cross(u).normalize();
  rings.push(Array.from({length:n},(_,j)=>{
   const a=j/n*TAU, rr=radii[i]*(.82+rand()*.36);return pts[i].clone().addScaledVector(u,Math.cos(a)*rr).addScaledVector(v,Math.sin(a)*rr);
  }));
 }
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
  const k=(j+1)%n,a=rings[i][j],b=rings[i][k],d=rings[i+1][j],c=rings[i+1][k];
  const shade=colors[(j+Math.floor(rand()*colors.length))%colors.length];mesh.tri(a,b,d,shade);mesh.tri(d,b,c,shade.clone().multiplyScalar(.92+rand()*.13));
 }
 for(let j=1;j<n-1;j++){let i=rings.length-1;mesh.tri(rings[i][0],rings[i][j],rings[i][j+1],colors[0]);}
}
// Through-cut polygon outlines, not crowns assembled from solid blobs.
const maple=[[0,-.58],[-.27,-.55],[-.43,-.29],[-.78,-.24],[-.53,.00],[-.85,.30],[-.43,.30],[-.42,.65],[-.20,.56],[0,1],[.20,.56],[.42,.65],[.43,.30],[.85,.30],[.53,0],[.78,-.24],[.43,-.29],[.27,-.55]];
const smallMaple=[[0,-.58],[-.59,-.20],[-.73,.34],[-.39,.30],[0,1],[.39,.30],[.73,.34],[.59,-.20]];
const oval=[[0,-.63],[-.37,-.43],[-.52,-.12],[-.45,.32],[-.32,.56],[0,.91],[.32,.56],[.45,.32],[.52,-.12],[.37,-.43]];
const birch=[[0,-.77],[-.29,-.48],[-.31,-.27],[-.45,-.17],[-.34,.08],[-.37,.17],[-.22,.48],[0,.86],[.22,.48],[.37,.17],[.34,.08],[.45,-.17],[.31,-.27],[.29,-.48]];
const kite=[[0,-.56],[-.51,.06],[-.33,.45],[0,.87],[.33,.45],[.51,.06]];
function blade(mesh,p,yl,w,shape,angle,tilt,shade,rand){
 const u=V(Math.cos(angle),0,Math.sin(angle)),v=V(-Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt)),n=u.clone().cross(v).normalize();
 let base=p.clone().addScaledVector(n,w*.12);
 let edges=shape.map(([x,y])=>p.clone().addScaledVector(u,x*w).addScaledVector(v,y*yl).addScaledVector(n,-Math.abs(x)*w*.12));
 for(let k=0;k<edges.length;k++){let c=shade.clone().multiplyScalar(.86+rand()*.25);mesh.tri(base,edges[k],edges[(k+1)%edges.length],c)}
}
// A comb of crossed shoots, with open gaps between pinnae. The branches
// contain silhouette detail rather than large, flat foliage polygons.
function needleShoot(mesh,from,end,width,colors,rand,detail,larch){
 const side=V(end.z-from.z,0,from.x-end.x).normalize();
 const cuts=detail===0?6:detail===1?4:detail===2?3:2;
 const stem=from.clone().lerp(end,.58);stem.y+=width*.20;
 const stemWidth=width*.19;
 mesh.tri(from,stem.clone().addScaledVector(side,stemWidth),end,colors[1]);
 mesh.tri(from,end,stem.clone().addScaledVector(side,-stemWidth),colors[1]);
 for(let i=0;i<cuts;i++){
  const t=(i+1)/(cuts+1);
  const c=mix(from,end,t);
  const q=mix(from,end,Math.min(1,t+.22));
  c.y+=Math.sin(t*Math.PI)*width*.20;
  const leaf=width*Math.pow(Math.sin(t*Math.PI),.79)*(.73+.34*rand());
  for(const sign of [-1,1]){
   const tip=mix(c,end,.11+rand()*.16).addScaledVector(side,sign*leaf*(.84+.27*rand()));
   const upswing=larch?.30:-.12;
   tip.y+=leaf*(upswing+(rand()-.44)*.81);
   const elbow=mix(c,tip,.55);elbow.y+=leaf*(.11+rand()*.20);
   const shade=colors[Math.floor(rand()*colors.length)].clone().multiplyScalar(.85+.20*rand());
   if(detail>=2)mesh.tri(c,tip,q,shade);
   else{
    mesh.tri(c,tip,elbow,shade);
    mesh.tri(c,elbow,q,shade);
    if(detail===0)mesh.tri(elbow,tip,q.clone().lerp(tip,.40),shade.clone().multiplyScalar(.89));
   }
  }
 }
}
export const treeNames=['Klon','Buk','Brzoza','Swierk','Jodla','Modrzew'];
const treePalette=[
 [0x9b3b19,0xc45c1b,0xd97520,0xed9b2b,0xf2b33a],
 [0x825026,0xa65d2a,0xc48a34,0xd19235,0xdb9d47],
 [0x8c8732,0xa6a13a,0xcbb24c,0xe5c75b,0xd8b33d],
 [0x203a31,0x2d4938,0x3d5941,0x4c603e,0x657046],
 [0x28413b,0x35534b,0x436757,0x577261,0x66836a],
 [0x657148,0x858047,0xad963b,0xc5a94b,0xd1bb59]
];
export function buildTree(id,lod=0,variant=0){
 const rng=seeded(49721+id*3259+variant*21341),wood=new MeshDraft(),leaves=new MeshDraft(),isNeedles=id>=3;
 const foliage=treePalette[id].map(C), bark=(id===2?[0x615849,0x978d76,0xb6b0a0,0xc0b8a4]:[0x4d3021,0x624232,0x745137,0x855b3d]).map(C);
 const topX=(rng()-.5)*(id===2?.18:.10),topZ=(rng()-.5)*.11;
 const trunkAt=t=>V(topX*t+Math.sin(t*7.0+variant)*.024*t,t,topZ*t+Math.sin(t*5.2)*.018*t);
 const baseR=[.034,.032,.021,.027,.030,.023][id];
 const rings=[-.013,.054,.21,.39,.61,.80,.96,1.015];
 if(id===2)rings.splice(3,0,.28,.32,.49);
 tube(wood,rings.map(trunkAt),rings.map((t,i)=>baseR*(i===0?1.52:Math.max(.06,1-t*.95))),bark,rng,lod===0?7:5);
 if(!lod)for(let k=0;k<5;k++){const a=k/5*TAU+(rng()-.5)*.35;let p=V(Math.cos(a)*baseR*2.7,-.02,Math.sin(a)*baseR*2.7);tube(wood,[trunkAt(.065),mix(trunkAt(.02),p,.53),p],[baseR*.48,baseR*.32,baseR*.025],bark,rng,4)}
 if(isNeedles){
  const count=lod===0?11:lod===1?8:6;
  for(let i=0;i<count;i++){
   const h=.29+i/(count-1)*.68+(rng()-.5)*.035;
   const width=([.29,.34,.285][id-3])*(1-((h-.24)/.78)**1.11)*(.88+.21*rng());
   const fans=lod===0?(id===4?5:4):lod===1?4:3;
   for(let j=0;j<fans;j++){
    const a=TAU*j/fans+i*1.52+variant*.87+(rng()-.5)*.45, origin=trunkAt(h),dir=V(Math.cos(a),0,Math.sin(a));
    const length=width*(.72+rng()*.49), elbow=origin.clone().addScaledVector(dir,length*.50);elbow.y+=id===4?-.024:-.033;
    const end=origin.clone().addScaledVector(dir,length);
    end.y+=([-.038,-.012,-.052][id-3])*(1-i/count)+(rng()-.42)*.036;
    if(lod<2)tube(wood,[origin,elbow,end],[length*.043,length*.025,.001],bark,rng,4);
    const larch=id===5;
    const f=id===4?.23:larch?.17:.19;
    const base=origin.clone().addScaledVector(dir,length*.19);
    base.y+=.018;
    needleShoot(leaves,base,end,length*f,foliage,rng,lod===2?3:lod,larch);
    const sub=lod===0?5:lod===1?3:1;
    for(let k=0;k<sub;k++){
     const frac=.20+(k+1)/(sub+1)*.66, sign=k%2?-1:1;
     const t=mix(elbow,end,Math.max(0,frac*2-1));
     if(frac<.50)t.copy(origin).lerp(elbow,frac*2);
     const aa=a+sign*(.54+rng()*.48);
     const l=length*(1-frac)*(.58+rng()*.36), branchDrop=id===3?-.20:larch?-.33:.06;
     const e=t.clone().add(V(Math.cos(aa)*l,l*(branchDrop+(rng()-.5)*.51),Math.sin(aa)*l));
     t.y+=.012;
     needleShoot(leaves,t,e,l*(id===4?.30:.26),foliage,rng,lod===2?3:2,larch);
    }
   }
  }
 }else{
  const count=lod===0?14:lod===1?11:8, span=[.46,.40,.278][id],form=id===0?1.0:id===1?.79:.65;
  const leafShape=lod===0?[maple,oval,birch][id]:id===0&&lod===1?smallMaple:kite;
  for(let i=0;i<count;i++){
   const t=i/(count-1),a=i*2.399+variant*1.4+(rng()-.5)*.46, h=.33+t*.61+(rng()-.5)*.069;
   const reach=span*Math.pow(Math.sin(Math.PI*(.17+.77*t)),form)*(.68+rng()*.43);
   const p=trunkAt(h), elbow=p.clone().add(V(Math.cos(a)*reach*.48,reach*(id===2?.57:.20),Math.sin(a)*reach*.48));
   const u=p.clone().add(V(Math.cos(a+.13)*reach,reach*(id===2?.69:.33),Math.sin(a+.13)*reach));
   tube(wood,[p,elbow,u],[baseR*(.52-.26*t),baseR*.19,baseR*.044],bark,rng,lod===0?5:4);
   const forks=lod===0?4:lod===1?3:2, density=lod===0?14:lod===1?10:7;
   for(let j=0;j<forks;j++){
    const at=.48+j/(forks-1)*.46,q=mix(elbow,u,at), ang=a+(j%2?1:-1)*(.46+rng()*.80);
    const l=span*(.20+rng()*.12)*(1-.34*t);
    const e=q.clone().add(V(Math.cos(ang)*l,.033+rng()*.054,Math.sin(ang)*l));
    if(lod<2)tube(wood,[q,mix(q,e,.56).add(V(0,.018,0)),e],[baseR*.13,baseR*.072,.0009],bark,rng,4);
    for(let k=0;k<density;k++){
     const f=(k+.55)/density,v=k*2.399+rng()*.65;
     const r=l*(.23+Math.sin(f*Math.PI)*.52)*(.5+rng()*.61), node=mix(q,e,.33+f*.79);
     node.add(V(Math.cos(v)*r,(rng()-.27)*l*.67,Math.sin(v)*r));
     const sz=([.034,.029,.022][id])*(.67+rng()*.78)*(lod===2?1.42:1);
     const hue=Math.min(4,Math.floor(rng()*4.1+(j%3===0?.85:0)));
     blade(leaves,node,sz*(id===2?1.55:1.04),sz,leafShape,v,.21+rng()*1.04,foliage[hue],rng);
    }
   }
  }
  for(let i=0;i<(lod===0?32:14);i++){
   const a=i*2.399, r=Math.sqrt(rng())*.087;
   const node=trunkAt(.96+(rng()-.58)*.127).add(V(Math.cos(a)*r,rng()*.04,Math.sin(a)*r));
   blade(leaves,node,.036,.034,leafShape,a,.40+rng()*.90,foliage[i%5],rng);
  }
 }
 return {wood:wood.geometry(),leaves:leaves.geometry()};
}
export const groundNames=['Hazel','Bramble','Rowan','Fern','Sedge','Heather','Fungi','Juniper','Stump'];
export function buildGround(id){
 const rng=seeded(40318+id*1369),g=new MeshDraft();
 const leaf=[
  [0x736c37,0x9b833d,0xaf954a],[0x674737,0x84523a,0xac6848],[0xb77931,0xc68a36,0xa85c2a],
  [0x4a633a,0x658047,0x74884a],[0x667044,0x90904f,0xa69655],[0x67734b,0x84605b,0xa77b83],
  [0x9e5e30,0xbc8b55,0xd2c29d],[0x305345,0x41604c,0x677b54],[0x4d392b,0x75563a,0xa5895d]
 ][id].map(C);
 if(id<3||id===5||id===7){
  const count=id===5?11:8, h=[.78,.52,.79,0,0,.37,0,.49][id];
  for(let j=0;j<count;j++){
   const a=j*2.399, r=.25+rng()*.46,p=V(Math.cos(a)*r,h*(.45+rng()*.57),Math.sin(a)*r);
   tube(g,[V(0,0,0),p.clone().multiplyScalar(.49),p],[.018,.011,.002],[C(0x65513b)],rng,4);
   for(let k=0;k<11;k++){
    const t=.28+k*.07,u=k*2.399,a=p.clone().multiplyScalar(t).add(V(Math.cos(u)*.19,t*.08,Math.sin(u)*.19));
    blade(g,a,id===5?.11:.14,id===7?.057:.118,id===0?oval:kite,u,.38+rng(),leaf[(j+k)%3],rng);
    if((id===2||id===5)&&k>7&&j%2===0){const color=C(id===2?0xa14827:0xac706e),tip=a.clone().add(V(0,.062,0));for(let l=0;l<4;l++)g.tri(tip,a.clone().add(V(.039*Math.cos(l*Math.PI/2),0,.039*Math.sin(l*Math.PI/2))),a.clone().add(V(.039*Math.cos((l+1)*Math.PI/2),0,.039*Math.sin((l+1)*Math.PI/2))),color);}
   }
  }
 }else if(id===3||id===4){
  const count=id===3?8:18;
  for(let i=0;i<count;i++){
   const a=i*2.399,l=.34+rng()*.53,dx=Math.cos(a),dz=Math.sin(a);
   const p=t=>V(dx*l*t,Math.sin(t*2.31)*l*(id===3?.65:1.12),dz*l*t);
   if(id===3){for(let j=0;j<7;j++)for(const d of [-1,1]){
    const t=.19+j*.107,size=.182*(1-t)*(.7+rng()*.53);
    const x=p(t);x.add(V(-dz*.052*d,.005,dx*.052*d));blade(g,x,size,size*.33,kite,a+d*1.0,.62,leaf[(i+j)%3],rng);
   }}
   else for(let j=0;j<4;j++){const v=p(j/4),u=p((j+1)/4),w=(1-j/4)*.045,c=leaf[i%3];g.tri(v.clone().add(V(-dz*w,0,dx*w)),v.clone().add(V(dz*w,0,-dx*w)),u,c);if(j<3)g.tri(u.clone().add(V(dz*w*.7,0,-dx*w*.7)),u,v.clone().add(V(dz*w,0,-dx*w)),c);}
  }
 }else if(id===6){
  for(let i=0;i<6;i++){
   const a=i*2.399,r=.08+rng()*.43,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.11+rng()*.31,w=h*.52;
   tube(g,[V(x,0,z),V(x+.01,h,z)],[w*.31,w*.18],[leaf[2]],rng,5);
   const segments=8;
   const ring=f=>Array.from({length:segments},(_,j)=>V(x+Math.cos(j/segments*TAU)*w*f,h+f*.01,z+Math.sin(j/segments*TAU)*w*f));
   const rim=ring(1),mid=ring(.56).map(v=>v.add(V(0,w*.35,0))),top=V(x,h+w*.46,z);
   for(let j=0;j<segments;j++){
    const k=(j+1)%segments;g.tri(top,mid[k],mid[j],leaf[j%2]);g.tri(mid[j],mid[k],rim[j],leaf[j%2]);g.tri(rim[j],mid[k],rim[k],leaf[j%2]);g.tri(V(x,h-.014,z),rim[j],rim[k],leaf[2]);
   }
  }
 }else{
  tube(g,[V(0,-.04,0),V(.02,.16,0),V(.08,.38,.04)],[.31,.24,.18],leaf,rng,8);
  for(let j=0;j<6;j++){const a=j/6*TAU;tube(g,[V(0,.12,0),V(Math.cos(a)*.35,.04,Math.sin(a)*.35),V(Math.cos(a)*.57,0,Math.sin(a)*.57)],[.12,.071,.002],leaf,rng,4);}
 }
 return g.geometry();
}
export function buildRock(variation){
 const r=seeded(8033+variation*1151),g=new MeshDraft();
 const strata=[0x696963,0x73706a,0x7d786e,0x797870,0x827d72].map(C);
 const n=10,points=[],stretch=.81+r()*.34,slant=.14+r()*.24;
 const profile=[[-.12,.72],[.065,.97],[.25,1.04],[.46,.92],[.65,.72],[.78,.44]];
 const sides=Array.from({length:n},()=>.83+r()*.29);
 for(let j=0;j<profile.length;j++){
  const ring=[],[level,size]=profile[j];
  for(let i=0;i<n;i++){
   const a=i/n*TAU+Math.sin(j*.93)*.14+(r()-.5)*.11;
   const rr=size*sides[i]*(.94+r()*.13);
   ring.push(V(Math.cos(a)*rr*stretch+slant*j/(profile.length-1)*.92,
    level+Math.sin(a*2.0+variation)*(.038+.009*j)+(r()-.5)*.093,
    Math.sin(a)*rr*(1.11-variation*.091)));
  }
  points.push(ring);
 }
 for(let j=0;j<points.length-1;j++)for(let i=0;i<n;i++){
  const k=(i+1)%n,a=points[j][i],b=points[j][k],d=points[j+1][i],e=points[j+1][k];
  const shade=strata[j].clone().multiplyScalar(.85+r()*.24);
  if((i+j)%3===1){g.tri(a,d,e,shade);g.tri(a,e,b,shade.clone().multiplyScalar(.94));}
  else {g.tri(a,d,b,shade);g.tri(b,d,e,shade.clone().multiplyScalar(1.05));}
 }
 const top=points.at(-1),crown=V(slant*.75,.845,-.04);
 for(let i=0;i<n;i++)g.tri(crown,top[(i+1)%n],top[i],strata[4].clone().multiplyScalar(.93+r()*.15));
 return g.geometry();
}
