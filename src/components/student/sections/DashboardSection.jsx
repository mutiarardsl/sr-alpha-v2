/**
 * SR MVP — DashboardSection (REVISED)
 * src/components/student/sections/DashboardSection.jsx
 *
 * Perubahan:
 *  1. Rekomendasi: per-mapel dari RAG, tombol "Mulai Belajar"
 *  2. Progress: per-mapel + topik terakhir saja (tanpa waktu & persentase), tombol "Lanjutkan"
 *  3. KPI "Sedang Belajar" diganti "Total Quiz" (count hasil quiz)
 *  4. Format "Total Belajar" mengikuti format profil (3.8 jam)
 *  5. AI Mentor Insight dipindah dari profil ke dashboard (di atas rekomendasi)
 */
import { useState, useEffect } from 'react';
import { C } from '../../../styles/tokens';
import { Card } from '../../shared/UI';
import {
  STUDENTS,
  ADMIN_SISWA_INIT,
} from '../../../data/masterData';

/* ── Siswa yang login (hardcoded Budi Santoso = s9) ── */
const CURRENT_STUDENT_ID = 's9';

/* ── Fallback rekomendasi jika belum ada pretestResult ──────────────────── */
const REKOM_DEFAULT = [
  {
    id: "rm1", mapelId: 'mat', mapelLabel: 'Matematika', mapelIcon: '📐', mapelColor: C.teal,
    subMateri: 'Persamaan Linear',
    alasan: 'Topik fundamental Matematika yang sering jadi dasar materi lanjutan.',
    tag: '⭐ Disarankan',
  },
  {
    id: "rm3", mapelId: 'fis', mapelLabel: 'Fisika', mapelIcon: '⚛️', mapelColor: C.orange,
    subMateri: 'Gerak Lurus',
    alasan: 'Konsep dasar Fisika — kecepatan, percepatan, dan gerak yang wajib dipahami.',
    tag: '⭐ Disarankan',
  },
  {
    id: "rm2", mapelId: 'bio', mapelLabel: 'Biologi', mapelIcon: '🧬', mapelColor: C.green,
    subMateri: 'Ekosistem',
    alasan: 'Memahami interaksi makhluk hidup dan rantai makanan dalam ekosistem.',
    tag: '⭐ Disarankan',
  },
];

/* ── Ambil topik terakhir per mapel dari progressData ──────────────────── */
const getLastTopicPerMapel = (progressData) => {
  const byMapel = {};
  const all = [...progressData.belumSelesai, ...progressData.sudahSelesai];
  all.forEach(m => {
    if (!byMapel[m.mapelId]) {
      byMapel[m.mapelId] = m;
    }
  });
  return Object.values(byMapel);
};

/* ── Status helper ──────────────────────────────────────────────────────── */
const fmtWaktuRelatif = (ts) => {
  if (!ts) return 'Baru saja';
  const diffMs = Date.now() - ts;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 2) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffJam = Math.floor(diffMin / 60);
  if (diffJam < 24) return `${diffJam} jam lalu`;
  const diffHari = Math.floor(diffJam / 24);
  return diffHari === 1 ? '1 hari lalu' : `${diffHari} hari lalu`;
};

/* ── Helper: hitung total quiz count dari riwayat ── */
const getTotalQuizCount = (student) =>
  (student?.riwayat || []).filter(r => r.quiz !== undefined && r.quiz !== null).length;

/* ── Helper: format durasi jam (misal 3.8 jam) ── */
const fmtDurasi = (jamFloat) => {
  const num = parseFloat(jamFloat) || 0;
  if (num === 0) return '0 jam';
  return `${num.toFixed(1)} jam`;
};

/* ── Sub-components ─────────────────────────────────────────────────────── */
const RekomCard = ({ rekom, onStart }) => (
  <div style={{
    background: C.white, borderRadius: 14, overflow: 'hidden',
    border: `1.5px solid ${rekom.mapelColor}22`,
    boxShadow: `0 2px 12px ${rekom.mapelColor}10`,
    transition: 'transform .2s, box-shadow .2s',
    display: 'flex', flexDirection: 'column',
  }}
    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 6px 20px ${rekom.mapelColor}22`; }}
    onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = `0 2px 12px ${rekom.mapelColor}10`; }}>
    <div style={{ height: 4, background: `linear-gradient(90deg,${rekom.mapelColor},${rekom.mapelColor}88)` }} />
    <div style={{ padding: '14px 14px 16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, marginBottom: 10 }}>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: `${rekom.mapelColor}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>
          {rekom.mapelIcon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: rekom.mapelColor, textTransform: 'uppercase', letterSpacing: 0.8 }}>{rekom.mapelLabel}</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.dark, lineHeight: 1.3, marginTop: 2 }}>{rekom.subMateri}</div>
        </div>
        {rekom.tag && (
          <span style={{ fontSize: 9, padding: '2px 7px', borderRadius: 99, background: `${rekom.mapelColor}15`, color: rekom.mapelColor, fontWeight: 700, flexShrink: 0, whiteSpace: 'nowrap' }}>
            {rekom.tag}
          </span>
        )}
      </div>
      <div style={{ fontSize: 11, color: C.darkL, lineHeight: 1.55, marginBottom: 10, flex: 1 }}>{rekom.alasan}</div>
      <button onClick={() => onStart(rekom)}
        style={{ width: '100%', padding: '9px 0', borderRadius: 9, border: 'none', background: `linear-gradient(135deg,${rekom.mapelColor},${rekom.mapelColor}cc)`, color: C.white, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', transition: 'opacity .2s' }}
        onMouseEnter={e => e.currentTarget.style.opacity = '.85'}
        onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
        📚 Mulai Belajar
      </button>
    </div>
  </div>
);

const ProgressCard = ({ m, onResume }) => (
  <div style={{ background: C.white, borderRadius: 12, padding: '12px 14px', border: `1px solid ${m.mapelColor}22`, display: 'flex', alignItems: 'center', gap: 12 }}>
    <div style={{ width: 36, height: 36, borderRadius: 10, background: `${m.mapelColor}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>
      {m.mapelIcon}
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: m.mapelColor }}>{m.mapelLabel}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: C.dark, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.subMateri}</div>
    </div>
    <button onClick={() => onResume(m)}
      style={{ padding: '7px 14px', borderRadius: 8, border: `1.5px solid ${m.mapelColor}`, background: 'none', color: m.mapelColor, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0, transition: 'all .2s', whiteSpace: 'nowrap' }}
      onMouseEnter={e => { e.currentTarget.style.background = m.mapelColor; e.currentTarget.style.color = C.white; }}
      onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = m.mapelColor; }}>
      Lanjutkan →
    </button>
  </div>
);

/* ── AI Mentor Insight Box ──────────────────────────────────────────────── */
const AIMentorInsight = ({ adminData, totalSesiHours, avgQuiz, topMapel, dominantEmosi }) => {
  const [aiInsight, setAiInsight] = useState(null);
  const [loadingInsight, setLoadingInsight] = useState(false);

  const generateInsight = async () => {
    if (aiInsight || loadingInsight) return;
    setLoadingInsight(true);
    try {
      const prompt = `Kamu adalah mentor AI untuk siswa Sekolah Rakyat. Berikan insight singkat dan memotivasi (maks 2 kalimat) untuk siswa bernama ${adminData?.nama} berdasarkan data berikut:\n- Topik yang paling sering dipelajari: ${topMapel || 'belum ada data'}\n- Emosi dominan saat belajar: ${dominantEmosi || 'belum ada data'}\n- Total jam belajar: ${totalSesiHours} jam\n- Rata-rata skor kuis: ${avgQuiz}%\nGunakan Bahasa Indonesia, nada hangat & memotivasi, sertakan emoji yang sesuai.`;

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      const data = await response.json();
      const text = data.content?.find(c => c.type === 'text')?.text || '';
      setAiInsight(text);
    } catch {
      setAiInsight('Tetap semangat belajar! Setiap langkah kecil membawa kamu lebih dekat ke tujuan besar. 🌟');
    }
    setLoadingInsight(false);
  };

  useEffect(() => {
    generateInsight();
  }, []);

  return (
    <div style={{
      background: `linear-gradient(135deg, ${C.dark}F0, ${C.darkM}F0)`,
      borderRadius: 16, padding: '18px 20px',
      border: `1px solid ${C.amber}33`,
      position: 'relative', overflow: 'hidden',
      marginBottom: 20,
    }}>
      <div style={{
        position: 'absolute', top: -20, right: -20,
        width: 100, height: 100, borderRadius: '50%',
        background: `${C.amber}18`,
      }} />
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div style={{
          width: 38, height: 38, borderRadius: 10,
          background: `${C.amber}25`, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
        }}>🤖</div>
        <div style={{ flex: 1 }}>
          <div style={{ color: C.amber, fontSize: 10, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 6 }}>AI Mentor Insight</div>
          {loadingInsight ? (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: C.amber, animation: 'pulse 1s ease-in-out infinite' }} />
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: C.amber, animation: 'pulse 1s ease-in-out .2s infinite' }} />
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: C.amber, animation: 'pulse 1s ease-in-out .4s infinite' }} />
              <span style={{ color: 'rgba(255,255,255,.4)', fontSize: 12, marginLeft: 4 }}>Menganalisis pola belajarmu...</span>
            </div>
          ) : (
            <p style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, lineHeight: 1.7, margin: 0 }}>{aiInsight}</p>
          )}
        </div>
      </div>
    </div>
  );
};

/* ── Main Component ─────────────────────────────────────────────────────── */
const DashboardSection = ({ progressData, setActivePage, openChatWithWebcam, recentActivity = [], pretestResult }) => {
  const mapelProgress = getLastTopicPerMapel(progressData);

  /* ── Ambil data siswa untuk KPI & AI Insight ── */
  const adminData = ADMIN_SISWA_INIT.find(s => s.id === CURRENT_STUDENT_ID);
  const studentData = STUDENTS?.find(s => s.id === CURRENT_STUDENT_ID);
  const riwayat = studentData?.riwayat || [];
  const totalQuizCount = getTotalQuizCount(studentData);
  const totalSesiHours = riwayat.reduce((s, r) => s + (r.durasi || 0), 0).toFixed(1);
  const avgQuiz = riwayat.length > 0
    ? Math.round(riwayat.reduce((s, r) => s + ((r.quiz / r.quizTotal) * 100 || 0), 0) / riwayat.length)
    : 0;
  const topMapel = (() => {
    if (!riwayat || riwayat.length === 0) return null;
    const freq = {};
    riwayat.forEach(r => {
      const key = r.topik || r.subMateri || 'Lainnya';
      freq[key] = (freq[key] || 0) + 1;
    });
    const top = Object.entries(freq).sort((a, b) => b[1] - a[1])[0];
    return top ? top[0] : null;
  })();
  const dominantEmosi = (() => {
    if (!riwayat || riwayat.length === 0) return null;
    const freq = {};
    riwayat.forEach(r => {
      (r.emosiSesi || []).forEach(e => {
        freq[e.emosi] = (freq[e.emosi] || 0) + 1;
      });
    });
    const top = Object.entries(freq).sort((a, b) => b[1] - a[1])[0];
    return top ? top[0] : null;
  })();

  /* Bangun daftar rekomendasi */
  const rekomList = (pretestResult?.wrongTopics?.length > 0)
    ? pretestResult.wrongTopics.slice(0, 3).map((wt, i) => ({
      ...wt,
      alasan: i === 0
        ? `Kamu menjawab salah soal ${wt.subMateri} di pretest. Mentor AI siapkan materi step-by-step untuk topik ini.`
        : `${wt.subMateri} perlu penguatan. Mulai dari konsep dasar untuk fondasi yang kuat.`,
      tag: i === 0 ? '⚡ Prioritas' : '📝 Perlu Latihan',
    }))
    : REKOM_DEFAULT;

  const activity = recentActivity;

  return (
    <div style={{ overflowY: 'auto', height: '100%', width: '100%', padding: '20px 22px' }}>

      {/* ── Hero ── */}
      <div style={{ borderRadius: 18, padding: '22px 24px', marginBottom: 18, position: 'relative', overflow: 'hidden', background: `linear-gradient(135deg,${C.teal} 0%,${C.tealL} 60%,${C.dark} 100%)` }}>
        <div style={{ position: 'absolute', right: -30, top: -30, width: 140, height: 140, borderRadius: '50%', background: 'rgba(255,255,255,.06)' }} />
        <div style={{ position: 'absolute', right: 60, bottom: -50, width: 100, height: 100, borderRadius: '50%', background: 'rgba(255,255,255,.04)' }} />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ color: 'rgba(255,255,255,.65)', fontSize: 12, marginBottom: 4 }}>
            {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}
          </div>
          <div style={{ fontFamily: "'Source Serif 4',serif", color: C.white, fontSize: 22, fontWeight: 600, marginBottom: 4 }}>
            Selamat belajar, Budi! 👋
          </div>
          <div style={{ color: 'rgba(255,255,255,.6)', fontSize: 12 }}>SR Kota Malang · Kelas X IPA 1</div>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginBottom: 20 }}>
        {[
          { icon: '🔥', val: '7 Hari', label: 'Streak Belajar', color: C.amber },
          { icon: '✅', val: progressData.sudahSelesai.length, label: 'Topik Selesai', color: C.green },
          { icon: '📝', val: totalQuizCount, label: 'Total Quiz', color: C.teal },
          { icon: '⏱', val: fmtDurasi(totalSesiHours), label: 'Total Belajar', color: C.purple },
        ].map(s => (
          <Card key={s.label} style={{ padding: '14px 12px', textAlign: 'center' }}>
            <div style={{ fontSize: 22, marginBottom: 4 }}>{s.icon}</div>
            <div style={{ fontSize: 19, fontWeight: 800, color: s.color }}>{s.val}</div>
            <div style={{ fontSize: 10, color: C.slate, fontWeight: 600, marginTop: 2, lineHeight: 1.3 }}>{s.label}</div>
          </Card>
        ))}
      </div>

      {/* ── AI Mentor Insight ── */}
      <AIMentorInsight
        adminData={adminData}
        totalSesiHours={totalSesiHours}
        avgQuiz={avgQuiz}
        topMapel={topMapel}
        dominantEmosi={dominantEmosi}
      />

      {/* ── Rekomendasi dari Pretest / RAG ── */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: C.dark }}>⭐ Rekomendasi Belajar</div>
            <div style={{ fontSize: 11, color: C.slate, marginTop: 2 }}>
              {pretestResult?.wrongTopics?.length > 0
                ? 'Topik yang perlu diperkuat berdasarkan hasil pretestmu'
                : 'Topik pilihan yang bagus untuk kamu pelajari'}
            </div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {rekomList.map((r, i) => (
            <RekomCard key={`${r.mapelId}-${r.subMateri}-${i}`} rekom={r}
              onStart={(rekom) => openChatWithWebcam({
                mapelId: rekom.mapelId,
                mapelLabel: rekom.mapelLabel,
                mapelIcon: rekom.mapelIcon,
                mapelColor: rekom.mapelColor,
                subMateri: rekom.subMateri,
                source: pretestResult?.wrongTopics?.length > 0 ? 'pretest' : 'dashboard',
              })} />
          ))}
        </div>
      </div>

      {/* ── Progress per Mapel (topik terakhir) ── */}
      {mapelProgress.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: C.dark }}>🔄 Progress Belajar</div>
            <button onClick={() => setActivePage('progress')}
              style={{ background: 'none', border: 'none', fontSize: 11, color: C.teal, fontWeight: 700, cursor: 'pointer' }}>
              Lihat Semua →
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {mapelProgress.slice(0, 4).map(m => (
              <ProgressCard key={m.id} m={m}
                onResume={(materi) => openChatWithWebcam({
                  mapelId: materi.mapelId,
                  mapelLabel: materi.mapelLabel,
                  mapelIcon: materi.mapelIcon,
                  mapelColor: materi.mapelColor,
                  subMateri: materi.subMateri,
                  source: 'resume',
                })} />
            ))}
          </div>
        </div>
      )}

      {/* ── Aktivitas Terbaru ── */}
      <div>
        <div style={{ fontWeight: 700, fontSize: 14, color: C.dark, marginBottom: 12 }}>📋 Aktivitas Terbaru</div>
        <Card style={{ padding: '4px 0', overflow: 'hidden' }}>
          {activity.slice(0, 10).map((act, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '11px 16px',
              borderBottom: i < Math.min(activity.length, 10) - 1 ? `1px solid ${C.tealXL}` : 'none',
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10, background: `${act.mapelColor}18`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0
              }}>
                {act.type === 'game' ? '🎮' : act.mapelIcon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: C.dark, lineHeight: 1.4 }}>{act.label}</div>
                <div style={{ fontSize: 11, color: C.slate, marginTop: 2 }}>{fmtWaktuRelatif(act.ts)}</div>
              </div>
            </div>
          ))}
          {activity.length === 0 && (
            <div style={{ padding: '24px', textAlign: 'center', fontSize: 12, color: C.slate }}>
              Belum ada aktivitas. Ayo mulai belajar!
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default DashboardSection;
