// Send static geometry once and evaluate the Three.js rig for each requested frame.
import { scene, camera, paint } from '../src/film.js';
import { AdditiveBlending, CustomBlending } from 'three';
import { createInterface } from 'node:readline';
const emit = (data) => process.stdout.write(JSON.stringify(data) + '\n');
const encode = (array) => Buffer.from(array.buffer, array.byteOffset, array.byteLength).toString('base64');
const meshes = {},
  programs = {};
scene.traverse((o) => {
  if (!o.isMesh && !o.isPoints) return;
  const m = o.material,
    g = o.geometry;
  programs[m.id] = { vs: m.vertexShader, fs: m.fragmentShader };
  if (meshes[g.id]) return;
  const attributes = {};
  for (const [key, a] of Object.entries(g.attributes)) {
    if (key === 'normal') continue;
    const values = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++)
      for (let j = 0; j < a.itemSize; j++) values[a.itemSize * i + j] = a.getComponent(i, j);
    attributes[key] = [a.itemSize, encode(values)];
  }
  meshes[g.id] = { attributes, index: g.index && encode(Uint32Array.from(g.index.array)) };
});
emit({ meshes, programs });
for await (const line of createInterface({ input: process.stdin })) {
  const [t, ...lens] = JSON.parse(line);
  paint(t, lens.length ? lens : null);
  const jobs = [];
  scene.traverseVisible((o) => {
    if (!o.isMesh && !o.isPoints) return;
    const m = o.material;
    const values = {};
    for (const [k, u] of Object.entries(m.uniforms)) {
      const v = u.value;
      values[k] = v?.toArray ? v.toArray() : (v ?? 0);
    }
    jobs.push({
      model: o.matrixWorld.elements,
      geom: o.geometry.id,
      mat: m.id,
      values,
      points: !!o.isPoints,
      blend: m.blending === CustomBlending ? 3 : !m.transparent ? 0 : m.blending === AdditiveBlending ? 2 : 1,
      depth: m.depthTest,
      write: m.depthWrite,
      order: o.renderOrder,
    });
  });
  jobs.sort((a, b) => a.order - b.order);
  emit({
    viewMatrix: camera.matrixWorldInverse.elements,
    projectionMatrix: camera.projectionMatrix.elements,
    jobs,
  });
}
