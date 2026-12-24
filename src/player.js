const get = (id) => document.getElementById(id);
const main = get('cinema'),
  canvas = document.querySelector('canvas');
const play = get('play'),
  seek = get('seek'),
  quality = get('quality');
const status = get('status'),
  symbol = get('symbol');
const cover = get('cover');
const readout = (t) => '00:' + String(Math.floor(t)).padStart(2, '0');
let t = 0,
  started = 0,
  playing = false,
  raf = 0,
  idle;
function show() {
  main.classList.remove('idle');
  clearTimeout(idle);
  if (playing) idle = setTimeout(() => main.classList.add('idle'), 1800);
}
async function start() {
  const { duration, paint, resize } = await import('./film.js');
  if (location.search.includes('render')) {
    status.hidden = cover.hidden = true;
    return;
  }
  quality.value = window.innerWidth < 960 ? '1280' : '1920';
  function refresh() {
    paint(cover.hidden ? t : 11.56);
    seek.value = t;
    seek.style.setProperty('--played', (t * 100) / duration + '%');
    get('elapsed').textContent = readout(t);
    seek.setAttribute('aria-valuetext', readout(t) + ' dari ' + readout(duration));
  }
  function resetSize() {
    resize(Number(quality.value));
    refresh();
  }
  resetSize();
  status.hidden = true;
  document.querySelector('.controls').hidden = false;
  quality.addEventListener('change', resetSize);
  function jump(t1) {
    t = Math.max(0, Math.min(t1, duration));
    started = performance.now() - t * 1000;
    cover.hidden = true;
    refresh();
    show();
  }
  function tick(now) {
    t = Math.min(duration, Math.max(0, (now - started) / 1000));
    refresh();
    if (t >= duration) toggle(false);
    else raf = requestAnimationFrame(tick);
  }
  function toggle(next) {
    playing = next;
    cancelAnimationFrame(raf);
    if (playing) {
      if (t >= duration) t = 0;
      cover.hidden = true;
      started = performance.now() - t * 1000;
      raf = requestAnimationFrame(tick);
    }
    const title = playing ? 'Jeda' : t >= duration ? 'Putar ulang' : 'Putar';
    play.setAttribute('aria-label', title);
    play.title = title + ' (Spasi)';
    symbol.setAttribute('d', playing ? 'M5 4h5v16H5zM14 4h5v16H14z' : 'M6 3L21 12 6 21Z');
    show();
  }
  const full = get('full');
  full.hidden = !document.fullscreenEnabled;
  full.onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await main.requestFullscreen();
  };
  document.addEventListener('fullscreenchange', () => {
    full.title = document.fullscreenElement ? 'Keluar dari layar penuh' : 'Layar penuh';
    full.setAttribute('aria-label', full.title);
  });
  document.addEventListener('keydown', (e) => {
    if (e.target === quality) return;
    if (e.code === 'Space') {
      e.preventDefault();
      toggle(!playing);
    }
    if (e.code === 'KeyF' && !full.hidden) full.click();
    if (['ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
      jump(t + (e.code === 'ArrowLeft' ? -1 : 1));
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) toggle(false);
  });
  main.addEventListener('pointermove', show);
  main.addEventListener('focusin', show);
  seek.oninput = () => jump(+seek.value);
  canvas.onclick = play.onclick = () => toggle(!playing);
}
start().catch((error) => {
  console.error(error);
  status.textContent = 'Pemutar 3D memerlukan WebGL 2. Anda juga bisa menonton berkas Surat-Langit.mp4.';
});
