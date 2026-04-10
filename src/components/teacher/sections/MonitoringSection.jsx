/**
 * SR MVP — MonitoringSection (Portal Guru) — REVISED v3
 * src/components/teacher/sections/MonitoringSection.jsx
 *
 * v3 perubahan:
 *  1. Dummy WS: topik/quiz/emosi sesuai masterData (sudah di useWebSocket.js)
 *  2. Tabel: quiz score tampil X/10 dari masterData (bukan /100)
 *  3. Tren emosi: setiap titik perubahan emosi disertai keterangan durasi rentang waktu
 *  4. Smart Alert: trigger quiz < 7/10 (70%) & frustrasi/confusion > 10 menit
 *  5. Unduh Laporan: date picker native, tanpa pratinjau, output PDF/CSV
 */
import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Card, Btn, EmotionBadge } from '../../shared/UI';
import { C } from '../../../styles/tokens';
import { STUDENTS } from '../../../data/masterData';
import { useWebSocket } from '../../../hooks/useWebSocket';

/* ── Helper: download file ke lokal ─────────────────────────────── */
const downloadCSV = (content, filename) => {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

/* ── Generate CSV content dari data siswa ────────────────────────── */
const generateCSVContent = (studentsWithLive, cls, teacherMapel, selectedDate) => {
  const header = [
    'Nama Siswa',
    'Tanggal',
    'Kelas',
    'Mata Pelajaran',
    'Status',
    'Topik Dipelajari',
    'Nilai Quiz',
    'Skor (%)',
    'Durasi Belajar (jam)',
    'Emosi Terakhir',
  ].join(',');

  const rows = studentsWithLive.map(st => {
    const quizVal = st.todayQuizScore != null && st.todayQuizTotal != null
      ? `${st.todayQuizScore}/${st.todayQuizTotal}`
      : '-';
    const quizPct = st.todayQuizScore != null && st.todayQuizTotal != null
      ? `${Math.round((st.todayQuizScore / st.todayQuizTotal) * 100)}%`
      : '-';
    return [
      `"${st.name}"`,
      selectedDate,
      `"${cls?.label || '-'}"`,
      `"${teacherMapel?.label || '-'}"`,
      st.todayActive ? 'Aktif' : 'Tidak Aktif',
      `"${st.todayTopik || '-'}"`,
      quizVal,
      quizPct,
      st.todayStudyHours != null ? st.todayStudyHours.toFixed(1) : '-',
      `"${st.emotion || '-'}"`,
    ].join(',');
  });

  return [header, ...rows].join('\n');
};

/* ── Emotion Meta ────────────────────────────────────────────────── */
const EMOSI_META = {
  engagement: { emoji: '🤩', label: 'Engagement', color: C.green, shortLabel: 'Eng' },
  boredom: { emoji: '🥱', label: 'Boredom', color: C.darkL, shortLabel: 'Bor' },
  confusion: { emoji: '😕', label: 'Confusion', color: C.amber, shortLabel: 'Con' },
  frustration: { emoji: '😖', label: 'Frustration', color: C.red, shortLabel: 'Fru' },
};
const EMOSI_ORDER = ['engagement', 'boredom', 'confusion', 'frustration'];
const EMOSI_Y = { engagement: 0, boredom: 1, confusion: 2, frustration: 3 };

/* ── Time helpers ────────────────────────────────────────────────── */
// Parse "HH:MM" → total menit dari midnight
const toMinutes = (jam) => {
  const [h, m] = jam.split(':').map(Number);
  return h * 60 + (m || 0);
};
// Hitung selisih menit antara dua string jam
const diffMinutes = (jamA, jamB) => Math.abs(toMinutes(jamB) - toMinutes(jamA));

/* ── Emotion Segment Timeline ────────────────────────────────────── */
// Dari array emosiSesi, hasilkan segmen-segmen emosi berturut-turut
// Contoh: [boredom@14:00, confusion@14:10, engagement@14:30]
//   → [{ emosi:boredom, mulai:14:00, selesai:14:10, durasi:10 },
//      { emosi:confusion, mulai:14:10, selesai:14:30, durasi:20 }]
const buildSegments = (sesi) => {
  if (!sesi || sesi.length < 2) return [];
  const segs = [];
  let cur = sesi[0];
  for (let i = 1; i < sesi.length; i++) {
    const next = sesi[i];
    segs.push({
      emosi: cur.emosi,
      mulai: cur.jam,
      selesai: next.jam,
      durasi: diffMinutes(cur.jam, next.jam),
    });
    cur = next;
  }
  // Last point — no end time, mark as open
  segs.push({ emosi: cur.emosi, mulai: cur.jam, selesai: null, durasi: null, isLast: true });
  return segs;
};

/* ── Sparkline SVG ───────────────────────────────────────────────── */
const EmosiSparkline = ({ sesi, width = 340, height = 72 }) => {
  if (!sesi || sesi.length < 2) return null;
  const W = width, H = height, pad = { t: 6, b: 18, l: 30, r: 8 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const yStep = innerH / 3;
  const xStep = innerW / (sesi.length - 1);

  const pts = sesi.map((s, i) => ({
    x: pad.l + i * xStep,
    y: pad.t + EMOSI_Y[s.emosi] * yStep,
    emosi: s.emosi,
    jam: s.jam,
  }));

  const polyline = pts.map(p => `${p.x},${p.y}`).join(' ');
  const areaPath =
    `M${pts[0].x},${H - pad.b} ` +
    pts.map(p => `L${p.x},${p.y}`).join(' ') +
    ` L${pts[pts.length - 1].x},${H - pad.b} Z`;
  const lastEmosi = pts[pts.length - 1].emosi;
  const strokeColor = EMOSI_META[lastEmosi]?.color || C.teal;
  const gradId = `sg-${width}-${height}`;

  return (
    <svg width={W} height={H} style={{ overflow: 'visible', display: 'block' }}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.18" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
        </linearGradient>
      </defs>
      {EMOSI_ORDER.map((ek, i) => (
        <g key={ek}>
          <line x1={pad.l} y1={pad.t + i * yStep} x2={W - pad.r} y2={pad.t + i * yStep}
            stroke="rgba(0,0,0,.06)" strokeDasharray="3 3" />
          <text x={pad.l - 4} y={pad.t + i * yStep + 3}
            textAnchor="end" fontSize={7} fill={EMOSI_META[ek].color} fontWeight={700}>
            {EMOSI_META[ek].shortLabel}
          </text>
        </g>
      ))}
      <path d={areaPath} fill={`url(#${gradId})`} />
      <polyline points={polyline} fill="none" stroke={strokeColor} strokeWidth={2}
        strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={3.5}
          fill={EMOSI_META[p.emosi]?.color || C.teal} stroke="#fff" strokeWidth={1.5} />
      ))}
      <text x={pts[0].x} y={H - 2} textAnchor="middle" fontSize={8} fill={C.slate}>{pts[0].jam}</text>
      <text x={pts[pts.length - 1].x} y={H - 2} textAnchor="middle" fontSize={8} fill={C.slate}>{pts[pts.length - 1].jam}</text>
    </svg>
  );
};

/* ── Emotion Segment Timeline (detail list) ──────────────────────── */
const EmosiTimeline = ({ sesi }) => {
  const segments = buildSegments(sesi);
  if (!segments.length) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0, marginTop: 10 }}>
      {segments.map((seg, i) => {
        const meta = EMOSI_META[seg.emosi];
        return (
          <div key={i} style={{ display: 'flex', gap: 0, alignItems: 'stretch' }}>
            {/* Timeline rail */}
            <div style={{ width: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: meta.color, border: '2px solid #fff', boxShadow: `0 0 0 2px ${meta.color}33`, marginTop: 4, flexShrink: 0 }} />
              {!seg.isLast && <div style={{ width: 2, flex: 1, background: `${meta.color}44`, minHeight: 20 }} />}
            </div>
            {/* Content */}
            <div style={{ paddingBottom: seg.isLast ? 0 : 10, paddingLeft: 8, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 1 }}>
                <span style={{ fontSize: 10, fontWeight: 800, color: meta.color }}>{meta.emoji} {meta.label}</span>
                {seg.durasi !== null && (
                  <span style={{ fontSize: 9, background: `${meta.color}18`, color: meta.color, padding: '1px 6px', borderRadius: 99, fontWeight: 700 }}>
                    {seg.durasi} menit
                  </span>
                )}
              </div>
              <div style={{ fontSize: 9, color: C.slate }}>
                {seg.mulai}
                {seg.selesai ? ` → ${seg.selesai}` : ' (sedang berlangsung)'}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ── Smart Alert Generator ──────────────────────────────────────────
 * Trigger:
 *   1. Quiz < 7/10 (70%)
 *   2. Frustrasi ATAU confusion selama > 10 menit berturut-turut dalam sesi
 */
function generateSmartAlerts(studentsWithLive) {
  const alerts = [];

  studentsWithLive.forEach(st => {
    if (!st.todayActive) return; // hanya siswa aktif hari ini

    // — Cek Pelanggaran Anti-Cheating —
    if (st.hasViolation && st.violations?.length > 0) {
      const lastV = st.lastViolation;
      const count = st.violationCount;
      alerts.push({
        id: `violation-${st.id}`,
        level: 'warning',
        icon: '⚠️',
        text: `${st.name} terdeteksi ${count}x pelanggaran})`,
        color: '#C05621',
        bg: '#FFFBF0',
        student: st,
        isViolation: true,
      })
    }

    // — Cek quiz < 70% —
    if (st.todayQuizScore != null && st.todayQuizTotal != null) {
      const pct = st.todayQuizScore / st.todayQuizTotal;
      if (pct < 0.7) {
        alerts.push({
          id: `quiz-${st.id}`,
          level: pct < 0.5 ? 'critical' : 'warning',
          icon: '📝',
          text: `${st.name} menyelesaikan kuis dengan skor ${st.todayQuizScore}/${st.todayQuizTotal} (${Math.round(pct * 100)}%)`,
          color: pct < 0.5 ? C.red : C.orange,
          bg: pct < 0.5 ? '#FFF5F5' : '#FFF8EE',
          student: st,
        });
      }
    }

    // — Cek durasi frustrasi/confusion > 10 menit dalam sesi terakhir —
    const latestRiwayat = st.riwayat?.[0];
    if (latestRiwayat?.emosiSesi) {
      const segs = buildSegments(latestRiwayat.emosiSesi);
      // Akumulasikan durasi frustrasi dan confusion berturut-turut
      // Gabungkan segmen yang bersebelahan dengan emosi yg sama kategori (frus/conf)
      let kritisEmosi = null;
      let totalDurasi = 0;
      let firstJam = null, lastJam = null;

      segs.forEach(seg => {
        if ((seg.emosi === 'frustration' || seg.emosi === 'confusion') && seg.durasi !== null) {
          if (!kritisEmosi) { kritisEmosi = seg.emosi; firstJam = seg.mulai; }
          totalDurasi += seg.durasi;
          lastJam = seg.selesai;
        } else {
          // Reset jika ada emosi lain di antara
          if (totalDurasi > 10) {
            // Sudah cukup untuk trigger, simpan info
          } else {
            kritisEmosi = null; totalDurasi = 0; firstJam = null; lastJam = null;
          }
        }
      });

      if (totalDurasi > 10 && kritisEmosi && firstJam) {
        const meta = EMOSI_META[kritisEmosi];
        // Hindari duplikasi jika sudah ada alert untuk siswa ini
        const alreadyHas = alerts.find(a => a.id === `emosi-${st.id}`);
        if (!alreadyHas) {
          alerts.push({
            id: `emosi-${st.id}`,
            level: kritisEmosi === 'frustration' ? 'critical' : 'warning',
            icon: meta.emoji,
            text: `${st.name} terdeteksi ${meta.label} selama ±${totalDurasi} menit (${firstJam}${lastJam ? ' – ' + lastJam : ''})`,
            color: meta.color,
            bg: kritisEmosi === 'frustration' ? '#FFF5F5' : '#FFFBF0',
            student: st,
          });
        }
      }
    }
  });

  return alerts;
}

/* ── Download Modal ──────────────────────────────────────────────── */
const DownloadModal = ({ cls, teacherMapel, studentsWithLive, onClose }) => {
  const todayISO = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [generating, setGenerating] = useState(false);
  const [done, setDone] = useState(false);

  const selectedDateLabel = new Date(selectedDate + 'T00:00:00').toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  const fileName = `Laporan_${cls?.label?.replace(/\s+/g, '_')}_${selectedDate}.csv`;

  // Step 1: klik "Buat Laporan" → loading sebentar → tampil tombol unduh
  const handleGenerate = () => {
    setGenerating(true);
    setTimeout(() => { setGenerating(false); setDone(true); }, 1000);
  };

  // Step 2: klik tombol unduh → file CSV langsung tersimpan ke lokal
  const handleDownload = () => {
    const csvContent = generateCSVContent(studentsWithLive, cls, teacherMapel, selectedDate);
    downloadCSV(csvContent, fileName);
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(26,35,50,.5)', zIndex: 600,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, backdropFilter: 'blur(3px)'
    }} onClick={() => !generating && onClose()}>
      <div style={{
        background: C.white, borderRadius: 18, width: 400,
        boxShadow: '0 20px 60px rgba(0,0,0,.18)', overflow: 'hidden'
      }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{
          padding: '18px 20px 14px', borderBottom: `1px solid rgba(13,92,99,.08)`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 16, fontWeight: 700, color: C.dark }}>
              📥 Unduh Laporan Harian
            </div>
            <div style={{ fontSize: 11, color: C.slate, marginTop: 2 }}>
              {cls?.label} · {teacherMapel?.icon} {teacherMapel?.label}
            </div>
          </div>
          <button onClick={onClose} style={{
            background: C.cream, border: 'none', borderRadius: 8,
            width: 28, height: 28, cursor: 'pointer', fontSize: 14, color: C.slate
          }}>✕</button>
        </div>

        <div style={{ padding: '18px 20px' }}>
          {generating ? (
            /* Loading state */
            <div style={{ textAlign: 'center', padding: '28px 0' }}>
              <div style={{
                width: 34, height: 34, border: `3px solid ${C.tealXL}`,
                borderTopColor: C.teal, borderRadius: '50%',
                animation: 'spin .8s linear infinite', margin: '0 auto 12px'
              }} />
              <div style={{ fontSize: 13, color: C.slate }}>Menyusun laporan…</div>
              <div style={{ fontSize: 11, color: C.slate, marginTop: 4 }}>
                Mengompilasi data {studentsWithLive.length} siswa
              </div>
            </div>
          ) : !done ? (
            /* Step 1: pilih tanggal */
            <>
              <div style={{ marginBottom: 20 }}>
                <label style={{
                  display: 'block', fontSize: 11, fontWeight: 700, color: C.slate,
                  textTransform: 'uppercase', letterSpacing: .8, marginBottom: 7
                }}>
                  📅 Pilih Tanggal Laporan
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  max={todayISO}
                  onChange={e => { setSelectedDate(e.target.value); setDone(false); }}
                  style={{
                    width: '100%', padding: '10px 12px', border: `1.5px solid ${C.tealXL}`,
                    borderRadius: 9, fontSize: 13, color: C.dark, fontFamily: 'inherit', outline: 'none',
                    background: C.white, cursor: 'pointer', boxSizing: 'border-box'
                  }}
                  onFocus={e => e.target.style.borderColor = C.teal}
                  onBlur={e => e.target.style.borderColor = C.tealXL}
                />
                {selectedDate && (
                  <div style={{ fontSize: 10, color: C.teal, marginTop: 5, fontWeight: 600 }}>
                    {selectedDateLabel}
                  </div>
                )}
              </div>

              {/* Info format */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
                background: C.tealXL, borderRadius: 10, marginBottom: 18
              }}>
                <span style={{ fontSize: 22 }}>📊</span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: C.teal }}>Format CSV</div>
                  <div style={{ fontSize: 10, color: C.slate, marginTop: 1 }}>
                    Data tabular · {studentsWithLive.length} siswa · bisa dibuka di Excel
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <Btn variant="ghost" onClick={onClose} style={{ flex: 1, justifyContent: 'center' }}>Batal</Btn>
                <button onClick={handleGenerate} disabled={!selectedDate}
                  style={{
                    flex: 2, padding: '10px 0',
                    background: selectedDate
                      ? `linear-gradient(135deg,${C.teal},${C.tealL})`
                      : '#CBD5E0',
                    border: 'none', borderRadius: 10, color: C.white,
                    fontSize: 13, fontWeight: 700, cursor: selectedDate ? 'pointer' : 'not-allowed',
                    fontFamily: 'inherit'
                  }}>
                  📋 Buat Laporan
                </button>
              </div>
            </>
          ) : (
            /* Step 2: siap unduh */
            <div>
              <div style={{
                background: C.greenL, borderRadius: 12, padding: '14px 16px',
                marginBottom: 14, textAlign: 'center'
              }}>
                <div style={{ fontSize: 24, marginBottom: 4 }}>✅</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.green }}>Laporan siap diunduh!</div>
                <div style={{ fontSize: 11, color: C.green, marginTop: 2 }}>{selectedDateLabel}</div>
              </div>

              {/* Tombol unduh — terhubung ke downloadCSV */}
              <div onClick={handleDownload}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
                  borderRadius: 10, border: `1.5px solid ${C.teal}`, cursor: 'pointer',
                  background: C.tealXL, marginBottom: 12, transition: 'background .15s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#b8e8ed'}
                onMouseLeave={e => e.currentTarget.style.background = C.tealXL}>
                <span style={{ fontSize: 22 }}>📊</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: C.teal }}>{fileName}</div>
                  <div style={{ fontSize: 10, color: C.slate, marginTop: 1 }}>
                    {cls?.label} · {teacherMapel?.label} · {selectedDateLabel}
                  </div>
                </div>
                <span style={{ fontSize: 16, color: C.teal, fontWeight: 800 }}>↓</span>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <Btn variant="ghost" onClick={() => setDone(false)} style={{ flex: 1, justifyContent: 'center' }}>
                  ← Ubah Tanggal
                </Btn>
                <Btn variant="ghost" onClick={onClose} style={{ flex: 1, justifyContent: 'center' }}>
                  Tutup
                </Btn>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ── Student Detail Drawer ───────────────────────────────────────── */
const StudentDrawer = ({ student, recommendations, setRecModal, setRecText, onClose }) => {
  const [openSesiIdx, setOpenSesiIdx] = useState(null);
  const [violationTab, setViolationTab] = useState(false);

  // Group riwayat by tanggal
  const riwayatByDate = useMemo(() => {
    const map = {};
    (student.riwayat || []).forEach((r, i) => {
      if (!map[r.tanggal]) map[r.tanggal] = [];
      map[r.tanggal].push({ ...r, origIdx: i });
    });
    return Object.entries(map).map(([tanggal, entries]) => ({ tanggal, entries }));
  }, [student]);

  const hasViolation = student.hasViolation && student.violationCount > 0;
  const violations = student.violations || [];

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(26,35,50,.4)',
      display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
      zIndex: 998, backdropFilter: 'blur(2px)'
    }} onClick={onClose}>
      <div className="slide-right" onClick={e => e.stopPropagation()}
        style={{
          width: 410, height: '100vh', background: C.white, overflowY: 'auto',
          boxShadow: '-10px 0 40px rgba(0,0,0,.15)', display: 'flex', flexDirection: 'column'
        }}>

        {/* Header */}
        <div style={{
          padding: '16px 18px', borderBottom: `1px solid rgba(13,92,99,.08)`,
          display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0,
          ...(hasViolation ? { borderLeft: '4px solid #C53030' } : {}),
        }}>
          <div style={{
            width: 44, height: 44, borderRadius: '50%',
            background: hasViolation ? '#C53030' : (student.todayActive ? student.avatarBg : '#CBD5E0'),
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 700, fontSize: 14, flexShrink: 0,
            boxShadow: hasViolation ? '0 0 0 3px rgba(197,48,48,.2)' : 'none',
          }}>
            {student.avatar}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: hasViolation ? C.dark : C.dark }}>{student.name}</div>
            <div style={{ fontSize: 11, color: C.slate }}>{student.nis}</div>
          </div>
          <button onClick={onClose} style={{
            background: C.cream, border: 'none', borderRadius: 8,
            width: 28, height: 28, cursor: 'pointer', fontSize: 14, color: C.slate
          }}>✕</button>
        </div>


        {/* Tab switcher */}
        <div style={{ display: 'flex', borderBottom: `1px solid rgba(13,92,99,.08)`, flexShrink: 0 }}>
          <button
            onClick={() => setViolationTab(false)}
            style={{
              flex: 1, padding: '10px', border: 'none', background: 'none',
              fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
              color: !violationTab ? C.teal : C.slate,
              borderBottom: !violationTab ? `2px solid ${C.teal}` : '2px solid transparent',
              transition: 'all .15s',
            }}>
            📋 Riwayat Belajar
          </button>
          <button
            onClick={() => setViolationTab(true)}
            style={{
              flex: 1, padding: '10px', border: 'none', background: 'none',
              fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
              color: violationTab ? '#C53030' : (hasViolation ? '#C53030' : C.slate),
              borderBottom: violationTab ? '2px solid #C53030' : '2px solid transparent',
              transition: 'all .15s',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            }}>
            🚫 Log Pelanggaran
            {hasViolation && (
              <span style={{
                fontSize: 9, background: '#C53030', color: '#fff',
                padding: '1px 5px', borderRadius: 99, fontWeight: 700,
              }}>
                {student.violationCount}
              </span>
            )}
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 18px' }}>

          {/* ── Tab: Log Pelanggaran ── */}
          {violationTab ? (
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#C53030', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                🚫 Log Pelanggaran
              </div>

              {violations.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '36px 0', background: C.greenL, borderRadius: 12 }}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>✅</div>
                  <div style={{ fontSize: 13, color: C.green, fontWeight: 600 }}>Tidak Ada Pelanggaran</div>
                  <div style={{ fontSize: 11, color: C.green, marginTop: 4 }}>Siswa ini belajar dengan fokus penuh</div>
                </div>
              ) : (
                <>
                  {/* Summary box */}
                  <div style={{
                    background: violations.length >= 3 ? '#FFF5F5' : '#FFFBF0',
                    border: `1px solid ${violations.length >= 3 ? 'rgba(197,48,48,.25)' : 'rgba(192,86,33,.25)'}`,
                    borderRadius: 12, padding: '12px 14px', marginBottom: 16,
                  }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 28, fontWeight: 800, color: violations.length >= 3 ? '#C53030' : '#C05621' }}>
                          {violations.length}
                        </div>
                        <div style={{ fontSize: 9, color: C.slate, fontWeight: 700 }}>TOTAL</div>
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: violations.length >= 3 ? '#C53030' : '#C05621' }}>
                          {violations.length >= 3 ? '⚡ Tindakan segera diperlukan' : '⚠ Siswa perlu diingatkan'}
                        </div>
                        <div style={{ fontSize: 11, color: C.darkL, marginTop: 3, lineHeight: 1.5 }}>
                          {violations.filter(v => v.detail?.includes('Fullscreen')).length}x Keluar Fullscreen ·{' '}
                          {violations.filter(v => v.detail?.includes('Tab')).length}x Pindah Tab
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Timeline log */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                    {violations.map((v, i) => {
                      const isFullscreen = v.detail?.includes('Fullscreen');
                      const vColor = isFullscreen ? '#C53030' : '#C05621';
                      const vBg = isFullscreen ? '#FFF5F5' : '#FFFBF0';
                      const vIcon = isFullscreen ? '🖥️' : '🔀';
                      return (
                        <div key={i} style={{ display: 'flex', gap: 0, alignItems: 'stretch' }}>
                          {/* Rail */}
                          <div style={{ width: 28, display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                            <div style={{
                              width: 22, height: 22, borderRadius: '50%',
                              background: vBg, border: `2px solid ${vColor}`,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: 10, marginTop: 4, flexShrink: 0,
                            }}>
                              {vIcon}
                            </div>
                            {i < violations.length - 1 && (
                              <div style={{ width: 2, flex: 1, background: `${vColor}33`, minHeight: 16 }} />
                            )}
                          </div>
                          {/* Content */}
                          <div style={{ paddingBottom: 12, paddingLeft: 10, flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{ fontSize: 11, fontWeight: 700, color: vColor }}>
                                {v.detail}
                              </span>
                              <span style={{
                                fontSize: 9, background: vBg, color: vColor,
                                padding: '1px 6px', borderRadius: 99, fontWeight: 700, flexShrink: 0,
                              }}>
                                #{i + 1}
                              </span>
                            </div>
                            <div style={{ fontSize: 10, color: C.slate, marginTop: 1 }}>
                              🕐 {v.timestamp || 'Baru saja'}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          ) : (
            /* ── Tab: Riwayat Belajar (existing) ── */
            <>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.dark, marginBottom: 12 }}>📋 Riwayat Belajar</div>

              {riwayatByDate.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '36px 0' }}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>📭</div>
                  <div style={{ fontSize: 13, color: C.slate }}>Belum ada riwayat belajar</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {riwayatByDate.map(({ tanggal, entries }) => (
                    <div key={tanggal}>
                      {/* Date label */}
                      <div style={{
                        fontSize: 10, fontWeight: 700, color: C.slate,
                        textTransform: 'uppercase', letterSpacing: .8, marginBottom: 7,
                        display: 'flex', alignItems: 'center', gap: 6
                      }}>
                        📅 {tanggal}
                        {entries.length > 1 && (
                          <span style={{
                            background: C.amberL, color: C.orange,
                            padding: '1px 7px', borderRadius: 99, fontWeight: 700, fontSize: 9
                          }}>
                            {entries.length} topik
                          </span>
                        )}
                      </div>

                      {entries.map((r) => {
                        const gIdx = r.origIdx;
                        const isOpen = openSesiIdx === gIdx;
                        const quizColor = r.quiz / r.quizTotal >= 0.7 ? C.green
                          : r.quiz / r.quizTotal >= 0.5 ? C.amber : C.red;

                        return (
                          <div key={gIdx} style={{
                            background: C.cream, borderRadius: 10,
                            border: `1px solid rgba(13,92,99,.07)`, marginBottom: 6, overflow: 'hidden'
                          }}>

                            {/* Card row */}
                            <div style={{ padding: '11px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 13, fontWeight: 700, color: C.dark }}>{r.topik}</div>
                                <div style={{ display: 'flex', gap: 10, marginTop: 3 }}>
                                  <span style={{ fontSize: 11, fontWeight: 700, color: quizColor }}>
                                    Quiz: {r.quiz}/{r.quizTotal}
                                  </span>
                                  <span style={{ fontSize: 11, color: C.darkL }}>{r.durasi.toFixed(1)} jam</span>
                                </div>
                              </div>

                              {/* Toggle button */}
                              <button
                                onClick={() => setOpenSesiIdx(isOpen ? null : gIdx)}
                                style={{
                                  display: 'flex', alignItems: 'center', gap: 5,
                                  padding: '5px 10px', flexShrink: 0,
                                  background: isOpen ? C.teal : C.tealXL, border: 'none',
                                  borderRadius: 7, cursor: 'pointer', fontSize: 10,
                                  color: isOpen ? C.white : C.teal, fontWeight: 700,
                                  fontFamily: 'inherit', transition: 'all .2s'
                                }}>
                                📈 Tren {isOpen ? '▲' : '▼'}
                              </button>
                            </div>

                            {/* Expandable: grafik + timeline detail */}
                            {isOpen && (
                              <div style={{
                                borderTop: `1px solid rgba(13,92,99,.07)`,
                                padding: '12px 14px', background: C.white
                              }}>

                                {/* Segment timeline dengan keterangan waktu & durasi */}
                                <div style={{ marginTop: 6 }}>
                                  <div style={{
                                    fontSize: 10, fontWeight: 700, color: C.slate,
                                    textTransform: 'uppercase', letterSpacing: .7, marginBottom: 6
                                  }}>
                                    Detail Perubahan Emosi
                                  </div>
                                  <EmosiTimeline sesi={r.emosiSesi} />
                                </div>

                                {/* Interpretasi ringkas */}
                                {r.emosiSesi && r.emosiSesi.length >= 2 && (() => {
                                  const first = r.emosiSesi[0].emosi;
                                  const last = r.emosiSesi[r.emosiSesi.length - 1].emosi;
                                  const improving = EMOSI_Y[last] < EMOSI_Y[first];
                                  const stuck = ['frustration', 'confusion'].includes(last) &&
                                    ['frustration', 'confusion'].includes(first);
                                  return (
                                    <div style={{
                                      marginTop: 10, padding: '7px 10px', borderRadius: 8,
                                      background: stuck ? C.redL : improving ? C.greenL : C.amberL,
                                      fontSize: 11
                                    }}>
                                      <span style={{
                                        fontWeight: 700,
                                        color: stuck ? C.red : improving ? C.green : C.orange
                                      }}>
                                        {stuck
                                          ? `⚠ Siswa terjebak dalam ${EMOSI_META[last].label} dari ${r.emosiSesi[0].jam} s/d ${r.emosiSesi[r.emosiSesi.length - 1].jam}`
                                          : improving
                                            ? `✅ Progres baik: ${EMOSI_META[first].label} (${r.emosiSesi[0].jam}) → ${EMOSI_META[last].label} (${r.emosiSesi[r.emosiSesi.length - 1].jam})`
                                            : `ℹ Mulai ${EMOSI_META[first].label} (${r.emosiSesi[0].jam}) → selesai ${EMOSI_META[last].label} (${r.emosiSesi[r.emosiSesi.length - 1].jam})`}
                                      </span>
                                    </div>
                                  );
                                })()}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 18px', borderTop: `1px solid rgba(13,92,99,.08)`, flexShrink: 0 }}>
          {recommendations[student.id] && (
            <div style={{
              background: C.amberL, borderRadius: 8, padding: '9px 12px',
              fontSize: 12, marginBottom: 10
            }}>
              <div style={{ fontWeight: 700, color: C.orange, marginBottom: 3 }}>📝 Rekomendasi Aktif</div>
              <div style={{ color: C.darkL, fontSize: 11 }}>{recommendations[student.id]}</div>
            </div>
          )}
          <Btn variant="amber"
            onClick={() => { setRecModal(student.id); setRecText(recommendations[student.id] || ''); }}
            style={{ width: '100%', justifyContent: 'center' }}>
            💬 {recommendations[student.id] ? 'Edit' : 'Beri'} Rekomendasi
          </Btn>
        </div>
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════════ */
const MonitoringSection = ({
  teacher, teacherMapel, cls, activeClass, setActiveClass,
  recommendations, recModal, setRecModal, recText, setRecText,
  recPipeline, setRecPipeline, sentToAI, setSentToAI,
  downloadModal, setDownloadModal, downloadLoading, setDownloadLoading,
  recAttachments, setRecAttachments, recUploadDragging, setRecUploadDragging,
  recFileInputRef, handleRecFileSelect, removeRecAttachment, saveRec,
  barTooltip, setBarTooltip, selectedStudent, setSelectedStudent,
}) => {
  /* ── WebSocket ──────────────────────────────────────────────── */
  const { wsStatus, liveStudents, activeCount, isDummy } = useWebSocket({
    kelasId: activeClass,
    guruId: teacher?.id || 'g1',
    enabled: true,
  });

  /* ── Anti-Cheating Violation State ──────────────────────────── */
  // violationMap: { [siswaId]: [{ detail, timestamp }, ...] }
  const [violationMap, setViolationMap] = useState({});

  // Listen custom event dari ChatSection (siswa aktif di tab yang sama)
  useEffect(() => {
    const handleSrViolation = (e) => {
      const ev = e.detail;
      const siswaId = ev.siswa?.id;
      if (!siswaId) return;

      if (ev.type === 'student_violation') {
        setViolationMap(prev => {
          const prev_ = prev[siswaId] || [];
          return {
            ...prev,
            [siswaId]: [...prev_, {
              detail: ev.payload?.detail || 'Pelanggaran',
              timestamp: ev.payload?.timestamp || ev.timestamp,
            }].slice(0, 30),
          };
        });
      }
      // student_inactive: update aktif menjadi false via liveStudents sudah handled di WS
      // namun karena ini custom event kita handle manual
      if (ev.type === 'student_inactive') {
        setViolationMap(prev => prev); // trigger re-render; aktif akan update di liveStudents
      }
    };
    window.addEventListener('sr_student_violation', handleSrViolation);
    return () => window.removeEventListener('sr_student_violation', handleSrViolation);
  }, []);

  /* ── Merge live + masterData ────────────────────────────────── */
  const studentsWithLive = STUDENTS.map(s => {
    const live = liveStudents[s.id];
    // Gabungkan violations dari dua sumber:
    // 1. live.violations — di-seed oleh useWebSocket dummy (SEED_VIOLATIONS + randomEvent)
    // 2. violationMap[s.id] — dari window.CustomEvent saat siswa aktif di tab yang sama
    const liveViolations = live?.violations || [];
    const eventViolations = violationMap[s.id] || [];
    // Merge & deduplikasi berdasarkan timestamp
    const allViolations = [...liveViolations, ...eventViolations]
      .sort((a, b) => (a.timestamp || '').localeCompare(b.timestamp || ''));
    const seen = new Set();
    const violations = allViolations.filter(v => {
      const key = `${v.detail}__${v.timestamp}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const hasViolation = violations.length > 0;

    const baseStudent = live ? {
      ...s,
      todayActive: live.aktif ?? s.todayActive,
      emotionKey: live.emosi || s.emotionKey,
      emotion: live.emosi
        ? (live.emosi.charAt(0).toUpperCase() + live.emosi.slice(1))
        : s.emotion,
      todayTopik: live.topik || s.todayTopik,
      todayQuizScore: live.lastQuiz ?? s.todayQuizScore,
      todayQuizTotal: live.lastQuizTotal ?? s.todayQuizTotal,
    } : s;

    return {
      ...baseStudent,
      violations,
      hasViolation,
      lastViolation: violations.length > 0 ? violations[violations.length - 1] : null,
      violationCount: violations.length,
    };
  });

  /* ── KPI ─────────────────────────────────────────────────────── */
  const aktifHariIni = studentsWithLive.filter(s => s.todayActive);
  const sudahQuiz = aktifHariIni.filter(s => s.todayQuizScore != null);
  const avgProgress = sudahQuiz.length > 0
    ? Math.round(
      sudahQuiz.reduce((a, s) =>
        a + (s.todayQuizScore / s.todayQuizTotal) * 100, 0)
      / sudahQuiz.length
    )
    : 0;

  /* Distribusi emosi */
  const emotionToday = { engagement: 0, boredom: 0, confusion: 0, frustration: 0 };
  aktifHariIni.forEach(s => { if (emotionToday[s.emotionKey] !== undefined) emotionToday[s.emotionKey]++; });
  const emotionMax = Math.max(...Object.values(emotionToday), 1);

  /* Smart Alerts */
  const smartAlerts = useMemo(() => generateSmartAlerts(studentsWithLive), [studentsWithLive]);

  /* Sort: aktif dulu */
  const sortedStudents = [
    ...studentsWithLive.filter(s => s.todayActive),
    ...studentsWithLive.filter(s => !s.todayActive),
  ];

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

      {/* ══════════ CENTER COLUMN ══════════ */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Header */}
        <div style={{
          padding: '12px 20px', background: C.white,
          borderBottom: `1px solid rgba(13,92,99,.08)`,
          display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0
        }}>
          <div>
            <div style={{
              fontFamily: "'Source Serif 4',serif", fontSize: 17,
              fontWeight: 600, color: C.dark
            }}>{cls?.label}</div>
            <div style={{ fontSize: 11, color: C.slate, marginTop: 1 }}>
              {teacherMapel?.icon}{' '}
              <strong style={{ color: teacherMapel?.color }}>{teacherMapel?.label}</strong>
              {' · '}
              {new Date().toLocaleDateString('id-ID', {
                weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
              })}
            </div>
          </div>
          <div style={{ flex: 1 }} />

          <button onClick={() => setDownloadModal(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px',
              background: `linear-gradient(135deg,${C.teal},${C.tealL})`,
              border: 'none', borderRadius: 99, cursor: 'pointer',
              fontFamily: 'inherit', color: C.white, fontSize: 11, fontWeight: 700
            }}>
            📥 Unduh Laporan
          </button>
        </div>

        {/* Scrollable body */}
        <div style={{
          flex: 1, overflowY: 'auto', padding: '16px 20px',
          display: 'flex', flexDirection: 'column', gap: 14
        }}>

          {/* ── 4 KPI Cards ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
            {[
              { icon: '👥', label: 'Total Siswa', value: cls?.count, sub: `Di ${cls?.label || 'kelas ini'}`, color: C.teal },
              { icon: '🟢', label: 'Aktif Hari Ini', value: aktifHariIni.length, sub: `${Math.round(aktifHariIni.length / (cls?.count || STUDENTS.length) * 100)}% dari total`, color: C.green },
              { icon: '📊', label: 'Rata-rata Progress', value: `${avgProgress}%`, sub: aktifHariIni.length > 0 ? `${aktifHariIni.length} siswa aktif` : 'Belum ada aktivitas', color: C.purple },
              { icon: '🚨', label: 'Smart Alert', value: smartAlerts.length, sub: smartAlerts.length > 0 ? 'Perlu tindak lanjut' : 'Semua aman ✓', color: smartAlerts.length > 0 ? C.red : C.green },
            ].map(s => (
              <Card key={s.label} style={{ padding: '14px' }}>
                <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
                <div style={{
                  fontSize: 10, color: C.slate, fontWeight: 600,
                  textTransform: 'uppercase', letterSpacing: .7
                }}>{s.label}</div>
                <div style={{
                  fontSize: s.value?.toString().length > 4 ? 20 : 26,
                  fontWeight: 800, color: C.dark, margin: '3px 0'
                }}>{s.value}</div>
                <div style={{ fontSize: 10, color: s.color, fontWeight: 600, lineHeight: 1.3 }}>{s.sub}</div>
              </Card>
            ))}
          </div>

          {/* ── Tabel Aktivitas Siswa ── */}
          <Card style={{ overflow: 'hidden', flex: 1, minHeight: 0 }}>
            <div style={{
              padding: '12px 16px', borderBottom: `1px solid rgba(13,92,99,.08)`,
              display: 'flex', alignItems: 'center', flexShrink: 0
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, color: C.dark }}>
                  Aktivitas Siswa Hari Ini
                  <span style={{ marginLeft: 8, fontSize: 11, color: teacherMapel?.color }}>
                    ({teacherMapel?.icon} {teacherMapel?.label})
                  </span>
                </div>
                <div style={{ fontSize: 11, color: C.slate, marginTop: 2 }}>
                  Semua nilai dari data terakhir · Siswa tidak aktif hari ini tampil dengan <strong>—</strong>
                </div>
              </div>
            </div>

            <div style={{ overflowX: 'auto', maxHeight: 360, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 2 }}>
                  <tr style={{ background: C.cream }}>
                    {['Nama Siswa', 'Terakhir Aktif', 'Nilai Quiz', 'Durasi Belajar', 'Emosi', 'Aksi'].map(h => (
                      <th key={h} style={{
                        padding: '9px 12px', textAlign: 'left', fontSize: 10,
                        fontWeight: 700, color: C.slate, textTransform: 'uppercase',
                        letterSpacing: .7, whiteSpace: 'nowrap'
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sortedStudents.map((st) => {
                    const isActive = st.todayActive;
                    const hasViolation = st.hasViolation && st.violationCount > 0;
                    // Row background: merah jika ada pelanggaran, abu jika tidak aktif, transparan jika normal
                    const rowBg = hasViolation
                      ? 'rgba(197,48,48,.04)'
                      : (!isActive && st.status === 'Perhatian'
                        ? 'rgba(229,62,62,.03)' : !isActive ? 'rgba(0,0,0,.012)' : 'transparent');
                    const rowHoverBg = hasViolation
                      ? 'rgba(197,48,48,.07)'
                      : 'rgba(13,92,99,.03)';

                    return (
                      <tr key={st.id}
                        style={{
                          borderTop: `1px solid rgba(13,92,99,.05)`,
                          background: rowBg, transition: 'background .15s',
                          // Garis kiri merah jika pelanggaran
                          ...(hasViolation ? { boxShadow: 'inset 3px 0 0 #C53030' } : {}),
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = rowHoverBg}
                        onMouseLeave={e => e.currentTarget.style.background = rowBg}>

                        {/* Nama */}
                        <td style={{ padding: '10px 12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ position: 'relative' }}>
                              <div style={{
                                width: 30, height: 30, borderRadius: '50%',
                                background: (isActive ? st.avatarBg : '#CBD5E0'),
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: '#fff', fontWeight: 700, fontSize: 10, flexShrink: 0
                              }}>
                                {st.avatar}
                              </div>
                              {isActive && !hasViolation && (
                                <span style={{
                                  position: 'absolute', bottom: -1, right: -1,
                                  width: 8, height: 8, borderRadius: '50%',
                                  background: C.green, border: '1px solid white'
                                }} />
                              )}
                              {hasViolation && (
                                <span style={{
                                  position: 'absolute', bottom: -1, right: -1,
                                  width: 8, height: 8, borderRadius: '50%',
                                  background: C.green, border: '1px solid white',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  fontSize: 7, color: '#fff', fontWeight: 800,
                                }}>
                                </span>
                              )}
                            </div>
                            <div>
                              <div style={{
                                fontWeight: 600, fontSize: 13,
                                color: hasViolation ? '#C53030' : (isActive ? C.dark : C.slate)
                              }}>
                                {st.name}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Terakhir Aktif — dari masterData */}
                        <td style={{ padding: '10px 12px' }}>
                          <span style={{
                            fontSize: 11, fontWeight: isActive ? 600 : 400,
                            color: (isActive ? C.green : C.slate)
                          }}>
                            {st.lastActive}
                          </span>
                        </td>

                        {/* Nilai Quiz — format X/10 dari masterData, '-' jika tidak aktif */}
                        <td style={{ padding: '10px 12px' }}>
                          {isActive && st.todayQuizScore != null && st.todayQuizTotal != null
                            ? (() => {
                              const pct = st.todayQuizScore / st.todayQuizTotal;
                              const col = pct >= 0.7 ? C.green : pct >= 0.5 ? C.amber : C.red;
                              return (
                                <span style={{ fontSize: 13, fontWeight: 800, color: col }}>
                                  {st.todayQuizScore}/{st.todayQuizTotal}
                                </span>
                              );
                            })()
                            : <span style={{ fontSize: 13, color: C.slate }}>—</span>
                          }
                        </td>

                        {/* Durasi */}
                        <td style={{ padding: '10px 12px' }}>
                          {isActive && st.todayStudyHours != null
                            ? <span style={{ fontSize: 12, color: C.darkL, fontWeight: 600 }}>
                              {st.todayStudyHours.toFixed(1)} jam
                            </span>
                            : <span style={{ fontSize: 13, color: C.slate }}>—</span>}
                        </td>

                        {/* Emosi */}
                        <td style={{ padding: '10px 12px' }}>
                          {isActive
                            ? <EmotionBadge emotion={st.emotion} emotionKey={st.emotionKey} />
                            : <span style={{ fontSize: 13, color: C.slate }}>—</span>}
                        </td>

                        {/* Aksi */}
                        <td style={{ padding: '10px 12px' }}>
                          <button onClick={() => setSelectedStudent(st)}
                            style={{
                              background: isActive ? C.tealXL : '#EDF2F7', border: 'none',
                              borderRadius: 7, padding: '5px 10px', fontSize: 11,
                              color: isActive ? C.teal : C.slate, fontWeight: 600,
                              cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap'
                            }}>
                            Detail →
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{
              padding: '9px 16px', borderTop: `1px solid rgba(13,92,99,.07)`,
              fontSize: 11, color: C.slate, display: 'flex', alignItems: 'center',
              justifyContent: 'space-between', flexShrink: 0
            }}>
              <span>Menampilkan {sortedStudents.length} dari {cls?.count || 6} siswa</span>
              <button style={{
                background: 'none', border: 'none', color: C.teal,
                fontWeight: 600, fontSize: 11, cursor: 'pointer'
              }}>
                Tampilkan Semua →
              </button>
            </div>
          </Card>
        </div>
      </div>

      {/* ══════════ RIGHT PANEL ══════════ */}
      <div style={{
        width: 268, background: C.white, borderLeft: `1px solid rgba(13,92,99,.1)`,
        overflowY: 'auto', flexShrink: 0, display: 'flex', flexDirection: 'column'
      }}>

        {/* ── Distribusi Emosi ── */}
        <div style={{ padding: '14px 14px 12px', borderBottom: `1px solid rgba(13,92,99,.07)` }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.dark, marginBottom: 24 }}>
            😊 Distribusi Emosi Kelas
          </div>

          {aktifHariIni.length === 0 ? (
            <div style={{ fontSize: 11, color: C.slate, textAlign: 'center', padding: '12px 0' }}>
              Belum ada siswa aktif
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 5, alignItems: 'flex-end', height: 76, marginBottom: 8 }}>
                {Object.entries(emotionToday).map(([ek, v]) => {
                  const meta = EMOSI_META[ek];
                  const barH = v === 0 ? 0 : Math.max(Math.round((v / emotionMax) * 60), 5);
                  return (
                    <div key={ek} style={{
                      flex: 1, display: 'flex', flexDirection: 'column',
                      alignItems: 'center', gap: 2
                    }}>
                      <div style={{
                        fontSize: 10, fontWeight: 800,
                        color: v > 0 ? meta.color : C.slate, lineHeight: 1
                      }}>{v}</div>
                      <div style={{
                        width: '100%', borderRadius: '3px 3px 0 0', height: barH,
                        background: v > 0 ? meta.color : '#E8EFF5',
                        minHeight: 4, transition: 'height .5s ease'
                      }} />
                      <div style={{ fontSize: 13, lineHeight: 1 }}>{meta.emoji}</div>
                      <div style={{ fontSize: 8, color: C.slate, textAlign: 'center', lineHeight: 1.2 }}>
                        {meta.label}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Dominant */}
              {(() => {
                const dom = Object.entries(emotionToday).sort((a, b) => b[1] - a[1])[0];
                if (!dom || dom[1] === 0) return null;
                const meta = EMOSI_META[dom[0]];
                return (
                  <div style={{
                    fontSize: 10, color: meta.color, fontWeight: 600,
                    background: '#F7FAFA', borderRadius: 7, padding: '5px 8px', textAlign: 'center'
                  }}>
                    {meta.emoji} Dominan: <strong>{meta.label}</strong> ({dom[1]} siswa)
                  </div>
                );
              })()}
            </>
          )}
        </div>

        {/* ── Smart Alert Feed ── */}
        <div style={{ padding: '14px 14px', flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.dark }}>🚨 Smart Alert</div>
            {smartAlerts.length > 0 && (
              <span style={{
                fontSize: 10, padding: '1px 7px', borderRadius: 99,
                background: smartAlerts.some(a => a.isViolation) ? '#FFF5F5' : C.redL,
                color: smartAlerts.some(a => a.isViolation) ? '#C53030' : C.red, fontWeight: 700,
                animation: smartAlerts.some(a => a.isViolation && a.level === 'critical') ? 'pulse 1.5s infinite' : 'none',
              }}>
                {smartAlerts.length}
              </span>
            )}
          </div>
          <div style={{ fontSize: 10, color: C.slate, marginBottom: 12 }}>
            Pelanggaran · Quiz &lt;70% · Frustrasi/Bingung &gt;10 menit
          </div>

          {smartAlerts.length === 0 ? (
            <div style={{ background: C.greenL, borderRadius: 10, padding: '14px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: 20, marginBottom: 4 }}>✅</div>
              <div style={{ fontSize: 11, color: C.green, fontWeight: 600 }}>Tidak ada kejadian kritikal</div>
              <div style={{ fontSize: 10, color: C.green, marginTop: 2 }}>Semua siswa dalam kondisi baik</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {smartAlerts.map((alert) => (
                <div key={alert.id}
                  style={{
                    borderRadius: 10,
                    border: `1px solid ${alert.color}${alert.isViolation ? '55' : '30'}`,
                    background: alert.bg, padding: '10px 12px', cursor: 'pointer',
                    transition: 'transform .15s',
                    // Violation cards: left accent bar
                    ...(alert.isViolation ? { boxShadow: `inset 3px 0 0 ${alert.color}` } : {}),
                  }}
                  onClick={() => setSelectedStudent(alert.student)}
                  onMouseEnter={e => e.currentTarget.style.transform = 'translateX(2px)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'translateX(0)'}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 16, flexShrink: 0 }}>{alert.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 11, color: C.dark, lineHeight: 1.4 }}>{alert.text}</div>
                      <div style={{ fontSize: 10, color: alert.color, fontWeight: 700, marginTop: 3 }}>
                        {alert.isViolation
                          ? (alert.level === 'critical' ? '🚫 Tindak segera — berikan teguran' : '⚠ Pantau aktivitas siswa')
                          : (alert.level === 'critical' ? '⚡ Intervensi segera' : '⚠ Perlu perhatian')
                        }
                        <span style={{ marginLeft: 6, color: C.slate, fontWeight: 400 }}>→ klik detail</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Quick rec */}
              <div style={{ marginTop: 6, paddingTop: 10, borderTop: `1px solid rgba(13,92,99,.07)` }}>
                <div style={{
                  fontSize: 10, color: C.slate, fontWeight: 700,
                  textTransform: 'uppercase', letterSpacing: .7, marginBottom: 8
                }}>
                  Beri Rekomendasi
                </div>
                {smartAlerts.slice(0, 3).map(alert => (
                  <div key={`rec-${alert.id}`}
                    style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 7 }}>
                    <div style={{
                      width: 22, height: 22, borderRadius: '50%',
                      background: alert.student.avatarBg || C.teal,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#fff', fontWeight: 700, fontSize: 8, flexShrink: 0
                    }}>
                      {alert.student.avatar}
                    </div>
                    <div style={{ fontSize: 11, color: C.dark, flex: 1, fontWeight: 600 }}>
                      {alert.student.name}
                    </div>
                    <button
                      onClick={() => { setRecModal(alert.student.id); setRecText(recommendations?.[alert.student.id] || ''); }}
                      style={{
                        background: C.amberL, border: 'none', borderRadius: 6,
                        padding: '3px 8px', fontSize: 10, color: C.orange,
                        fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit'
                      }}>
                      💬 Rec
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Student Detail Drawer ── */}
      {selectedStudent && (
        <StudentDrawer
          student={selectedStudent}
          recommendations={recommendations}
          setRecModal={setRecModal}
          setRecText={setRecText}
          onClose={() => setSelectedStudent(null)}
        />
      )}

      {/* ── Modal Rekomendasi ── */}
      {recModal && (() => {
        const s = STUDENTS.find(x => x.id === recModal);
        if (!s) return null;
        return (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(26,35,50,.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 999, backdropFilter: 'blur(3px)'
          }}
            onClick={() => setRecModal(null)}>
            <div className="bounce-in" onClick={e => e.stopPropagation()}
              style={{
                background: C.white, borderRadius: 16, padding: 28,
                width: 500, maxHeight: '90vh', overflowY: 'auto',
                boxShadow: '0 20px 60px rgba(0,0,0,.2)'
              }}>
              <div style={{ fontSize: 20, marginBottom: 4 }}>💬</div>
              <div style={{
                fontFamily: "'Source Serif 4',serif", fontSize: 18,
                fontWeight: 600, color: C.dark, marginBottom: 4
              }}>Beri Rekomendasi</div>
              <div style={{ fontSize: 13, color: C.darkL, marginBottom: 12 }}>
                untuk <strong>{s.name}</strong> — {teacherMapel?.icon} {teacherMapel?.label}
              </div>
              <div style={{
                background: C.tealXL, borderRadius: 10, padding: '10px 14px',
                marginBottom: 12, fontSize: 12, color: C.teal
              }}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>🤖 Saran dari Sistem AI:</div>
                Siswa perlu pendekatan visual pada sub-topik{' '}
                <strong>{teacherMapel?.subs?.[0] || 'materi ini'}</strong>.
                Disarankan mode eksplorasi game untuk membangun konsep dasar.
              </div>
              <textarea value={recText} onChange={e => setRecText(e.target.value)}
                placeholder="Tulis rekomendasi guru... (akan diteruskan ke AI sebagai konteks belajar siswa)"
                rows={3}
                style={{
                  width: '100%', padding: '10px 12px',
                  border: `1.5px solid ${C.tealXL}`, borderRadius: 9,
                  fontSize: 13, outline: 'none', resize: 'none',
                  fontFamily: 'inherit', marginBottom: 12
                }}
                onFocus={e => e.target.style.borderColor = C.teal}
                onBlur={e => e.target.style.borderColor = C.tealXL} />

              {/* Upload lampiran */}
              <div style={{ marginBottom: 14 }}>
                <div style={{
                  fontSize: 11, fontWeight: 700, color: C.slate,
                  textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8
                }}>
                  📎 Lampiran Materi (opsional)
                </div>
                <div
                  onDragOver={e => { e.preventDefault(); setRecUploadDragging(true); }}
                  onDragLeave={() => setRecUploadDragging(false)}
                  onDrop={e => { e.preventDefault(); setRecUploadDragging(false); handleRecFileSelect(e.dataTransfer.files, s.id); }}
                  onClick={() => recFileInputRef.current?.click()}
                  style={{
                    border: `2px dashed ${recUploadDragging ? C.teal : C.tealXL}`,
                    borderRadius: 10, padding: '14px 16px', textAlign: 'center',
                    cursor: 'pointer', background: recUploadDragging ? C.tealXL : '#FAFEFF',
                    transition: 'all .2s', marginBottom: 8
                  }}>
                  <input ref={recFileInputRef} type="file" multiple
                    accept=".jpg,.jpeg,.png,.pdf,.docx,.doc,.xlsx,.mp4"
                    style={{ display: 'none' }}
                    onChange={e => handleRecFileSelect(e.target.files, s.id)} />
                  <div style={{ fontSize: 22, marginBottom: 4 }}>📂</div>
                  <div style={{ fontSize: 12, color: C.tealL, fontWeight: 600 }}>
                    {recUploadDragging ? 'Lepaskan untuk upload' : 'Klik atau drag & drop file'}
                  </div>
                  <div style={{ fontSize: 10, color: C.slate, marginTop: 3 }}>
                    PDF, Word, Excel, Gambar, Video · Maks 5 file
                  </div>
                </div>
                {(recAttachments[s.id] || []).length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {(recAttachments[s.id] || []).map((f, i) => {
                      const extIcon = {
                        pdf: '📄', docx: '📝', doc: '📝', xlsx: '📊',
                        jpg: '🖼️', jpeg: '🖼️', png: '🖼️', mp4: '🎬',
                      }[f.ext] || '📎';
                      return (
                        <div key={i} style={{
                          display: 'flex', alignItems: 'center', gap: 8,
                          padding: '7px 10px', background: C.cream, borderRadius: 8,
                          border: `1px solid ${C.tealXL}`
                        }}>
                          <span style={{ fontSize: 14 }}>{extIcon}</span>
                          <div style={{ flex: 1, overflow: 'hidden' }}>
                            <div style={{
                              fontSize: 12, fontWeight: 600, color: C.dark,
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                            }}>
                              {f.name}
                            </div>
                            <div style={{ fontSize: 10, color: C.slate }}>{f.size}</div>
                          </div>
                          <button onClick={() => removeRecAttachment(s.id, i)}
                            style={{
                              background: 'none', border: 'none',
                              color: C.slate, cursor: 'pointer', fontSize: 14
                            }}>✕</button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <Btn variant="ghost" onClick={() => { setRecModal(null); setRecText(''); }}
                  style={{ flex: 1, justifyContent: 'center' }}>Batal</Btn>
                <Btn variant="amber" onClick={() => saveRec(s.id)}
                  style={{ flex: 1, justifyContent: 'center' }}>💾 Simpan</Btn>
              </div>
              {recommendations[s.id] && (
                <div style={{
                  marginTop: 10, background: C.greenL, borderRadius: 8,
                  padding: '8px 12px', fontSize: 12, color: C.green
                }}>
                  ✅ Tersimpan: "{recommendations[s.id]}"
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ── Modal Download ── */}
      {downloadModal && (
        <DownloadModal
          cls={cls}
          teacherMapel={teacherMapel}
          studentsWithLive={studentsWithLive}
          onClose={() => setDownloadModal(false)}
        />
      )}
    </div>
  );
};

export default MonitoringSection;