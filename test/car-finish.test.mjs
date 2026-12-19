import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {tuneCarFinish} from '../src/car-finish.mjs';

test('clearcoat uses existing physical materials and leaves geometry untouched',()=>{
  const geometry=new T.BoxGeometry();
  const paint=new T.MeshPhysicalMaterial({name:'01 Rosso Corsa • coachwork',metalness:.12});
  const rubber=new T.MeshStandardMaterial({name:'04 Rubber',roughness:.73});
  const glass=new T.MeshPhysicalMaterial({name:'08 Smoked blue opaque glazing'});
  const model=new T.Group();
  const mesh=new T.Mesh(geometry,[paint,rubber,glass]);
  model.add(mesh,new T.Mesh(geometry,paint));
  tuneCarFinish(model);
  assert.equal(mesh.geometry,geometry);
  assert.equal(paint.clearcoat,.88);
  assert.equal(paint.metalness,.035);
  assert.equal(rubber.roughness,.73);
  assert.equal(glass.transmission,0);
  assert.equal(glass.specularIntensity,1);
});
