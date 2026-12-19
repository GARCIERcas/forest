import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeFieldTiles} from '../src/field-tiles.mjs';
import {installFieldMaterials,roadWeatherGLSL} from '../src/surfaces.mjs';

test('plates are repeatable, use bounded storage and have no strong wrap seam',()=>{
 const {size,road,floor}=makeFieldTiles();const next=makeFieldTiles();
 assert.deepEqual(next.road,road);assert.deepEqual(next.floor,floor);
 assert.equal(road.byteLength+floor.byteLength,2*256*256*4);
 assert.throws(()=>makeFieldTiles(255),RangeError);
 for(const field of [road,floor])for(let chan=0;chan<4;chan++)for(const transpose of [false,true]){
  let seam=0,inside=0;const at=(x,y)=>field[4*(transpose?x*size+y:y*size+x)+chan];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const delta=Math.abs(at(x,y)-at((x+1)%size,y));if(x===size-1)seam+=delta;else inside+=delta;
  }
  assert.ok(inside>0);assert.ok(seam/size<inside/(size*(size-1))*1.65+1);
 }
});
test('six different shader programs share just two mipmapped repeating texture objects',()=>{
 const keys=['road','paint','soil','shoulder','rock','bark'];const materials=Object.fromEntries(keys.map(k=>[k,new T.MeshStandardMaterial()]));
 installFieldMaterials(materials,{capabilities:{getMaxAnisotropy:()=>2}});
 assert.equal(new Set(Object.values(materials).map(m=>m.customProgramCacheKey())).size,keys.length);
 const textures=new Set();for(const k of keys){
  const s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};materials[k].onBeforeCompile(s);
  assert.match(s.fragmentShader,/float fieldHeight=/);assert.match(s.vertexShader,/instanceMatrix\*fp/);
  if(k==='road'||k==='paint')assert.ok(s.fragmentShader.includes(roadWeatherGLSL));
  const {fieldStone,fieldSoil}=s.uniforms;assert.equal(fieldStone.value.colorSpace,T.NoColorSpace);assert.equal(fieldSoil.value.colorSpace,T.SRGBColorSpace);
  for(const {value} of [fieldSoil,fieldStone]){textures.add(value);assert.equal(value.wrapS,T.RepeatWrapping);assert.equal(value.wrapT,T.RepeatWrapping);assert.equal(value.anisotropy,2);assert.equal(value.generateMipmaps,true)}
 }assert.equal(textures.size,2);
});
