import fs from 'node:fs';
import {buildTree,buildRock,buildGround,treeNames,groundNames} from '../src/flora.mjs';
function pack(g){return {xyz:Array.from(g.attributes.position.array),color:Array.from(g.attributes.color.array)}}
const output={trees:treeNames.map((name,i)=>{const a=buildTree(i,0,0);return {name,parts:[pack(a.wood),pack(a.leaves)]}}), rocks:[0,1,2,3].map(i=>pack(buildRock(i))),plants:groundNames.map((name,i)=>({name,parts:[pack(buildGround(i))]}))};
fs.writeFileSync(new URL('./geometry.json',import.meta.url),JSON.stringify(output));
console.log(JSON.stringify({trees:output.trees.map(o=>[o.name,o.parts.reduce((n,g)=>n+g.xyz.length/9,0)]),plants:output.plants.length,rockForms:output.rocks.length}));
