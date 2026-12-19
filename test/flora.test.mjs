import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildTree,buildRock} from '../src/flora.mjs';

for (const species of [3,4,5]) test('finite and progressively cheaper conifer geometry: '+species,()=>{
  for(const variant of [0,1]){
    let count=Infinity;
    for(const lod of [0,1,2]){
      const {wood,leaves}=buildTree(species,lod,variant);
      const positions=leaves.getAttribute('position');
      assert.ok(positions.count>0 && positions.count<count);
      assert.ok(positions.array.every(Number.isFinite));
      assert.ok(leaves.boundingBox.max.y> .90);
      assert.ok(wood.getAttribute('position').count>0);
      count=positions.count;
      wood.dispose();
      leaves.dispose();
    }
  }
});

test('boulders present outward top faces for material and moss',()=>{
  for(const variant of [0,1,2,3]){
    const rock=buildRock(variant);
    const v=rock.getAttribute('position');
    const n=rock.getAttribute('normal');
    assert.equal(v.count/3,110);
    assert.ok(rock.boundingBox.max.y>=.845-1e-6);
    for(let i=n.count-30;i<n.count;i++)assert.ok(n.getY(i)>.78);
    rock.dispose();
  }
});
