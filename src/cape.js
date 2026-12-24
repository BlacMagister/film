// Three.js set dressing. Geometry is batched by wind response.
import * as T from 'three';
const { PI, sin, cos } = Math;
export function buildCape(time, wind) {
  let seed = 1783;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const cape = new T.Group();
  const positions = [],
    colors = [],
    movement = [];
  function point(p, c, w = 0) {
    positions.push(...p);
    movement.push(w);
    colors.push((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
  }
  function tri(a, b, c, ink, tip = ink, style = [0, 0, 0]) {
    point(a, ink, style[0]);
    point(b, ink, style[1]);
    point(c, tip, style[2]);
  }
  function quad(a, b, c, d, ink) {
    tri(a, b, c, ink);
    tri(a, c, d, ink);
  }
  function bar(x, y, z, l, h, d, palette) {
    const [bottom, body, edge, lit] = palette;
    const a = [x, y, z],
      b = [x + l, y, z],
      c = [x + l, y + h, z],
      e = [x, y + h, z];
    const f = [x, y, z - d],
      g = [x + l, y, z - d],
      i = [x + l, y + h, z - d],
      j = [x, y + h, z - d];
    quad(a, b, c, e, body);
    quad(e, c, i, j, lit);
    quad(a, f, g, b, bottom);
    quad(a, e, j, f, edge);
    quad(b, g, i, c, edge);
    quad(f, j, i, g, bottom);
  }
  const steel = [0x131b31, 0x34485a, 0x544456, 0xffb876];
  const dark = [0x0e162c, 0x202e40, 0x3f3648, 0xb37c68];
  const sill = [0x1d1c32, 0x3a3546, 0x725061, 0xc48e78];
  bar(-1030, -38, 280, 2060, 38, 368, sill);
  bar(-1030, -2, -67, 2060, 14, 21, sill);
  for (let i = 0; i < 1250; i++) {
    const x = (rnd() - 0.5) * 1030,
      z = rnd() * 250 - 62,
      l = rnd() * 5;
    tri([x, 0.03, z], [x + l, 0.03, z - 1], [x, 0.03, z - rnd() * 1.54], rnd() < 0.5 ? 0x855b58 : 0xf3b27f);
  }
  for (let x = -900; x < 1000; x += 68) bar(x, 0, 195, 0.43, 0.11, 262, dark);
  for (let j = 0; j < 2; j++) {
    const x = -4 + j * 8,
      z = 7 - j * 14;
    quad(
      [x - 5, 0.23, z + 4],
      [x + 10, 0.23, z + 4],
      [x - 64, 0.23, z + 53],
      [x - 78, 0.23, z + 53],
      0x483449,
    );
  }
  // Enamel guardrail and narrow rim of reflected sunlight.
  for (let x = -849; x <= 943; x += 184) {
    bar(x - 3.81, 10, -69, 7.62, 77, 6, steel);
    bar(x - 4.42, 80, -68.4, 8.84, 6.7, 7, dark);
    bar(x - 3.91, 15, -68.83, 0.8, 64, 0.36, dark);
    bar(x + 2.91, 15, -68.83, 0.8, 65, 0.36, [0x391f33, 0xcd8261, 0x503646, 0xffcb88]);
    bar(x - 6, 10, -66, 12, 6, 12, dark);
    for (let y of [19, 76]) {
      bar(x - 1.33, y, -67.74, 2.55, 2.4, 1.56, dark);
      bar(x - 0.73, y + 1, -67.51, 1.6, 1, 0.33, sill);
    }
  }
  bar(-1040, 86, -68, 2080, 4.98, 7.8, steel);
  bar(-1040, 90.74, -67.66, 2080, 0.55, 8.2, [0x533644, 0xffbc73, 0xffc973, 0xffebb0]);
  for (const y of [28, 46, 64]) {
    bar(-1040, y, -72, 2080, 1.6, 2.4, dark);
    bar(-1040, y + 1.5, -71.9, 2080, 0.29, 2.5, sill);
  }
  // Each tuft has a rooted stem, two bent halves, and a sharp illuminated edge.
  function stem(x, z, h, lean, w, a, b) {
    const m = [x + lean * 0.32, h * 0.56, z];
    const n = [m[0] + w * 0.64, m[1], z];
    const tip = [x + lean, h, z + 0.23];
    tri([x, 0, z], [x + w, 0, z], m, a, b, [0, 0, 0.3]);
    tri([x + w, 0, z], m, n, a, b, [0, 0.3, 0.3]);
    tri(m, n, tip, b, b, [0.3, 0.3, 1]);
    return tip;
  }
  for (let j = 0; j < 350; j++) {
    const front = j % 3 === 0;
    const x = (rnd() - 0.5) * 1020,
      z = front ? 84 + rnd() * 84 : -32 - rnd() * 37;
    const h = (8 + rnd() * 33) * (front ? 1.32 : 1) * Math.min(1, 0.33 + Math.abs(x) * 0.009);
    const dark = front ? 0x13162f : 0x1b2b3a;
    for (let i = 0; i < 14; i++) {
      const color = (
        front ? [0x223047, 0x314353, 0x222843, 0x364151] : [0x6f714f, 0x364555, 0x999054, 0x404854, 0x414b43]
      )[Math.floor(rnd() * (front ? 4 : 5))];
      stem(x + rnd() * 16, z, h * (0.26 + 0.79 * rnd()), (rnd() - 0.71) * 20, 1 + rnd() * 2.8, dark, color);
    }
    if (rnd() > 0.6) {
      const [a, b, c] = stem(x, z, h * 1.29, -rnd() * 8, 0.95, dark, 0xa58557);
      const r = 1.1 + 2 * rnd(),
        d = rnd() < 0.58 ? 0xffd383 : 0xff9666;
      for (let i = 0; i < 7; i++) {
        const p = (u) => [a + r * cos(u), b + r * 0.68 * sin(u), c + 0.2],
          t = (2 * i * PI) / 7;
        tri([a, b, c + 0.2], p(t), p(t + 0.62), d, 0xffedac, [1, 1, 1]);
      }
    }
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geom.setAttribute('sway', new T.Float32BufferAttribute(movement, 1));
  const mesh = new T.Mesh(
    geom,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      uniforms: { time, wind },
      vertexShader: `
      attribute float sway;
      uniform float time,wind;
      varying vec3 tint;
      void main(){
        vec3 p=position;
        p.x+=sway*wind*(3.48*sin(time*3.85+p.z*.12+p.x*.035)-2.7);
        float l=exp(-abs(p.x-96.)*.009);
        tint=color.rgb*(.68+.29*l)+l*vec3(.145,.065,.014);
        gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
      }`,
      fragmentShader: `varying vec3 tint;
      void main(){gl_FragColor=vec4(tint,1.);}`,
    }),
  );
  cape.add(mesh);
  return cape;
}
