/** SR MVP — Admin: Manajemen Kelas + Detail Kelas */
import { useState } from 'react';
import { Avatar, Card, Btn } from '../../shared/UI';
import { C } from '../../../styles/tokens';
import { INP_STYLE, FormTambahMapel } from './adminUtils';

/* ── ModalKelas ───────────────────────────────────────────────────── */
export const ModalKelas = ({ modalData, guruList, saveKelas, onClose }) => {
  const emptyKelas = { nama: "", tingkat: "X", jurusan: "IPA", waliKelasId: "", mapelGuruMap: {}, tahunAjaran: "2025/2026", siswaIds: [] };
  const [form, setForm] = useState(modalData || { ...emptyKelas });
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
          background: C.white, borderRadius: 16, padding: 28, width: 460, maxHeight: "88vh",
          overflowY: "auto", boxShadow: "0 24px 60px rgba(0,0,0,.2)"
        }}>
        <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 18, fontWeight: 600, color: C.dark, marginBottom: 4 }}>
          {isEdit ? "✏️ Edit Kelas" : "📚 Tambah Kelas Baru"}
        </div>
        <div style={{ fontSize: 12, color: C.slate, marginBottom: 18 }}>SR Kota Malang</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 5 }}>Nama Kelas *</label>
            <input value={form.nama} onChange={e => setF("nama", e.target.value)} placeholder="Contoh: Kelas X IPA 2"
              style={{ ...INP_STYLE }} onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.tealXL} />
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 5 }}>Tahun Ajaran</label>
            <input value={form.tahunAjaran} onChange={e => setF("tahunAjaran", e.target.value)} placeholder="2025/2026"
              style={{ ...INP_STYLE }} onFocus={e => e.target.style.borderColor = C.teal} onBlur={e => e.target.style.borderColor = C.tealXL} />
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 5 }}>Tingkat</label>
            <select value={form.tingkat} onChange={e => setF("tingkat", e.target.value)} style={{ ...INP_STYLE }}>
              {["X", "XI", "XII"].map(t => <option key={t} value={t}>Kelas {t}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 5 }}>Jurusan</label>
            <select value={form.jurusan} onChange={e => setF("jurusan", e.target.value)} style={{ ...INP_STYLE }}>
              {["IPA", "IPS", "Bahasa", "Umum"].map(j => <option key={j} value={j}>{j}</option>)}
            </select>
          </div>
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: C.dark, display: "block", marginBottom: 5 }}>Wali Kelas</label>
          <select value={form.waliKelasId || ""} onChange={e => setF("waliKelasId", e.target.value)} style={{ ...INP_STYLE }}>
            <option value="">— Belum ditentukan —</option>
            {guruList.filter(g => g.status === "Aktif").map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Btn variant="ghost" onClick={onClose} style={{ flex: 1, justifyContent: "center" }}>Batal</Btn>
          <Btn variant="amber" onClick={() => saveKelas(form)} disabled={!form.nama}
            style={{ flex: 2, justifyContent: "center" }}>
            {isEdit ? "💾 Simpan Perubahan" : "✅ Buat Kelas"}
          </Btn>
        </div>
      </div>
    </div>
  );
};

/* ── PageKelasDetail ──────────────────────────────────────────────── */
const PageKelasDetail = ({ kelasId, kelasList, guruList, siswaList, mapelList, getKelas, getGuru, getMapel, getSiswaOfKelas, setKelasList, setSiswaList, setModalData, setModal, showToast, setSelectedKelas }) => {
  const k = getKelas(kelasId);
  const [editMapelId, setEditMapelId] = useState(null);
  if (!k) return null;
  const wk = getGuru(k.waliKelasId);
  const siswas = getSiswaOfKelas(kelasId);
  const mapelGuruMap = k.mapelGuruMap || {};

  return (
    <div className="admin-page-scroll" style={{ padding: "20px 24px" }}>
      <button onClick={() => setSelectedKelas(null)}
        style={{
          background: "none", border: "none", color: C.teal, fontWeight: 700, fontSize: 13,
          cursor: "pointer", marginBottom: 16, display: "flex", alignItems: "center", gap: 5, padding: 0
        }}>
        ← Kembali ke Daftar Kelas
      </button>

      {/* Header banner */}
      <div style={{
        background: `linear-gradient(135deg,${C.teal},${C.tealL})`, borderRadius: 16,
        padding: "20px 24px", marginBottom: 20, position: "relative", overflow: "hidden"
      }}>
        <div style={{ position: "absolute", right: -20, top: -20, width: 100, height: 100, borderRadius: "50%", background: "rgba(255,255,255,.06)" }} />
        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ fontFamily: "'Source Serif 4',serif", color: C.white, fontSize: 22, fontWeight: 600, marginBottom: 4 }}>{k.nama}</div>
          <div style={{ color: "rgba(255,255,255,.7)", fontSize: 12 }}>Tahun Ajaran {k.tahunAjaran} · Tingkat {k.tingkat} · Jurusan {k.jurusan}</div>
          <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
            {[{ v: siswas.length, l: "Siswa" }, { v: Object.keys(mapelGuruMap).length, l: "Mapel" }].map(s => (
              <div key={s.l} style={{ background: "rgba(255,255,255,.15)", borderRadius: 9, padding: "8px 14px", textAlign: "center" }}>
                <div style={{ fontWeight: 800, fontSize: 18, color: C.white }}>{s.v}</div>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,.7)" }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 18, marginBottom: 18 }}>
        {/* Wali Kelas */}
        <Card style={{ padding: "16px" }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: C.dark, marginBottom: 12 }}>👤 Wali Kelas</div>
          {wk ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <Avatar initials={wk.avatar} bg={wk.avatarBg} size={40} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: C.dark }}>{wk.nama}</div>
                <div style={{ fontSize: 10, color: C.teal }}>{wk.email}</div>
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 12, color: C.red, marginBottom: 10 }}>⚠ Belum ada wali kelas</div>
          )}
          <label style={{ fontSize: 10, fontWeight: 700, color: C.slate, display: "block", marginBottom: 5 }}>Ganti Wali Kelas</label>
          <select defaultValue={k.waliKelasId || ""}
            onChange={e => {
              setKelasList(p => p.map(kl => kl.id === kelasId ? { ...kl, waliKelasId: e.target.value } : kl));
              showToast(`✅ Wali kelas ${k.nama} → ${getGuru(e.target.value)?.nama}`);
            }}
            style={{ ...INP_STYLE }}>
            <option value="">— Pilih Guru —</option>
            {guruList.filter(g => g.status === "Aktif").map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
          </select>
        </Card>

        {/* Info kelas */}
        <Card style={{ padding: "16px" }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: C.dark, marginBottom: 12 }}>📋 Info Kelas</div>
          {[{ l: "Nama Kelas", v: k.nama }, { l: "Tingkat", v: `Kelas ${k.tingkat}` }, { l: "Jurusan", v: k.jurusan }, { l: "Tahun Ajaran", v: k.tahunAjaran }].map(item => (
            <div key={item.l} style={{
              display: "flex", justifyContent: "space-between", marginBottom: 8,
              paddingBottom: 8, borderBottom: `1px solid rgba(13,92,99,.06)`
            }}>
              <span style={{ fontSize: 11, color: C.slate }}>{item.l}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: C.dark }}>{item.v}</span>
            </div>
          ))}
        </Card>
      </div>

      {/* Guru per Mapel */}
      <Card style={{ overflow: "hidden", marginBottom: 18 }}>
        <div style={{
          padding: "12px 16px", borderBottom: `1px solid rgba(13,92,99,.08)`,
          display: "flex", alignItems: "center", justifyContent: "space-between"
        }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: C.dark }}>📚 Pengaturan Guru per Mapel</div>
            <div style={{ fontSize: 11, color: C.slate, marginTop: 2 }}>
              {Object.keys(mapelGuruMap).length} mapel ditetapkan
            </div>
          </div>
          <button onClick={() => setEditMapelId("__add__")}
            style={{
              display: "flex", alignItems: "center", gap: 6, padding: "6px 12px",
              background: `linear-gradient(135deg,${C.teal},${C.tealL})`, border: "none",
              borderRadius: 8, color: C.white, fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit"
            }}>
            + Tambah Mapel
          </button>
        </div>

        {editMapelId === "__add__" && (
          <FormTambahMapel k={k} kelasId={kelasId} mapelList={mapelList} guruList={guruList}
            getMapel={getMapel} getGuru={getGuru} setKelasList={setKelasList} showToast={showToast}
            onDone={() => setEditMapelId(null)} />
        )}

        <div style={{ padding: "8px 0" }}>
          {Object.keys(mapelGuruMap).length === 0 && (
            <div style={{ textAlign: "center", padding: "20px 0", fontSize: 12, color: C.slate }}>
              Belum ada mapel. Klik "+ Tambah Mapel" untuk memulai.
            </div>
          )}
          {Object.entries(mapelGuruMap).map(([mapelId, guruId]) => {
            const mapel = getMapel(mapelId);
            const assignedGuru = getGuru(guruId);
            const eligible = guruList.filter(g => g.mapelId.includes(mapelId) && g.status === "Aktif");
            const isEditing = editMapelId === mapelId;
            if (!mapel) return null;
            return (
              <div key={mapelId} style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "10px 16px", borderBottom: `1px solid rgba(13,92,99,.05)`
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 8, background: mapel.color + "18",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0
                }}>
                  {mapel.icon}
                </div>
                <div style={{ width: 130, flexShrink: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: C.dark }}>{mapel.label}</div>
                </div>
                <div style={{ flex: 1 }}>
                  {isEditing ? (
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <select defaultValue={guruId || ""}
                        onChange={e => {
                          setKelasList(p => p.map(kl => kl.id === kelasId
                            ? { ...kl, mapelGuruMap: { ...kl.mapelGuruMap, [mapelId]: e.target.value } } : kl));
                          showToast(`✅ ${mapel.label} → ${getGuru(e.target.value)?.nama || "(kosong)"}`);
                          setEditMapelId(null);
                        }}
                        style={{ ...INP_STYLE, flex: 1, padding: "6px 10px", fontSize: 12 }}>
                        <option value="">— Tidak ada guru —</option>
                        {eligible.map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
                      </select>
                      <button onClick={() => setEditMapelId(null)}
                        style={{ background: "none", border: "none", color: C.slate, cursor: "pointer", fontSize: 14 }}>✕</button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {assignedGuru ? (
                        <><Avatar initials={assignedGuru.avatar} bg={assignedGuru.avatarBg} size={24} />
                          <span style={{ fontSize: 12, color: C.dark }}>{assignedGuru.nama}</span></>
                      ) : <span style={{ fontSize: 11, color: C.slate, fontStyle: "italic" }}>Belum ada guru</span>}
                    </div>
                  )}
                </div>
                {!isEditing && (
                  <div style={{ display: "flex", gap: 5, flexShrink: 0 }}>
                    <button onClick={() => setEditMapelId(mapelId)}
                      style={{
                        background: C.tealXL, border: "none", borderRadius: 7, padding: "5px 9px",
                        fontSize: 11, color: C.teal, fontWeight: 600, cursor: "pointer", fontFamily: "inherit"
                      }}>
                      {assignedGuru ? "Ganti" : "Tetapkan"}
                    </button>
                    <button onClick={() => {
                      if (!window.confirm(`Hapus ${mapel.label} dari ${k.nama}?`)) return;
                      setKelasList(p => p.map(kl => {
                        if (kl.id !== kelasId) return kl;
                        const newMap = { ...kl.mapelGuruMap }; delete newMap[mapelId];
                        return { ...kl, mapelGuruMap: newMap };
                      }));
                      showToast(`🗑 ${mapel.label} dihapus dari ${k.nama}`, C.red);
                    }}
                      style={{
                        background: C.redL, border: "none", borderRadius: 7, padding: "5px 9px",
                        fontSize: 11, color: C.red, fontWeight: 600, cursor: "pointer", fontFamily: "inherit"
                      }}>Hapus</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Daftar Siswa */}
      <Card style={{ overflow: "hidden" }}>
        <div style={{
          padding: "12px 16px", borderBottom: `1px solid rgba(13,92,99,.08)`,
          display: "flex", alignItems: "center", justifyContent: "space-between"
        }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: C.dark }}>🎒 Daftar Siswa</div>
            <div style={{ fontSize: 11, color: C.slate, marginTop: 1 }}>{siswas.length} siswa di kelas ini</div>
          </div>
          <Btn variant="soft" size="sm" onClick={() => { setModalData({ nama: "", nis: "", email: "", kelasId: kelasId, status: "Aktif" }); setModal("tambah-siswa"); }}>
            + Tambah Siswa
          </Btn>
        </div>
        <div style={{ overflowX: "auto", maxHeight: 380, overflowY: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: C.cream }}>
                {["Nama", "NIS", "Email", "Aksi"].map(h => (
                  <th key={h} style={{
                    padding: "8px 14px", textAlign: "left", fontSize: 10, fontWeight: 700,
                    color: C.slate, textTransform: "uppercase", letterSpacing: .7, whiteSpace: "nowrap"
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {siswas.map(s => (
                <tr key={s.id} style={{ borderTop: `1px solid rgba(13,92,99,.05)` }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(13,92,99,.02)"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                  <td style={{ padding: "9px 14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      <Avatar initials={s.avatar} bg={s.avatarBg} size={26} />
                      <span style={{ fontSize: 12, fontWeight: 600, color: C.dark }}>{s.nama}</span>
                    </div>
                  </td>
                  <td style={{ padding: "9px 14px" }}><span style={{ fontSize: 11, fontFamily: "monospace", color: C.darkL }}>{s.nis}</span></td>
                  <td style={{ padding: "9px 14px" }}><span style={{ fontSize: 11, color: C.teal }}>{s.email || "—"}</span></td>
                  <td style={{ padding: "9px 14px" }}>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button onClick={() => { setModalData({ ...s }); setModal("edit-siswa"); }}
                        style={{
                          background: C.tealXL, border: "none", borderRadius: 6, padding: "3px 8px",
                          fontSize: 10, color: C.teal, fontWeight: 600, cursor: "pointer", fontFamily: "inherit"
                        }}>Edit</button>
                      <button onClick={() => {
                        if (!window.confirm(`Hapus ${s.nama}?`)) return;
                        setSiswaList(p => p.filter(x => x.id !== s.id));
                        setKelasList(p => p.map(kl => kl.id === kelasId ? { ...kl, siswaIds: (kl.siswaIds || []).filter(id => id !== s.id) } : kl));
                        showToast(`🗑 ${s.nama} dihapus`, C.red);
                      }}
                        style={{
                          background: C.redL, border: "none", borderRadius: 6, padding: "3px 8px",
                          fontSize: 10, color: C.red, fontWeight: 600, cursor: "pointer", fontFamily: "inherit"
                        }}>Hapus</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {siswas.length === 0 && (
            <div style={{ textAlign: "center", padding: "28px 0", fontSize: 12, color: C.slate }}>Belum ada siswa di kelas ini</div>
          )}
        </div>
      </Card>
    </div>
  );
};

/* ── PageKelas (daftar) ───────────────────────────────────────────── */
const PageKelas = ({ kelasList, guruList, siswaList, mapelList, getKelas, getGuru, getMapel, getSiswaOfKelas, setKelasList, setSiswaList, selectedKelas, setSelectedKelas, setModalData, setModal, showToast, saveKelas }) => {
  const emptyKelas = { nama: "", tingkat: "X", jurusan: "IPA", waliKelasId: "", mapelGuruMap: {}, tahunAjaran: "2025/2026", siswaIds: [] };
  if (selectedKelas) return (
    <PageKelasDetail kelasId={selectedKelas} kelasList={kelasList} guruList={guruList}
      siswaList={siswaList} mapelList={mapelList} getKelas={getKelas} getGuru={getGuru}
      getMapel={getMapel} getSiswaOfKelas={getSiswaOfKelas} setKelasList={setKelasList}
      setSiswaList={setSiswaList} setModalData={setModalData} setModal={setModal}
      showToast={showToast} setSelectedKelas={setSelectedKelas} />
  );

  return (
    <div className="admin-page-scroll" style={{ padding: "20px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 19, fontWeight: 600, color: C.dark }}>📚 Manajemen Kelas</div>
          <div style={{ fontSize: 11, color: C.slate, marginTop: 2 }}>{kelasList.length} kelas terdaftar</div>
        </div>
        <Btn variant="primary" onClick={() => { setModalData({ ...emptyKelas }); setModal("tambah-kelas"); }}>+ Tambah Kelas</Btn>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 14 }}>
        {kelasList.map(k => {
          const wk = getGuru(k.waliKelasId);
          const siswas = getSiswaOfKelas(k.id);
          const mapelGuruMap = k.mapelGuruMap || {};
          const mapelCount = Object.keys(mapelGuruMap).length;
          const alerts = [];
          if (!k.waliKelasId) alerts.push("Belum ada wali kelas");
          if (mapelCount < 3) alerts.push("Mapel belum lengkap");
          return (
            <Card key={k.id} style={{ overflow: "hidden", cursor: "pointer", transition: "transform .2s,box-shadow .2s" }}
              onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(13,92,99,.12)"; }}
              onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 2px 12px rgba(26,35,50,.07)"; }}>
              <div style={{ height: 4, background: k.jurusan === "IPA" ? C.teal : C.amber }} />
              <div style={{ padding: "16px" }}>
                {alerts.length > 0 && (
                  <div style={{
                    background: C.amberL, borderRadius: 7, padding: "5px 10px", fontSize: 10,
                    color: C.orange, fontWeight: 600, marginBottom: 10
                  }}>⚠ {alerts.join(" · ")}</div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                  <div>
                    <div style={{ fontFamily: "'Source Serif 4',serif", fontSize: 16, fontWeight: 600, color: C.dark }}>{k.nama}</div>
                    <div style={{ fontSize: 11, color: C.slate, marginTop: 2 }}>TA {k.tahunAjaran}</div>
                  </div>
                  <button onClick={e => { e.stopPropagation(); setModalData({ ...k }); setModal("edit-kelas"); }}
                    style={{
                      width: 30, height: 30, background: C.cream, border: `1px solid ${C.tealXL}`, borderRadius: 8,
                      fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                      color: C.teal, flexShrink: 0, transition: "all .15s"
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = C.tealXL}
                    onMouseLeave={e => e.currentTarget.style.background = C.cream}>✏️</button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
                  <div style={{ background: C.cream, borderRadius: 8, padding: "9px 10px" }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: C.dark }}>{siswas.length}</div>
                    <div style={{ fontSize: 9, color: C.slate }}>Total Siswa</div>
                  </div>
                  <div style={{ background: C.cream, borderRadius: 8, padding: "9px 10px" }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: C.dark }}>{mapelCount}</div>
                    <div style={{ fontSize: 9, color: C.slate }}>Mapel Terisi</div>
                  </div>
                </div>
                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 10, color: C.slate, marginBottom: 4 }}>Wali Kelas</div>
                  {wk ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <Avatar initials={wk.avatar} bg={wk.avatarBg} size={24} />
                      <span style={{ fontSize: 12, color: C.dark, fontWeight: 600 }}>{wk.nama}</span>
                    </div>
                  ) : <span style={{ fontSize: 11, color: C.red }}>⚠ Belum ditentukan</span>}
                </div>
                <Btn variant="primary" size="sm" onClick={() => setSelectedKelas(k.id)} style={{ width: "100%", justifyContent: "center" }}>
                  Kelola Kelas
                </Btn>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default PageKelas;
