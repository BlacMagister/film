import assert from 'node:assert/strict';
import { bird, camera, parts, paint, scene, duration, flock, eye, view } from '../src/film.js';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';

function state(t) {
  paint(t);
  const res = [];
  scene.traverseVisible((obj) => {
    if (obj.isMesh || obj.isPoints) {
      assert(obj.matrixWorld.elements.every(Number.isFinite), obj.name + ' has an invalid transform at ' + t);
      res.push(obj.matrixWorld.toArray());
    }
  });
  return [camera.matrixWorld.toArray(), view.value.toArray(), res];
}
assert.equal(duration, 28);
assert.equal(Object.keys(parts).length, 22);
const release = state(12.5);
const flying = state(16);
paint(12.5 - 1e-6);
const before = bird.quaternion.clone();
paint(12.5);
assert(before.angleTo(bird.quaternion) < 1e-4, 'crane rotation jumps on release');
for (let frame = 0; frame < duration * 24; frame++) {
  const t = frame / 24;
  state(t);
  const { x, y, z } = view.value;
  assert(Math.min(x, y, 1 - x, 1 - y) >= z / 2 - 1e-6);
  assert.notEqual(eye.visible, parts.Shut.visible);
  if (t >= 14.25 && t < 19.75) {
    const centre = bird.getWorldPosition(new Vector3()).project(camera);
    assert(Math.abs(centre.x) < 1 && Math.abs(centre.y) < 1 && centre.z < 1 && centre.z > 0);
  }
  if (t < 12.5) {
    const palm = parts.Hand.localToWorld(new Vector3(44, 115.91, 12));
    assert(palm.distanceTo(bird.position) < 1e-5);
  }
}
assert.deepEqual(state(12.5), release, 'seeking must reconstruct the same frame');
paint(23);
assert.equal(flock.filter((o) => o.visible).length, 14);
assert.deepEqual(state(16), flying, 'seeking back from the last shot must restore the flock');
const file = readFileSync('build/Surat-Langit.html', 'utf8');
assert(file.includes('data:model/gltf-binary;base64,'));
assert(file.includes('data:image/png;base64,'));
const soundtrack = readFileSync('assets/surat-langit.m4a');
assert.equal(soundtrack.toString('ascii', 4, 8), 'ftyp');
assert(file.includes('data:audio/mp4;base64,' + soundtrack.toString('base64')));
assert(!/src="\.\/|href="\.\/|node:fs|\.\/assets\//.test(file));
console.log('Verified 672 poses, release, framing, seeking and embedded player assets including audio.');
