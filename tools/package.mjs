import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs';
const utf8 = (file) => read(file, 'utf8');
const inline = (file, mime) => 'data:' + mime + ';base64,' + read(file).toString('base64');
const result = await build({
  entryPoints: ['src/player.js'],
  bundle: true,
  minify: true,
  write: false,
  format: 'esm',
  platform: 'browser',
  external: ['node:fs/promises'],
  target: 'es2022',
  define: { __WEB_ONLY__: 'true' },
});
const js = result.outputFiles[0].text
  .replaceAll('./assets/bay.png', inline('assets/bay.png', 'image/png'))
  .replaceAll('./assets/cast.glb', inline('assets/cast.glb', 'model/gltf-binary'))
  .replaceAll('./assets/surat-langit.m4a', inline('assets/surat-langit.m4a', 'audio/mp4'))
  .replace(/<\/script/gi, '<\\/script');
const html = utf8('index.html')
  .replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
  .replace(
    '<link rel="stylesheet" href="./src/style.css">',
    () => '<style>' + utf8('src/style.css') + '</style>',
  )
  .replace(
    '<script type="module" src="./src/player.js"></script>',
    () => '<script type="module">' + js + '</script>',
  );
mkdirSync('build', { recursive: true });
write('build/Surat-Langit.html', html + '\n<!-- Three.js\n' + utf8('node_modules/three/LICENSE') + '-->\n');
