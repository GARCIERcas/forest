import * as T from 'three';

// Fixed world-space ridges lie beyond the finish so no mountain disappears mid-drive.
// Elevation, stratum colour and snow all depend on the same relief, not triangle IDs.
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
function hash(x,y){let v=Math.imul(x,0x1f1f1f1f)^Math.imul(y,0x5bd1e995);v=Math.imul(v^(v>>>13),0x27d4eb2d);return ((v^(v>>>15))>>>0)/4294967296}
function noise(x,y){const a=Math.floor(x),b=Math.floor(y),u=smooth(0,1,x-a),v=smooth(0,1,y-b);return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v)}
export function addRidgelines(scene){
  for(const [front,z,depth,cols,rows,peaks] of [
    [false,-1110,174,272,18,[[-530,141,118],[-325,84,108],[-237,49,89],[-67,107,114],[43,81,151],[149,58,77],[325,98,165],[493,109,91]]],
    [true,-958,119,164,12,[[-505,132,71],[-295,110,59],[-135,88,31],[107,102,35],[318,120,72],[528,138,68]]]
  ]){
    const p=[],tint=[],index=[],width=1536; const hBase=front?-14:-20;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const x=(i/cols-.5)*width,k=j/rows;
      const crest=.61+.115*Math.sin(x*.012)+.047*Math.sin(x*.026);
      const cross=k<crest ? smooth(0,1,k/crest)**.72 : 1-.66*smooth(0,1,(k-crest)/(1-crest));
      const valley=peaks.reduce((sum,[c,w,h])=>sum+h*Math.exp(-(((x-c)/w)**2)),0);
      const n=noise(x*.034,j*.12),fine=noise(x*.094,j*.41),gully=Math.abs(Math.sin(x*.033+n*4.3));
      const rugged=front ? .9+.15*n : .79+.23*n+.095*fine-.115*gully;
      const elev=valley*cross*rugged;
      p.push(x,hBase+elev,z-k*depth);
      tint.push(k, elev, n*.75+fine*.25);
      if(i&&j){const d=j*(cols+1)+i,a=d-cols-2,b=a+1,c=d-1;index.push(a,b,c,c,b,d)}
    }
    const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setIndex(index);geom.computeVertexNormals();
    const normal=geom.attributes.normal,colors=[],rock=new T.Color(),bare=new T.Color(),mist=new T.Color(front?0x8c9fa0:0xa3b2bb),sun=new T.Vector3(-.704,.249,-.665).normalize();
    const treeLow=new T.Color(0x415344),treeHigh=new T.Color(0x65705b),cliffA=new T.Color(0x6d716c),cliffB=new T.Color(0x918a7f),snow=new T.Color(0xcfd4d4);
    for(let i=0;i<normal.count;i++){
      const h=tint[i*3+1],n=tint[i*3+2], ny=normal.getY(i),nx=normal.getX(i),nz=normal.getZ(i);
      const lit=Math.max(0,nx*sun.x+ny*sun.y+nz*sun.z), timber=smooth(40,79,h+(n-.5)*24);
      rock.copy(treeLow).lerp(treeHigh,n);
      if(!front){bare.copy(cliffA).lerp(cliffB,n);rock.lerp(bare,timber);rock.lerp(snow,smooth(93,143,h+n*13)*smooth(.49,.90,ny)*.80)}
      rock.multiplyScalar(.76+.44*lit).lerp(mist,front?.39:.51);colors.push(rock.r,rock.g,rock.b);
    }
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh=new T.Mesh(geom,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));mesh.name=front?'Forested foothills':'Alpine skyline';scene.add(mesh);
  }
}
