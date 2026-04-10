/** SR MVP — Admin: Manajemen Siswa */
import { useState } from 'react';
import { Avatar, Btn } from '../../shared/UI';
import { C } from '../../../styles/tokens';
import { StatusBadge, INP_STYLE } from './adminUtils';

/* ── SiswaDrawer ──────────────────────────────────────────────────── */
export const SiswaDrawer = ({ siswaId, siswaList, kelasList, getKelas, setSelectedSiswa, setModalData, setModal, setSiswaList, setKelasList, showToast }) => {
  const s = siswaList.find(x => x.id === siswaId);
  if (!s) return null;
  const kelas = getKelas(s.kelasId);
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(26,35,50,.4)", display: "flex",
      alignItems: "center", justifyContent: "flex-end", zIndex: 998, backdropFilter: "blur(2px)"
    }}
      onClick={() => setSelectedSiswa(null)}>
      <div className="slide-right" onClick={e => e.stopPropagation()}
        style={{
          width: 360, height: "100vh", background: C.white, overflowY: "auto",
          boxShadow: "-10px 0 40px rgba(0,0,0,.15)", display: "flex", flexDirection: "column"
        }}>
        <div style={{
          padding: "18px 18px 14px", borderBottom: `1px solid rgba(13,92,99,.08)`,
          display: "flex", alignItems: "flex-start", gap: 12
        }}>
          <Avatar initials={s.avatar} bg={s.avatarBg} size={48} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 16, color: C.dark }}>{s.nama}</div>
            <div style={{ fontSize: 11, color: C.slate, marginTop: 2 }}>{s.email || "—"}</div>
            {kelas && <span style={{
              marginTop: 6, display: "inline-block", fontSize: 10, padding: "2px 8px",
              borderRadius: 99, background: C.tealXL, color: C.teal, fontWeight: 700
            }}>{kelas.nama.replace("Kelas ", "")}</span>}
          </div>
          <button onClick={() => setSelectedSiswa(null)} style={{
            background: C.cream, border: "none",
            borderRadius: 8, width: 28, height: 28, cursor: "pointer", fontSize: 14, color: C.slate
          }}>✕</button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px" }}>
          {[{ l: "NIS", v: s.nis }, { l: "Kelas", v: kelas?.nama || "—" }, { l: "Status", v: s.status || "Aktif" }].map(item => (
            <div key={item.l} style={{
              display: "flex", justifyContent: "space-between",
              padding: "9px 0", borderBottom: `1px solid rgba(13,92,99,.06)`
            }}>
              <span style={{ fontSize: 12, color: C.slate }}>{item.l}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: C.dark }}>{item.v}</span>
            </div>
          ))}
        </div>

        <div style={{
          padding: "14px 18px", borderTop: `1px solid rgba(13,92,99,.08)`,
          display: "flex", gap: 8, flexShrink: 0
        }}>
          <Btn variant="soft" onClick={() => { setModalData({ ...s }); setModal("edit-siswa"); setSelectedSiswa(null); }}
            style={{ flex: 1, justifyContent: "center" }}>✏️ Edit Data</Btn>
        </div>
      </div>
    </div>
  );
};

/* ── ModalSiswa ───────────────────────────────────────────────────── */
export const ModalSiswa = ({ modalData, kelasList, saveSiswa, onClose }) => {
  const emptySiswa = { nama: "", nis: "", email: "", kelasId: "", status: "Aktif" };
  const [form, setForm] = useState(modalData || { ...emptySiswa });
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
          background: C.white, borderRadius: 16, padding: 28, width: 480, maxHeight: "88vh",
          overflowY: "auto", boxShadow: "0 24px 60px rgba(0,0,0,.2)"
        }}>
        <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 18, fontWeight: 600, color: C.dark, marginBottom: 4 }}>
          {isEdit ? "✏️ Edit Data Siswa" : "🎒 Tambah Siswa Baru"}
        </div>
        <div style={{ fontSize: 12, color: C.slate, marginBottom: 18 }}>SR Kota Malang</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 5 }}>Nama Lengkap *</label>
            <input value={form.nama} onChange={e => setF("nama", e.target.value)} placeholder="Nama lengkap siswa"
              style={{ ...INP_STYLE }} onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.tealXL} />
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 5 }}>NIS *</label>
            <input value={form.nis} onChange={e => setF("nis", e.target.value)} placeholder="Nomor Induk Siswa"
              style={{ ...INP_STYLE }} onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.tealXL} />
          </div>
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 5 }}>Email</label>
          <input value={form.email || ""} onChange={e => setF("email", e.target.value)} placeholder="nama@siswa.sr"
            style={{ ...INP_STYLE }} onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.tealXL} />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 5 }}>Kelas *</label>
          <select value={form.kelasId} onChange={e => setF("kelasId", e.target.value)} style={{ ...INP_STYLE }}>
            <option value="">— Pilih Kelas —</option>
            {kelasList.map(k => <option key={k.id} value={k.id}>{k.nama}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Btn variant="ghost" onClick={onClose} style={{ flex: 1, justifyContent: "center" }}>Batal</Btn>
          <Btn variant="amber" onClick={() => saveSiswa(form)} disabled={!form.nama || !form.nis || !form.kelasId}
            style={{ flex: 2, justifyContent: "center" }}>
            {isEdit ? "💾 Simpan Perubahan" : "✅ Tambah Siswa"}
          </Btn>
        </div>
      </div>
    </div>
  );
};

/* ── PageSiswa ────────────────────────────────────────────────────── */
const PageSiswa = ({ siswaList, kelasList, getKelas, setSelectedSiswa, setModalData, setModal }) => {
  const emptySiswa = { nama: "", nis: "", email: "", kelasId: "", status: "Aktif" };
  const [search, setSearch] = useState("");
  const [filterKelas, setFilterKelas] = useState("all");
  const filtered = siswaList.filter(s => {
    const matchK = filterKelas === "all" || s.kelasId === filterKelas;
    const matchQ = !search || s.nama.toLowerCase().includes(search.toLowerCase()) || (s.nis || "").includes(search);
    return matchK && matchQ;
  });
  return (
    <div className="admin-page">
      <div className="admin-header" style={{ background: C.white, borderBottom: `1px solid rgba(13,92,99,.08)` }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 19, fontWeight: 600, color: C.dark }}>🎒 Manajemen Siswa</div>
          <div style={{ fontSize: 11, color: C.slate, marginTop: 2 }}>{siswaList.length} siswa terdaftar</div>
        </div>
        <div style={{ position: "relative" }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama / NIS..."
            style={{ ...INP_STYLE, width: 180, paddingLeft: 30 }}
            onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.tealXL} />
          <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontSize: 12, color: C.slate }}>🔍</span>
        </div>
        <select value={filterKelas} onChange={e => setFilterKelas(e.target.value)} style={{ ...INP_STYLE, width: 150 }}>
          <option value="all">Semua Kelas</option>
          {kelasList.map(k => <option key={k.id} value={k.id}>{k.nama}</option>)}
        </select>
        <Btn variant="primary" onClick={() => { setModalData({ ...emptySiswa }); setModal("tambah-siswa"); }}>+ Tambah Siswa</Btn>
      </div>

      <div className="admin-table-wrap">
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ position: "sticky", top: 0, zIndex: 2 }}>
            <tr style={{ background: C.cream }}>
              {["Nama Siswa", "NIS", "Email", "Kelas", "Status", "Aksi"].map(h => (
                <th key={h} style={{
                  padding: "10px 14px", textAlign: "left", fontSize: 10, fontWeight: 700,
                  color: C.slate, textTransform: "uppercase", letterSpacing: .7, whiteSpace: "nowrap",
                  borderBottom: `1px solid rgba(13,92,99,.08)`
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(s => {
              const kelas = getKelas(s.kelasId);
              return (
                <tr key={s.id} style={{ borderTop: `1px solid rgba(13,92,99,.05)`, cursor: "pointer", transition: "background .15s" }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(13,92,99,.02)"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                  onClick={() => setSelectedSiswa(s.id)}>
                  <td style={{ padding: "11px 14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                      <Avatar initials={s.avatar} bg={s.avatarBg} size={30} />
                      <div style={{ fontWeight: 600, fontSize: 13, color: C.dark }}>{s.nama}</div>
                    </div>
                  </td>
                  <td style={{ padding: "11px 14px" }}><span style={{ fontSize: 11, color: C.darkL, fontFamily: "monospace" }}>{s.nis}</span></td>
                  <td style={{ padding: "11px 14px" }}><span style={{ fontSize: 12, color: C.teal }}>{s.email || "—"}</span></td>
                  <td style={{ padding: "11px 14px" }}>
                    {kelas ? <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 99, background: C.tealXL, color: C.teal, fontWeight: 600 }}>{kelas.nama.replace("Kelas ", "")}</span>
                      : <span style={{ fontSize: 11, color: C.slate }}>—</span>}
                  </td>
                  <td style={{ padding: "11px 14px" }}><StatusBadge status={s.status || "Aktif"} /></td>
                  <td style={{ padding: "11px 14px" }} onClick={e => e.stopPropagation()}>
                    <button onClick={() => { setModalData({ ...s }); setModal("edit-siswa"); }}
                      style={{
                        background: C.tealXL, border: "none", borderRadius: 6, padding: "4px 9px",
                        fontSize: 11, color: C.teal, fontWeight: 600, cursor: "pointer", fontFamily: "inherit"
                      }}>Edit</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: "48px 0" }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>🔍</div>
            <div style={{ fontSize: 14, color: C.slate }}>Tidak ada siswa ditemukan</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PageSiswa;
