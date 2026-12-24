import { buildCape } from './cape.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const web = typeof __WEB_ONLY__ !== 'undefined' ? __WEB_ONLY__ : typeof document !== 'undefined';
const canvas = web && document.querySelector('canvas');
const renderer =
  web && new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: false });
if (web) renderer.setSize(1280, 720, false);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(33, 16 / 9, 1, 5000);
const { PI, sin, cos, min, max } = Math;
const vec = (...a) => new T.Vector3(...a);
const lerp = (a, b, f) => a + (b - a) * f;
const clamp = (t) => max(0, min(1, t));
function ease(a, b, t) {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}
const [cast, bay] =
  typeof __WEB_ONLY__ !== 'undefined' || web
    ? await Promise.all([
        new GLTFLoader().loadAsync('./assets/cast.glb'),
        new T.TextureLoader().loadAsync('./assets/bay.png'),
      ])
    : [
        await new GLTFLoader().parseAsync(
          await (await import('node:fs/promises'))
            .readFile('./assets/cast.glb')
            .then((b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)),
          '',
        ),
        null,
      ];
const clock = { value: 0 },
  wind = { value: 1 },
  glow = { value: 0 };
const sun = { value: new T.Vector2(0.691, 0.426) },
  view = { value: new T.Vector4(0.5, 0.5, 1, 0) };
const vScreen = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,.999999,1.);}`;
function screen(frag, uniforms, order, blending = T.NormalBlending) {
  const mat = new T.ShaderMaterial({
    vertexShader: vScreen,
    fragmentShader: frag,
    uniforms,
    blending,
    depthTest: false,
    depthWrite: false,
    transparent: order > 0,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  plane.frustumCulled = false;
  plane.renderOrder = order;
  scene.add(plane);
}
screen(
  `uniform sampler2D bay;
uniform vec4 view;
uniform float time;
varying vec2 vUv;
void main(){
 vec2 uv=(vUv-.5)*view.z+view.xy;
 float d=exp2(view.w)*.00028*smoothstep(1.,3.,view.w);
 vec2 stepUV=vec2(d,d*1.77778);
 vec3 c;
 if(view.w<1.){
   // Restore local contrast only in the wide shots, without sharpening the bokeh.
   c=textureLod(bay,uv,view.w).rgb;
   vec3 detail=c-textureLod(bay,uv,view.w+1.3).rgb;
   c+=clamp(detail,-.09,.09)*(.34*(1.-view.w));
 }else{
   c=(textureLod(bay,uv+stepUV,view.w).rgb+textureLod(bay,uv-stepUV,view.w).rgb
     +textureLod(bay,uv+stepUV*vec2(1.,-1.),view.w).rgb+textureLod(bay,uv-stepUV*vec2(1.,-1.),view.w).rgb)*.25;
 }
 float water=(1.-smoothstep(.32,.378,uv.y))*smoothstep(.065,.24,uv.y);
 float ripple=sin(uv.y*534.+time*3.2+1.7*sin(153.*uv.x+time*.8));
 float glints=sin(uv.y*912.-time*2.1+2.*sin(97.*uv.x+uv.y*74.));
 c+=water*(1.-smoothstep(.7,3.,view.w))*exp(-14.*abs(uv.x-.693))
    *(.045*ripple+.037*glints)*vec3(1.,.88,.44);
 gl_FragColor=vec4(c,1.);
}`,
  { bay: { value: bay }, view, time: clock },
  -100,
);
const person = new T.Group();
scene.add(person);
const parts = {};
const kinds = {
  Tresses: 1,
  Side: 2,
  Ribbon: 3,
  Pleats: 4,
  Smile: 5,
  WingNear: 6,
  WingFar: 6,
  Keel: 6,
  Fringe: 7,
  Cap: 8,
  Face: 9,
  Eye: 9,
  Shut: 9,
  Drop: 9,
  Brow: 9,
  Hand: 10,
};
const smile = { value: 0 };
for (const obj of [...cast.scene.children]) {
  parts[obj.name] = obj;
  obj.material = new T.ShaderMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    uniforms: { time: clock, wind, glow, smile, kind: { value: kinds[obj.name] || 0 } },
    vertexShader: `
    uniform float time, wind,smile;
    uniform int kind;
    varying vec3 pigment;
    varying vec3 world;
    void main(){
      vec3 p=position;
      if(kind==1||kind==2||kind==3){
        float s=max(0.,-p.x-7.);
        float f=kind==3?.86:(kind==1?1.:.44);
        float phase=time*4.9-s*.126+position.y*.024+position.z*.056;
        p.y+=wind*f*s*(.070*sin(phase)+.036*sin(phase*.53))-(kind==1?s*.14:0.);
        p.z+=wind*f*s*(.068*sin(phase*.76));
      }
      if(kind==10){
        p.y+=smoothstep(44.,54.,p.x)*(.39*sin(p.z*1.2+time*2.)+.83*smoothstep(11.3,13.2,time));
      }
      if(kind==4){
        float a=smoothstep(0.,45.,97.-p.y);
        p.x-=a*wind*(2.8+2.1*sin(time*4.+p.z*.13));
        p.y+=a*wind*(1.3+1.3*sin(time*4.+p.x*.15));
      }
      if(kind==5)p.y+=smile*(1.-smoothstep(5.9,8.8,p.x))*(.88-.16*(p.x-5.9));
      if(kind==7)p.x-=.33*wind*smoothstep(0.,10.,10.-p.y)*sin(time*3.7+p.x*.55);
      pigment=color.rgb;
      vec4 w=modelMatrix*vec4(p,1.);
      world=w.xyz;
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,
    fragmentShader: `
    varying vec3 pigment;
    varying vec3 world;
    uniform float glow;
    uniform int kind;
    void main(){
      vec3 c=pigment;
      if(kind==6){
        // Keep the seal and the creases legible under the warm halo.
        c*=vec3(.975,.956,.934);
        c+=(1.-c)*glow*vec3(.14,.16,.09);
      }
      else {
        float d=dot(normalize(cross(dFdx(world),dFdy(world))),vec3(.91,.32,.24));
        c*=vec3(.98,.919,.957)+.037*sin(world.y*.04);
        if(kind==9 || kind==5 || kind==10) d*=.44;
        c+=smoothstep(.59,.99,d)*vec3(.21,.121,.041);
        c+=smoothstep(.89,1.,d)*vec3(.36,.22,.064);
        c+=.038*vec3(.21,.62,1.)*(1.-smoothstep(20.,145.,world.y));
      }
      gl_FragColor=vec4(c,1.);
    }`,
  });
}
function joint(parent, anchor, names = []) {
  const group = new T.Group();
  parent.add(group);
  group.position.copy(anchor);
  for (const n of names) {
    const p = parts[n];
    group.add(p);
    p.position.copy(anchor).multiplyScalar(-1);
  }
  return group;
}
const base = joint(person, vec(0, 0, 0), ['Legs', 'Pleats']);
const torso = joint(person, vec(0, 0, 0), ['Coat', 'Ribbon', 'FarArm']);
const head = joint(torso, vec(0, 0, 0), [
  'Face',
  'Brow',
  'Smile',
  'Side',
  'Tresses',
  'Fringe',
  'Cap',
  'Pin',
  'Shut',
]);
head.position.y = 150;
parts.Shut.visible = false;
const eye = joint(head, vec(4, -1, 7), ['Eye']);
const pendant = joint(head, vec(-3.92, -4.13, 10.3), ['Drop']);
const sleeve = joint(torso, vec(0, 128, 16), ['Sleeve']);
const arm = joint(sleeve, vec(13, 101, 16), ['Arm']);
arm.position.sub(sleeve.position);
const hand = joint(arm, vec(36, 112.5, 12), ['Hand']);
hand.position.sub(vec(13, 101, 16));
const bird = joint(scene, vec(), ['Keel']);
const wings = [joint(bird, vec(0, 2.58, 1.7), ['WingNear']), joint(bird, vec(0, 2.58, -1.7), ['WingFar'])];
const duration = 28;
const release = 12.5;
const burst = { value: 0 },
  exposure = { value: 1 };
const flap = (w, a) => {
  w[0].rotation.x = -a;
  w[1].rotation.x = a;
};
function perform(t) {
  const inhale = sin(1.62 * t + 0.21 * sin(0.78 * t));
  const lift = ease(9.92, 12.95, t),
    rest = ease(14, 21, t);
  const gather = ease(8.4, 10.05, t) - ease(10.05, 11.16, t);
  const look = ease(6.83, 8.89, t);
  const follow = ease(11.31, 14.21, t);
  const gust = ease(10, 12.5, t) - ease(14, 21, t);
  const tilt = -0.315 + 0.149 * look + 0.38 * follow - 0.09 * rest + 0.016 * inhale - 0.059 * gather;
  const breath = 0.48 * inhale + 0.53 * gather;
  torso.position.set(-0.26 * inhale - 1.34 * gather + 1.37 * gust, breath, 0);
  head.rotation.set(-0.015 * sin(1.85 * t), -0.086 * look + 0.17 * follow, tilt);
  head.position.set(1.4 - 6 * sin(tilt), 149.55 + 0.36 * inhale, 0);
  wind.value = 0.68 + 0.14 * sin(t * 1.73) + 0.1 * sin(t * 0.73) + 0.57 * gust;
  pendant.rotation.z = -tilt - 0.24 - 0.16 * wind.value * sin(4.92 * t) + 0.04 * cos(7 * t) - 0.2 * gust;
  smile.value = ease(19.86, 21.39, t);
  const blink = [1.55, 7.88, 10.05, 20.79, 24.2].reduce(
    (k, a) =>
      max(
        k,
        ease(a - 0.125, a, t) - ease(a + (a === 20.79 ? 0.48 : 0.032), a + (a === 20.79 ? 0.68 : 0.17), t),
      ),
    0,
  );
  eye.visible = blink < 0.75;
  parts.Shut.visible = !eye.visible;
  eye.position.y = -1 - 0.51 * blink;
  eye.scale.y = 1 - 0.81 * blink + 0.097 * (look - follow) - 0.154 * smile.value;
  parts.Brow.position.y = -0.22 * blink + 0.39 * (look - follow) + 0.18 * smile.value;
  sleeve.rotation.z = 0.019 * inhale - 0.176 * gather + 0.99 * lift - 1.25 * rest;
  arm.rotation.z = 0.024 * sin(1.62 * t - 0.44) + 0.03 + 0.48 * gather - 0.28 * lift - 1.04 * rest;
  hand.rotation.z =
    -0.76 * (sleeve.rotation.z + arm.rotation.z) -
    0.06 * gather +
    0.12 * lift -
    0.14 * ease(13, 13.44, t) -
    1.13 * rest;
  person.updateMatrixWorld(true);
  return hand.localToWorld(vec(8, 3.41, 0));
}
const origin = perform(release);
const launchTilt = hand.rotation.z + arm.rotation.z + sleeve.rotation.z;
const flight = (u) => {
  // Ease out of the rising palm before settling into a shallow bank.
  const x = min(u, 9) * (1 - 0.83 * Math.exp(-7 * u));
  return vec(
    origin.x + 12 * x + (24 * x * x) / (1 + x * 0.28),
    origin.y + 29 * x + 4.3 * sin(3.3 * x) + 5.7 * sin(x),
    origin.z - 12 * x * x - 3.4 * sin(x * 1.88) * x,
  );
};
const flock = [];
for (let i = 0; i < 17; i++) {
  const f = bird.clone();
  scene.add(f);
  flock.push(f);
}
function pose(t) {
  clock.value = t;
  const u = t - release,
    palm = perform(t);
  glow.value = ease(4.7, 6.66, t) * (0.68 + 0.14 * sin(t * 4.1) + 0.06 * sin(7 * t));
  burst.value = expPulse(t, 6.94, 0.19) + expPulse(t, 12.97, 0.32) + expPulse(t, 26.6, 0.43);
  if (u < 0) {
    bird.position.copy(palm);
    bird.rotation.set(
      0.08 * sin(t * 4),
      -0.23 + 0.04 * sin(t * 3),
      hand.rotation.z + arm.rotation.z + sleeve.rotation.z,
    );
  } else {
    bird.position.copy(flight(u));
    const vel = flight(u + 0.03).sub(flight(max(0, u - 0.03)));
    const f = ease(0, 0.73, u);
    bird.rotation.set(
      lerp(0.08 * sin(t * 4), 0.1 * sin(u * 3) + 0.19 * sin(u * 2.3), f),
      lerp(-0.23 + 0.04 * sin(t * 3), Math.atan2(-vel.z, vel.x), f),
      lerp(launchTilt, 0.55 * Math.atan2(vel.y, Math.hypot(vel.x, vel.z)), f),
    );
  }
  const awake = ease(5.5, 7.61, t);
  const a = lerp(0.54 + 0.022 * sin(4 * t), 0.87 + 0.095 * cos(5 * t), awake);
  const beat = 8.35 * u - 1.04 * sin(1.62 * u);
  flap(wings, lerp(a, 0.14 + 0.7 * cos(beat) * (0.64 + 0.35 * cos(1.85 * u)), ease(-0.35, 0.12, u)));
  for (const [i, f] of flock.entries()) {
    f.visible = t >= 14.25 && t < 19.75;
    if (!f.visible) continue;
    f.scale.setScalar(0.46 + 0.43 * (0.5 + 0.5 * sin(i * 37)));
    const side = i % 2 ? 1 : -1,
      k = 1 + Math.floor(i / 2),
      v = u - 0.35 - 0.16 * k;
    f.position
      .copy(flight(max(0, v)))
      .add(
        vec(
          side * (23 + 15 * k),
          -46 - 4 * k + 56 * ease(2.25 + 0.2 * k, 4.34 + 0.16 * k, u) + 13 * sin(t * 1.66 + i),
          -81 - 11 * k,
        ),
      );
    f.rotation.set(0.33 * sin(t * 2 + i), 0.83 + 0.24 * sin(t + i), 0.3 * cos(1.6 * t + i));
    flap(f.children.slice(1), 0.17 + 0.67 * sin(8.25 * u + i * 1.39));
  }
}
function expPulse(t, x, w) {
  return Math.exp(-(((t - x) / w) ** 2));
}
function lens(x, y, z, h, yaw = 0, tilt = 0, roll = 0) {
  const r = h / (2 * Math.tan((camera.fov * PI) / 360));
  camera.position.set(x + r * sin(yaw) * cos(tilt), y + r * sin(tilt), z + r * cos(yaw) * cos(tilt));
  camera.lookAt(x, y, z);
  camera.rotateZ(roll);
  camera.updateMatrixWorld();
}
function background(x, y, zoom, blur) {
  const v = 1 / zoom;
  view.value.set(max(v / 2, min(1 - v / 2, x)), max(v / 2, min(1 - v / 2, y)), v, blur);
  sun.value.set(0.5 + (0.691 - view.value.x) / v, 0.5 + (0.425 - view.value.y) / v);
}
// Carry some camera velocity across cuts while easing into each composition.
function dolly(t, start, end) {
  const x = (t - start) / (end - start);
  return lerp(x, ease(0, 1, x), 0.42);
}
function direct(t) {
  const p = bird.position;
  const a = head.getWorldPosition(vec());
  person.visible = t < 14.25 || t >= 19.75;
  exposure.value = ease(0, 0.85, t) * (1 - ease(27, 28, t));
  if (t < 4) {
    const f = dolly(t, 0, 4);
    lens(41 - 22 * f, 85 + 29 * f, 1, 248 - 126 * f, -0.24 + 0.33 * f, 0.007 - f * 0.065, 0.028 * (1 - f));
    background(0.48 + 0.026 * f, 0.534 + 0.024 * f, 1.17 + 0.16 * f, 0.07 + 0.56 * f);
  } else if (t < 7.33) {
    const f = dolly(t, 4, 7.33);
    lens(
      p.x + 1.7 - 1.6 * f,
      p.y + 3.61 + 1.44 * f,
      p.z,
      32 - 8 * f,
      -0.45 + 0.65 * f,
      0.36 - 0.28 * f,
      0.05 - 0.079 * f,
    );
    background(0.614 - 0.069 * f, 0.456 + 0.094 * f, 2.61 - 0.26 * f, 3.7 + 0.24 * f);
  } else if (t < 10.25) {
    const f = dolly(t, 7.33, 10.25);
    lens(a.x + 4.7, a.y - 1.53, a.z + 5, 28 - 9.5 * f, 0.19 - 0.16 * f, -0.044 - 0.025 * f, 0.021 * f);
    background(0.593 - 0.011 * f, 0.461 - 0.057 * f, 2.6 + 0.17 * f, 3.84);
  } else if (t < 14.25) {
    const f = dolly(t, 10.25, 14.25);
    lens(
      19 + f * 12,
      129 + 24 * ease(10.3, 13.6, t) + 13 * ease(13, 14.5, t),
      1,
      89 + 32 * f,
      0.191 - 0.49 * f,
      0.009 - 0.16 * f,
      -0.055 * sin(PI * f),
    );
    background(0.56 - 0.056 * f, 0.483 + 0.16 * f, 1.54 + 0.1 * f, 1.9 - 1.33 * f);
  } else if (t < 19.75) {
    const f = dolly(t, 14.25, 19.75);
    const yaw = 0.06 * f + 0.81 * (1 - f);
    const h = 44 + 87 * f * f;
    lens(
      p.x + (0.2 - f * 0.22) * h,
      p.y + 5 + sin(f * 6.8) * 0.064 * h,
      p.z,
      h,
      yaw,
      0.27 - 0.41 * f,
      0.12 * cos(PI * 2 * f),
    );
    background(0.37 + 0.23 * f, 0.348 + 0.277 * f, 1.92 - 0.17 * f, 1.45 - 0.98 * f);
  } else if (t < 22.5) {
    const f = dolly(t, 19.75, 22.5);
    lens(a.x + 5.6, a.y - 3.76, a.z + 5, 31 + 16 * f, 0.069 + 0.19 * f, -0.084 - 0.03 * f, -0.031 * f);
    background(0.594 - 0.025 * f, 0.402 + 0.079 * f, 2.14 - 0.27 * f, 3.4);
  } else {
    const f = dolly(t, 22.5, 28);
    lens(26 + 79 * f, 112 - 11 * f, 1, 154 + 139 * f, -0.16 - 0.54 * f, -0.064 + 0.074 * f, -0.02 * (1 - f));
    background(0.555 - 0.052 * f, 0.595 - 0.091 * f, 1.45 - 0.44 * f, 0.81 * (1 - f));
  }
}
const cape = buildCape(clock, wind);
scene.add(cape);
const pixelScale = { value: 1 },
  trail = { value: vec() },
  haze = { value: 0 };
const projection = () => new T.Vector2();
const spark = { value: projection() },
  twinkle = { value: projection() },
  skyline = { value: projection() };
const dustGeometry = new T.BufferGeometry();
let sd = 78;
function rand() {
  sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0;
  return sd / 4294967296;
}
dustGeometry.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 3 * 540 }, rand), 3));
const dust = new T.Points(
  dustGeometry,
  new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    uniforms: { time: clock, burst, glow, trail, pixelScale },
    vertexShader: `
    uniform float time,burst,glow,pixelScale;
    uniform vec3 trail;
    varying float shine,shape;
    void main(){
      float h=position.z;
      vec3 p=position;
      float age=fract(position.y+time*(.31+.55*h));
      float sz;
      if(h<.43){
        // airborne pollen
        p=vec3(-410.+820.*fract(position.x-time*.059*(1.+h)),
          16.+position.y*205.+11.*sin(position.x*33.+time*2.3),h*535.-125.);
        shine=(.45+.39*sin(time*4.+position.y*247.));
        sz=(4.+14.*position.x);
      }else{
        float a=position.x*6.283;
        float r=age*(5.+17.*h);
        vec3 shift=vec3(-9.*age+cos(a)*r,age*11.+sin(a)*r,cos(18.*a)*r);
        if(time>12.5){
          float v=time-12.5;
          shift=shift+age*vec3(-min(97.,v*34.),-26.,min(160.,v*27.));
        }
        p=trail+shift;
        shine=(time>19.75?0.:glow)*sin(age*3.14159)*(.54+.43*sin(time*6.+h*424.));
        sz=(2.+h*12.)*(1.+.62*burst);
      }
      vec4 clip=projectionMatrix*viewMatrix*vec4(p,1.);
      gl_Position=clip;
      gl_PointSize=pixelScale*sz*clamp(250./max(1.,clip.w),.24,2.6);
      shape=h;
    }`,
    fragmentShader: `
    varying float shine,shape;
    void main(){
      vec2 q=abs(gl_PointCoord-.5)*2.;
      float r=length(q);
      float a=pow(max(0.,1.-r),3.);
      if(shape>.74)a+=pow(max(0.,1.-min(q.x,q.y)*17.-max(q.x,q.y)),2.);
      gl_FragColor=vec4(1.,.79,.35,(a+.38*(1.-smoothstep(.0,.13,r)))*shine);
    }`,
  }),
);
dust.frustumCulled = false;
dust.renderOrder = 4;
scene.add(dust);
// Wingtip trails use the same centre path as the folded bird.
const ribbonGeo = new T.BufferGeometry();
const path = [];
for (let j = 0; j < 2; j++)
  for (let k = 0; k < 160; k++) {
    const a = k / 160,
      b = (k + 1) / 160,
      s = j * 2 - 1;
    path.push(a, s, -1, a, s, 1, b, s, -1, b, s, -1, b, s, 1, a, s, 1);
  }
ribbonGeo.setAttribute('position', new T.Float32BufferAttribute(path, 3));
const streaks = new T.Mesh(
  ribbonGeo,
  new T.ShaderMaterial({
    uniforms: { time: clock },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
    uniform float time;
    varying float op;
    vec3 path(float u){
      float x=min(u,9.)*(1.-.83*exp(-7.*u));
      return vec3(${origin.x},${origin.y},${origin.z})+vec3(12.*x+24.*x*x/(1.+x*.28),
        29.*x+4.3*sin(3.3*x)+5.7*sin(x),
        -12.*x*x-3.4*sin(x*1.88)*x);
    }
    void main(){
      float f=position.x;
      float u=max(0.,time-12.5-1.46*f);
      float a=position.y;
      vec3 p=path(u)+vec3(-4.+f*8.*a,3.+position.z*.21*(1.-f)+a*(.4+6.*f)*sin(u*7.),a*(1.4+8.*f));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      op=(1.-f)*smoothstep(.05,.49,u);
    }`,
    fragmentShader: `varying float op;
  void main(){gl_FragColor=vec4(1.,.67,.17,.72*op);}`,
  }),
);
streaks.frustumCulled = false;
streaks.renderOrder = 3;
scene.add(streaks);
// Lens response. Light stays locked to the sun, the paper and the iris.
screen(
  `
  varying vec2 vUv;
  uniform vec2 sun,spark,twinkle,skyline;
  uniform float time,exposure,haze,burst;
  vec2 dist(vec2 p){return (vUv-p)*vec2(1.77778,1.);}
  float glowAt(vec2 p,float fall){return 1./(1.+dot(p,p)*fall);}
  float gleam(vec2 pt,float a){
    vec2 p=abs(pt);
    return glowAt(p,30000.)+max(0.,1.-p.x*a)*glowAt(p.yy,200000.)
      +max(0.,1.-p.y*a*1.9)*glowAt(p.xx,200000.);
  }
  void main(){
    vec2 s=dist(sun),b=dist(spark),e=dist(twinkle),sky=dist(skyline);
    vec2 q=vUv-.5;
    float halo=glowAt(s,23.);
    float glare=glowAt(s,180.)+.18*glowAt(s*vec2(.068,1.),17000.);
    float ref=glowAt(dist(vec2(.5)+(.5-sun)*.38),380.);
    float vignette=.43*dot(q,q);
    float fleck=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float light=halo*.31+glare*.62;
    float paper=haze*(glowAt(b,87.)*.16+glowAt(b,370.)*.13)+burst*.072;
    float iris=(smoothstep(7.89,8.41,time)-smoothstep(8.41,9.84,time))*gleam(e,14.);
    float nova=glowAt(sky,224.)*.43+gleam(sky,5.)*.51;
    vec3 color=vec3(1.,.477,.17)*(light+paper)+vec3(.046,.082,.135)*ref;
    color+=vec3(.95,.94,.75)*(iris+nova*smoothstep(25.47,26.49,time));
    color+=vec3(.58,.55,.42)*burst*gleam(b,5.2);
    color+=vec3(.035,.027,.076)*vignette;
    float alpha=(1.-exposure)+exposure*(vignette+.012+fleck*.011+.16*light+.24*paper);
    gl_FragColor=vec4(color*exposure,alpha);
  }
`,
  { sun, spark, twinkle, skyline, time: clock, burst, exposure, haze },
  10,
);
// Offscreen and browser use the same "one, one minus alpha" optical pass.
const lensPass = scene.children.at(-1).material;
lensPass.blending = T.CustomBlending;
lensPass.blendSrc = T.OneFactor;
lensPass.blendDst = T.OneMinusSrcAlphaFactor;
const ndc = (p) => {
  const q = p.clone().project(camera);
  return new T.Vector2(0.5 + 0.5 * q.x, 0.5 + 0.5 * q.y);
};
function lighting(t) {
  cape.visible = t < 4 || t >= 22.5;
  dust.visible = t < 7.33 || (t >= 10.25 && t < 19.75) || t >= 22.5;
  streaks.visible = t > release && t < 19.75;
  trail.value.copy(bird.position);
  trail.value.y += 4;
  haze.value = glow.value * ((t >= 7.33 && t < 10.25) || t >= 19.75 ? 0 : 1);
  if (haze.value > 0) spark.value.copy(ndc(trail.value));
  else spark.value.set(-5, -5);
  twinkle.value.copy(ndc(eye.localToWorld(vec(1.31, 0.53, 1.42))));
  skyline.value.set(-5, -5);
  if (t >= 22.5) {
    // Lead the flock over the headland and into a single glint over the bay.
    const f = (t - 22.5) / 5.5;
    bird.visible = false;
    for (let i = 0; i < flock.length; i++) {
      const c = flock[i],
        k = i % 2 ? -1 : 1,
        v = 1 + Math.floor(i / 2);
      const a = clamp((f - 0.023 * v + 0.15) / 0.861);
      const r = ease(0.03, 1, a);
      const x = lerp(0.65 - 0.069 * v, 0.695, r) + k * 0.031 * (1 - r);
      const y =
        lerp(0.834 + 0.035 * sin(i * 3.6), 0.688, r) +
        (0.081 * sin(v * 1.92 + k * 3.42) + k * 0.083 * cos(PI * a)) * (1 - r);
      const d = 546 + 787 * a * a;
      const q = vec(x * 2 - 1, y * 2 - 1, 0)
        .unproject(camera)
        .sub(camera.position)
        .normalize();
      c.position.copy(camera.position).addScaledVector(q, d);
      c.visible = a < 1 && i < 14;
      c.scale.setScalar((1.11 + 0.46 * sin(i * 45)) * (1 - r * 0.94));
      c.rotation.set(0.42 * sin(t * 2 + i), 0.44 + 0.29 * sin(i + t), 0.37 * cos(1.48 * t + i));
      flap(c.children.slice(1), 0.11 + 0.68 * sin(7.22 * t + i * 1.81));
    }
    skyline.value.set(0.695, 0.688);
  } else bird.visible = t < 19.75;
}

function paint(t, test) {
  pose(t);
  direct(t);
  if (test) lens(...test);
  lighting(t);
  pixelScale.value = web ? canvas.width / 1920 : 1;
  scene.updateMatrixWorld();
  if (web) renderer.render(scene, camera);
}
export { scene, camera, paint, duration, parts, flock, view, bird, wind, smile, cape, eye };
export function resize(w) {
  renderer.setSize(w, Math.round((w * 9) / 16), false);
}
if (web && location.search.includes('render')) {
  window.shot = (w, t, test, raw) => {
    if (canvas.width !== w) renderer.setSize(w, (w * 9) / 16, false);
    paint(t, test);
    if (raw) return;
    return canvas.toDataURL('image/jpeg', 0.98).split(',')[1];
  };
  paint(0);
  window.ready = true;
}
