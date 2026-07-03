# AI Agents

Project ini dibangun dengan pendekatan vibe coding: manusia menentukan arah produk, konteks, dan keputusan penting; AI coding agents membantu membaca kode, menyusun implementasi, memperbaiki detail teknis, dan menjaga dokumentasi tetap rapi.

## Prinsip Kerja

- Human-led: tujuan aplikasi, prioritas fitur, dan validasi akhir tetap ditentukan oleh maintainer.
- Agent-assisted: agent dipakai untuk eksplorasi kode, implementasi, refactor kecil, debugging, dan dokumentasi.
- Transparent: perubahan yang dibuat agent tetap dapat ditinjau melalui commit, pull request, dan file dokumentasi ini.
- Practical: agent diarahkan untuk mengikuti struktur repo yang sudah ada, bukan mengganti arsitektur tanpa alasan kuat.

## Agents Yang Digunakan

| Agent | Peran |
| --- | --- |
| Codex | Membantu implementasi fitur, membaca codebase, membuat perubahan terarah, dan menjalankan verifikasi lokal. |
| Human maintainer | Menentukan kebutuhan bisnis, menilai hasil, dan memutuskan perubahan yang masuk ke branch utama. |

## Cara Berkontribusi Dengan Agent

1. Baca `README.md` untuk memahami collector Python dan dashboard Next.js.
2. Gunakan agent untuk perubahan yang spesifik dan mudah ditinjau.
3. Minta agent menjelaskan file yang diubah dan cara verifikasinya.
4. Review hasil sebelum commit atau merge.

## Catatan

Dokumen ini sengaja disimpan di root repository agar terlihat di GitHub dan menjadi sinyal bahwa aplikasi ini dibangun secara terbuka dengan bantuan AI agents.
