/** SR MVP — Admin: Manajemen Guru */
import { useState } from 'react';
import { Avatar, Card, Btn } from '../../shared/UI';
import { C } from '../../../styles/tokens';
import { StatusBadge, MultiCheckbox, INP_STYLE } from './adminUtils';
import { ADMIN_SEKOLAH } from './adminUtils';

/* ── GuruDrawer ───────────────────────────────────────────────────── */
export const GuruDrawer = ({ guruId, guruList, kelasList, getMapel, getKelas, setSelectedGuru, setModalData, setModal }) => {
  const g = guruList.find(x => x.id === guruId);
  if (!g) return null;
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(26,35,50,.4)", display: "flex",
      alignItems: "center", justifyContent: "flex-end", zIndex: 998, backdropFilter: "blur(2px)"
    }}
      onClick={() => setSelectedGuru(null)}>
      <div className="slide-right" onClick={e => e.stopPropagation()}
        style={{
          width: 380, height: "100vh", background: C.white, overflowY: "auto",
          boxShadow: "-10px 0 40px rgba(0,0,0,.15)", display: "flex", flexDirection: "column"
        }}>
        <div style={{
          padding: "18px 18px 14px", borderBottom: `1px solid rgba(13,92,99,.08)`,
          display: "flex", alignItems: "flex-start", gap: 12
        }}>
          <Avatar initials={g.avatar} bg={g.avatarBg} size={48} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 16, color: C.dark }}>{g.nama}</div>
            <div style={{ fontSize: 11, color: C.slate, marginTop: 2 }}>{g.email}</div>
            <div style={{ marginTop: 6 }}><StatusBadge status={g.status} /></div>
          </div>
          <button onClick={() => setSelectedGuru(null)} style={{
            background: C.cream, border: "none",
            borderRadius: 8, width: 28, height: 28, cursor: "pointer", fontSize: 14, color: C.slate
          }}>✕</button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px" }}>
          <div style={{
            display: "flex", justifyContent: "space-between", padding: "8px 0",
            borderBottom: `1px solid rgba(13,92,99,.06)`, marginBottom: 14
          }}>
            <span style={{ fontSize: 12, color: C.slate }}>NIP</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.dark, fontFamily: "monospace" }}>{g.nip}</span>
          </div>

          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.dark, marginBottom: 8 }}>📚 Mapel yang Diajar</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {g.mapelId.map(mid => {
                const m = getMapel(mid);
                return m ? <span key={mid} style={{
                  fontSize: 11, padding: "4px 10px", borderRadius: 99,
                  background: m.color + "18", color: m.color, fontWeight: 600
                }}>{m.icon} {m.label}</span> : null;
              })}
              {g.mapelId.length === 0 && <span style={{ fontSize: 12, color: C.slate, fontStyle: "italic" }}>Belum ada mapel</span>}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.dark, marginBottom: 8 }}>🎓 Kelas yang Dipegang</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {g.kelasIds.map(kid => {
                const k = getKelas(kid);
                if (!k) return null;
                const isWali = k.waliKelasId === g.id;
                return (
                  <div key={kid} style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "7px 10px", background: C.cream, borderRadius: 8
                  }}>
                    <span style={{ fontSize: 11, fontWeight: 600, color: C.dark, flex: 1 }}>{k.nama}</span>
                    {isWali && <span style={{
                      fontSize: 9, padding: "1px 7px", borderRadius: 99,
                      background: C.tealXL, color: C.teal, fontWeight: 700
                    }}>Wali Kelas</span>}
                    <span style={{ fontSize: 10, color: C.slate }}>{k.jurusan}</span>
                  </div>
                );
              })}
              {g.kelasIds.length === 0 && <span style={{ fontSize: 12, color: C.slate, fontStyle: "italic" }}>Belum mengajar di kelas manapun</span>}
            </div>
          </div>
        </div>

        <div style={{ padding: "14px 18px", borderTop: `1px solid rgba(13,92,99,.08)`, display: "flex", gap: 8, flexShrink: 0 }}>
          <Btn variant="soft" onClick={() => { setModalData({ ...g }); setModal("edit-guru"); setSelectedGuru(null); }}
            style={{ flex: 1, justifyContent: "center" }}>✏️ Edit Data</Btn>
        </div>
      </div>
    </div>
  );
};

/* ── ModalGuru ────────────────────────────────────────────────────── */
export const ModalGuru = ({ modalData, mapelList, kelasList, saveGuru, onClose }) => {
  const emptyGuru = { nama: "", nip: "", email: "", mapelId: [], kelasIds: [], status: "Aktif", bergabung: "", avatar: "", avatarBg: `linear-gradient(135deg,${C.teal},${C.tealL})` };
  const [form, setForm] = useState(modalData || { ...emptyGuru });
  const isEdit = !!form.id;
  const setF = (k, v) => setForm(p => ({ ...p, [k]: v }));
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(26,35,50,.55)", display: "flex",
      alignItems: "center", justifyContent: "center", zIndex: 1200, backdropFilter: "blur(4px)"
    }}
      onClick={onClose}>
      <div className="bounce-in" onClick={e => e.stopPropagation()}
        style={{
          background: C.white, borderRadius: 16, padding: 28, width: 520, maxHeight: "88vh",
          overflowY: "auto", boxShadow: "0 24px 60px rgba(0,0,0,.2)"
        }}>
        <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 18, fontWeight: 600, color: C.dark, marginBottom: 4 }}>
          {isEdit ? "✏️ Edit Data Guru" : "👨‍🏫 Tambah Guru Baru"}
        </div>
        <div style={{ fontSize: 12, color: C.slate, marginBottom: 18 }}>{ADMIN_SEKOLAH.nama} · {ADMIN_SEKOLAH.tahunAjaran}</div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 5 }}>Nama Lengkap *</label>
            <input value={form.nama} onChange={e => setF("nama", e.target.value)} placeholder="Nama lengkap + gelar"
              style={{ ...INP_STYLE }} onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.tealXL} />
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 5 }}>NIP</label>
            <input value={form.nip} onChange={e => setF("nip", e.target.value)} placeholder="18 digit NIP"
              style={{ ...INP_STYLE }} onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.tealXL} />
          </div>
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 5 }}>Email *</label>
          <input value={form.email} onChange={e => setF("email", e.target.value)} placeholder="nama@sr-malang.sch.id"
            style={{ ...INP_STYLE }} onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.tealXL} />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 8 }}>Mapel yang Diajar *</label>
          <MultiCheckbox items={mapelList} selected={form.mapelId} onChange={v => setF("mapelId", v)} idKey="id" labelKey="label" />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 8 }}>Kelas yang Dipegang</label>
          <MultiCheckbox items={kelasList.map(k => ({ id: k.id, label: k.nama.replace("Kelas ", "") }))}
            selected={form.kelasIds} onChange={v => setF("kelasIds", v)} idKey="id" labelKey="label" />
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Btn variant="ghost" onClick={onClose} style={{ flex: 1, justifyContent: "center" }}>Batal</Btn>
          <Btn variant="amber" onClick={() => saveGuru(form)} disabled={!form.nama || !form.email}
            style={{ flex: 2, justifyContent: "center" }}>
            {isEdit ? "💾 Simpan Perubahan" : "✅ Tambah Guru"}
          </Btn>
        </div>
      </div>
    </div>
  );
};

/* ── PageGuru ─────────────────────────────────────────────────────── */
const PageGuru = ({ guruList, mapelList, kelasList, getMapel, getKelas, setSelectedGuru, setModalData, setModal }) => {
  const emptyGuru = { nama: "", nip: "", email: "", mapelId: [], kelasIds: [], status: "Aktif", bergabung: "", avatar: "", avatarBg: `linear-gradient(135deg,${C.teal},${C.tealL})` };
  const [search, setSearch] = useState("");
  const filtered = guruList.filter(g =>
    !search || g.nama.toLowerCase().includes(search.toLowerCase()) || g.email.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <div className="admin-page">
      <div className="admin-header" style={{ background: C.white, borderBottom: `1px solid rgba(13,92,99,.08)` }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 19, fontWeight: 600, color: C.dark }}>👨‍🏫 Manajemen Guru</div>
          <div style={{ fontSize: 11, color: C.slate, marginTop: 2 }}>{guruList.length} guru terdaftar</div>
        </div>
        <div style={{ position: "relative" }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama / email..."
            style={{ ...INP_STYLE, width: 200, paddingLeft: 30 }}
            onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.tealXL} />
          <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontSize: 12, color: C.slate }}>🔍</span>
        </div>
        <Btn variant="primary" onClick={() => { setModalData({ ...emptyGuru }); setModal("tambah-guru"); }}>+ Tambah Guru</Btn>
      </div>

      <div className="admin-table-wrap">
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ position: "sticky", top: 0, zIndex: 2 }}>
            <tr style={{ background: C.cream }}>
              {["Nama Guru", "NIP", "Email", "Mapel Diajar", "Kelas", "Status", "Aksi"].map(h => (
                <th key={h} style={{
                  padding: "10px 14px", textAlign: "left", fontSize: 10, fontWeight: 700,
                  color: C.slate, textTransform: "uppercase", letterSpacing: .7, whiteSpace: "nowrap",
                  borderBottom: `1px solid rgba(13,92,99,.08)`
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(g => (
              <tr key={g.id} style={{ borderTop: `1px solid rgba(13,92,99,.05)`, cursor: "pointer", transition: "background .15s" }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(13,92,99,.02)"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                onClick={() => setSelectedGuru(g.id)}>
                <td style={{ padding: "11px 14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <Avatar initials={g.avatar} bg={g.avatarBg} size={32} />
                    <div style={{ fontWeight: 600, fontSize: 13, color: C.dark }}>{g.nama}</div>
                  </div>
                </td>
                <td style={{ padding: "11px 14px" }}><span style={{ fontSize: 11, color: C.darkL, fontFamily: "monospace" }}>{g.nip}</span></td>
                <td style={{ padding: "11px 14px" }}><span style={{ fontSize: 12, color: C.teal }}>{g.email}</span></td>
                <td style={{ padding: "11px 14px" }}>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {g.mapelId.map(mid => {
                      const m = getMapel(mid);
                      return m ? <span key={mid} style={{
                        fontSize: 10, padding: "2px 8px", borderRadius: 99,
                        background: m.color + "18", color: m.color, fontWeight: 600
                      }}>{m.icon} {m.label}</span> : null;
                    })}
                  </div>
                </td>
                <td style={{ padding: "11px 14px" }}>
                  <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
                    {g.kelasIds.map(kid => {
                      const k = getKelas(kid);
                      return k ? <span key={kid} style={{
                        fontSize: 10, padding: "2px 7px", borderRadius: 99,
                        background: C.tealXL, color: C.teal, fontWeight: 600
                      }}>{k.nama.replace("Kelas ", "")}</span> : null;
                    })}
                    {g.kelasIds.length === 0 && <span style={{ fontSize: 11, color: C.slate }}>—</span>}
                  </div>
                </td>
                <td style={{ padding: "11px 14px" }}><StatusBadge status={g.status} /></td>
                <td style={{ padding: "11px 14px" }} onClick={e => e.stopPropagation()}>
                  <button onClick={() => { setModalData({ ...g }); setModal("edit-guru"); }}
                    style={{
                      background: C.tealXL, border: "none", borderRadius: 6, padding: "4px 9px",
                      fontSize: 11, color: C.teal, fontWeight: 600, cursor: "pointer", fontFamily: "inherit"
                    }}>
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: "48px 0" }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>🔍</div>
            <div style={{ fontSize: 14, color: C.slate }}>Tidak ada guru ditemukan</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PageGuru;
