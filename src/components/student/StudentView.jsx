/**
 * SR MVP — StudentView Shell (REVISED)
 * src/components/student/StudentView.jsx
 *
 * Perubahan:
 *  - Kamera: camGranted state dikelola di sini, di-reset saat buka chat baru
 *  - recentActivity + addRecentActivity → diteruskan ke Dashboard & Chat
 *  - openChatWithWebcam: dipakai oleh "Mulai Belajar" & "Lanjutkan"
 *    → set chatMateri + reset camGranted → navigasi ke chat
 *  - Hapus showCamModal (modal kamera sekarang inside ChatSection)
 */
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useStudentStore } from '../../stores/studentStore';
import { Btn } from '../shared/UI';
import ChangePasswordModal from '../shared/ChangePasswordModal';
import { C } from '../../styles/tokens';
import { CONF_CONTENT_INIT, PROGRESS_DATA_INIT, DUMMY_MESSAGES } from '../../data/masterData';
import DashboardSection from './sections/DashboardSection';
import ProgressSection from './sections/ProgressSection';
import SearchSection from './sections/SearchSection';
import GameSection from './sections/GameSection';
import ChatSection from './sections/ChatSection';
import ProfileSection from './sections/ProfileSection';

const makeKey = (mapelId, sub) => `${mapelId}__${sub}`;

const CamMicModal = ({ camPendingMateri, onConfirm, onDeny }) => {
  const [status, setStatus] = useState('idle'); // idle | requesting | granted | denied | partial
  const [deniedList, setDeniedList] = useState([]);

  const requestPermissions = async () => {
    setStatus('requesting');
    try {
      // Minta kamera + mic sekaligus dalam satu getUserMedia call
      // Browser akan tampilkan satu permission dialog untuk keduanya
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setStatus('granted');
      // Tunggu sebentar agar siswa lihat feedback "diizinkan" sebelum lanjut
      setTimeout(() => onConfirm(stream), 800);
    } catch (err) {
      // NotAllowedError = user deny, NotFoundError = device tidak ada
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        // Coba deteksi mana yang ditolak dengan request terpisah
        const denied = [];
        try { await navigator.mediaDevices.getUserMedia({ video: true }); }
        catch { denied.push('Kamera'); }
        try { await navigator.mediaDevices.getUserMedia({ audio: true }); }
        catch { denied.push('Mikrofon'); }
        setDeniedList(denied.length > 0 ? denied : ['Kamera', 'Mikrofon']);
        setStatus('denied');
      } else if (err.name === 'NotFoundError') {
        setDeniedList(['Perangkat tidak ditemukan']);
        setStatus('denied');
      } else {
        setStatus('denied');
        setDeniedList(['Terjadi kesalahan tidak terduga']);
      }
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(26,35,50,.65)',
      backdropFilter: 'blur(5px)', zIndex: 700,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
    }}>
      <div className="bounce-in" style={{
        background: C.white, borderRadius: 22, width: 420, padding: 32,
        boxShadow: '0 28px 64px rgba(0,0,0,.28)',
      }}>

        {/* ── Idle / Requesting ── */}
        {(status === 'idle' || status === 'requesting') && (<>
          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <div style={{ fontSize: 52, marginBottom: 12 }}>
              {status === 'requesting' ? '⏳' : '📷🎙'}
            </div>
            <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 19, fontWeight: 700, color: C.dark, marginBottom: 8 }}>
              {status === 'requesting' ? 'Menunggu izin browser...' : 'Izinkan Akses Kamera & Mikrofon'}
            </div>
            <div style={{ fontSize: 13, color: C.darkL, lineHeight: 1.65 }}>
              {status === 'requesting'
                ? 'Periksa notifikasi izin di bagian atas browser kamu, lalu klik "Izinkan".'
                : <>Mentor AI membutuhkan kamera & mikrofon untuk sesi belajar{' '}
                  <strong style={{ color: C.teal }}>{camPendingMateri?.subMateri || camPendingMateri?.mapelLabel || 'ini'}</strong>.</>
              }
            </div>
          </div>

          {/* Daftar izin yang diminta */}
          {status === 'idle' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
              {[
                { icon: '📷', label: 'Kamera', desc: 'Deteksi emosi belajar secara real-time' },
                { icon: '🎙', label: 'Mikrofon', desc: 'Input suara untuk chat dengan Mentor AI' },
              ].map(item => (
                <div key={item.label} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  background: C.tealXL, borderRadius: 10, padding: '10px 14px',
                }}>
                  <span style={{ fontSize: 22, flexShrink: 0 }}>{item.icon}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: C.dark }}>{item.label}</div>
                    <div style={{ fontSize: 11, color: C.darkL }}>{item.desc}</div>
                  </div>
                  <span style={{ marginLeft: 'auto', fontSize: 10, color: C.teal, fontWeight: 700 }}>Diperlukan</span>
                </div>
              ))}
              <div style={{ background: C.cream, borderRadius: 10, padding: '9px 14px', fontSize: 11, color: C.slate, lineHeight: 1.6 }}>
                🔒 Semua media <strong>otomatis mati</strong> saat keluar sesi.
              </div>
            </div>
          )}

          {/* Spinner saat requesting */}
          {status === 'requesting' && (
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
              <div style={{ width: 40, height: 40, border: `4px solid ${C.tealXL}`, borderTopColor: C.teal, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
            </div>
          )}

          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={onDeny} disabled={status === 'requesting'}
              style={{ flex: 1, padding: '10px', borderRadius: 10, border: `1px solid ${C.tealXL}`, background: 'none', color: C.darkL, fontWeight: 600, fontSize: 13, cursor: status === 'requesting' ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: status === 'requesting' ? .4 : 1 }}>
              Tidak Sekarang
            </button>
            {status === 'idle' && (
              <button onClick={requestPermissions}
                style={{ flex: 2, padding: '10px', borderRadius: 10, border: 'none', background: `linear-gradient(135deg,${C.amber},#f5b942)`, color: C.dark, fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 14px rgba(244,164,53,.4)' }}>
                📷🎙 Izinkan & Mulai Belajar
              </button>
            )}
          </div>
        </>)}

        {/* ── Granted ── */}
        {status === 'granted' && (
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <div style={{ fontSize: 60, marginBottom: 14 }}>✅</div>
            <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 19, fontWeight: 700, color: C.green, marginBottom: 8 }}>
              Izin Diberikan!
            </div>
            <div style={{ fontSize: 13, color: C.darkL }}>Memulai sesi belajar...</div>
            <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center', gap: 16, fontSize: 13, color: C.green, fontWeight: 600 }}>
              <span>📷 Kamera ✓</span>
              <span>🎙 Mikrofon ✓</span>
            </div>
          </div>
        )}

        {/* ── Denied ── */}
        {status === 'denied' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 52, marginBottom: 12 }}>⛔</div>
            <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 18, fontWeight: 700, color: C.red, marginBottom: 8 }}>
              Izin Ditolak
            </div>
            <div style={{ background: '#FFF5F5', borderRadius: 10, padding: '12px 16px', marginBottom: 18, textAlign: 'left' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.red, marginBottom: 6 }}>Akses ditolak untuk:</div>
              {deniedList.map(d => (
                <div key={d} style={{ fontSize: 12, color: C.darkL, display: 'flex', gap: 7, alignItems: 'center', marginBottom: 3 }}>
                  <span style={{ color: C.red }}>✕</span> {d}
                </div>
              ))}
            </div>
            <div style={{ fontSize: 12, color: C.slate, lineHeight: 1.7, marginBottom: 20 }}>
              Buka <strong>Pengaturan Browser → Privasi → Izin Situs</strong>,
              aktifkan kamera & mikrofon untuk halaman ini, lalu coba lagi.
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={onDeny}
                style={{ flex: 1, padding: '10px', borderRadius: 10, border: `1px solid ${C.tealXL}`, background: 'none', color: C.darkL, fontWeight: 600, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                Batal
              </button>
              <button onClick={() => setStatus('idle')}
                style={{ flex: 2, padding: '10px', borderRadius: 10, border: 'none', background: C.teal, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                🔄 Coba Lagi
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const StudentView = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  // Ambil pretestResult dari navigation state (dikirim oleh PretestPage)
  const pretestResult = location.state?.pretestResult || null;

  const onNavigate = (screen) => {
    if (screen === 'login') { logout(); navigate('/login', { replace: true }); return; }
    if (screen === 'teacher') { navigate('/guru'); return; }
    if (screen === 'dashboard' || screen === 'student') { navigate('/siswa'); return; }
  };

  /* ── Navigation ─────────────────────────────────────────────── */
  const [activePage, setActivePage] = useState('dashboard');

  /* ── Chat state ─────────────────────────────────────────────── */
  const [chatMateri, setChatMateri] = useState(null);
  // msgsByKey: key adalah mapelId__subMateri (untuk topik) atau mapel__mapelId (untuk greeting mapel)
  // DUMMY_MESSAGES sudah menggunakan format key yang benar, di-merge di sini sebagai riwayat awal
  const [msgsByKey, setMsgsByKey] = useState({ ...DUMMY_MESSAGES });
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const messagesEnd = useRef(null);
  const chatFileRef = useRef(null);
  const [chatAttachments, setChatAttachments] = useState([]);

  /* ── Content / quiz state ───────────────────────────────────── */
  const [confContent, setConfContent] = useState(CONF_CONTENT_INIT);
  const [confOverlay, setConfOverlay] = useState(null);
  const [confGenerating, setConfGenerating] = useState(false);
  const [flashIdx, setFlashIdx] = useState(0);
  const [flashFlipped, setFlashFlipped] = useState(false);
  const [quizActive, setQuizActive] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const {
    markTopicOngoing,
    progressData,           // ← dari store
    setProgressData,        // ← dari store
  } = useStudentStore();

  // Tambahkan state baru (dekat state lainnya)
  const [gameActive, setGameActive] = useState(false);

  /* ── Camera (inside ChatSection) ────────────────────────────── */
  const [camGranted, setCamGranted] = useState(false);
  const [camPendingMateri, setCamPendingMateri] = useState(null);
  const [showCamModal, setShowCamModal] = useState(false);

  /* ── Recent activity (dashboard) ────────────────────────────── */
  const [recentActivity, setRecentActivity] = useState([]);
  const addRecentActivity = (entry) => {
    setRecentActivity(prev => [entry, ...prev].slice(0, 20));
  };

  /* ── Search ─────────────────────────────────────────────────── */
  const [searchQ, setSearchQ] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searchConfirmTopic, setSearchConfirmTopic] = useState(null);
  const [searchGenerating, setSearchGenerating] = useState(false);
  const [searchGenDone, setSearchGenDone] = useState(false);

  /* ── Misc modals ─────────────────────────────────────────────── */
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [pwdToast, setPwdToast] = useState(false);

  useEffect(() => { messagesEnd.current?.scrollIntoView({ behavior: "smooth" }); }, [msgsByKey, typing, chatMateri]);
  /* ── Open chat with webcam flow ─────────────────────────────── */

  // Dipanggil oleh "Mulai Belajar" (dari rekomendasi) & "Lanjutkan" (dari progress).
  // materiOrMapel: { mapelId, mapelLabel, mapelIcon, mapelColor, [subMateri] }
  const openChatWithWebcam = (materiOrMapel) => {
    setCamPendingMateri(materiOrMapel);
    setShowCamModal(true);
  };

  const startChat = (materiOrMapel) => {
    // Minta masuk fullscreen — browser membutuhkan user gesture, tombol ini menjadi triggernya
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {
        // Jika gagal/ditolak, lanjutkan saja — ChatSection akan menangani dengan warning
      });
    }
    markTopicOngoing(materiOrMapel);
    setChatMateri(materiOrMapel);
    setCamGranted(true);
    setActivePage("chat");
    setQuizActive(false);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setConfOverlay(null);
    // Pesan pembuka topik akan diinisialisasi di ChatSection via getOpeningMessage()
    // jika belum ada di msgsByKey — tidak perlu pre-populate di sini
  };

  /* ── Nav items ───────────────────────────────────────────────── */
  const navItems = [
    { id: 'dashboard', icon: '🏠', label: 'Dashboard' },
    { id: 'progress', icon: '📈', label: 'Progress Belajar' },
    { id: 'search', icon: '🔍', label: 'Cari Topik' },
    { id: 'game', icon: '🎮', label: 'Game Edukasi' },
    { id: 'profile', icon: '👤', label: 'Profil' },
  ];

  const sharedChat = {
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
  };

  return (
    <>
      <div style={{ display: 'flex', height: '100vh', background: C.cream, overflow: 'hidden' }}>

        {/* ── Sidebar (hidden during chat) ── */}
        {activePage !== 'chat' && !gameActive && (
          <div style={{ width: 210, background: C.dark, display: 'flex', flexDirection: 'column', flexShrink: 0, overflow: 'hidden' }}>
            {/* Logo */}
            <div style={{ padding: '14px 16px', borderBottom: '1px solid rgba(255,255,255,.07)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 20 }}>🏫</span>
              <div>
                <div style={{ color: C.white, fontWeight: 700, fontSize: 13 }}>Sekolah Rakyat</div>
                <div style={{ color: 'rgba(255,255,255,.4)', fontSize: 9 }}>Portal Siswa</div>
              </div>
            </div>

            {/* User info — klik untuk buka profil */}
            <div
              onClick={() => setActivePage('profile')}
              style={{ padding: '14px', borderBottom: '1px solid rgba(255,255,255,.07)', cursor: 'pointer' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,.04)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: `linear-gradient(135deg,${C.teal},${C.tealL})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 14, border: `2px solid ${activePage === 'profile' ? C.amber : 'rgba(244,164,53,.4)'}`, flexShrink: 0 }}>BS</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: C.white, fontWeight: 700, fontSize: 13 }}>Budi Santoso</div>
                  <div style={{ color: 'rgba(255,255,255,.4)', fontSize: 10, marginTop: 1 }}>SR Kota Malang</div>
                  <div style={{ color: 'rgba(255,255,255,.35)', fontSize: 10 }}>Kelas X IPA 1</div>
                </div>
                <span style={{ color: 'rgba(255,255,255,.3)', fontSize: 10 }}>›</span>
              </div>
            </div>

            {/* Nav items */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '8px 6px' }}>
              {navItems.map(item => (
                <button key={item.id} onClick={() => { setActivePage(item.id); setGameActive(false); }}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 9, padding: '9px 10px', background: activePage === item.id ? 'rgba(13,92,99,.5)' : 'transparent', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', marginBottom: 2, transition: 'all .15s' }}
                  onMouseEnter={e => { if (activePage !== item.id) e.currentTarget.style.background = 'rgba(255,255,255,.06)'; }}
                  onMouseLeave={e => { if (activePage !== item.id) e.currentTarget.style.background = 'transparent'; }}>
                  <span style={{ fontSize: 15 }}>{item.icon}</span>
                  <span style={{ fontSize: 12, fontWeight: activePage === item.id ? 700 : 400, color: activePage === item.id ? C.white : 'rgba(255,255,255,.55)' }}>{item.label}</span>
                  {activePage === item.id && <span style={{ marginLeft: 'auto', width: 4, height: 4, borderRadius: '50%', background: C.amber }} />}
                </button>
              ))}
            </div>

            {/* Footer */}
            <div style={{ padding: '6px 8px 8px', borderTop: '1px solid rgba(255,255,255,.07)', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <button onClick={() => onNavigate('login')}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', background: 'rgba(229,62,62,.12)', border: '1px solid rgba(229,62,62,.2)', borderRadius: 8, color: 'rgba(229,62,62,.75)', fontSize: 11, cursor: 'pointer', fontFamily: 'inherit' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(229,62,62,.22)'; e.currentTarget.style.color = '#E53E3E'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(229,62,62,.12)'; e.currentTarget.style.color = 'rgba(229,62,62,.75)'; }}>
                <span>🚪</span> Keluar / Logout
              </button>
            </div>
          </div>
        )}

        {/* ── Main content ── */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', width: '100%' }}>
          {activePage === 'dashboard' && (
            <DashboardSection
              progressData={progressData}
              setActivePage={setActivePage}
              openChatWithWebcam={openChatWithWebcam}
              recentActivity={recentActivity}
              pretestResult={pretestResult}
            />
          )}
          {activePage === 'progress' && (
            <ProgressSection
              progressData={progressData}
              openChatWithWebcam={openChatWithWebcam}
            />
          )}
          {activePage === 'search' && (
            <SearchSection
              progressData={progressData} openChatWithWebcam={openChatWithWebcam} setActivePage={setActivePage}
              searchQ={searchQ} setSearchQ={setSearchQ}
              searchResult={searchResult} setSearchResult={setSearchResult}
              searchConfirmTopic={searchConfirmTopic} setSearchConfirmTopic={setSearchConfirmTopic}
              searchGenerating={searchGenerating} setSearchGenerating={setSearchGenerating}
              searchGenDone={searchGenDone} setSearchGenDone={setSearchGenDone}
            />
          )}
          {activePage === 'game' && (
            <GameSection
              onGameActiveChange={setGameActive}
              onGameComplete={(game) => addRecentActivity({
                type: 'game',
                mapelIcon: game.mapelIcon,
                mapelColor: game.mapelColor,
                label: `Menyelesaikan game ${game.nama}`,
                ts: Date.now(),
              })}
            />
          )}
          {activePage === 'chat' && <ChatSection {...sharedChat} />}
          {activePage === 'profile' && (
            <ProfileSection
              progressData={progressData}
              onChangePwd={() => setShowChangePwd(true)}
            />
          )}
        </div>
      </div>

      {/* ── Popup Kamera — sederhana, tanpa scan/frame ── */}
      {showCamModal && (
        <CamMicModal
          camPendingMateri={camPendingMateri}
          onConfirm={(stream) => {
            setShowCamModal(false);
            if (camPendingMateri) {
              // Stream TIDAK di-stop di sini — diserahkan ke useWebcamEmotion via startChat
              // useWebcamEmotion akan re-use atau request ulang lewat requestPermission
              // Track akan di-stop otomatis saat stopCapture() dipanggil saat keluar chatbot
              startChat(camPendingMateri, stream);
              setCamPendingMateri(null);
            }
          }}
          onDeny={() => { setShowCamModal(false); setCamPendingMateri(null); }}
        />
      )}

      {/* ── Change Password Modal ── */}
      {showChangePwd && (
        <ChangePasswordModal
          role="siswa" userName="Budi Santoso"
          onClose={() => setShowChangePwd(false)}
          onSuccess={() => { setPwdToast(true); setTimeout(() => setPwdToast(false), 3500); }}
        />
      )}

      {/* ── Toast ── */}
      {pwdToast && (
        <div className="bounce-in" style={{ position: 'fixed', bottom: 28, left: '50%', transform: 'translateX(-50%)', background: C.green, color: '#fff', borderRadius: 99, padding: '10px 22px', fontSize: 13, fontWeight: 700, zIndex: 9999 }}>
          ✅ Password berhasil diubah!
        </div>
      )}
    </>
  );
};

export default StudentView;