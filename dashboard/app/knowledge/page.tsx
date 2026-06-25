const sections = [
  {
    title: "Pengambilan Data Google News",
    body: [
      "Collector membaca daftar cluster aktif dari collector/config.json. Setiap cluster memiliki queries, trigger words, dan flag words.",
      "Untuk tiap query, scraper membangun URL Google News RSS dengan parameter hl=id, gl=ID, ceid=ID:id, dan batas waktu pencarian 30 hari.",
      "RSS dibaca memakai requests dan feedparser. Setiap entry diubah menjadi raw item berisi judul, source, URL, published_at, fetched_at, summary, dan cluster.",
      "Sistem melakukan dedupe exact berdasarkan URL dan judul, lalu event clustering untuk menggabungkan banyak artikel yang membahas peristiwa sama.",
    ],
  },
  {
    title: "Event Clustering dan Duplikasi",
    body: [
      "Judul dibersihkan dengan menghapus suffix media, tanda baca, stopwords Indonesia sederhana, dan spasi ganda.",
      "Sistem mengambil significant terms seperti OJK, LPS, BPR, BPRS, Himbara, BRI, BNI, BTN, Mandiri, ASN, PPPK, honorer, serta angka penting.",
      "Item dianggap satu event jika cluster sama dan memiliki event key sama, kemiripan judul tinggi, overlap significant terms, atau angka penting plus entitas utama yang sama.",
      "Dashboard utama menampilkan unique events. Semua artikel mentah tetap disimpan di Raw Items dan ditandai sebagai representative atau duplicate.",
    ],
  },
  {
    title: "Penilaian Risk Score",
    body: [
      "Risk score dimulai dari base score 10.",
      "Matched keyword menambah 5 poin per keyword dengan batas maksimal 20 poin.",
      "Flag words memberi bobot besar: red +50, orange +35, yellow +20. Ini menjadi sinyal awal dari rule-based monitoring.",
      "Sentiment negatif menambah 10 sampai 20 poin tergantung confidence, neutral menambah 5 poin, positive tidak menambah poin risiko.",
      "Relevance score dikonversi menjadi maksimal 20 poin. Source resmi atau media nasional besar juga menambah bobot kredibilitas.",
      "Sensitivitas cluster menambah poin untuk pola khusus, misalnya BPR dengan red flag, Himbara dengan saldo hilang/rekening diblokir/bansos/KUR, atau desa_asn dengan demo/aksi/tuntut.",
      "Skor akhir dibatasi 100. Level flag: 85-100 red, 70-84 orange, 45-69 yellow, dan 0-44 green.",
    ],
  },
  {
    title: "Analisis Sentiment",
    body: [
      "Sentiment dilakukan di collector Python, bukan di Next.js. Dashboard hanya membaca hasil dari monitor_state.json.",
      "Model yang dikonfigurasi saat ini adalah indolem/indobert-base-uncased. Karena model ini adalah base model, sistem menyiapkan fallback lexicon Bahasa Indonesia.",
      "Jika model tidak bisa dimuat, dependency belum tersedia, atau label model tidak berupa negative/neutral/positive, scraper memakai fallback lexicon agar hasil tidak menjadi unknown semua.",
      "Fallback lexicon memberi label negative, neutral, atau positive berdasarkan kata risiko seperti demo, cabut, likuidasi, hilang, fraud, protes, serta kata positif seperti bayar, klaim, pemulihan, selesai, stabil.",
    ],
  },
  {
    title: "AI Summary Analysis",
    body: [
      "AI summary dijalankan dari route server-side Next.js /api/analysis-summary dengan OPENAI_API_KEY dari environment.",
      "Data yang dikirim ke OpenAI berupa agregat stats, distribusi sentiment, distribusi flag, dan top risk events. API key tidak dikirim ke browser.",
      "Tujuannya adalah menghasilkan ringkasan situasi yang cepat dibaca: isu prioritas, sentimen dominan, dan rekomendasi tindak lanjut monitoring.",
      "Summary AI tidak menggantikan data mentah. Ia berfungsi sebagai lapisan analisis naratif untuk membantu triase dan pengambilan keputusan monitoring.",
    ],
  },
];

export const dynamic = "force-dynamic";

export default function KnowledgePage() {
  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Knowledge</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          Dokumentasi ringkas tentang cara kerja collector, scoring, sentiment analysis, dan AI summary pada MVP media monitoring lokal.
        </p>
      </section>

      <div className="grid gap-4">
        {sections.map((section, index) => (
          <section key={section.title} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900 text-sm font-semibold text-white">
                {index + 1}
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-950">{section.title}</h2>
                <div className="mt-3 space-y-2">
                  {section.body.map((paragraph) => (
                    <p key={paragraph} className="text-sm leading-6 text-slate-600">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
