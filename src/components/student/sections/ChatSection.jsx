/**
 * SR MVP — ChatSection (REVISED — Full Dummy Flow)
 * src/components/student/sections/ChatSection.jsx
 *
 * Alur:
 *  1. Izin kamera
 *  2. Chat dimulai di level MAPEL — AI greets + tampilkan daftar topik sebagai pesan chat
 *  3. Siswa klik/pilih topik → AI deliver materi topik itu
 *  4. Topik tersimpan di riwayat left panel
 *  5. Jika kembali ke mapel yang sama: greet sesuaikan + tampilkan riwayat topik
 *
 * Format Konten & Quiz: slide-out CENTER MODAL (bukan right sidebar overlay)
 * - Bisa generate ulang, riwayat tersimpan
 * - Quiz: bisa diulang, riwayat tersimpan
 */
import { useState, useRef, useEffect, useCallback } from 'react';
import { Btn, Card, Divider } from '../../shared/UI';
import { C } from '../../../styles/tokens';
import { CONF_TYPES, SUBJECTS } from '../../../data/masterData';
import { useWebSocket } from '../../../hooks/useWebSocket';
import { useStudentStore } from '../../../stores/studentStore';


/* ─────────────────────────────────────────────────────────────────── */
const makeKey = (mapelId, sub) => `${mapelId}__${sub}`;
/* ─── Markdown renderer for AI messages ─────────────────────────── */
const renderMarkdown = (text) => {
  const lines = text.split('\n');
  const elements = [];
  let i = 0;

  const parseLine = (line) => {
    // Bold **text**
    const parts = line.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={idx} style={{ fontWeight: 700 }}>{part.slice(2, -2)}</strong>;
      }
      return <span key={idx}>{part}</span>;
    });
  };

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { elements.push(<div key={i} style={{ height: 8 }} />); i++; continue; }

    // Heading
    if (line.startsWith('## ')) {
      elements.push(<div key={i} style={{ fontSize: 13, fontWeight: 700, color: '#1A2332', marginTop: 12, marginBottom: 4, borderBottom: '1px solid rgba(13,92,99,.1)', paddingBottom: 4 }}>{parseLine(line.slice(3))}</div>);
      i++; continue;
    }
    if (line.startsWith('# ')) {
      elements.push(<div key={i} style={{ fontSize: 15, fontWeight: 800, color: '#1A2332', marginTop: 8, marginBottom: 6 }}>{parseLine(line.slice(2))}</div>);
      i++; continue;
    }

    // Numbered list
    if (/^\d+\.\s/.test(line)) {
      const listItems = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
        const num = lines[i].match(/^(\d+)\./)[1];
        listItems.push(<div key={i} style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
          <span style={{ color: '#0D5C63', fontWeight: 700, minWidth: 18, fontSize: 12 }}>{num}.</span>
          <span style={{ lineHeight: 1.6, fontSize: 13 }}>{parseLine(lines[i].replace(/^\d+\.\s/, ''))}</span>
        </div>);
        i++;
      }
      elements.push(<div key={`ol-${i}`} style={{ marginTop: 6, marginBottom: 6 }}>{listItems}</div>);
      continue;
    }

    // Bullet •
    if (line.startsWith('• ') || line.startsWith('* ') || line.startsWith('- ')) {
      const listItems = [];
      while (i < lines.length && (lines[i].startsWith('• ') || lines[i].startsWith('* ') || lines[i].startsWith('- '))) {
        listItems.push(<div key={i} style={{ display: 'flex', gap: 8, marginBottom: 3 }}>
          <span style={{ color: '#0D5C63', fontWeight: 700, fontSize: 14, marginTop: 1 }}>·</span>
          <span style={{ lineHeight: 1.6, fontSize: 13 }}>{parseLine(lines[i].replace(/^[•*-]\s/, ''))}</span>
        </div>);
        i++;
      }
      elements.push(<div key={`ul-${i}`} style={{ marginTop: 4, marginBottom: 4 }}>{listItems}</div>);
      continue;
    }

    // Arrow lines → 
    if (line.startsWith('→ ')) {
      elements.push(<div key={i} style={{ display: 'flex', gap: 8, marginBottom: 4, paddingLeft: 8 }}>
        <span style={{ color: '#0D5C63', fontWeight: 700 }}>→</span>
        <span style={{ lineHeight: 1.6, fontSize: 13 }}>{parseLine(line.slice(2))}</span>
      </div>);
      i++; continue;
    }

    // Regular paragraph
    elements.push(<p key={i} style={{ lineHeight: 1.7, fontSize: 13, marginBottom: 2 }}>{parseLine(line)}</p>);
    i++;
  }
  return elements;
};

// Legacy simple renderer for user messages
const renderText = (text) => text.split('\n').map((line, i, arr) => (
  <p key={i} style={{ marginBottom: i < arr.length - 1 ? 5 : 0, lineHeight: 1.6 }}
    dangerouslySetInnerHTML={{ __html: line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
));

/* ═══════════════ Dummy QUIZ BANK (10 soal per topik) ══════════════════ */
const QUIZ_BANK = {
  /* ── Matematika ── */
  'mat__Aljabar Dasar': [
    { soal: 'Sederhanakan: 3a + 2b + 5a − b', pilihan: ['8a+b', '8a−b', '8a+3b', '6a+b'], jawaban: 0 },
    { soal: 'Nilai x jika 4x = 28 adalah', pilihan: ['5', '6', '7', '8'], jawaban: 2 },
    { soal: 'Bentuk aljabar dari "dua kali x dikurangi 3" adalah', pilihan: ['2x−3', '3−2x', '2x+3', 'x−6'], jawaban: 0 },
    { soal: 'Koefisien dari 7y² adalah', pilihan: ['y', '2', '7', '7y'], jawaban: 2 },
    { soal: 'Suku-suku sejenis dari 3x²+2y+5x²−y adalah', pilihan: ['3x²&5x²; 2y&−y', '3x² & 2y', '5x² & −y', 'Tidak ada'], jawaban: 0 },
    { soal: 'Hasil dari (3x+2)+(5x−4) adalah', pilihan: ['8x−2', '8x+2', '8x−6', '2x−2'], jawaban: 0 },
    { soal: 'Jika a=3, nilai 4a²−2a adalah', pilihan: ['28', '30', '36', '42'], jawaban: 1 },
    { soal: 'Bentuk paling sederhana dari 6m/3 adalah', pilihan: ['2m', '3m', 'm', '6'], jawaban: 0 },
    { soal: 'Hasil dari 2(x+4)−3(x−1) adalah', pilihan: ['−x+11', '−x+5', '5x+11', 'x+11'], jawaban: 0 },
    { soal: 'Jika 3x+6=18, maka x =', pilihan: ['2', '4', '6', '8'], jawaban: 1 },
  ],
  'mat__Persamaan Linear': [
    { soal: 'Selesaikan: 3x + 9 = 24', pilihan: ['x=3', 'x=5', 'x=7', 'x=4'], jawaban: 1 },
    { soal: 'Jika 2y − 6 = 10, maka y =', pilihan: ['y=2', 'y=6', 'y=8', 'y=10'], jawaban: 2 },
    { soal: 'Tentukan x: 5x = 35 − 10', pilihan: ['x=4', 'x=5', 'x=6', 'x=7'], jawaban: 1 },
    { soal: 'Selesaikan: x/4 + 3 = 7', pilihan: ['x=8', 'x=10', 'x=16', 'x=12'], jawaban: 2 },
    { soal: '4x − 8 = 2x + 6, maka x =', pilihan: ['x=5', 'x=7', 'x=9', 'x=11'], jawaban: 1 },
    { soal: '7x − 3 = 4x + 12, maka x =', pilihan: ['x=3', 'x=4', 'x=5', 'x=6'], jawaban: 2 },
    { soal: 'Nilai x pada 2(x+3) = 14 adalah', pilihan: ['x=2', 'x=4', 'x=6', 'x=8'], jawaban: 1 },
    { soal: 'Tentukan x: x/3 − 2 = 4', pilihan: ['x=12', 'x=18', 'x=6', 'x=9'], jawaban: 1 },
    { soal: '5x + 10 = 30, maka x =', pilihan: ['x=2', 'x=4', 'x=6', 'x=8'], jawaban: 1 },
    { soal: '3(2x − 1) = 15, maka x =', pilihan: ['x=2', 'x=3', 'x=4', 'x=5'], jawaban: 1 },
  ],
  'mat__Fungsi Kuadrat': [
    { soal: 'Bentuk umum fungsi kuadrat adalah', pilihan: ['ax+b=0', 'ax²+bx+c', 'ax³+bx', 'a/x+b'], jawaban: 1 },
    { soal: 'Akar dari x²−5x+6=0 adalah', pilihan: ['x=2 & x=3', 'x=1 & x=6', 'x=−2 & x=−3', 'x=2 & x=−3'], jawaban: 0 },
    { soal: 'Titik puncak parabola y=x²−4x+3 adalah', pilihan: ['(2,−1)', '(−2,1)', '(2,1)', '(−2,−1)'], jawaban: 0 },
    { soal: 'Diskriminan dari 2x²+3x+1=0 adalah', pilihan: ['D=1', 'D=17', 'D=−1', 'D=9'], jawaban: 0 },
    { soal: 'Jika D>0 maka persamaan kuadrat memiliki', pilihan: ['Tidak ada akar', 'Dua akar kembar', 'Dua akar berbeda', 'Satu akar'], jawaban: 2 },
    { soal: 'Nilai a pada x²+2x−8=0 adalah', pilihan: ['a=1', 'a=2', 'a=−8', 'a=0'], jawaban: 0 },
    { soal: 'Akar x²+4x+4=0 adalah', pilihan: ['x=−2 (kembar)', 'x=2 (kembar)', 'x=2 & −2', 'x=−4'], jawaban: 0 },
    { soal: 'Persamaan kuadrat dengan akar 3 & −1 adalah', pilihan: ['x²−2x−3=0', 'x²+2x−3=0', 'x²−2x+3=0', 'x²+2x+3=0'], jawaban: 0 },
    { soal: 'Grafik y=x²+1 berpotongan sumbu-x sebanyak', pilihan: ['0 kali', '1 kali', '2 kali', '3 kali'], jawaban: 0 },
    { soal: 'Untuk y=−x²+4, nilai maksimum y adalah', pilihan: ['4', '−4', '0', '∞'], jawaban: 0 },
  ],
  'mat__Statistika': [
    { soal: 'Mean dari 4, 7, 8, 6, 5 adalah', pilihan: ['5', '6', '7', '8'], jawaban: 1 },
    { soal: 'Modus dari 3,3,4,5,5,5,6 adalah', pilihan: ['3', '4', '5', '6'], jawaban: 2 },
    { soal: 'Median dari 2,4,6,8,10 adalah', pilihan: ['4', '5', '6', '7'], jawaban: 2 },
    { soal: 'Jangkauan (range) dari 3,7,1,9,5 adalah', pilihan: ['6', '7', '8', '9'], jawaban: 2 },
    { soal: 'Data 2,5,3,7,8 diurutkan menjadi', pilihan: ['2,3,5,7,8', '2,5,3,7,8', '8,7,5,3,2', '3,2,5,7,8'], jawaban: 0 },
    { soal: 'Varians mengukur', pilihan: ['Nilai tengah', 'Sebaran data', 'Nilai terbesar', 'Frekuensi data'], jawaban: 1 },
    { soal: 'Histogram menampilkan data dalam bentuk', pilihan: ['Garis', 'Lingkaran', 'Batang', 'Titik-titik'], jawaban: 2 },
    { soal: 'Simpangan baku adalah', pilihan: ['Kuadrat varians', 'Akar varians', 'Setengah jangkauan', 'Rata-rata absolut'], jawaban: 1 },
    { soal: 'Mean dari 10, 20, 30 adalah', pilihan: ['15', '20', '25', '30'], jawaban: 1 },
    { soal: 'Kuartil bawah (Q1) berada pada posisi', pilihan: ['25% data', '50% data', '75% data', '100% data'], jawaban: 0 },
  ],
  /* ── IPA ── */
  'bio__Ekosistem': [
    { soal: 'Organisme yang membuat makanan sendiri disebut', pilihan: ['Konsumen', 'Produsen', 'Dekomposer', 'Predator'], jawaban: 1 },
    { soal: 'Contoh organisme dekomposer adalah', pilihan: ['Singa', 'Padi', 'Jamur', 'Harimau'], jawaban: 2 },
    { soal: 'Rantai makanan dimulai dari', pilihan: ['Herbivora', 'Produsen', 'Karnivora', 'Omnivora'], jawaban: 1 },
    { soal: 'Interaksi saling menguntungkan disebut', pilihan: ['Parasitisme', 'Komensalisme', 'Mutualisme', 'Predasi'], jawaban: 2 },
    { soal: 'Energi dalam ekosistem mengalir dari', pilihan: ['Konsumen ke produsen', 'Produsen ke konsumen', 'Dekomposer ke produsen', 'Konsumen ke dekomposer'], jawaban: 1 },
    { soal: 'Ekosistem buatan contohnya adalah', pilihan: ['Hutan hujan', 'Sawah', 'Terumbu karang', 'Padang rumput'], jawaban: 1 },
    { soal: 'Faktor abiotik meliputi', pilihan: ['Tumbuhan & hewan', 'Suhu & cahaya', 'Bakteri & jamur', 'Hewan & mineral'], jawaban: 1 },
    { soal: 'Hewan yang memakan produsen disebut', pilihan: ['Karnivora', 'Omnivora', 'Herbivora', 'Dekomposer'], jawaban: 2 },
    { soal: 'Piramida makanan menunjukkan', pilihan: ['Jumlah spesies', 'Aliran energi', 'Kecepatan reproduksi', 'Usia organisme'], jawaban: 1 },
    { soal: 'Pencemaran air dapat menyebabkan', pilihan: ['Ekosistem lebih stabil', 'Keragaman hayati naik', 'Kepunahan organisme air', 'Pertumbuhan produsen'], jawaban: 2 },
  ],
  'bio__Sel & Jaringan': [
    { soal: 'Organel sel yang menghasilkan energi disebut', pilihan: ['Ribosom', 'Mitokondria', 'Nukleus', 'Vakuola'], jawaban: 1 },
    { soal: 'Dinding sel hanya ditemukan pada sel', pilihan: ['Hewan', 'Tumbuhan', 'Manusia', 'Bakteri dan tumbuhan'], jawaban: 3 },
    { soal: 'Proses fotosintesis berlangsung di', pilihan: ['Mitokondria', 'Ribosom', 'Kloroplas', 'Vakuola'], jawaban: 2 },
    { soal: 'Membran sel berfungsi sebagai', pilihan: ['Tempat sintesis protein', 'Pengendali masuk-keluarnya zat', 'Tempat fotosintesis', 'Penyimpan energi'], jawaban: 1 },
    { soal: 'Jaringan yang terdiri dari sel-sel yang terus membelah disebut', pilihan: ['Meristematik', 'Epidermis', 'Parenkim', 'Sklerenkim'], jawaban: 0 },
    { soal: 'Sel eukariotik berbeda dari prokariotik karena', pilihan: ['Tidak memiliki DNA', 'Memiliki membran inti', 'Tidak memiliki membran', 'Lebih kecil'], jawaban: 1 },
    { soal: 'Ribosom berfungsi untuk', pilihan: ['Respirasi sel', 'Sintesis protein', 'Pembelahan sel', 'Penyimpanan energi'], jawaban: 1 },
    { soal: 'Darah termasuk jenis jaringan', pilihan: ['Epitel', 'Ikat', 'Otot', 'Saraf'], jawaban: 1 },
    { soal: 'Vakuola pada sel tumbuhan berfungsi untuk', pilihan: ['Fotosintesis', 'Respirasi', 'Menyimpan cadangan makanan dan air', 'Sintesis protein'], jawaban: 2 },
    { soal: 'Jaringan yang menghantarkan impuls listrik disebut', pilihan: ['Jaringan otot', 'Jaringan ikat', 'Jaringan saraf', 'Jaringan epitel'], jawaban: 2 },
  ],
  'fis__Gerak Lurus': [
    { soal: 'Kecepatan rata-rata dihitung dengan rumus', pilihan: ['v=s/t', 'v=t/s', 'v=s×t', 'v=s²/t'], jawaban: 0 },
    { soal: 'GLB singkatan dari', pilihan: ['Gerak Lurus Beraturan', 'Gerak Lambat Berulang', 'Gerak Lurus Berjalan', 'Gerakan Linear Besar'], jawaban: 0 },
    { soal: 'Pada GLBB, yang berubah secara konstan adalah', pilihan: ['Posisi', 'Kecepatan', 'Percepatan', 'Jarak'], jawaban: 2 },
    { soal: 'Percepatan gravitasi bumi sekitar', pilihan: ['5 m/s²', '9,8 m/s²', '12 m/s²', '3 m/s²'], jawaban: 1 },
    { soal: 'Jika kecepatan awal 0, percepatan 4 m/s², setelah 3 s kecepatannya', pilihan: ['4 m/s', '8 m/s', '12 m/s', '16 m/s'], jawaban: 2 },
    { soal: 'Grafik v-t untuk GLB berbentuk', pilihan: ['Garis miring naik', 'Garis horizontal', 'Kurva melengkung', 'Garis turun'], jawaban: 1 },
    { soal: 'Satuan percepatan adalah', pilihan: ['m/s', 'm/s²', 'kg·m/s', 'N/m'], jawaban: 1 },
    { soal: 'Jarak tempuh dalam t detik pada GLB dengan kecepatan v adalah', pilihan: ['s=v/t', 's=v·t', 's=v+t', 's=v²·t'], jawaban: 1 },
    { soal: 'Benda jatuh bebas mengalami', pilihan: ['GLB', 'GLBB diperlambat', 'GLBB dipercepat', 'Gerak melingkar'], jawaban: 2 },
    { soal: 'Kelajuan dan kecepatan berbeda karena kecepatan memiliki', pilihan: ['Nilai lebih besar', 'Arah gerak', 'Satuan berbeda', 'Tidak ada perbedaan'], jawaban: 1 },
  ],
  'fis__Energi & Kalor': [
    { soal: 'Satuan energi dalam SI adalah', pilihan: ['Watt', 'Joule', 'Newton', 'Kalori'], jawaban: 1 },
    { soal: 'Kalor yang diperlukan untuk menaikkan suhu benda bergantung pada', pilihan: ['Warna benda', 'Massa dan jenis benda', 'Bentuk benda', 'Posisi benda'], jawaban: 1 },
    { soal: 'Rumus kalor Q = m × c × ΔT, c adalah', pilihan: ['Massa', 'Kalor jenis', 'Perubahan suhu', 'Kapasitas kalor'], jawaban: 1 },
    { soal: 'Perpindahan kalor melalui zat perantara yang tidak ikut pindah disebut', pilihan: ['Konduksi', 'Konveksi', 'Radiasi', 'Evaporasi'], jawaban: 0 },
    { soal: 'Air mendidih pada suhu', pilihan: ['90°C', '95°C', '100°C', '110°C'], jawaban: 2 },
    { soal: 'Energi potensial gravitasi dirumuskan sebagai', pilihan: ['Ep=mv', 'Ep=mgh', 'Ep=½mv²', 'Ep=Fxs'], jawaban: 1 },
    { soal: 'Hukum kekekalan energi menyatakan', pilihan: ['Energi dapat diciptakan', 'Energi dapat dimusnahkan', 'Energi berubah bentuk, jumlah tetap', 'Energi selalu bertambah'], jawaban: 2 },
    { soal: 'Konveksi umumnya terjadi pada', pilihan: ['Benda padat', 'Zat cair dan gas', 'Ruang hampa', 'Hanya pada logam'], jawaban: 1 },
    { soal: 'Lebur terjadi pada perubahan wujud dari', pilihan: ['Cair ke gas', 'Padat ke cair', 'Gas ke cair', 'Cair ke padat'], jawaban: 1 },
    { soal: 'Radiasi panas dapat merambat melalui', pilihan: ['Hanya udara', 'Hanya air', 'Ruang hampa', 'Hanya benda padat'], jawaban: 2 },
  ],
  /* ── B. Indonesia ── */
  'bin__Teks Argumentasi': [
    { soal: 'Teks argumentasi bertujuan untuk', pilihan: ['Menghibur pembaca', 'Meyakinkan pembaca dengan bukti', 'Menceritakan kejadian', 'Mendeskripsikan objek'], jawaban: 1 },
    { soal: 'Bagian teks argumentasi yang berisi pendapat utama disebut', pilihan: ['Argumen', 'Tesis', 'Penegasan', 'Simpulan'], jawaban: 1 },
    { soal: 'Argumen yang baik harus didukung oleh', pilihan: ['Opini pribadi', 'Kata-kata emosional', 'Data & fakta', 'Perbandingan semata'], jawaban: 2 },
    { soal: 'Kata penghubung yang menunjukkan sebab-akibat adalah', pilihan: ['Dan, serta', 'Karena, sehingga', 'Tetapi, namun', 'Atau, maupun'], jawaban: 1 },
    { soal: 'Struktur teks argumentasi yang benar adalah', pilihan: ['Tesis→Argumen→Penegasan', 'Argumen→Tesis→Penegasan', 'Penegasan→Tesis→Argumen', 'Tesis→Penegasan→Argumen'], jawaban: 0 },
    { soal: 'Kalimat "Meskipun mahal, produk ini berkualitas tinggi" adalah contoh kalimat', pilihan: ['Perbandingan', 'Sebab-akibat', 'Perlawanan (konsesi)', 'Simpulan'], jawaban: 2 },
    { soal: 'Fakta dalam teks argumentasi berfungsi untuk', pilihan: ['Memperindah bahasa', 'Menghibur pembaca', 'Memperkuat pendapat', 'Mempersingkat teks'], jawaban: 2 },
    { soal: 'Paragraf penutup teks argumentasi berisi', pilihan: ['Argumen baru', 'Penegasan kembali tesis', 'Data tambahan', 'Pertanyaan retoris'], jawaban: 1 },
    { soal: 'Kata "oleh karena itu" termasuk konjungsi', pilihan: ['Koordinatif', 'Subordinatif', 'Kausalitas/kesimpulan', 'Temporal'], jawaban: 2 },
    { soal: 'Pernyataan "Semua siswa harus belajar keras" termasuk jenis kalimat', pilihan: ['Fakta', 'Opini', 'Pertanyaan', 'Perintah'], jawaban: 1 },
  ],
  'bin__Puisi': [
    { soal: 'Rima pada akhir baris puisi disebut', pilihan: ['Ritme', 'Rima akhir', 'Diksi', 'Irama'], jawaban: 1 },
    { soal: 'Pilihan kata yang indah dalam puisi disebut', pilihan: ['Rima', 'Irama', 'Diksi', 'Majas'], jawaban: 2 },
    { soal: 'Majas yang membandingkan secara langsung tanpa kata pembanding disebut', pilihan: ['Simile', 'Metafora', 'Personifikasi', 'Hiperbola'], jawaban: 1 },
    { soal: 'Puisi yang tidak terikat aturan baku disebut', pilihan: ['Puisi lama', 'Soneta', 'Puisi bebas', 'Pantun'], jawaban: 2 },
    { soal: 'Bait dalam puisi terdiri dari beberapa', pilihan: ['Kata', 'Baris', 'Paragraf', 'Stanza'], jawaban: 1 },
    { soal: 'Personifikasi adalah majas yang', pilihan: ['Melebih-lebihkan', 'Menyamakan benda dengan manusia', 'Membandingkan dua hal', 'Mengulang kata'], jawaban: 1 },
    { soal: '"Bulan tersenyum di langit malam" menggunakan majas', pilihan: ['Hiperbola', 'Simile', 'Personifikasi', 'Metafora'], jawaban: 2 },
    { soal: 'Pantun memiliki ciri khas yaitu', pilihan: ['4 baris: 2 sampiran & 2 isi', '3 baris berima', 'Bebas tanpa aturan', '6 baris berirama'], jawaban: 0 },
    { soal: 'Nada dan suasana puisi dipengaruhi oleh', pilihan: ['Hanya diksi', 'Diksi, irama & rima', 'Hanya panjang baris', 'Jumlah bait'], jawaban: 1 },
    { soal: 'Fungsi utama puisi adalah', pilihan: ['Memberi informasi akurat', 'Mengekspresikan perasaan & keindahan bahasa', 'Membuat laporan', 'Mendeskripsikan objek secara detail'], jawaban: 1 },
  ],
  'bin__Surat Dinas': [
    { soal: 'Surat dinas digunakan untuk keperluan', pilihan: ['Pribadi', 'Keluarga', 'Kedinasan/resmi', 'Persahabatan'], jawaban: 2 },
    { soal: 'Bagian surat yang berisi tujuan penulisan surat disebut', pilihan: ['Kepala surat', 'Isi surat', 'Perihal', 'Lampiran'], jawaban: 2 },
    { soal: 'Bahasa yang digunakan dalam surat dinas adalah', pilihan: ['Santai dan informal', 'Baku dan resmi', 'Gaul dan kekinian', 'Puitis dan metaforis'], jawaban: 1 },
    { soal: 'Nomor surat pada surat dinas terletak di bagian', pilihan: ['Bawah surat', 'Isi surat', 'Kepala surat', 'Penutup'], jawaban: 2 },
    { soal: 'Tembusan pada surat dinas berarti', pilihan: ['Penerima utama surat', 'Pengirim surat', 'Pihak lain yang perlu tahu isi surat', 'Lampiran surat'], jawaban: 2 },
    { soal: 'Format penulisan tanggal yang benar pada surat dinas adalah', pilihan: ['1/1/2025', 'Januari 1, 2025', '1 Januari 2025', '01-01-2025'], jawaban: 2 },
    { soal: 'Salam penutup surat dinas yang tepat adalah', pilihan: ['Salam rindu', 'Wassalamu alaikum', 'Hormat kami', 'Dengan salam'], jawaban: 2 },
    { soal: 'Kop surat berisi', pilihan: ['Isi pokok surat', 'Identitas lembaga pengirim', 'Nama penerima', 'Perihal surat'], jawaban: 1 },
    { soal: 'Kata sapaan yang tepat dalam surat dinas kepada seseorang adalah', pilihan: ['Hey kamu', 'Dengan hormat', 'Halo Bapak', 'Sob'], jawaban: 1 },
    { soal: 'Lampiran dalam surat berarti', pilihan: ['Penutup surat', 'Dokumen yang disertakan', 'Tembusan surat', 'Nomor surat'], jawaban: 1 },
  ],
  'bin__Debat': [
    { soal: 'Dalam debat, pihak yang mendukung pernyataan disebut', pilihan: ['Oposisi', 'Tim netral', 'Afirmatif/Pro', 'Moderator'], jawaban: 2 },
    { soal: 'Tugas moderator dalam debat adalah', pilihan: ['Memenangkan perdebatan', 'Memimpin dan mengatur jalannya debat', 'Menilai argumen', 'Menyatakan pemenang'], jawaban: 1 },
    { soal: 'Argumen dalam debat harus didasarkan pada', pilihan: ['Emosi semata', 'Fakta, data, dan logika', 'Opini pribadi', 'Asumsi'], jawaban: 1 },
    { soal: 'Sanggahan dalam debat disebut', pilihan: ['Afirmasi', 'Rebuttal/bantahan', 'Simpulan', 'Pernyataan awal'], jawaban: 1 },
    { soal: 'Mosi dalam debat adalah', pilihan: ['Pendapat pembicara pertama', 'Topik atau pernyataan yang diperdebatkan', 'Peraturan debat', 'Kesimpulan akhir'], jawaban: 1 },
    { soal: 'Etika dalam berdebat yang baik adalah', pilihan: ['Memotong pembicaraan lawan', 'Berbicara lantang saat lawan bicara', 'Mendengarkan dan merespons dengan sopan', 'Mengabaikan argumen lawan'], jawaban: 2 },
    { soal: 'Argumen yang efektif dalam debat menggunakan', pilihan: ['Repetisi kata', 'Data, contoh konkret, dan logika', 'Hanya perasaan', 'Bahasa kiasan semata'], jawaban: 1 },
    { soal: 'Tim oposisi bertugas untuk', pilihan: ['Mendukung mosi', 'Menolak dan menyangkal mosi', 'Menilai jalannya debat', 'Mencatat waktu'], jawaban: 1 },
    { soal: 'Cara membuka argumen yang baik dalam debat adalah', pilihan: ['Langsung menyerang lawan', 'Menyatakan posisi & argumen utama', 'Bertanya pada moderator', 'Diam menunggu'], jawaban: 1 },
    { soal: 'Simpulan debat berisi', pilihan: ['Argumen baru', 'Rangkuman posisi dan argumen kunci', 'Pertanyaan untuk lawan', 'Permohonan maaf'], jawaban: 1 },
  ],
};

const getQuiz = (key) => QUIZ_BANK[key] || Array.from({ length: 10 }, (_, i) => ({
  soal: `Soal ${i + 1}: Pilih jawaban yang paling tepat untuk topik ini.`,
  pilihan: ['A: Sangat paham', 'B: Cukup paham', 'C: Kurang paham', 'D: Perlu belajar lagi'], jawaban: 0,
}));

/* ═══════════════ Dummy MATERI per topik ════════════════════════════════ */
const MATERI_CONTENT = {
  'mat__Aljabar Dasar': `Aljabar adalah cabang matematika yang menggunakan simbol (variabel) untuk merepresentasikan angka.\n\n**Konsep Utama:**\n• **Variabel**: simbol seperti x, y, a yang mewakili bilangan\n• **Konstanta**: angka tetap seperti 3, -7, 2.5\n• **Koefisien**: angka yang mengalikan variabel (misal: pada 5x, koefisiennya adalah 5)\n• **Suku sejenis**: suku yang memiliki variabel & pangkat sama\n\n**Contoh Penyederhanaan:**\n3a + 2b + 5a − b = (3a+5a) + (2b−b) = **8a + b**\n\nAda pertanyaan tentang topik ini?`,

  'mat__Persamaan Linear': `Persamaan linear adalah persamaan berderajat satu dengan bentuk umum **ax + b = c**.\n\n**Langkah penyelesaian:**\n1. Pindahkan konstanta ke ruas kanan (ubah tanda)\n2. Bagi kedua ruas dengan koefisien variabel\n\n**Contoh:**\n3x + 6 = 18\n→ 3x = 18 − 6 = 12\n→ x = 12/3 = **4** ✓`,

  'mat__Fungsi Kuadrat': `Fungsi kuadrat berbentuk **f(x) = ax² + bx + c** (a ≠ 0).\n\n**Konsep penting:**\n• Grafik berbentuk **parabola** — terbuka ke atas (a>0) atau ke bawah (a<0)\n• **Titik puncak (vertex)**: x = −b/2a\n• **Diskriminan D = b² − 4ac**:\n  - D > 0: 2 akar berbeda\n  - D = 0: 2 akar kembar\n  - D < 0: tidak ada akar real\n\n**Contoh:** x² − 5x + 6 = 0\n→ (x−2)(x−3) = 0 → x = 2 atau x = 3`,

  'mat__Statistika': `Statistika mempelajari cara mengumpulkan, mengolah, dan menyajikan data.\n\n**Ukuran pemusatan data:**\n• **Mean (rata-rata)**: jumlah semua data ÷ banyak data\n• **Median**: nilai tengah data terurut\n• **Modus**: nilai yang paling sering muncul\n\n**Contoh:**\nData: 4, 7, 8, 6, 5\n→ Mean = (4+7+8+6+5)/5 = 30/5 = **6**\n→ Median = 6 (setelah diurutkan: 4,5,6,7,8)\n→ Modus = tidak ada (semua muncul 1x)`,

  'bio__Ekosistem': `Ekosistem adalah kesatuan makhluk hidup (biotik) dengan lingkungannya (abiotik) yang saling berinteraksi.\n\n**Komponen:**\n• **Produsen**: tumbuhan hijau (fotosintesis)\n• **Konsumen**: hewan yang memakan produsen/konsumen lain\n• **Dekomposer**: jamur & bakteri pengurai\n\n**Rantai makanan:**\nRumput → Belalang → Katak → Ular → Elang\n\n**Jenis interaksi:**\n• Mutualisme: saling menguntungkan\n• Komensalisme: satu untung, satu netral\n• Parasitisme: satu untung, satu dirugikan`,

  'bio__Sel & Jaringan': `Sel adalah unit terkecil kehidupan.\n\n**Organel penting:**\n• **Nukleus**: pengendali sel, menyimpan DNA\n• **Mitokondria**: menghasilkan energi (ATP)\n• **Kloroplas**: tempat fotosintesis (sel tumbuhan)\n• **Ribosom**: sintesis protein\n• **Membran sel**: mengatur keluar-masuknya zat\n\n**Perbedaan sel hewan vs tumbuhan:**\nSel tumbuhan: dinding sel + kloroplas + vakuola besar\nSel hewan: tidak ada dinding sel, sentriol ada\n\n**Jaringan** = kumpulan sel sejenis yang bekerja bersama`,

  'fis__Gerak Lurus': `Gerak lurus dibagi dua:\n\n**GLB (Gerak Lurus Beraturan):**\n• Kecepatan konstan, percepatan = 0\n• Rumus: s = v × t\n\n**GLBB (Gerak Lurus Berubah Beraturan):**\n• Percepatan konstan (a)\n• Rumus: v = v₀ + a×t\n• Jarak: s = v₀t + ½at²\n\n**Contoh GLBB:**\nMobil dari diam, percepatan 3 m/s². Setelah 4 detik:\nv = 0 + 3×4 = **12 m/s**`,

  'fis__Energi & Kalor': `Energi adalah kemampuan melakukan usaha. Satuan: Joule (J).\n\n**Bentuk energi:** mekanik, panas, listrik, kimia, nuklir.\n\n**Kalor (Q)** = jenis panas yang berpindah.\nRumus: **Q = m × c × ΔT**\n\n**Perpindahan kalor:**\n• **Konduksi**: melalui zat padat (batang besi)\n• **Konveksi**: melalui aliran fluida (air mendidih)\n• **Radiasi**: tanpa medium (sinar matahari)\n\n**Hukum Kekekalan Energi:** Energi tidak dapat diciptakan atau dimusnahkan, hanya berubah bentuk.`,

  'bin__Teks Argumentasi': `Teks argumentasi bertujuan meyakinkan pembaca dengan pendapat yang didukung fakta & logika.\n\n**Struktur:**\n1. **Tesis**: pernyataan pendapat utama\n2. **Argumen**: bukti, data, fakta pendukung\n3. **Penegasan ulang**: kesimpulan yang memperkuat tesis\n\n**Contoh tesis:** "Penggunaan gadget berlebihan berdampak buruk bagi kesehatan mental remaja."\n\n**Tips menulis argumen kuat:**\n• Gunakan data statistik\n• Cantumkan sumber yang kredibel\n• Hindari kesalahan logika (fallacy)`,

  'bin__Puisi': `Puisi adalah karya sastra yang mengutamakan keindahan bahasa.\n\n**Unsur pembangun:**\n• **Diksi**: pilihan kata yang indah dan bermakna\n• **Imaji**: gambaran yang membangkitkan indera\n• **Rima**: persamaan bunyi akhir baris\n• **Irama**: pola tekanan dalam baris\n• **Majas**: gaya bahasa (metafora, personifikasi, dll)\n\n**Jenis majas:**\n• Metafora: "Kau adalah bulan hatiku"\n• Personifikasi: "Angin berbisik lirih"\n• Simile: "Cintanya seperti bintang di langit"\n\nApa pertanyaanmu tentang puisi?`,

  'bin__Surat Dinas': `Surat dinas adalah surat resmi yang digunakan untuk kepentingan kedinasan/organisasi.\n\n**Struktur surat dinas:**\n1. Kop surat (identitas lembaga)\n2. Nomor surat\n3. Tanggal\n4. Perihal (hal)\n5. Lampiran (jika ada)\n6. Alamat tujuan\n7. Salam pembuka\n8. Isi surat\n9. Salam penutup\n10. Tanda tangan & nama terang\n\n**Ciri khas:** bahasa baku, formal, jelas, dan tidak bermakna ganda.`,

  'bin__Debat': `Debat adalah kegiatan saling mempertahankan argumen secara terstruktur.\n\n**Tim dalam debat:**\n• **Afirmatif (Pro)**: mendukung mosi\n• **Oposisi (Kontra)**: menolak mosi\n• **Moderator**: memimpin jalannya debat\n\n**Langkah berdebat yang baik:**\n1. Sampaikan posisi & argumen utama\n2. Dukung dengan data & contoh konkret\n3. Dengarkan argumen lawan dengan seksama\n4. Beri sanggahan (rebuttal) yang logis\n5. Simpulkan posisi di akhir\n\n**Etika debat:** hormati lawan bicara, jangan memotong pembicaraan.`,
};

/* ─────────────────────────────────────────────────────────────────────────
 * getOpeningMessage — 1 pesan AI pembuka yang menggabungkan:
 *   1. Sapaan personal (sesuai source: rekomendasi / lanjutkan / search)
 *   2. Materi topik langsung
 *   3. Pertanyaan pancingan critical thinking
 *
 * Siswa selalu masuk dengan topik yang sudah dipilih — tidak ada lagi
 * path "masuk tanpa topik".
 * ───────────────────────────────────────────────────────────────────────── */
const CRITICAL_THINKING_QUESTIONS = {
  'mat__Aljabar Dasar': 'Menurutmu, mengapa kita perlu menggunakan variabel (simbol seperti x, y) dalam matematika? Apa yang akan terjadi jika semua perhitungan hanya menggunakan angka saja?',
  'mat__Persamaan Linear': 'Jika nilai x pada persamaan 3x + 6 = 18 adalah 4, bagaimana cara kamu memverifikasi jawabanmu itu benar? Dan menurut kamu, di mana penerapan persamaan linear dalam kehidupan nyata?',
  'mat__Fungsi Kuadrat': 'Grafik fungsi kuadrat berbentuk parabola. Menurut kamu, mengapa lintasan bola yang dilempar membentuk parabola? Apa hubungannya dengan rumus f(x) = ax² + bx + c?',
  'mat__Statistika': 'Jika ada dua kelas dengan nilai rata-rata (mean) yang sama, apakah itu berarti kemampuan keduanya pasti sama? Jelaskan alasanmu!',
  'bio__Ekosistem': 'Bayangkan semua dekomposer (jamur & bakteri) di bumi tiba-tiba punah. Apa yang menurutmu akan terjadi pada rantai makanan dan keseimbangan ekosistem?',
  'bio__Sel & Jaringan': 'Sel tumbuhan memiliki dinding sel yang kaku, sedangkan sel hewan tidak. Menurut kamu, apa keuntungan dan kerugian masing-masing? Mengapa evolusi menghasilkan perbedaan ini?',
  'fis__Gerak Lurus': 'Jika kamu berada di dalam mobil yang bergerak dengan kecepatan konstan, apakah kamu merasakan gerakan itu? Bagaimana konsep GLB dan GLBB menjelaskan pengalamanmu sehari-hari di kendaraan?',
  'fis__Energi & Kalor': 'Kita tahu energi tidak dapat diciptakan atau dimusnahkan. Lalu dari mana energi yang kamu gunakan saat berolahraga berasal, dan ke mana perginya setelah kamu selesai?',
  'bin__Teks Argumentasi': 'Menurutmu, apa perbedaan antara argumen yang kuat dengan sekadar pendapat pribadi? Berikan contoh dari kehidupan sehari-hari!',
  'bin__Puisi': 'Mengapa penyair sering menggunakan majas (gaya bahasa) daripada berbicara langsung? Apa efeknya terhadap perasaan pembaca?',
  'bin__Surat Dinas': 'Di era digital dan media sosial, apakah surat dinas masih relevan? Berikan argumentasimu beserta alasan yang logis!',
  'bin__Debat': 'Menurutmu, apa perbedaan antara debat yang sehat dengan pertengkaran biasa? Keterampilan apa yang paling penting dalam berdebat?',
};

const getOpeningMessage = (mapelId, mapelLabel, topik, studiSessions, source) => {
  if (!topik || !mapelId) {
    return [{
      id: Date.now(),
      role: 'ai',
      text: 'Terjadi kesalahan saat memuat topik. Silakan kembali dan pilih topik kembali.',
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      team: 'Tim 5',
    }];
  }

  const hasHistory = studiSessions && studiSessions.length > 0;
  const alreadyStudied = hasHistory && studiSessions.find(s => s.sub === topik);

  // ── 1. Sapaan sesuai konteks ──────────────────────────────────────────
  let sapaan;
  if (alreadyStudied) {
    sapaan = `Halo lagi, Budi! 👋 Senang kamu kembali melanjutkan belajar **${topik}** di ${mapelLabel}.`;
  } else if (source === 'pretest') {
    sapaan = `Halo Budi! 🎯 Berdasarkan hasil pretestmu, kamu perlu penguatan di topik **${topik}** — ${mapelLabel}. Tenang, Mentor AI akan memandu kamu step-by-step!`;
  } else if (source === 'progress') {
    sapaan = `Halo Budi! 📈 Kita lanjutkan progresmu di topik **${topik}** — ${mapelLabel}. Semangat terus ya!`;
  } else {
    // search / default
    sapaan = `Halo Budi! 😊 Kamu memilih untuk belajar **${topik}** di ${mapelLabel}. Pilihan yang bagus!`;
  }

  // ── 2. Materi topik ───────────────────────────────────────────────────
  const key = `${mapelId}__${topik}`;
  const materi = MATERI_CONTENT[key] ||
    `Deskripsi Konsep **${topik}** At vero eos et accusamus et iusto odio dignissimos ducimus qui blanditiis praesentium voluptatum deleniti atque corrupti quos dolores et quas molestias excepturi sint occaecati cupiditate non provident, similique sunt in culpa qui officia deserunt mollitia animi, id est laborum et dolorum fuga.\n\n**Berikut adalah poin-poin yang perlu kamu perhatikan:**\n
1. Primus Inter Pares: Et harum quidem rerum facilis est et expedita distinctio. Nam libero tempore, cum soluta nobis est eligendi optio cumque nihil impedit quo minus id quod maxime placeat facere possimus.\n
2. Secundus Operandi: Omnis voluptas assumenda est, omnis dolor repellendus. Temporibus autem quibusdam et aut officiis debitis aut rerum necessitatibus saepe eveniet ut et voluptates repudiandae sint et molestiae non recusandae.\n
3. Tertius Progressio: Itaque earum rerum hic tenetur a sapiente delectus, ut aut reiciendis voluptatibus maiores alias consequatur aut perferendis doloribus asperiores repellat.`;

  // ── 3. Pertanyaan pancingan critical thinking ─────────────────────────
  const ctq = CRITICAL_THINKING_QUESTIONS[key] ||
    `Sebelum kita lanjutkan lebih dalam — menurutmu, di mana kamu pernah menjumpai konsep **${topik}** dalam kehidupan sehari-hari? Coba pikirkan satu contoh nyata!`;

  const fullText = `${sapaan}\n\n${materi}\n\n💭 **Pertanyaan untuk kamu:** ${ctq}`;

  return [
    {
      id: Date.now(),
      role: 'ai',
      text: fullText,
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      team: 'Tim 5',
    },
  ];
};

/* ═══════════════ [TIM 5] QUIZ ANALYSIS RESPONSE BUILDER ═══════════════
 * Membangun respons Kak Nusa yang dipersonalisasi berdasarkan context injection
 * hasil quiz. Dua jalur: motivasi (pass ≥70) atau refleksi mendalam (< 70).
 *
 * Fase 3: fungsi ini akan digantikan oleh stream dari Tim 5 Mentor AI
 *         yang menerima hiddenContextPayload sebagai system message.
 * ═══════════════════════════════════════════════════════════════════════ */
const buildQuizAnalysisResponse = ({ score, correct, total, topik, mapelLabel, passed, wrongItems }) => {
  const wrongCount = wrongItems?.length ?? 0;
  const ts = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

  // ── Jalur Motivasi: skor bagus (≥70) ──────────────────────────────
  if (passed) {
    const wrongSection = wrongCount > 0
      ? `\n\n🔍 **Sedikit catatan:** Ada **${wrongCount} soal** yang perlu ditinjau ulang:\n${wrongItems.slice(0, 3).map((w, i) => `${i + 1}. *${w.soal}*\n   → Jawaban tepat: **${w.jawaban}**`).join('\n')}\n\nIni bukan kelemahan — ini peta belajarmu! 🗺️`
      : '\n\nKamu menjawab **semua soal dengan benar**! Luar biasa! 🎯';

    return `🌟 **Evaluasi Kak Nusa — ${topik}**\n\nWow, **${correct} dari ${total} soal benar** — skor ${score}/100! Kamu sudah menguasai topik ini dengan sangat baik.${wrongSection}\n\n💭 **Pertanyaan refleksi untuk kamu:**\nSetelah berhasil di quiz ini, coba ceritakan: **apa konsep dari ${topik} yang menurutmu paling menarik atau paling berguna dalam kehidupan nyata?**\n\nJawaban kamu akan membantu Kak Nusa memahami seberapa dalam pemahamanmu. 😊`;
  }

  // ── Jalur Refleksi Mendalam: skor rendah (<70) ────────────────────
  const focusItems = wrongItems?.slice(0, 3) ?? [];
  const focusSection = focusItems.length > 0
    ? `\n\n📌 **${focusItems.length} area yang perlu kita dalami bersama:**\n${focusItems.map((w, i) => `${i + 1}. **${w.soal}**\n   Jawabanmu: ~~${w.userAns}~~\n   → Yang tepat: **${w.jawaban}**`).join('\n\n')}`
    : '';

  return `💪 **Evaluasi Kak Nusa — ${topik}**\n\nKamu sudah berani mencoba, dan itu langkah pertama yang penting! Skor kamu **${score}/100** (${correct}/${total} benar).${focusSection}\n\n🤔 **Yuk kita refleksikan bersama:**\nDari soal-soal yang belum tepat tadi, **mana yang paling membingungkanmu?** Coba jelaskan dengan kata-katamu sendiri apa yang kamu pahami tentang soal itu.\n\nTidak apa-apa kalau belum sempurna — justru dari sinilah belajar yang sesungguhnya dimulai! 🚀`;
};

const getConfContent = (topik, mapelLabel) => ({
  mindmap: {
    generated: true, ts: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    tree: {
      label: `🧠 ${topik}`,
      color: '#6B46C1',
      children: [
        {
          label: 'Konsep Utama',
          children: [
            { label: 'Definisi & Pengertian' },
            { label: 'Ciri-ciri Khusus' },
            { label: 'Contoh Nyata' },
          ]
        },
        {
          label: 'Sub-topik',
          children: [
            { label: 'Poin Utama 1' },
            { label: 'Poin Utama 2' },
            { label: 'Poin Utama 3' },
          ]
        },
        {
          label: 'Penerapan',
          children: [
            { label: 'Soal Latihan' },
            { label: 'Kehidupan Sehari-hari' },
          ]
        },
      ]
    }
  },
  flashcard: {
    generated: true, ts: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    cards: [
      { depan: `Apa definisi dari ${topik}?`, belakang: `${topik} adalah konsep penting dalam ${mapelLabel} yang mencakup teori dasar, contoh aplikasi, dan relevansinya dalam kehidupan.` },
      { depan: `Sebutkan ciri-ciri utama ${topik}!`, belakang: `Ciri utama: (1) Memiliki komponen spesifik, (2) Dapat diidentifikasi berdasarkan karakteristiknya, (3) Saling berkaitan dengan konsep lain.` },
      { depan: `Bagaimana ${topik} diterapkan dalam kehidupan?`, belakang: `Penerapan ${topik} dapat ditemui dalam konteks sehari-hari seperti alam, teknologi, dan fenomena sosial di sekitar kita.` },
    ],
  },
});

/* ═══════════════ MIND MAP SVG ════════════════════════════════════ */
const NODE_W = 130, NODE_H = 36, NODE_R = 10;
const LEVEL_GAP_X = 160, LEVEL_GAP_Y = 52;

function layoutTree(node, depth = 0, startY = 0) {
  const children = node.children || [];
  if (children.length === 0) {
    return { ...node, depth, y: startY, height: NODE_H + 14, subtreeH: NODE_H + 14, layoutChildren: [] };
  }
  let curY = startY;
  const laid = children.map(c => {
    const n = layoutTree(c, depth + 1, curY);
    curY += n.subtreeH;
    return n;
  });
  const totalH = laid.reduce((s, n) => s + n.subtreeH, 0);
  const selfY = startY + (totalH - NODE_H) / 2;
  return { ...node, depth, y: selfY, height: NODE_H + 14, subtreeH: totalH, layoutChildren: laid };
}

function collectNodes(node, nodes = [], edges = []) {
  nodes.push(node);
  (node.layoutChildren || []).forEach(child => {
    edges.push({ from: node, to: child });
    collectNodes(child, nodes, edges);
  });
  return { nodes, edges };
}

const MindMapView = ({ tree, color, bgLight, subMateri }) => {
  if (!tree) return <div style={{ padding: 24, color: '#718096' }}>Data mind map tidak tersedia.</div>;

  const laid = layoutTree(tree, 0, 0);
  const { nodes, edges } = collectNodes(laid);

  const padding = 24;
  const maxDepth = Math.max(...nodes.map(n => n.depth));
  const svgW = padding * 2 + (maxDepth + 1) * LEVEL_GAP_X + NODE_W;
  const minY = Math.min(...nodes.map(n => n.y));
  const maxY = Math.max(...nodes.map(n => n.y + NODE_H));
  const svgH = maxY - minY + padding * 2 + 20;

  const nodeX = (depth) => padding + depth * LEVEL_GAP_X;
  const nodeY = (n) => n.y - minY + padding;
  const nodeCX = (depth) => nodeX(depth) + NODE_W / 2;
  const nodeCY = (n) => nodeY(n) + NODE_H / 2;

  const depthColors = ['#6B46C1', '#0D5C63', '#2F855A', '#DD6B20', '#C53030'];
  const getColor = (depth) => depthColors[depth % depthColors.length];

  return (
    <div>
      <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 18, fontWeight: 600, color: '#1A2332', marginBottom: 16 }}>🧠 Peta Pikiran: {subMateri}</div>
      <div style={{ background: bgLight, borderRadius: 14, padding: 8, overflowX: 'auto' }}>
        <svg width={svgW} height={svgH} style={{ display: 'block', minWidth: svgW }}>
          {/* Edges */}
          {edges.map((e, i) => {
            const x1 = nodeX(e.from.depth) + NODE_W;
            const y1 = nodeCY(e.from);
            const x2 = nodeX(e.to.depth);
            const y2 = nodeCY(e.to);
            const mx = (x1 + x2) / 2;
            return (
              <path key={i}
                d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                fill="none"
                stroke={getColor(e.from.depth)}
                strokeWidth={e.from.depth === 0 ? 2.5 : 1.5}
                strokeOpacity={0.5}
              />
            );
          })}

          {/* Nodes */}
          {nodes.map((n, i) => {
            const x = nodeX(n.depth);
            const y = nodeY(n);
            const c = getColor(n.depth);
            const isRoot = n.depth === 0;
            return (
              <g key={i}>
                <rect
                  x={x} y={y}
                  width={NODE_W} height={NODE_H}
                  rx={NODE_R} ry={NODE_R}
                  fill={isRoot ? c : `${c}18`}
                  stroke={c}
                  strokeWidth={isRoot ? 0 : 1.5}
                />
                <text
                  x={x + NODE_W / 2}
                  y={y + NODE_H / 2 + 1}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={isRoot ? '#fff' : c}
                  fontSize={isRoot ? 12 : 11}
                  fontWeight={isRoot ? 700 : 600}
                  fontFamily="system-ui,sans-serif"
                  style={{ userSelect: 'none' }}
                >
                  {n.label && n.label.length > 18 ? n.label.slice(0, 17) + '…' : n.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div style={{ marginTop: 10, fontSize: 11, color: '#718096', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {[...new Set(nodes.map(n => n.depth))].map(d => (
          <span key={d} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: depthColors[d % depthColors.length], display: 'inline-block' }} />
            <span>{d === 0 ? 'Topik Utama' : d === 1 ? 'Cabang Utama' : 'Sub-cabang'}</span>
          </span>
        ))}
      </div>
    </div>
  );
};

/* ═══════════════ FLASHCARD 3D FLIP ══════════════════════════════ */
const FlashcardView = ({ cards, color, bgLight, subMateri, flashIdx, setFlashIdx, flashFlipped, setFlashFlipped }) => {
  const total = cards.length;
  const card = cards[flashIdx] || cards[0];

  const handleFlip = () => setFlashFlipped(f => !f);
  const handlePrev = () => { setFlashFlipped(false); setTimeout(() => setFlashIdx(i => Math.max(0, i - 1)), 50); };
  const handleNext = () => { setFlashFlipped(false); setTimeout(() => setFlashIdx(i => Math.min(total - 1, i + 1)), 50); };

  return (
    <div>
      <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 18, fontWeight: 600, color: '#1A2332', marginBottom: 6 }}>🃏 Flashcard: {subMateri}</div>
      <div style={{ fontSize: 12, color: '#718096', marginBottom: 20 }}>Klik kartu untuk melihat jawaban · Kartu {flashIdx + 1} dari {total}</div>

      {/* 3D Card */}
      <div
        onClick={handleFlip}
        style={{
          perspective: '900px',
          cursor: 'pointer',
          marginBottom: 20,
          userSelect: 'none',
        }}
      >
        <div style={{
          position: 'relative',
          width: '100%',
          height: 220,
          transformStyle: 'preserve-3d',
          transform: flashFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          transition: 'transform 0.55s cubic-bezier(.4,0,.2,1)',
        }}>
          {/* Front face */}
          <div style={{
            position: 'absolute', inset: 0,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            borderRadius: 18,
            background: `linear-gradient(135deg, ${color}18, ${color}08)`,
            border: `2px solid ${color}44`,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            padding: 32,
            textAlign: 'center',
            boxShadow: '0 8px 32px rgba(0,0,0,.1)',
          }}>
            <div style={{ fontSize: 28, marginBottom: 14 }}>❓</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#1A2332', lineHeight: 1.6 }}>{card.depan}</div>
            <div style={{ position: 'absolute', bottom: 14, fontSize: 11, color: color, fontWeight: 600, opacity: 0.7 }}>
              Klik untuk melihat jawaban →
            </div>
          </div>

          {/* Back face */}
          <div style={{
            position: 'absolute', inset: 0,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            borderRadius: 18,
            background: `linear-gradient(135deg, ${color}, ${color}cc)`,
            border: `2px solid ${color}`,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            padding: 32,
            textAlign: 'center',
            boxShadow: '0 8px 32px rgba(0,0,0,.15)',
          }}>
            <div style={{ fontSize: 28, marginBottom: 14 }}>💡</div>
            <div style={{ fontSize: 14, color: '#fff', lineHeight: 1.7, fontWeight: 500 }}>{card.belakang}</div>
            <div style={{ position: 'absolute', bottom: 14, fontSize: 11, color: 'rgba(255,255,255,.65)', fontWeight: 600 }}>
              ← Klik untuk balik lagi
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <button onClick={handlePrev} disabled={flashIdx === 0}
          style={{ padding: '8px 20px', borderRadius: 10, border: `1.5px solid ${color}44`, background: flashIdx === 0 ? '#f7fafc' : '#fff', color: flashIdx === 0 ? '#a0aec0' : color, fontWeight: 700, fontSize: 13, cursor: flashIdx === 0 ? 'not-allowed' : 'pointer', fontFamily: 'inherit', transition: 'all .15s' }}>
          ← Prev
        </button>

        {/* Dot indicators */}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {cards.map((_, ci) => (
            <button key={ci} onClick={() => { setFlashFlipped(false); setTimeout(() => setFlashIdx(ci), 50); }}
              style={{ width: ci === flashIdx ? 22 : 8, height: 8, borderRadius: 99, background: ci === flashIdx ? color : `${color}40`, border: 'none', cursor: 'pointer', transition: 'all .3s', padding: 0 }} />
          ))}
        </div>

        <button onClick={handleNext} disabled={flashIdx === total - 1}
          style={{ padding: '8px 20px', borderRadius: 10, border: `1.5px solid ${color}44`, background: flashIdx === total - 1 ? '#f7fafc' : '#fff', color: flashIdx === total - 1 ? '#a0aec0' : color, fontWeight: 700, fontSize: 13, cursor: flashIdx === total - 1 ? 'not-allowed' : 'pointer', fontFamily: 'inherit', transition: 'all .15s' }}>
          Next →
        </button>
      </div>

      <div style={{ marginTop: 16, background: '#EBF8FF', borderRadius: 10, padding: '10px 14px', fontSize: 11, color: '#2B6CB0', display: 'flex', gap: 8 }}>
        <span>💡</span><span>Gunakan kartu ini untuk latihan hafalan aktif. Coba jawab dulu sebelum membalik!</span>
      </div>
    </div>
  );
};

/* ═══════════════ CENTER MODAL (Format Konten & Quiz) ════════════ */
const CenterModal = ({ children, onClose }) => (
  <div style={{ position: 'fixed', inset: 0, background: 'rgba(26,35,50,.55)', backdropFilter: 'blur(4px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
    onClick={onClose}>
    <div className="bounce-in" onClick={e => e.stopPropagation()}
      style={{ background: C.white, borderRadius: 18, width: '100%', maxWidth: 680, maxHeight: '88vh', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,.28)', overflow: 'hidden' }}>
      {children}
    </div>
  </div>
);

/* ═══════════════ MAIN ChatSection ══════════════════════════════ */
const ChatSection = ({
  chatMateri, setChatMateri,
  msgsByKey, setMsgsByKey,
  input, setInput, typing, setTyping,
  confContent, setConfContent, confOverlay, setConfOverlay, confGenerating, setConfGenerating,
  flashIdx, setFlashIdx, flashFlipped, setFlashFlipped,
  quizActive, setQuizActive, quizAnswers, setQuizAnswers, quizSubmitted, setQuizSubmitted,
  progressData, setProgressData,
  messagesEnd, chatFileRef, chatAttachments, setChatAttachments,
  setActivePage,
  camGranted, setCamGranted,
  addRecentActivity,
}) => {
  const [subMateri, setSubMateri] = useState(null);
  const [openDrops, setOpenDrops] = useState({});
  const [confModal, setConfModal] = useState(null); // { type }
  const [pendingQuizResult, setPendingQuizResult] = useState(null);
  const [quizModal, setQuizModal] = useState(false);
  const [quizHistory, setQuizHistory] = useState({});  // key → [{score, ts}]
  const [currentQuizAns, setCurrentQuizAns] = useState({});
  const [currentQuizSub, setCurrentQuizSub] = useState(false);
  const sessionStart = useRef(null);

  // [TIM 5] State untuk typing indicator pasca-kuis & status analisis
  const [quizAnalysisTyping, setQuizAnalysisTyping] = useState(false);
  const analysisProcessedRef = useRef(false); // mencegah double-fire

  // [TIM 5] Subscribe ke store untuk needsQuizAnalysis
  const needsQuizAnalysis = useStudentStore(s => s.needsQuizAnalysis);
  const lastQuizResult = useStudentStore(s => s.lastQuizResult);
  const clearQuizAnalysis = useStudentStore(s => s.clearQuizAnalysis);

  /* ── [TIM 5] Context Injection Pasca-Kuis ──────────────────────────
   * Setiap kali needsQuizAnalysis berubah jadi true dan ada quiz result,
   * kita susun hidden-context message lalu kirim ke chat stream Kak Nusa.
   * Flow:
   *  1. Tampilkan typing indicator "Kak Nusa sedang menganalisis..."
   *  2. Susun hidden system message dengan data performa quiz
   *  3. Kirim ke dummy AI (Fase 2) / stream AI (Fase 3) via appendAIAnalysis
   *  4. Clear flag di store
   */
  useEffect(() => {
    if (!needsQuizAnalysis || !lastQuizResult || analysisProcessedRef.current) return;
    if (!camGranted) return; // jangan jalankan sebelum sesi aktif
    if (!activeKey) return;

    analysisProcessedRef.current = true;
    clearQuizAnalysis();
    setQuizAnalysisTyping(true);

    // Susun hidden context message (tidak tampil di UI siswa, hanya dikirim ke AI)
    const { score, correct, total, topik, mapelLabel, wrongItems } = lastQuizResult;
    const pass = score >= 70;

    // Context injection — format sesuai rancangan Tim 5
    const hiddenContextPayload = {
      type: 'QUIZ_RESULT_CONTEXT',
      topik,
      mapelLabel,
      score,
      correct,
      total,
      passed: pass,
      wrongItems,           // [{soal, jawaban, userAns}]
      timestamp: new Date().toISOString(),
    };

    // Delay realistis "Kak Nusa sedang menganalisis..." (1.5–2.5 detik)
    const analysisDelay = 1500 + Math.random() * 1000;

    setTimeout(() => {
      // Bangun respons AI berdasarkan konteks quiz — gaya motivasi atau refleksi
      const aiAnalysisText = buildQuizAnalysisResponse(hiddenContextPayload);

      const aiMsg = {
        id: Date.now() + 2,
        role: 'ai',
        text: aiAnalysisText,
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        team: 'Tim 5',
        isQuizAnalysis: true, // marker untuk styling khusus
      };

      setMsgsByKey(prev => ({
        ...prev,
        [activeKey]: [...(prev[activeKey] || []), aiMsg],
      }));

      setQuizAnalysisTyping(false);
      analysisProcessedRef.current = false; // reset untuk quiz berikutnya
      setTimeout(() => messagesEnd?.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    }, analysisDelay);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsQuizAnalysis]);

  /* ── TTS State (per-message, lokal) ──────────────────────────── */
  const [speakingMsgId, setSpeakingMsgId] = useState(null); // id pesan yang sedang disuarakan
  const [feedbacks, setFeedbacks] = useState({});           // { [msgId]: 'like' | 'dislike' }
  const synthRef = useRef(null);

  const speakMsg = useCallback((msgId, text) => {
    // Hentikan jika sedang bicara pesan yang sama (toggle)
    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    // Hentikan suara sebelumnya
    window.speechSynthesis.cancel();
    // Strip markdown symbols sebelum disuarakan
    const clean = text
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/#{1,3}\s/g, '')
      .replace(/[•→\-]\s/g, '')
      .replace(/\n+/g, '. ');
    const utt = new SpeechSynthesisUtterance(clean);
    utt.lang = 'id-ID';
    utt.rate = 0.95;
    utt.pitch = 1;
    // Pilih suara bahasa Indonesia jika tersedia
    const voices = window.speechSynthesis.getVoices();
    const idVoice = voices.find(v => v.lang.startsWith('id')) || voices.find(v => v.lang.startsWith('en'));
    if (idVoice) utt.voice = idVoice;
    utt.onend = () => setSpeakingMsgId(null);
    utt.onerror = () => setSpeakingMsgId(null);
    synthRef.current = utt;
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utt);
  }, [speakingMsgId]);

  const handleFeedback = useCallback((msgId, val) => {
    setFeedbacks(prev => {
      // Toggle off jika klik sama
      if (prev[msgId] === val) {
        const next = { ...prev };
        delete next[msgId];
        return next;
      }
      return { ...prev, [msgId]: val };
    });
  }, []);

  // Stop TTS saat unmount / ganti topik
  useEffect(() => {
    return () => { window.speechSynthesis.cancel(); };
  }, []);
  useEffect(() => {
    window.speechSynthesis.cancel();
    setSpeakingMsgId(null);
  }, [subMateri]);

  /* ── STT State (inline di input bar) ─────────────────────────── */
  const [sttListening, setSttListening] = useState(false);
  const [sttSupported] = useState(() => !!(window.SpeechRecognition || window.webkitSpeechRecognition));
  const recognitionRef = useRef(null);

  const toggleSTT = useCallback(() => {
    if (!sttSupported) return;
    if (sttListening) {
      recognitionRef.current?.stop();
      setSttListening(false);
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = 'id-ID';
    rec.continuous = false;
    rec.interimResults = true;
    rec.onstart = () => setSttListening(true);
    rec.onresult = (e) => {
      const transcript = Array.from(e.results)
        .map(r => r[0].transcript)
        .join('');
      setInput(transcript);
    };
    rec.onend = () => setSttListening(false);
    rec.onerror = () => setSttListening(false);
    recognitionRef.current = rec;
    rec.start();
  }, [sttListening, sttSupported, setInput]);

  // Stop STT saat unmount
  useEffect(() => {
    return () => { recognitionRef.current?.stop(); };
  }, []);

  /* ── Anti-Cheating Monitor ────────────────────────────────────── */
  // Flag untuk membedakan exit resmi (klik tombol Back) vs exit paksa
  const isExitingSession = useRef(false);
  // Flag untuk membedakan saat file dialog OS terbuka (beberapa browser trigger fullscreenchange)
  const isOpeningFileDialog = useRef(false);
  const [violationModal, setViolationModal] = useState(null); // { detail, count }
  const violationCount = useRef(0);

  // WebSocket untuk kirim event ke dashboard guru
  const { liveStudents: _ls, ...wsHook } = useWebSocket({ kelasId: 'kelas1', guruId: 'g1', enabled: false });
  // Kirim violation event langsung ke pushEvent via custom approach — kita gunakan window event
  const sendViolationToTeacher = useCallback((detail) => {
    // Dispatch custom event yang bisa di-listen oleh MonitoringSection
    window.dispatchEvent(new CustomEvent('sr_student_violation', {
      detail: {
        type: 'student_violation',
        siswa: { id: 'siswa1', nama: 'Budi Santoso', avatar: 'BS' },
        payload: { detail, timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) },
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      }
    }));
  }, []);

  const handleViolation = useCallback((detail) => {
    // Gerbang utama: abaikan jika sedang proses exit resmi
    if (isExitingSession.current) return;
    // Abaikan jika sedang membuka file dialog OS (beberapa browser picu fullscreenchange)
    if (isOpeningFileDialog.current) return;
    violationCount.current += 1;
    setViolationModal({ detail, count: violationCount.current });
    sendViolationToTeacher(detail);
  }, [sendViolationToTeacher]);

  // Kembali ke fullscreen setelah file dialog / violation modal ditutup
  const reEnterFullscreen = useCallback(() => {
    if (!document.fullscreenElement && !isExitingSession.current) {
      document.documentElement.requestFullscreen().catch(() => { });
    }
  }, []);

  // Fungsi safe exit — dipanggil tombol Kembali
  const handleSafeBack = useCallback(() => {
    isExitingSession.current = true;
    // Kirim status inactive ke teacher
    window.dispatchEvent(new CustomEvent('sr_student_violation', {
      detail: {
        type: 'student_inactive',
        siswa: { id: 'siswa1', nama: 'Budi Santoso', avatar: 'BS' },
        payload: { topik: 'exit' },
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      }
    }));
    // Keluar fullscreen
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => { });
    }
    // Navigasi
    setActivePage('dashboard');
    setChatMateri(null);
    setSubMateri(null);
  }, [setActivePage, setChatMateri]);

  // Setup & cleanup anti-cheating listeners saat camGranted aktif
  useEffect(() => {
    if (!camGranted) return;
    isExitingSession.current = false; // reset saat sesi baru dimulai

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        handleViolation('Keluar Fullscreen');
      }
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        handleViolation('Pindah Tab / Minimize');
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      // Saat unmount, pastikan keluar dari fullscreen
      if (document.fullscreenElement && isExitingSession.current) {
        document.exitFullscreen().catch(() => { });
      }
    };
  }, [camGranted, handleViolation]);

  /* Sync subMateri dari chatMateri prop */
  useEffect(() => {
    if (chatMateri?.subMateri) setSubMateri(chatMateri.subMateri);
    else setSubMateri(null);
  }, [chatMateri?.mapelId, chatMateri?.subMateri]);

  useEffect(() => {
    if (chatMateri && addRecentActivity) {
      addRecentActivity({
        type: 'chat',
        mapelIcon: chatMateri.mapelIcon,
        mapelColor: chatMateri.mapelColor,
        label: `Memulai pelajaran ${chatMateri.subMateri || chatMateri.mapelLabel}`,
        ts: Date.now(),
      });
    }
  }, []); // hanya saat mount

  const toggleDrop = (t) => setOpenDrops(p => ({ ...p, [t]: !p[t] }));

  if (!chatMateri) return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontSize: 40 }}>💬</div>
      <div style={{ fontWeight: 700, fontSize: 16, color: C.dark }}>Pilih materi dulu</div>
      <div style={{ fontSize: 13, color: C.slate, marginBottom: 8 }}>Klik "Mulai Belajar" atau "Lanjutkan" dari Dashboard</div>
      <Btn variant="primary" onClick={() => setActivePage('dashboard')}>← Ke Dashboard</Btn>
    </div>
  );

  /* ── Derived values (post-camera) ── */
  const mapelKey = `mapel__${chatMateri.mapelId}`;

  /* ── Riwayat topik per mapel ── */
  const getSessions = () =>
    Object.keys(msgsByKey)
      .filter(k => k.startsWith(chatMateri.mapelId + '__'))
      .map(k => {
        const sub = k.split('__').slice(1).join('__');
        const done_ = progressData.sudahSelesai.find(m => m.mapelId === chatMateri.mapelId && m.subMateri === sub);
        const ong_ = progressData.belumSelesai.find(m => m.mapelId === chatMateri.mapelId && m.subMateri === sub);
        return { k, sub, score: done_?.quizScore ?? null, done: !!done_, ongoing: !!ong_ };
      });

  const sessions = getSessions();

  /* ── Pilih topik dari chat ── */
  // handlePickTopik — dipertahankan untuk kompatibilitas internal (deep link dari riwayat sesi kiri)
  // Siswa tidak lagi memilih topik dari dalam chat (UI tombol topik sudah dihapus),
  // tapi fungsi ini masih dipakai saat klik riwayat topik di panel kiri.
  const handlePickTopik = (topik) => {
    const k = makeKey(chatMateri.mapelId, topik);
    setSubMateri(topik);
    setChatMateri(p => ({ ...p, subMateri: topik }));

    // Inisialisasi pesan pembuka jika belum ada untuk topik ini
    if (!msgsByKey[k]) {
      const sess = Object.keys(msgsByKey)
        .filter(key => key.startsWith(chatMateri.mapelId + '__'))
        .map(key => ({ k: key, sub: key.split('__').slice(1).join('__') }));
      setMsgsByKey(p => ({
        ...p,
        [k]: getOpeningMessage(chatMateri.mapelId, chatMateri.mapelLabel, topik, sess, 'history')
      }));
    }

    setQuizActive(false); setQuizAnswers({}); setQuizSubmitted(false); setConfOverlay(null);
    if (!sessionStart.current) sessionStart.current = Date.now();
  };

  /* ── State setelah kamera diizinkan ── */
  useEffect(() => {
    if (!camGranted || !chatMateri) return;

    // Siswa selalu masuk dengan topik yang sudah dipilih dari luar (rekomendasi / progress / search)
    if (chatMateri.subMateri) {
      const topikKey = makeKey(chatMateri.mapelId, chatMateri.subMateri);

      // Inisialisasi 1 pesan pembuka AI jika topik ini belum pernah dibuka
      if (!msgsByKey[topikKey]) {
        const sess = Object.keys(msgsByKey)
          .filter(k => k.startsWith(chatMateri.mapelId + '__'))
          .map(k => ({ k, sub: k.split('__').slice(1).join('__') }));

        setMsgsByKey(p => ({
          ...p,
          [topikKey]: getOpeningMessage(
            chatMateri.mapelId, chatMateri.mapelLabel,
            chatMateri.subMateri,
            sess,
            chatMateri.source || null
          )
        }));
      }
      setSubMateri(chatMateri.subMateri);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camGranted, chatMateri?.mapelId, chatMateri?.subMateri]);

  /* ── Active chat key & messages ── */
  const activeKey = subMateri ? makeKey(chatMateri.mapelId, subMateri) : mapelKey;
  // Ambil messages dari state — fallback ke loading placeholder jika belum ada (useEffect akan segera mengisinya)
  const rawMsgs = msgsByKey[activeKey];
  // Fallback: useEffect akan segera mengisi state, ini hanya placeholder sementara
  const msgs = rawMsgs && rawMsgs.length > 0
    ? rawMsgs
    : subMateri
      ? getOpeningMessage(chatMateri.mapelId, chatMateri.mapelLabel, subMateri, sessions, null)
      : [];
  const kConf = confContent[activeKey] || {};
  const hasConf = CONF_TYPES.some(ct => kConf[ct.type]?.generated);
  const quizSoal = getQuiz(activeKey);
  const quizResultRecord = progressData.sudahSelesai.find(m => m.mapelId === chatMateri.mapelId && m.subMateri === subMateri);
  const quizBestScore = quizHistory[activeKey]?.reduce((best, r) => Math.max(best, r.score), 0) ?? null;

  /* ── Send message ── */
  const sendMsg = () => {
    if (!input.trim() && !chatAttachments.length) return;
    const userMsg = { id: Date.now(), role: 'user', text: input, time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) };
    setMsgsByKey(p => ({ ...p, [activeKey]: [...(p[activeKey] || []), userMsg] }));
    setInput(''); setTyping(true);
    setTimeout(() => {
      const topikCtx = subMateri || chatMateri.mapelLabel;
      const aiReply = {
        id: Date.now() + 1,
        role: 'ai',
        text: `Pertanyaan bagus tentang **${topikCtx}**! 😊\n\nMari kita telaah lebih dalam. Konsep kunci yang perlu dipahami:\n\n1. Pahami definisi dasarnya terlebih dahulu\n2. Lihat contoh nyata di sekitar kita\n3. Coba kerjakan soal latihan untuk memastikan pemahamanmu\n\nApa yang masih membingungkan?`,
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        team: 'Tim 5'
      };
      setMsgsByKey(p => ({ ...p, [activeKey]: [...(p[activeKey] || []), aiReply] }));
      setTyping(false);
      setTimeout(() => messagesEnd?.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    }, 1100);
  };

  /* ── Generate Format Konten ── */
  const generateConf = (type) => {
    setConfGenerating(true);
    setTimeout(() => {
      const content = getConfContent(subMateri || chatMateri.mapelLabel, chatMateri.mapelLabel);
      setConfContent(p => ({ ...p, [activeKey]: { ...(p[activeKey] || {}), [type]: content[type] } }));
      setConfGenerating(false);
    }, 1500);
  };

  /* ── Submit Quiz ── */
  const submitCurrentQuiz = () => {
    const correct = quizSoal.filter((s, i) => currentQuizAns[i] === s.jawaban).length;
    const score = Math.round((correct / quizSoal.length) * 100);

    // Save to quiz history
    setQuizHistory(p => ({
      ...p,
      [activeKey]: [...(p[activeKey] || []), { score, ts: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }), correct, total: quizSoal.length }],
    }));

    // Update progress
    if (subMateri) {
      const newRecord = { id: `q_${Date.now()}`, ...chatMateri, subMateri, progress: 100, lastChat: 'Baru saja', confDone: [], quizDone: true, quizScore: score };
      setProgressData(p => ({
        sudahSelesai: [...p.sudahSelesai.filter(m => !(m.mapelId === chatMateri.mapelId && m.subMateri === subMateri)), newRecord],
        belumSelesai: p.belumSelesai.filter(m => !(m.mapelId === chatMateri.mapelId && m.subMateri === subMateri)),
      }));
    }

    setCurrentQuizSub(true);

    const durasMin = sessionStart.current ? Math.max(1, Math.round((Date.now() - sessionStart.current) / 60000)) : 15;
    addRecentActivity?.({
      type: 'quiz',
      mapelIcon: chatMateri.mapelIcon,
      mapelColor: chatMateri.mapelColor,
      label: `Menyelesaikan quiz ${subMateri || chatMateri.mapelLabel}`,
      ts: Date.now(),
    });

    // [TIM 5 — Context Injection] Kumpulkan detail soal yang salah untuk context injection
    const wrongItems = quizSoal
      .map((s, i) => ({ soal: s.soal, jawaban: s.pilihan[s.jawaban], userAns: s.pilihan[currentQuizAns[i]] ?? '(tidak dijawab)' }))
      .filter((_, i) => currentQuizAns[i] !== quizSoal[i].jawaban);

    // Simpan hasil ke local state, jangan trigger analisis dulu
    setPendingQuizResult({
      score,
      correct,
      total: quizSoal.length,
      topik: subMateri || chatMateri.mapelLabel,
      mapelLabel: chatMateri.mapelLabel,
      wrongItems,
    });
  };

  /* ─────────────────────────────────────────────────────────────────
     RENDER
  ───────────────────────────────────────────────────────────────── */
  return (
    <div style={{ display: 'flex', height: '100%', width: '100%', overflow: 'hidden', position: 'relative' }}>

      {/* ══ PANEL KIRI ══════════════════════════════════════════ */}
      <div style={{ width: 200, minWidth: 200, background: C.white, borderRight: `1px solid rgba(13,92,99,.08)`, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        <div style={{ padding: '14px 14px 12px' }}>
          <button onClick={handleSafeBack}
            style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', color: C.teal, fontWeight: 700, fontSize: 12, cursor: 'pointer', marginBottom: 14, padding: 0 }}>
            ← Kembali
          </button>

          {/* Kamera aktif */}
          <div style={{ background: `${C.red}0F`, border: `1px solid ${C.red}33`, borderRadius: 9, padding: '7px 10px', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: C.red, display: 'inline-block', animation: 'pulse 1.2s infinite', flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: C.red }}>Kamera Aktif</div>
              <div style={{ fontSize: 9, color: C.slate }}>Deteksi emosi ON</div>
            </div>
          </div>

          {/* Mapel info */}
          <div style={{ width: 38, height: 38, borderRadius: 10, background: `${chatMateri.mapelColor}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, marginBottom: 6 }}>
            {chatMateri.mapelIcon}
          </div>
          <div style={{ fontSize: 10, color: chatMateri.mapelColor, fontWeight: 700, marginBottom: 2 }}>{chatMateri.mapelLabel}</div>
          {subMateri ? (
            <>
              <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 12, fontWeight: 600, color: C.dark, lineHeight: 1.4, marginBottom: 8 }}>{subMateri}</div>
            </>
          ) : (
            <div style={{ fontSize: 11, color: C.slate, marginBottom: 8, fontStyle: 'italic' }}>Belum pilih topik</div>
          )}

          <Divider />

          {/* Riwayat topik mapel */}
          {sessions.length > 0 && (
            <>
              <Divider style={{ margin: '12px 0 8px' }} />
              <div style={{ fontSize: 9, fontWeight: 700, color: C.slate, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                📚 Riwayat {chatMateri.mapelLabel}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {sessions.map(sess => {
                  const isActive = sess.sub === subMateri;
                  const qh = quizHistory[sess.k];
                  const bestQ = qh ? Math.max(...qh.map(r => r.score)) : null;
                  return (
                    <button key={sess.k} onClick={() => {
                      setSubMateri(sess.sub);
                      setChatMateri(cm => ({ ...cm, subMateri: sess.sub }));
                      setQuizActive(false); setQuizAnswers({}); setQuizSubmitted(false); setConfOverlay(null);
                    }} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '7px 9px', borderRadius: 8, border: `1px solid ${isActive ? chatMateri.mapelColor : C.tealXL}`, background: isActive ? `${chatMateri.mapelColor}12` : C.white, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', transition: 'all .15s' }}
                      onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = C.cream; e.currentTarget.style.borderColor = C.tealL; } }}
                      onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = C.white; e.currentTarget.style.borderColor = C.tealXL; } }}>
                      <span style={{ fontSize: 12 }}>{chatMateri.mapelIcon}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 10, fontWeight: 600, color: C.dark, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sess.sub}</div>
                        <div style={{ fontSize: 8, color: C.slate }}>
                          {bestQ != null ? `Quiz: ${bestQ}/100` : sess.done ? '✅ Selesai' : '🔄 Belajar'}
                        </div>
                      </div>
                      {isActive && <span style={{ fontSize: 8, color: chatMateri.mapelColor }}>●</span>}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ══ PANEL TENGAH — Chat ══════════════════════════════════ */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0, background: C.white }}>
        {/* Header */}
        <div style={{ padding: '10px 14px', background: C.white, borderBottom: `1px solid rgba(13,92,99,.08)`, display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: `linear-gradient(135deg,${C.teal},${C.tealL})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0 }}>🤖</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: C.dark }}>Mentor AI — Kak Nusa</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: C.green, display: 'inline-block' }} />
              <span style={{ fontSize: 10, color: C.green }}>Online</span>
              <span style={{ fontSize: 10, color: C.slate, marginLeft: 6 }}>· {subMateri || chatMateri.mapelLabel}</span>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0', display: 'flex', background: C.cream, flexDirection: 'column', gap: 0 }}>
          {msgs.map(msg => (
            <div key={msg.id}>
              {/* ── USER BUBBLE (right-aligned) ── */}
              {msg.role === 'user' && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', background: C.cream, padding: '10px 16px 2px' }}>
                  <div style={{ maxWidth: '70%' }}>
                    <div style={{
                      padding: '10px 14px',
                      borderRadius: '16px 4px 16px 16px',
                      background: `linear-gradient(135deg,${C.teal},${C.tealL})`,
                      color: '#fff',
                      fontSize: 13,
                      boxShadow: '0 2px 12px rgba(13,92,99,.25)',
                      lineHeight: 1.6,
                    }}>
                      {renderText(msg.text)}
                    </div>
                    <div style={{ fontSize: 9, color: C.slate, marginTop: 3, textAlign: 'right', paddingRight: 4 }}>{msg.time}</div>
                  </div>
                </div>
              )}

              {/* ── AI ASSISTANT FULL-WIDTH LAYOUT ── */}
              {msg.role === 'ai' && (
                <div style={{
                  display: 'flex',
                  gap: 0,
                  padding: '14px 16px 10px',
                  borderBottom: '1px solid rgba(13,92,99,.04)',
                  background: msg.isQuizAnalysis
                    ? `linear-gradient(135deg, ${C.teal}0A, transparent 60%)`
                    : C.cream,
                  borderLeft: msg.isQuizAnalysis ? `3px solid ${C.teal}55` : 'none',
                  animation: msg.isQuizAnalysis ? 'fadeIn .4s ease' : 'none',
                }}>
                  {/* Avatar */}
                  <div style={{ flexShrink: 0, marginRight: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: '50%',
                      background: `linear-gradient(135deg,${C.teal},${C.tealL})`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 16, boxShadow: '0 2px 8px rgba(13,92,99,.2)',
                      border: `2px solid ${C.white}`,
                    }}>🤖</div>
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {/* Name + time */}
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: C.teal }}>Mentor AI</span>
                      {/* Badge khusus untuk pesan evaluasi kuis */}
                      {msg.isQuizAnalysis && (
                        <span style={{
                          fontSize: 9, padding: '2px 7px', borderRadius: 99,
                          background: `linear-gradient(135deg,${C.teal}22,${C.teal}11)`,
                          border: `1px solid ${C.teal}44`,
                          color: C.teal, fontWeight: 700, letterSpacing: .3,
                        }}>
                          📊 Evaluasi Kuis
                        </span>
                      )}
                      {/* <span style={{ fontSize: 9, color: C.slate, marginTop: 3, textAlign: 'left', paddingLeft: 4 }}>{msg.time}</span> */}
                    </div>
                    {/* Message content — full markdown */}
                    <div style={{
                      color: C.dark, lineHeight: 1.7,
                      // Highlight subtle saat sedang disuarakan
                      ...(speakingMsgId === msg.id ? {
                        background: `${C.purple}08`,
                        borderRadius: 8,
                        padding: '4px 8px',
                        margin: '-4px -8px',
                      } : {}),
                    }}>
                      {renderMarkdown(msg.text)}
                    </div>

                    {/* ── Action bar: TTS + Feedback ── */}
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 4,
                      marginTop: 8, paddingBottom: 6,
                    }}>
                      {/* Timestamp di ujung kanan */}
                      <span style={{ display: 'flex', fontSize: 9, color: C.slate, opacity: .7 }}>
                        {msg.time}
                      </span>

                      {/* TTS Button */}
                      <button
                        onClick={() => speakMsg(msg.id, msg.text)}
                        title={speakingMsgId === msg.id ? 'Stop suara' : 'Putar suara'}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 4,
                          padding: '3px 8px', borderRadius: 99,
                          border: `1px solid ${speakingMsgId === msg.id ? C.purple : 'transparent'}`,
                          background: speakingMsgId === msg.id ? `${C.purple}12` : 'transparent',
                          color: speakingMsgId === msg.id ? C.purple : C.slate,
                          cursor: 'pointer', fontSize: 11, fontFamily: 'inherit',
                          transition: 'all .15s',
                          animation: speakingMsgId === msg.id ? 'pulse 1.4s infinite' : 'none',
                        }}
                        onMouseEnter={e => {
                          if (speakingMsgId !== msg.id) {
                            e.currentTarget.style.borderColor = C.purple;
                            e.currentTarget.style.color = C.purple;
                            e.currentTarget.style.background = `${C.purple}08`;
                          }
                        }}
                        onMouseLeave={e => {
                          if (speakingMsgId !== msg.id) {
                            e.currentTarget.style.borderColor = 'transparent';
                            e.currentTarget.style.color = C.slate;
                            e.currentTarget.style.background = 'transparent';
                          }
                        }}
                      >
                        <span style={{ fontSize: 12 }}>
                          {speakingMsgId === msg.id ? '⏹' : '🔊'}
                        </span>
                        <span style={{ fontSize: 10, fontWeight: 600 }}>
                          {speakingMsgId === msg.id ? 'Stop' : 'Putar'}
                        </span>
                      </button>

                      {/* Divider dot */}
                      <span style={{ width: 3, height: 3, borderRadius: '50%', background: 'rgba(0,0,0,.12)', flexShrink: 0 }} />

                      {/* Like button */}
                      <button
                        onClick={() => handleFeedback(msg.id, 'like')}
                        title="Jawaban membantu"
                        style={{
                          display: 'flex', alignItems: 'center', gap: 3,
                          padding: '3px 7px', borderRadius: 99,
                          border: `1px solid ${feedbacks[msg.id] === 'like' ? C.cream : 'transparent'}`,
                          background: feedbacks[msg.id] === 'like' ? `${C.cream}12` : 'transparent',
                          cursor: 'pointer', fontSize: 11, fontFamily: 'inherit',
                          transition: 'all .15s',
                          transform: feedbacks[msg.id] === 'like' ? 'scale(1.5)' : 'scale(1)',
                        }}
                        onMouseEnter={e => {
                          if (feedbacks[msg.id] !== 'like') {
                            e.currentTarget.style.borderColor = C.cream;
                            e.currentTarget.style.color = C.cream;
                          }
                        }}
                        onMouseLeave={e => {
                          if (feedbacks[msg.id] !== 'like') {
                            e.currentTarget.style.borderColor = 'transparent';
                          }
                        }}
                      >
                        <span style={{ fontSize: 12 }}>👍</span>
                      </button>

                      {/* Dislike button */}
                      <button
                        onClick={() => handleFeedback(msg.id, 'dislike')}
                        title="Jawaban kurang tepat"
                        style={{
                          display: 'flex', alignItems: 'center', gap: 3,
                          padding: '3px 7px', borderRadius: 99,
                          border: `1px solid ${feedbacks[msg.id] === 'dislike' ? C.cream : 'transparent'}`,
                          background: feedbacks[msg.id] === 'dislike' ? `${C.cream}12` : 'transparent',
                          cursor: 'pointer', fontSize: 11, fontFamily: 'inherit',
                          transition: 'all .15s',
                          transform: feedbacks[msg.id] === 'dislike' ? 'scale(1.5)' : 'scale(1)',
                        }}
                        onMouseEnter={e => {
                          if (feedbacks[msg.id] !== 'dislike') {
                            e.currentTarget.style.borderColor = C.cream;
                            e.currentTarget.style.color = C.cream;
                          }
                        }}
                        onMouseLeave={e => {
                          if (feedbacks[msg.id] !== 'dislike') {
                            e.currentTarget.style.borderColor = 'transparent';
                          }
                        }}
                      >
                        <span style={{ fontSize: 12 }}>👎</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* topikList dihapus: siswa sudah memilih topik sebelum masuk chat */}
            </div>
          ))}
          {typing && (
            <div style={{ display: 'flex', gap: 0, padding: '14px 16px 10px', borderBottom: '1px solid rgba(13,92,99,.04)' }}>
              <div style={{ flexShrink: 0, marginRight: 12 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: `linear-gradient(135deg,${C.teal},${C.tealL})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, boxShadow: '0 2px 8px rgba(13,92,99,.2)', border: `2px solid ${C.white}` }}>🤖</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.teal, marginBottom: 6 }}>Mentor AI <span style={{ fontSize: 9, color: C.slate, fontWeight: 400, marginLeft: 4 }}>sedang mengetik...</span></div>
                <div style={{ display: 'flex', gap: 5, alignItems: 'center', padding: '4px 0' }}>
                  {[0, 1, 2].map(i => <div key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: C.teal, opacity: 0.7, animation: `waveTyping 1s ${i * .2}s infinite` }} />)}
                </div>
              </div>
            </div>
          )}
          {/* [TIM 5] Typing indicator khusus pasca-kuis — Kak Nusa menganalisis */}
          {quizAnalysisTyping && (
            <div style={{
              display: 'flex', gap: 0, padding: '14px 16px 10px',
              borderBottom: '1px solid rgba(13,92,99,.04)',
              background: `linear-gradient(135deg, ${C.teal}08, transparent)`,
              animation: 'fadeIn .3s ease',
            }}>
              <div style={{ flexShrink: 0, marginRight: 12 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%',
                  background: `linear-gradient(135deg,${C.teal},${C.tealL})`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 16, boxShadow: '0 2px 8px rgba(13,92,99,.3)',
                  border: `2px solid ${C.white}`,
                  animation: 'pulse 1.4s infinite',
                }}>🤖</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.teal, marginBottom: 4 }}>
                  Kak Nusa
                  <span style={{ fontSize: 10, color: C.teal, fontWeight: 500, marginLeft: 8, opacity: .8 }}>
                    sedang menganalisis jawabanmu...
                  </span>
                </div>
                {/* Animated analysis dots */}
                <div style={{ display: 'flex', gap: 5, alignItems: 'center', padding: '4px 0' }}>
                  {[0, 1, 2].map(i => (
                    <div key={i} style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: `linear-gradient(135deg,${C.teal},${C.tealL})`,
                      animation: `waveTyping 1s ${i * .22}s infinite`,
                    }} />
                  ))}
                  <span style={{ fontSize: 10, color: C.teal, opacity: .7, marginLeft: 4 }}>
                    📊 Memproses hasil quiz...
                  </span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEnd} />
        </div>

        {/* Input */}
        <div style={{ padding: '8px 12px', background: C.white, borderTop: `1px solid rgba(13,92,99,.08)`, flexShrink: 0 }}>
          {chatAttachments.length > 0 && (
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 6 }}>
              {chatAttachments.map((f, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '2px 7px', background: C.cream, borderRadius: 6, fontSize: 10 }}>
                  <span>📎</span><span style={{ maxWidth: 70, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                  <button onClick={() => setChatAttachments(p => p.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.slate, fontSize: 11 }}>✕</button>
                </div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end' }}>
            <input type="file" ref={chatFileRef} style={{ display: 'none' }} multiple onChange={e => {
              const parsed = Array.from(e.target.files).map(f => ({ name: f.name, size: `${Math.round(f.size / 1024)} KB`, ext: f.name.split('.').pop() }));
              setChatAttachments(p => [...p, ...parsed].slice(0, 3));
              // File dipilih → dialog pasti sudah tutup → kembali ke fullscreen
              reEnterFullscreen();
            }} />
            {/* Upload file */}
            <button
              onClick={() => {
                // Set flag agar fullscreenchange dari file dialog tidak dianggap pelanggaran
                isOpeningFileDialog.current = true;
                chatFileRef.current?.click();
                // Deteksi dialog tutup via window focus (cover kasus cancel maupun pilih file)
                const onWindowFocus = () => {
                  window.removeEventListener('focus', onWindowFocus);
                  // Beri jeda kecil agar browser selesai proses penutupan dialog
                  setTimeout(() => {
                    isOpeningFileDialog.current = false;
                    reEnterFullscreen();
                  }, 300);
                };
                window.addEventListener('focus', onWindowFocus, { once: true });
                // Safety fallback: jika focus tidak terpicu (edge case), reset setelah 10 detik
                setTimeout(() => {
                  window.removeEventListener('focus', onWindowFocus);
                  isOpeningFileDialog.current = false;
                  reEnterFullscreen();
                }, 10000);
              }}
              title="Lampirkan file"
              style={{ width: 34, height: 34, borderRadius: 8, background: C.cream, border: `1px solid ${C.tealXL}`, cursor: 'pointer', fontSize: 14, flexShrink: 0 }}>
              📎
            </button>
            {/* STT — mic permanen, aktif saat klik */}
            <button
              onClick={toggleSTT}
              title={!sttSupported ? 'Browser tidak mendukung STT' : sttListening ? 'Klik untuk berhenti merekam' : 'Klik untuk bicara'}
              disabled={!sttSupported}
              style={{
                width: 34, height: 34, borderRadius: 8, flexShrink: 0,
                border: `1px solid ${sttListening ? C.red : C.tealXL}`,
                background: sttListening ? C.red : C.cream,
                cursor: sttSupported ? 'pointer' : 'not-allowed',
                fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all .2s',
                animation: sttListening ? 'pulse 1s infinite' : 'none',
                opacity: sttSupported ? 1 : .4,
              }}>
              🎙
            </button>
            {/* Textarea */}
            <div style={{ flex: 1, position: 'relative' }}>
              <textarea value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); } }}
                placeholder={
                  sttListening
                    ? '🎙 Mendengarkan...'
                    : subMateri
                      ? `Tanya tentang ${subMateri}...`
                      : `Tanya tentang ${chatMateri.mapelLabel}...`
                }
                style={{
                  width: '100%', padding: '8px 10px',
                  border: `1.5px solid ${sttListening ? C.red : C.tealXL}`,
                  borderRadius: 9, fontSize: 13, resize: 'none', outline: 'none',
                  minHeight: 38, maxHeight: 84, lineHeight: 1.5,
                  transition: 'border-color .2s',
                  boxSizing: 'border-box',
                  fontStyle: sttListening ? 'italic' : 'normal',
                }}
                rows={1} />
              {/* Indikator STT aktif di dalam textarea */}
              {sttListening && (
                <div style={{
                  position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                  display: 'flex', gap: 2, alignItems: 'center',
                }}>
                  {[0, 1, 2].map(i => (
                    <div key={i} style={{
                      width: 3, borderRadius: 99, background: C.red,
                      animation: `waveTyping .8s ${i * .15}s infinite`,
                      height: 12,
                    }} />
                  ))}
                </div>
              )}
            </div>
            <Btn variant="primary" onClick={sendMsg} disabled={!input.trim() && !chatAttachments.length}
              style={{ height: 38, paddingLeft: 12, paddingRight: 12, flexShrink: 0, fontSize: 12 }}>Kirim →</Btn>
          </div>
        </div>
      </div>

      {/* ══ PANEL KANAN ══════════════════════════════════════════ */}
      <div style={{ width: 238, minWidth: 238, background: C.white, borderLeft: `1px solid rgba(13,92,99,.08)`, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>

        {/* Format Konten */}
        <div style={{ padding: '12px 12px 8px', borderBottom: `1px solid rgba(13,92,99,.06)`, flexShrink: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 12, color: C.dark, marginBottom: 3 }}>📦 Format Konten</div>
          <div style={{ fontSize: 10, color: C.slate, marginBottom: 8 }}>
            {subMateri ? 'Pilih format konten belajar' : 'Pilih topik dulu'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {CONF_TYPES.map(ct => {
              const done_ = kConf[ct.type]?.generated;
              return (
                <button key={ct.type}
                  onClick={() => { if (!subMateri) return; if (!done_) generateConf(ct.type); setConfModal({ type: ct.type }); }}
                  disabled={!subMateri}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 9, border: `1.5px solid ${done_ ? ct.color : C.tealXL}`, cursor: subMateri ? 'pointer' : 'not-allowed', fontFamily: 'inherit', background: done_ ? ct.bgLight : C.white, color: done_ ? ct.color : C.slate, fontSize: 12, fontWeight: 700, textAlign: 'left', transition: 'all .2s', opacity: subMateri ? 1 : .5 }}>
                  <span style={{ fontSize: 15 }}>{ct.icon}</span>
                  <span style={{ flex: 1 }}>{ct.label}</span>
                  {done_
                    ? <span style={{ fontSize: 9, opacity: .8 }}>Lihat</span>
                    : <span style={{ fontSize: 9, color: C.tealL }}>Buat</span>
                  }
                </button>
              );
            })}
          </div>
        </div>

        {/* Quiz */}
        <div style={{ padding: '10px 12px', flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 12, color: C.dark, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            📝 Latihan Soal
            {quizBestScore != null && (
              <span style={{ fontSize: 9, padding: '1px 6px', borderRadius: 99, background: C.greenL, color: C.green, fontWeight: 700 }}>Best: {quizBestScore}</span>
            )}
          </div>

          {!subMateri ? (
            <div style={{ fontSize: 11, color: C.slate, background: C.cream, borderRadius: 8, padding: '10px', textAlign: 'center' }}>
              Pilih topik dulu untuk mulai latihan soal
            </div>
          ) : (
            <>
              <Btn variant="amber" onClick={() => { setQuizModal(true); setCurrentQuizAns({}); setCurrentQuizSub(false); }}
                style={{ width: '100%', justifyContent: 'center', padding: '9px', fontSize: 11, marginBottom: 8 }}>
                📝 {quizBestScore != null ? 'Ulangi Quiz' : `Mulai Quiz (${quizSoal.length} soal)`}
              </Btn>

              {/* Riwayat quiz */}
              {(quizHistory[activeKey] || []).length > 0 && (
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: C.slate, marginBottom: 6 }}>Riwayat Quiz</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 160, overflowY: 'auto' }}>
                    {[...(quizHistory[activeKey] || [])].reverse().map((r, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 8px', borderRadius: 7, background: C.cream }}>
                        <div style={{ width: 28, height: 28, borderRadius: '50%', background: r.score >= 70 ? C.greenL : C.amberL, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, color: r.score >= 70 ? C.green : C.orange, flexShrink: 0 }}>
                          {r.score}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 10, fontWeight: 600, color: C.dark }}>{r.correct}/{r.total} benar</div>
                          <div style={{ fontSize: 8, color: C.slate }}>{r.ts}</div>
                        </div>
                        <span style={{ fontSize: 9 }}>{r.score >= 70 ? '⭐' : '💪'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ══ CENTER MODAL — Format Konten ══════════════════════════ */}
      {confModal && (() => {
        const ct = CONF_TYPES.find(t => t.type === confModal.type);
        if (!ct) return null;
        const data = kConf[ct.type];
        return (
          <CenterModal onClose={() => setConfModal(null)}>
            {/* Header */}
            <div style={{ padding: '16px 22px', background: ct.color, display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
              <span style={{ fontSize: 26 }}>{ct.icon}</span>
              <div style={{ flex: 1, color: C.white }}>
                <div style={{ fontWeight: 700, fontSize: 17 }}>{ct.label}</div>
                <div style={{ fontSize: 11, opacity: .8 }}>{subMateri} · {chatMateri.mapelLabel}</div>
              </div>
              <button onClick={() => setConfModal(null)}
                style={{ background: 'rgba(255,255,255,.2)', border: 'none', borderRadius: 8, width: 32, height: 32, color: C.white, cursor: 'pointer', fontSize: 17, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
            </div>

            {/* Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '22px 26px' }}>
              {confGenerating ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 200, gap: 16 }}>
                  <div style={{ width: 44, height: 44, border: `4px solid ${ct.bgLight}`, borderTopColor: ct.color, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
                  <div style={{ fontWeight: 700, fontSize: 15, color: C.dark }}>Generating {ct.label}...</div>
                  <div style={{ fontSize: 12, color: C.slate }}>sedang menyusun konten</div>
                </div>
              ) : !data?.generated ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: C.slate }}>
                  <div style={{ fontSize: 36, marginBottom: 10 }}>{ct.icon}</div>
                  <div style={{ fontSize: 14 }}>Klik "Generate Ulang" untuk membuat {ct.label}</div>
                </div>
              ) : (
                <>
                  {ct.type === 'mindmap' && (
                    <MindMapView tree={data.tree} color={ct.color} bgLight={ct.bgLight} subMateri={subMateri} />
                  )}
                  {ct.type === 'flashcard' && data.cards && (
                    <FlashcardView cards={data.cards} color={ct.color} bgLight={ct.bgLight} subMateri={subMateri} flashIdx={flashIdx} setFlashIdx={setFlashIdx} flashFlipped={flashFlipped} setFlashFlipped={setFlashFlipped} />
                  )}
                </>
              )}
            </div>
          </CenterModal>
        );
      })()}

      {/* ══ CENTER MODAL — Quiz ══════════════════════════════════ */}
      {quizModal && (
        <CenterModal onClose={() => setQuizModal(false)}>
          {/* Header */}
          <div style={{ padding: '16px 22px', background: chatMateri.mapelColor, display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
            <span style={{ fontSize: 22 }}>📝</span>
            <div style={{ flex: 1, color: C.white }}>
              <div style={{ fontWeight: 700, fontSize: 17 }}>Latihan Soal — {subMateri}</div>
              <div style={{ fontSize: 11, opacity: .8 }}>{chatMateri.mapelLabel} · {quizSoal.length} soal</div>
            </div>
            {!currentQuizSub && (
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,.8)', padding: '4px 12px', borderRadius: 99, background: 'rgba(255,255,255,.15)' }}>
                {Object.keys(currentQuizAns).length}/{quizSoal.length} dijawab
              </div>
            )}
            <button onClick={() => setQuizModal(false)}
              style={{ background: 'rgba(255,255,255,.2)', border: 'none', borderRadius: 8, width: 32, height: 32, color: C.white, cursor: 'pointer', fontSize: 17, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
          </div>

          {/* Body */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '22px 26px' }}>
            {!currentQuizSub ? (
              <>
                {quizSoal.map((s, si) => (
                  <div key={si} style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: C.dark, marginBottom: 10, lineHeight: 1.5 }}>
                      <span style={{ fontSize: 12, color: chatMateri.mapelColor, fontWeight: 800, marginRight: 6 }}>{si + 1}.</span>
                      {s.soal}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {s.pilihan.map((p, pi) => (
                        <button key={pi} onClick={() => setCurrentQuizAns(a => ({ ...a, [si]: pi }))} style={{
                          textAlign: 'left', padding: '10px 14px', borderRadius: 9,
                          border: `2px solid ${currentQuizAns[si] === pi ? chatMateri.mapelColor : C.tealXL}`,
                          background: currentQuizAns[si] === pi ? `${chatMateri.mapelColor}12` : C.white,
                          cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, color: currentQuizAns[si] === pi ? chatMateri.mapelColor : C.dark,
                          fontWeight: currentQuizAns[si] === pi ? 700 : 400, transition: 'all .15s',
                        }}>
                          <span style={{ fontWeight: 800, marginRight: 8 }}>{String.fromCharCode(65 + pi)}.</span>{p}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            ) : (
              /* Hasil quiz */
              (() => {
                const lastResult = (quizHistory[activeKey] || []).slice(-1)[0];
                const sc = lastResult?.score ?? 0;
                const pass = sc >= 70;
                return (
                  <div style={{ textAlign: 'center', padding: '20px 0' }}>
                    <div style={{ fontSize: 56, marginBottom: 12 }}>{pass ? '🌟' : '💪'}</div>
                    <div style={{ fontWeight: 800, fontSize: 42, color: pass ? C.green : C.amber, marginBottom: 6 }}>{sc}/100</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: pass ? C.green : C.orange, marginBottom: 12 }}>
                      {pass ? '⭐ Hebat! Topik ini sudah kamu kuasai!' : '🔄 Yuk Coba Lagi!'}
                    </div>
                    <div style={{ fontSize: 13, color: C.darkL, marginBottom: 8 }}>
                      {lastResult?.correct} dari {lastResult?.total} soal benar
                    </div>
                    {/* Detail per soal */}
                    <div style={{ textAlign: 'left', background: C.cream, borderRadius: 12, padding: '16px 18px', marginBottom: 16 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: C.dark, marginBottom: 12 }}>🔍 Review Jawaban</div>
                      {quizSoal.map((s, si) => {
                        const userAns = currentQuizAns[si];
                        const correct = userAns === s.jawaban;
                        return (
                          <div key={si} style={{ marginBottom: 10, paddingBottom: 10, borderBottom: si < quizSoal.length - 1 ? `1px solid rgba(13,92,99,.07)` : 'none' }}>
                            <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start', marginBottom: 4 }}>
                              <span style={{ fontSize: 14, flexShrink: 0 }}>{correct ? '✅' : '❌'}</span>
                              <div style={{ fontSize: 12, color: C.dark, fontWeight: 600 }}>{si + 1}. {s.soal}</div>
                            </div>
                            {correct && (
                              <div style={{ marginLeft: 20, fontSize: 11 }}>
                                <span style={{ color: C.green }}>Jawabanmu: {s.pilihan[userAns] ?? '—'}</span>
                              </div>
                            )}
                            {!correct && (
                              <div style={{ marginLeft: 20, fontSize: 11 }}>
                                <span style={{ color: C.red }}>Jawabanmu: {s.pilihan[userAns] ?? '—'}</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()
            )}
          </div>

          {/* Footer */}
          <div style={{ padding: '14px 22px', borderTop: `1px solid rgba(13,92,99,.07)`, display: 'flex', gap: 10, flexShrink: 0 }}>
            {!currentQuizSub ? (
              <>
                <Btn variant="primary" onClick={submitCurrentQuiz}
                  disabled={Object.keys(currentQuizAns).length < quizSoal.length}
                  style={{ flex: 2, justifyContent: 'center', padding: '11px', fontSize: 13, background: `linear-gradient(135deg,${chatMateri.mapelColor},${chatMateri.mapelColor}cc)` }}>
                  Kumpulkan Jawaban ✓
                </Btn>
              </>
            ) : (
              <>
                <Btn variant="ghost" onClick={() => {
                  // Baru sekarang trigger analisis Kak Nusa
                  if (pendingQuizResult) {
                    useStudentStore.getState().setQuizAnalysisNeeded(pendingQuizResult);
                    setPendingQuizResult(null);
                  }
                  setQuizModal(false);
                }} style={{ flex: 1, justifyContent: 'center' }}>
                  Tutup & Lihat Analisis Kak Nusa 💬
                </Btn>
              </>
            )}
          </div>
        </CenterModal>
      )}
      {/* ══ VIOLATION WARNING MODAL ══════════════════════════════ */}
      {violationModal && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(197,48,48,.12)',
          backdropFilter: 'blur(8px)',
          zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
          animation: 'fadeIn .2s ease',
        }}>
          <div style={{
            background: C.white, borderRadius: 22, width: 440, padding: 36,
            boxShadow: '0 28px 72px rgba(197,48,48,.28), 0 4px 24px rgba(0,0,0,.12)',
            border: '2px solid rgba(197,48,48,.25)', textAlign: 'center',
          }}>
            {/* Icon pulse */}
            <div style={{ position: 'relative', width: 72, height: 72, margin: '0 auto 18px' }}>
              <div style={{
                width: 72, height: 72, borderRadius: '50%',
                background: 'rgba(197,48,48,.1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 36,
                animation: 'pulse 1.4s infinite',
              }}>⚠️</div>
            </div>
            <div style={{ fontSize: 14, color: C.darkL, marginBottom: 16, lineHeight: 1.7 }}>
              Sistem mendeteksi aktivitas di luar platform:
            </div>

            {/* Info box */}
            <div style={{
              background: 'rgba(197,48,48,.06)', borderRadius: 12,
              padding: '11px 16px', marginBottom: 24, fontSize: 12,
              color: '#744210', lineHeight: 1.7, textAlign: 'left',
            }}>
              🔒 <strong>Sesi belajar masih berjalan.</strong>
              <br />
              Diperlukan layar penuh untuk melanjutkan belajar.
            </div>

            <button
              onClick={() => {
                setViolationModal(null);
                reEnterFullscreen();
              }}
              style={{
                width: '100%', padding: '13px', borderRadius: 12,
                background: 'linear-gradient(135deg, #C53030, #E53E3E)',
                border: 'none', color: '#fff', fontWeight: 700, fontSize: 12,
                cursor: 'pointer', fontFamily: 'inherit', display: 'flex',
                alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: '0 4px 16px rgba(197,48,48,.35)',
                transition: 'opacity .15s',
              }}
              onMouseEnter={e => e.currentTarget.style.opacity = '.9'}
              onMouseLeave={e => e.currentTarget.style.opacity = '1'}
            >
              Kembali ke Mode Belajar Penuh
            </button>

            <div style={{ marginTop: 12, fontSize: 11, color: C.slate }}>
              Tekan tombol di atas untuk melanjutkan sesi belajar
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatSection;