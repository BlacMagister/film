# Anniversary: Impossible

**[Putar film di GitHub Pages](https://blacmagister.github.io/film/)** · [Unduh MP4](https://blacmagister.github.io/film/film.mp4) · [Subtitle Indonesia](https://blacmagister.github.io/film/film.srt) · [Poster](https://blacmagister.github.io/film/poster.png)

Film animasi pendek berbahasa Indonesia untuk Sasha. Durasi 7 menit 54 detik, termasuk adegan setelah kredit. Versi ini memakai ilustrasi dan suara sintetis. Naskah dan kode mengandung spoiler.

## Menonton dan merender ulang

Pemutar bawaan browser mendukung layar penuh di ponsel. Ketuk tombol putar untuk memulai dengan suara. Subtitle sudah menyatu dengan gambar.

Di [Actions](https://github.com/BlacMagister/film/actions/workflows/film.yml), pilih **Run workflow** pada branch main untuk mengulang render dan publikasi. Workflow juga berjalan otomatis ketika gambar, timeline, suara atau pemutar berubah. GitHub Pages memakai sumber GitHub Actions. Hanya hasil render dan halaman web yang masuk ke artefak Pages.

Di Ubuntu 22.04 atau lebih baru dengan Node.js 22 dan npm, jalankan perintah berikut dari folder repo.

```bash
sudo apt-get install -y ffmpeg fonts-dejavu-core
mkdir -p output
npm ci
npm run film
```

Hasil render ada di `output/film.mp4`. Untuk menyiapkan folder web lokal, salin `web/index.html` dan `sound/film.srt` ke output. Gunakan `npm run draft` untuk versi 540p 6 fps atau `npm test` untuk gambar pratinjau setiap adegan di /tmp/proofs. Komposisi Remotion di Remotion.tsx memakai ilustrasi yang sama dengan mesin Canvas di render.ts. Gunakan `node sample.cjs` untuk sampel pembuka jika Chromium terpasang di /usr/bin/chromium.

## Produksi

- `art.ts` memuat karakter, gerakan, latar, kartu judul dan subtitle.
- `timeline.json` memuat waktu dalam satuan frame 30 fps, termasuk gerak bibir pada 12 fps.
- `sound/master.m4a` sudah berisi dialog, musik dan efek. `sound/tema.mid` berisi aransemen MIDI.
- `scripts/voice.py` mengekstrak dialog dari naskah dan membuat WAV dengan Piper dan Praat. `scripts/qa.py` memeriksa pengenalan ucapan menggunakan faster-whisper-small di models/whisper jika tersedia.
- `scripts/timeline.py` mengukur WAV. `scripts/music.py` membuat MIDI, merender partitur dengan FluidSynth dan TimGM6mb, lalu mencampur suara di FFmpeg.

Untuk membuat ulang seluruh audio secara opsional, siapkan Python 3.12 dengan venv, libfluidsynth3, timgm6mb-soundfont, curl dan FFmpeg. Jalankan dari checkout baru. Hasil sintesis dapat bervariasi. Simpan master dan timeline hasil yang sama bersama-sama. Perubahan detail cerita juga perlu disesuaikan di art.ts.

```bash
mkdir -p output models audio/lines
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
base=https://huggingface.co/rhasspy/piper-voices/resolve/main/id/id_ID/news_tts/medium/id_ID-news_tts-medium
curl -fL "$base.onnx" -o models/id.onnx
curl -fL "$base.onnx.json" -o models/id.onnx.json
python scripts/voice.py
python scripts/timeline.py
python scripts/music.py
cp output/film.srt sound/
npm run film
```

## Kredit audio

Untuk penggunaan pribadi nonkomersial. Sintesis bahasa Indonesia menggunakan [Piper id_ID news_tts medium](https://huggingface.co/rhasspy/piper-voices/blob/main/id/id_ID/news_tts/medium/MODEL_CARD), berdasarkan [Indonesian Speech Database for TTS, S. Sakti dan kontributor](https://github.com/s-sakti/data_indsp_news_tts), berlisensi [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Dialog disintesis, diubah tinggi nada dan formannya, lalu dicampur dengan musik orisinal. Materi adaptasi audio dibagikan dengan lisensi yang sama.
