BioDiesel Lab 3D - Panduan Hosting Statis (100% Static Web App)
================================================================

Aplikasi ini menggunakan HTML5, CSS3, dan JavaScript ES Modules dengan Three.js r170 lokal (folder vendor/). Tidak memerlukan Node.js, backend, maupun proses build.

Cara Hosting Gratis & Cepat:
1. Netlify Drop (Paling Mudah):
   - Buka https://app.netlify.com/drop
   - Drag & drop folder proyek (atau ekstrak zip ini lalu seret foldernya).
   - Selesai! Langsung mendapat URL HTTPS online.

2. Vercel / Cloudflare Pages / GitHub Pages:
   - Upload seluruh isi zip ini (`index.html`, `css/`, `js/`, `vendor/`) ke root repository atau upload langsung via dashboard.
   - Framework Preset: "Other" / Static Site (Build Command: kosongkan, Output Directory: `.`).

3. Hosting cPanel / Apache / Nginx:
   - Upload dan ekstrak isi zip ke dalam folder `public_html/` (atau subfolder seperti `public_html/biodiesel/`).
   - Pastikan folder `vendor/`, `js/`, `css/`, dan `index.html` berada di level yang sama.
   - Buka domain Anda melalui HTTPS/HTTP.

Catatan: Jangan membuka `index.html` langsung via `file://` karena browser memblokir `<script type="module">` dengan CORS; selalu jalankan melalui hosting web atau server lokal (`server.ps1`).
