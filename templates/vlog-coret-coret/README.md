# Vlog Coret-Coret · Day 2 Jepang

Vlog perjalanan 16:9 dengan dialog dari rekaman, doodle animasi, dan efek suara orisinal. Durasi edit 4:24 pada 1280 × 720 dan 30 fps. Mesin capit muncul di pembuka dan kembali sebagai lelucon utama setelah makan.

[Tonton sampel Day 2 Jepang yang sudah dikompres](../../samples/vlog-coret-coret/day-2-jepang-vlog-coret-coret-compressed.mp4) (720p, 4:24, 88 MB).

## Membuka proyek

Jalankan dari akar repositori. Siapkan Node.js, FFmpeg, Python 3.11 dengan NumPy, dan dependensi npm repositori.

```powershell
node templates/vlog-coret-coret/prepare.mjs "C:/Users/astrea/Downloads/Day 2 Liburan musim dingin di jepang no Cut.mp4"
npx remotion studio templates/vlog-coret-coret/src/index.tsx --public-dir=templates/vlog-coret-coret/public --port=3026
```

[edit.json](edit.json) memuat urutan potongan, rentang detik di rekaman, teks subtitle, doodle, dan efek suara. Waktu subtitle merujuk ke rekaman asli. Waktu doodle dan efek suara dihitung dari awal potongan yang disebutkan. Jalankan kembali persiapan media setelah mengubah potongan. Posisi dan gerak doodle ada di [graphics.tsx](src/graphics.tsx), dan pengaturan trek musik ada di [vlog.tsx](src/vlog.tsx).

Untuk episode baru, sesuaikan daftar potongan, subtitle, doodle, dan efek suara di `edit.json` dengan rekaman baru. Ubah waktu pengambilan foto thumbnail di [prepare.mjs](prepare.mjs) dan judul episode di [thumbnail.html](thumbnail.html) sebelum membuat ulang media.

## Membuat MP4 dan thumbnail

```powershell
npx remotion render templates/vlog-coret-coret/src/index.tsx Day2Vlog out/vlog-coret-coret/day-2-jepang-vlog-coret-coret.mp4 --public-dir=templates/vlog-coret-coret/public --codec=h264 --crf=19 --x264-preset=fast --concurrency=6
py -3.11 .agents/skills/design-poster/scripts/render_html.py templates/vlog-coret-coret/thumbnail.html --out out/vlog-coret-coret/day-2-jepang-thumbnail
```

## Aset

- Gambar, dialog, suasana lokasi, dan foto thumbnail berasal dari rekaman Day 2 yang diberikan oleh pengguna. Foto thumbnail diambil pada detik 953,35.
- Doodle merupakan ilustrasi orisinal. Sumber FigCraft tersimpan di `C:/Users/astrea/Documents/FigCraft/Vlog Coret-Coret - Day 2.figcraft` pada halaman **Doodle vlog**. Nama frame sama dengan nama ekspor di [doodles](doodles).
- Musik dan efek suara dibuat oleh [sound.py](sound.py) untuk edit ini. Huruf judul memakai Alegreya Sans Black dengan [SIL Open Font License](../amv-shorts/fonts/OFL-Alegreya.txt).
