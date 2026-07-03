# Media Monitoring Indonesia

MVP lokal untuk dashboard media monitoring Indonesia. Collector Python mengambil Google News RSS, menyimpan hasil ke JSON, lalu dashboard Next.js membaca file JSON tersebut.

> Built with vibe coding: pengembangan project ini dibantu AI coding agents. Lihat [`AGENTS.md`](AGENTS.md) untuk detail workflow dan peran agent.

## Struktur

```text
collector/
  scraper.py
  config.json
  monitor_state.json
  logs/
  requirements.txt
  nlp/
    indobert.py
    analyzer.py
    risk_score.py

dashboard/
  app/
  components/
  lib/
```

## Menjalankan Collector

```powershell
cd collector
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
python scraper.py
```

Di macOS/Linux:

```bash
cd collector
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scraper.py
```

Output akan disimpan ke `collector/monitor_state.json`. Log sederhana ada di `collector/logs/scraper.log`.

## Analisis IndoBERT dan Risk Scoring

Collector memakai analisis hybrid:

- rule-based keyword dan flag words sebagai early trigger
- IndoBERT sentiment analysis dicoba melalui model `indolem/indobert-base-uncased`
- risk scoring dari kombinasi keyword, cluster, source, sentiment, relevance, flag words, dan jumlah matched keywords

Pada run pertama, `transformers` akan mengunduh model IndoBERT dari Hugging Face. Pastikan internet aktif. Setelah cache tersedia, run berikutnya biasanya lebih cepat.

Untuk laptop atau VPS kecil, analisis IndoBERT di CPU bisa lambat. Atur batas artikel yang dianalisis per run di `collector/config.json`:

```json
{
  "settings": {
    "enable_indobert_analysis": true,
    "sentiment_model_name": "indolem/indobert-base-uncased",
    "max_items_per_run": 1000
  }
}
```

Catatan: `indolem/indobert-base-uncased` adalah base model, bukan classifier sentiment siap pakai. Jika model tidak bisa dimuat, dependency belum tersedia, atau output label tidak berupa `negative/neutral/positive`, scraper memakai fallback lexicon Bahasa Indonesia sehingga `sentiment_label` tetap menjadi `negative`, `neutral`, atau `positive`, bukan `unknown`.

## Menjalankan Dashboard

```powershell
cd dashboard
npm install
npm run dev
```

Buka `http://localhost:3000`.

## Summary Analisis OpenAI

Halaman `Sentiment` memiliki tombol `Generate AI Summary` yang memanggil OpenAI Responses API dari server-side Next.js route. Set environment variable sebelum menjalankan dashboard:

```powershell
$env:OPENAI_API_KEY="sk-..."
$env:OPENAI_SUMMARY_MODEL="gpt-5.2"
npm run dev
```

Jika `OPENAI_SUMMARY_MODEL` tidak diset, dashboard memakai default `gpt-5.2`. API key tidak dikirim ke browser.

## Catatan MVP

- Belum memakai database, Directus, PostgreSQL, atau authentication.
- Dashboard membaca dan menulis file JSON lokal di folder `collector`.
- Endpoint `POST /api/run-scraper` menjalankan `collector/scraper.py` secara lokal.
- Struktur sengaja sederhana agar mudah dikembangkan ke PostgreSQL nanti.
