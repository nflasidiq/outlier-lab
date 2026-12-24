# Outlier Lab

Outlier Lab membantu membandingkan performa video YouTube dari kumpulan link yang kamu tempel. Aplikasi menghitung median views, memberi Viral Score, lalu menyarankan pola video berdasarkan aturan sederhana.

> **Paste Link, Tau Yang Viral**

## Fitur

- Menganalisis link video YouTube di tab **Long Video** dan **Shorts Video**.
- Mengenali format link `watch`, `youtu.be`, `shorts`, `live`, dan `embed`.
- Menghapus link duplikat, memberi tahu link yang tidak valid, serta menangani video yang tidak bisa ditarik.
- Menampilkan median, rata-rata views, Viral Score, label performa, dan rekomendasi.
- Mengurutkan tabel berdasarkan tanggal, views, atau skor.
- Menyalin ringkasan hasil dan mencoba analisis kembali.
- Menampilkan peringatan jika sampel sedikit atau video mungkin masuk ke tab yang keliru.

## Cara kerja

1. Tempel link video YouTube. Link duplikat dibuang dan link yang tidak valid diberi tahu.
2. Frontend mengirim ID video ke endpoint `/api/videos`.
3. Cloudflare Worker mengambil data dari YouTube Data API v3. API key hanya disimpan sebagai secret di server.
4. Browser menghitung median, Viral Score, label, dan rekomendasi. Hasil tidak disimpan di server.

Viral Score membandingkan views sebuah video dengan median views dari video yang kamu tempel. Rekomendasi menggunakan kata kunci judul dan aturan durasi; aplikasi ini **tidak menggunakan AI untuk menganalisis video**.

## Teknologi

- React dengan JavaScript
- Vite
- Tailwind CSS
- Cloudflare Workers dengan Static Assets
- YouTube Data API v3
- Vitest

## Menjalankan secara lokal

Pastikan Node.js dan npm sudah terpasang, lalu jalankan:

```bash
git clone https://github.com/nflasidiq/outlier-lab.git
cd outlier-lab
npm install
```

Buat file `.dev.vars` di folder utama proyek, lalu isi dengan API key YouTube milikmu:

```env
YOUTUBE_API_KEY=ISI_API_KEY_KAMU_DI_SINI
```

Jangan masukkan API key ke kode frontend, README, atau Git. File `.dev.vars` sudah masuk `.gitignore`.

Jalankan Worker lokal yang melayani API dan static assets di terminal pertama:

```bash
npm run build
npm run dev:api
```

Biarkan proses tersebut tetap berjalan. Buka terminal kedua, lalu jalankan Vite:

```bash
npm run dev
```

Buka alamat lokal yang ditampilkan Vite, biasanya `http://localhost:5173/`. Vite meneruskan permintaan `/api` ke Worker lokal di port `8788`.

## Perintah pemeriksaan

```bash
npm test
npm run lint
npm run build
```

## Deployment ke Cloudflare Workers

Worker dan static assets dikonfigurasi di `wrangler.jsonc`. Login dan deploy terlebih dahulu:

```bash
npx wrangler login
npm run build
npx wrangler deploy
```

Lalu tambahkan API key sebagai secret:

```bash
npx wrangler secret put YOUTUBE_API_KEY
```

Masukkan nilai API key saat Wrangler meminta secret. Perintah ini langsung membuat versi Worker baru. Jangan taruh key di source code atau commit. Setelah deployment tersedia, tambahkan URL aplikasi di bagian ini.

## Keterbatasan

- Median hanya dihitung dari link yang ditempel, bukan seluruh video dalam sebuah channel.
- Video lama berpeluang memiliki views lebih banyak; umur video belum dinormalisasi.
- Hasil dari kurang dari lima video kurang andal.
- Rekomendasi berbasis aturan dan kata kunci, jadi judul yang ambigu bisa dikenali dengan kurang tepat.
- Belum ada login, database, atau penyimpanan hasil.

## Yang dipelajari

Proyek ini dibuat dengan bantuan GitHub Copilot. Pengembangannya mencakup penggunaan API proxy agar API key tetap di server, fungsi hitung yang bisa diuji, median sebagai pembanding yang lebih tahan terhadap video ekstrem, serta penanganan respons API yang tidak lengkap.
