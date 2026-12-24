# Surat Langit

[**Tonton film**](https://blacmagister.github.io/film/) · [Versi Three.js](https://blacmagister.github.io/film/3d.html) · [Unduh MP4](https://blacmagister.github.io/film/film.mp4)

Seorang gadis berdiri di atas teluk menjelang senja. Ketika bangau kertas di tangannya mengepakkan sayap, ia harus membuka jemarinya.

Film pendek animasi hening berdurasi 28 detik. Tanpa dialog, musik, atau teks di dalam film. Master video menggunakan H.264, 1920 × 1080, 24 fps, dan 672 frame.

![Cuplikan Surat Langit](assets/poster.jpg)

## Menonton

- Putar `Surat-Langit.mp4` untuk menonton hasil akhir dengan laju 24 fps.
- Buka `Surat-Langit.html` di peramban yang mendukung WebGL 2 untuk menjalankan adegan 3D secara langsung. HTML hasil pengemasan sudah memuat model, gambar, dan Three.js. Pada perangkat lambat, pilih 720p atau 480p.
- Gunakan Spasi untuk putar atau jeda, panah kiri dan kanan untuk berpindah satu detik, dan F untuk layar penuh bila didukung peramban.

## Mengedit di Blender

Buka `Surat-Langit.blend` dengan Blender 4.3.2. Proyek berisi empat koleksi, satu kamera, gerakan yang sudah dipindahkan ke keyframe, dan latar teluk yang tertanam. Gunakan F12 untuk melihat gambar kamera dengan latar. Mode Solid menampilkan model berwarna dan bidang latar polos.

| Frame pertama | Adegan |
| ---: | --- |
| 1 | Tanjung |
| 97 | Kertas |
| 177 | Kilau |
| 247 | Lepas |
| 343 | Terbang |
| 475 | Senyum |
| 541 | Pulang |

Rambut, pita, rok, jari dan rumput memakai *shape keys*. Pemain dan burung menggunakan transformasi objek. Kilau mata, partikel, jejak cahaya, efek lensa, perubahan fokus, serta transisi masuk dan keluar diterapkan oleh shader Three.js pada versi HTML dan MP4.

## Menjalankan proyek

Gunakan Node.js 22 atau lebih baru serta Python 3.12. Model dan latar sudah tersedia di `assets/`.

```sh
npm ci
npm test
npm start
```

Buka http://localhost:3000 di peramban. Perintah `npm test` membuat versi mandiri di `build/Surat-Langit.html` dan memeriksa semua pose, kontak telapak tangan dengan burung, posisi kamera, serta konsistensi saat berpindah waktu.

### Membangun ulang proyek Blender

Salin perubahan manual Anda ke file lain sebelum menjalankan `npm run model`. Perintah ini mengganti `assets/cast.glb` dan `Surat-Langit.blend` dengan hasil dari kode. Penyuntingan manual di Blender tidak otomatis mengubah versi Three.js.

1. `tools/studio.py` membentuk geometri karakter dan bangau di Blender, lalu mengekspor 22 bagian model.
2. `src/film.js` mengatur sendi, animasi, kamera, dan efek. `src/cape.js` membangun pagar, bunga, rumput, dan pelataran. Latar teluk merupakan lukisan digital yang dibuat khusus dengan ImageGen.
3. `tools/bake.mjs` dan `tools/animate.py` memindahkan animasi, kamera, dan pelataran ke proyek Blender.
4. `npm run build` mengemas pemutar beserta asetnya ke satu berkas HTML.

### Merender ulang MP4

Untuk Linux dengan OpenGL melalui EGL, pasang FFmpeg dengan libx264. Kemudian jalankan perintah berikut.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
npm run render
```

`tools/frames.mjs` mengevaluasi adegan Three.js pada waktu setiap frame. `tools/offline.py` memakai ModernGL untuk menggambar geometri dan shader tersebut dengan antialiasing 4×. FFmpeg menyimpan hasil di `build/surat-langit.mp4`.

Untuk menghasilkan gambar 4K seperti cuplikan di folder `assets`, jalankan perintah berikut.

```sh
python tools/offline.py '{"width":3840,"stills":[11.56,3.6],"prefix":"poster"}'
```

Jika EGL tidak tersedia, gunakan Chromium, Playwright untuk Python, dan FFmpeg. Jalankan `python -m pip install playwright`, lalu `npm run render:browser`. Jalur ini mengambil frame dari kanvas WebGL melalui JPEG sehingga hasil kompresinya bisa sedikit berbeda.

## Publikasi

[GitHub Actions](https://github.com/BlacMagister/film/actions/workflows/film.yml) memeriksa animasi dan menerbitkan film setiap kali cabang `main` berubah. Situs GitHub Pages memuat video, poster, halaman utama dan pemutar Three.js. Untuk mengganti video, salin hasil render ke `Surat-Langit.mp4` sebelum melakukan commit. Perbarui juga salinan mandiri `Surat-Langit.html` dari folder `build` agar unduhan sesuai dengan versi terbaru.
