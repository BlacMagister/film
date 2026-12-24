// Bake the Three.js transforms as Blender keyframes, preserving every hard cut.
import { mkdirSync, writeFileSync } from 'node:fs';
import { paint, camera, duration, parts, flock, wind, smile, view, cape } from '../src/film.js';
mkdirSync('build', { recursive: true });
const fps = 24,
  count = duration * fps;
const shots = [
  [0, 'Tanjung'],
  [96, 'Kertas'],
  [176, 'Kilau'],
  [246, 'Lepas'],
  [342, 'Terbang'],
  [474, 'Senyum'],
  [540, 'Pulang'],
];
const actors = { ...parts };
flock.forEach((c, i) =>
  c.traverse((o) => {
    if (o.isMesh) actors[o.name + '_' + (i + 1)] = o;
  }),
);
actors.Cape = cape.children[0];
const frames = [];
const compact = (m) => m.elements.map((x) => +x.toFixed(7));
for (let n = 0; n < count; n++) {
  const t = n / fps;
  paint(t);
  const pose = {};
  for (const [name, obj] of Object.entries(actors)) {
    let visible = true;
    for (let o = obj; o; o = o.parent) visible &&= o.visible;
    pose[name] = visible ? compact(obj.matrixWorld) : null;
  }
  frames.push({
    n: n + 1,
    pose,
    camera: compact(camera.matrixWorld),
    wind: wind.value,
    smile: smile.value,
    backdrop: view.value.toArray(),
  });
}
writeFileSync('build/camera.json', JSON.stringify({ shots, frames }));
const attr = actors.Cape.geometry.attributes;
const arrays = ['position', 'color', 'sway'].map((k) => Buffer.from(attr[k].array.buffer));
writeFileSync('build/cape.bin', Buffer.concat(arrays));
