/**
 * SR MVP — ProfileSection (Siswa)
 * src/components/student/sections/ProfileSection.jsx
 *
 * Disederhanakan:
 *  - Hanya header profil + leaderboard (tanpa tab)
 *  - Dihapus: stat row, AI mentor insight, minat belajar, emosi dominan, riwayat belajar
 */
import { C } from '../../../styles/tokens';
import ChangePasswordModal from '../../shared/ChangePasswordModal';
import {
    STUDENTS,
    ADMIN_SISWA_INIT,
    ADMIN_KELAS_INIT,
} from '../../../data/masterData';

/* ── Siswa yang login (hardcoded Budi Santoso = s9) ── */
const CURRENT_STUDENT_ID = 's9';

/* ── Helper: hitung total quizScore dari riwayat ──── */
const getTotalScore = (student) =>
    (student.riwayat || []).reduce((sum, r) => sum + (r.quiz || 0), 0);

/* ── Leaderboard ── */
const PODIUM_CONFIG = [
    { rank: 2, medal: '🥈', height: 72, label: '2nd', labelColor: '#8899AA', bg: 'rgba(136,153,170,.15)', border: 'rgba(136,153,170,.3)' },
    { rank: 1, medal: '🥇', height: 90, label: '1st', labelColor: '#F4A435', bg: 'rgba(244,164,53,.12)', border: 'rgba(244,164,53,.4)' },
    { rank: 3, medal: '🥉', height: 58, label: '3rd', labelColor: '#CD7F32', bg: 'rgba(205,127,50,.12)', border: 'rgba(205,127,50,.3)' },
];

/* ── Ambil data leaderboard dari STUDENTS (kelas k1 = X IPA 1) ── */
const buildLeaderboard = () => {
    const kelasK1Students = STUDENTS.filter(s =>
        ADMIN_SISWA_INIT.find(a => a.id === s.id && a.kelasId === 'k1')
    );
    return kelasK1Students
        .map(s => ({ ...s, totalScore: getTotalScore(s) }))
        .sort((a, b) => b.totalScore - a.totalScore)
        .map((s, idx) => ({ ...s, rank: idx + 1 }));
};

const AvatarCircle = ({ student, size = 44, showBorder = false, borderColor = C.amber }) => (
    <div style={{
        width: size, height: size, borderRadius: '50%',
        background: student.avatarBg || C.teal,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#fff', fontWeight: 800, fontSize: size * 0.28,
        border: showBorder ? `2.5px solid ${borderColor}` : 'none',
        flexShrink: 0,
        boxShadow: showBorder ? `0 0 0 3px ${borderColor}33` : 'none',
    }}>{student.avatar}</div>
);

const PodiumCard = ({ entry, config, isCurrentUser }) => (
    <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
        flex: config.rank === 1 ? 1.1 : 1,
    }}>
        <div style={{ fontSize: 22 }}>{config.medal}</div>
        <div style={{ position: 'relative' }}>
            <AvatarCircle student={entry} size={config.rank === 1 ? 56 : 46} showBorder borderColor={config.rank === 1 ? C.amber : config.border.replace('0.3)', '0.8)')} />
            {isCurrentUser && (
                <div style={{
                    position: 'absolute', bottom: -2, right: -2,
                    background: C.teal, color: '#fff', fontSize: 7, fontWeight: 800,
                    padding: '2px 4px', borderRadius: 99, border: '1.5px solid #fff',
                }}>Kamu</div>
            )}
        </div>
        <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.white, lineHeight: 1.3, maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.name.split(' ')[0]}</div>
            <div style={{ fontSize: 13, fontWeight: 800, color: config.labelColor }}>{entry.totalScore} poin</div>
        </div>
        <div style={{
            width: '100%', height: config.height,
            background: config.bg, border: `1.5px solid ${config.border}`,
            borderRadius: '8px 8px 0 0',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, fontWeight: 900, color: config.labelColor,
        }}>{config.label}</div>
    </div>
);

const ProfileSection = ({ progressData, onChangePwd }) => {
    /* ── Ambil data siswa saat ini ── */
    const adminData = ADMIN_SISWA_INIT.find(s => s.id === CURRENT_STUDENT_ID);
    const kelasData = ADMIN_KELAS_INIT.find(k => k.id === adminData?.kelasId);

    /* ── Leaderboard ── */
    const leaderboard = buildLeaderboard();
    const myRank = leaderboard.find(s => s.id === CURRENT_STUDENT_ID);
    const top3 = leaderboard.slice(0, 3);

    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: C.cream }}>

            {/* ── Header Profil ── */}
            <div style={{
                padding: '20px 28px 24px',
                background: `linear-gradient(135deg, ${C.dark} 0%, ${C.darkM} 100%)`,
                flexShrink: 0,
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                    <div style={{ position: 'relative' }}>
                        <div style={{
                            width: 72, height: 72, borderRadius: '50%',
                            background: `${adminData?.avatarBg || C.teal}`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: '#fff', fontWeight: 900, fontSize: 26,
                            border: `3px solid ${C.amber}`,
                            boxShadow: `0 0 0 4px ${C.amber}33, 0 8px 24px rgba(0,0,0,.4)`,
                        }}>{adminData?.avatar || 'BS'}</div>
                        <div style={{
                            position: 'absolute', bottom: 0, right: 0,
                            background: C.green, borderRadius: '50%', width: 16, height: 16,
                            border: '2px solid #1A2332', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 8,
                        }}>✓</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ color: C.amber, fontSize: 10, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 3 }}>Profil Siswa</div>
                        <div style={{ color: C.white, fontWeight: 800, fontSize: 20, lineHeight: 1.1, marginBottom: 4 }}>{adminData?.nama || 'Budi Santoso'}</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px' }}>
                            <span style={{ color: 'rgba(255,255,255,.55)', fontSize: 11 }}>NIS: <strong style={{ color: 'rgba(255,255,255,.8)' }}>{adminData?.nis}</strong></span>
                            <span style={{ color: 'rgba(255,255,255,.55)', fontSize: 11 }}>{kelasData?.nama || 'X IPA 1'}</span>
                            <span style={{ color: 'rgba(255,255,255,.55)', fontSize: 11 }}>Bergabung {adminData?.bergabung}</span>
                            <span style={{ color: 'rgba(255,255,255,.55)', fontSize: 11 }}>✉️ {adminData?.email}</span>
                        </div>
                    </div>
                    <button
                        onClick={onChangePwd}
                        style={{
                            display: 'flex', alignItems: 'center', gap: 6,
                            padding: '6px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,.15)',
                            background: 'rgba(255,255,255,.07)', color: 'rgba(255,255,255,.6)',
                            fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                            transition: 'all .15s', whiteSpace: 'nowrap', flexShrink: 0,
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,.14)'; e.currentTarget.style.color = 'rgba(255,255,255,.9)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,.07)'; e.currentTarget.style.color = 'rgba(255,255,255,.6)'; }}
                    >
                        🔐 Ganti Password
                    </button>
                </div>
            </div>

            {/* ── Leaderboard Content ── */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
                <div style={{ display: 'flex', flexDirection: 'row', gap: 20 }}>
                    <div style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: 16 }}>

                        {/* ── Podium Top 3 ── */}
                        {leaderboard.length >= 3 && (
                            <div style={{
                                background: `linear-gradient(160deg, ${C.dark} 0%, ${C.darkM} 100%)`,
                                borderRadius: 18, padding: '24px 20px 0',
                                border: `1px solid rgba(244,164,53,.2)`,
                                overflow: 'hidden',
                            }}>
                                <div style={{ textAlign: 'center', marginBottom: 20 }}>
                                    <span style={{ fontSize: 20 }}>🏆</span>
                                    <span style={{ color: C.amber, fontWeight: 800, fontSize: 14, marginLeft: 6 }}>Papan Peringkat</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, justifyContent: 'center' }}>
                                    {PODIUM_CONFIG.map(cfg => {
                                        const entry = leaderboard[cfg.rank - 1];
                                        if (!entry) return null;
                                        const isMe = entry.id === CURRENT_STUDENT_ID;
                                        return <PodiumCard key={cfg.rank} entry={entry} config={cfg} isCurrentUser={isMe} />;
                                    })}
                                </div>
                            </div>
                        )}

                        {/* ── Status Posisimu ── */}
                        {myRank && (
                            <div style={{
                                background: `linear-gradient(135deg, ${C.teal}22, ${C.tealL}18)`,
                                borderRadius: 14, padding: '16px 20px',
                                border: `2px solid ${C.teal}40`,
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                    <div style={{ fontSize: 28 }}>
                                        {myRank.rank === 1 ? '🥇' : myRank.rank === 2 ? '🥈' : myRank.rank === 3 ? '🥉' : '🎖️'}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: 11, color: C.teal, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 2 }}>📍 Posisimu Sekarang</div>
                                        <div style={{ fontSize: 15, fontWeight: 800, color: C.dark }}>
                                            Peringkat #{myRank.rank} dari {leaderboard.length} siswa
                                        </div>
                                        <div style={{ fontSize: 11, color: C.darkL, marginTop: 2 }}>
                                            {myRank.rank === 1
                                                ? 'Kamu di puncak! Pertahankan terus. 🌟'
                                                : myRank.rank <= 3
                                                    ? `Hanya ${leaderboard[0].totalScore - myRank.totalScore} poin dari peringkat 1!`
                                                    : `${leaderboard[myRank.rank - 2]?.totalScore - myRank.totalScore} poin lagi untuk naik ke peringkat ${myRank.rank - 1}!`}
                                        </div>
                                    </div>
                                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                        <div style={{ fontSize: 22, fontWeight: 900, color: C.teal }}>{myRank.totalScore}</div>
                                        <div style={{ fontSize: 10, color: C.slate }}>total poin</div>
                                    </div>
                                </div>

                                {/* Progress bar menuju rank atas */}
                                {myRank.rank > 1 && (() => {
                                    const above = leaderboard[myRank.rank - 2];
                                    const below = leaderboard[myRank.rank] || { totalScore: 0 };
                                    const range = above.totalScore - below.totalScore;
                                    const progress = range > 0 ? Math.round(((myRank.totalScore - below.totalScore) / range) * 100) : 100;
                                    return (
                                        <div style={{ marginTop: 12 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: C.slate, marginBottom: 4 }}>
                                                <span>Peringkat #{myRank.rank}</span>
                                                <span>Peringkat #{myRank.rank - 1}</span>
                                            </div>
                                            <div style={{ height: 6, background: `${C.teal}20`, borderRadius: 99, overflow: 'hidden' }}>
                                                <div style={{
                                                    height: '100%', width: `${progress}%`,
                                                    background: `linear-gradient(90deg, ${C.teal}, ${C.tealL})`,
                                                    borderRadius: 99, transition: 'width 1s ease',
                                                }} />
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>
                        )}
                    </div>

                    {/* ── Tabel Peringkat ── */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                        <div style={{ background: C.white, borderRadius: 14, overflow: 'hidden', border: `1px solid ${C.tealXL}` }}>
                            <div style={{ padding: '14px 18px', background: C.tealXL, display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontSize: 14 }}>📋</span>
                                <span style={{ fontSize: 12, fontWeight: 800, color: C.dark }}>Daftar siswa</span>
                            </div>
                            <div>
                                {leaderboard.map((entry, idx) => {
                                    const isMe = entry.id === CURRENT_STUDENT_ID;
                                    const isTop3 = entry.rank <= 3;
                                    return (
                                        <div key={entry.id} style={{
                                            display: 'flex', alignItems: 'center', gap: 12,
                                            padding: '10px 18px',
                                            background: isMe ? `${C.teal}12` : 'transparent',
                                            borderBottom: idx < leaderboard.length - 1 ? `1px solid ${C.tealXL}` : 'none',
                                            transition: 'background .15s',
                                        }}>
                                            <div style={{
                                                width: 28, textAlign: 'center', flexShrink: 0,
                                                fontSize: isTop3 ? 16 : 12,
                                                fontWeight: 800,
                                                color: isTop3 ? [C.amber, '#8899AA', '#CD7F32'][entry.rank - 1] : C.slate,
                                            }}>
                                                {isTop3 ? ['🥇', '🥈', '🥉'][entry.rank - 1] : entry.rank}
                                            </div>
                                            <AvatarCircle student={entry} size={34} showBorder={isMe} />
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                    <span style={{ fontSize: 12, fontWeight: isMe ? 800 : 600, color: C.dark, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.name}</span>
                                                    {isMe && <span style={{ background: C.teal, color: '#fff', fontSize: 8, fontWeight: 700, padding: '1px 6px', borderRadius: 99, flexShrink: 0 }}>Kamu</span>}
                                                </div>
                                                <div style={{ fontSize: 10, color: C.slate }}>{entry.riwayat?.length || 0} sesi</div>
                                            </div>
                                            <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                                <div style={{ fontSize: 14, fontWeight: 800, color: isMe ? C.teal : C.darkM }}>{entry.totalScore}</div>
                                                <div style={{ fontSize: 9, color: C.slate }}>poin</div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProfileSection;
