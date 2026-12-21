# Catatan produksi — Anniversary: Impossible

Film hadiah untuk Sasha dari Raka, tahun ketiga. Durasi 07:54 termasuk pascakredit, 14.220 frame pada 30 fps. Tanggal 14 Januari di kalender dan nota adalah tanggal fiktif. Tidak ada berkas foto atau suara pribadi. Bab album memakai potongan adegan kenangan. Pesan akhir memakai suara sintetis.

## Cara produksi

- Semua karakter dan lokasi digambar oleh fungsi TypeScript. Komposisi Remotion menghasilkan sampel awal 10 detik. Render penuh menggunakan mesin Canvas native dengan FFmpeg karena waktu render Chromium. Sudut kamera, tekstur, perubahan fokus dan gerakan tubuh disederhanakan menjadi animasi potongan 2D berlapis. Beberapa gambar dipakai kembali. Album memakai ilustrasi, tanpa foto atau kloning.
- VoiceStudio tidak terpasang dan kapasitas disk awal kurang dari rekomendasi instalasi Linux. Dialog memakai Piper id_ID news_tts medium. Praat membedakan nada dan formant dari satu model. Suara misterius diolah dari profil Tika dan Raka. Suara antartokoh masih mirip, terutama untuk dialog pendek. Pelafalan istilah asing dan intonasi emosional tidak selalu alami.
- Musik ditulis dengan MIDI dan dirender melalui FluidSynth serta TimGM6mb. Efek suara disintesis. Tema Kita kembali sebagai piano, gesek dan kotak musik. Master AAC terukur −16,1 LUFS terintegrasi dengan true peak −1,2 dBFS, sekitar 2 dB di bawah target.
- Pemutar memakai subtitle yang tertanam di gambar. Berkas SRT disediakan terpisah. Kode produksi, panduan dan atribusi model terdapat di https://github.com/BlacMagister/film.

## Pemeriksaan

- Seluruh 71 baris audio diperiksa dengan transkripsi otomatis. Tujuh baris dibuat ulang. Beberapa hasil pengenalan ulang tetap berbeda, terutama R15, R16 dan S20. Contohnya “hijau toska” di 04:09. Subtitle menggunakan dialog asli.
- Draf 960×540 pada 6 fps dipakai untuk pemeriksaan. Sampel tiap adegan diperiksa, termasuk pesan yang bertumpuk di sekitar 00:40, kontras teks petunjuk sekitar 02:22 dan warna lapis terakhir pada 02:52–03:04. Ketiganya disesuaikan pada render akhir.
- Pemeriksaan menggunakan gambar sampel dan analisis audio otomatis. Belum ada tinjauan manusia yang menonton dan mendengarkan dua putaran penuh.
