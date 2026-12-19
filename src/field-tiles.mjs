// Periodic, deterministic material plates. The RGB(A) fields are data, not
// photographs: pigment, displaced grit, twig and leaf shapes are generated here.
const clamp=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,t)=>a+(b-a)*t;
const byte=x=>Math.round(clamp(x)*255);
const wrap=(i,n)=>(i%n+n)%n;
function hash(x,y,k=0){let a=Math.imul(x^k,0x27d4eb2d)^Math.imul(y,0x165667b1);a=Math.imul(a^(a>>>15),0x85ebca6b);return ((a^(a>>>13))>>>0)/4294967296}
function lattice(u,v,n,k){const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a*=a*(3-2*a);b*=b*(3-2*b);
 const at=(p,q)=>hash(wrap(i+p,n),wrap(j+q,n),k);return mix(mix(at(0,0),at(1,0),a),mix(at(0,1),at(1,1),a),b)}
function grains(u,v,n){const i=Math.floor(u*n),j=Math.floor(v*n);let first=10,second=11,tone=.5;
 for(let k=-1;k<=1;k++)for(let m=-1;m<=1;m++){
  const a=wrap(i+k,n),b=wrap(j+m,n),dx=u*n-(i+k+.12+.76*hash(a,b,17)),dy=v*n-(j+m+.12+.76*hash(a,b,79)),dist=dx*dx+dy*dy;
  if(dist<first){second=first;first=dist;tone=hash(a,b,1987)}else if(dist<second)second=dist;
 }return [clamp((Math.sqrt(second)-Math.sqrt(first))*4),tone]}
export function makeFieldTiles(size=256){
 if(!Number.isInteger(size)||size<64||size>512||(size&(size-1)))throw new RangeError('plate size must be a power of two between 64 and 512');
 const road=new Uint8Array(size*size*4),floor=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const p=4*(y*size+x),u=(x+.5)/size,v=(y+.5)/size;
  const broad=lattice(u,v,4,91),lo=lattice(u,v,8,734),fine=hash(x,y,291),[top,tone]=grains(u,v,58);
  road[p]=byte(.12+.37*top+.13*tone+.22*fine+.12*lo); // height in bitumen
  road[p+1]=byte(.10+.58*top*tone+.22*fine+.08*lo);    // exposed aggregate
  road[p+2]=byte(.51*broad+.33*lo+.16*lattice(u,v,16,329)); // smooth weather field
  const drift=.55*lattice(u,v,8,199)+.30*lattice(u,v,16,389)+.15*lo;
  road[p+3]=byte(.24+.54*lattice(u+.075*drift,v,32,55)+.18*lo); // fractures / grain
  const moss=clamp((lo+.55*broad-.68)*2.5),lit=.63+.46*lo+.33*fine;
  // Earth and moss form the bed for a separate, sparse layer of dry litter.
  floor[p]=Math.round((76+4*moss)*lit);floor[p+1]=Math.round((58+20*moss)*lit);floor[p+2]=Math.round((42+4*moss)*lit);floor[p+3]=byte(.20+.27*top+.10*fine);
 }
 let step=0;const r=()=>hash(step++,41,1903);
 function put(ix,iy,color,h,t=1){const p=(wrap(ix,size)+wrap(iy,size)*size)*4;for(let i=0;i<3;i++)floor[p+i]=Math.round(mix(floor[p+i],color[i],t));floor[p+3]=Math.round(mix(floor[p+3],h,t))}
 function mark(cx,cy,l,w,ang,kind,color,shade){
  const cs=Math.cos(ang),sn=Math.sin(ang),pad=Math.ceil(l+w+1);
  for(let y=Math.floor(cy-pad);y<=cy+pad;y++)for(let x=Math.floor(cx-pad);x<=cx+pad;x++){
   const dx=x+.5-cx,dy=y+.5-cy,s=(dx*cs+dy*sn)/l,t=(-dx*sn+dy*cs)/w;
   if(Math.abs(s)>1)continue;
   const curl=.19*(s*s-.25),d=t-curl;
   const edge=kind===0?(1-s*s)*(.90+.10*Math.cos(21*s)):kind===1?.7+.22*s:.76*Math.sqrt(Math.max(0,1-s*s));
   const opacity=clamp((edge-Math.abs(d))*w+.34);if(!opacity)continue;
   const mid=kind===0?Math.exp(-Math.abs(d)*12):0;
   const v=.85+.12*s+.13*(d<0?1:0)+.16*mid+.07*hash(wrap(x,size),wrap(y,size),117);
   put(x,y,color.map(k=>k*v),shade+20*mid,opacity);
  }
 }
 const leaves=[[140,85,41],[144,107,64],[94,78,46],[174,126,69],[113,67,39],[130,92,55],[108,103,63]];
 for(let i=0;i<750;i++){
  const cx=r()*size,cy=r()*size,len=(.007+r()*.017)*size,width=len*(.25+r()*.21),ang=r()*Math.PI*2,color=leaves[Math.floor(r()*leaves.length)],shade=122+r()*34;
  mark(cx+.62,cy+.55,len,width,ang,0,[52,45,33],84);mark(cx,cy,len,width,ang,0,color,shade);
 }
 for(let i=0;i<270;i++){const len=(.009+.029*r())*size;mark(r()*size,r()*size,len,.38+.34*r(),r()*Math.PI,1,[91,72,48],140)}
 for(let i=0;i<185;i++){const len=(.003+.008*r())*size;mark(r()*size,r()*size,len,len*.68,r()*Math.PI,2,[109,103,83],142)}
 return {road,floor,size};
}
