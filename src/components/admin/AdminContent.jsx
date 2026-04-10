/**
 * SR MVP — AdminContent (Portal Admin) — REFACTORED
 * src/components/admin/AdminContent.jsx
 *
 * Shell: state, helpers, nav, modal/drawer orchestration.
 * Business pages dipecah ke sections/:
 *   PageGuru      → sections/PageGuru.jsx   (+ GuruDrawer, ModalGuru)
 *   PageSiswa     → sections/PageSiswa.jsx  (+ SiswaDrawer, ModalSiswa)
 *   PageKelas     → sections/PageKelas.jsx  (+ PageKelasDetail, ModalKelas)
 *   PageIkhtisar  → sections/PageIkhtisar.jsx
 *   PageKurikulum → sections/KurikulumSection.jsx (existing)
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAdmin } from '../../context/AdminContext';
import { C } from '../../styles/tokens';

import PageGuru, { GuruDrawer, ModalGuru } from './sections/PageGuru';
import PageSiswa, { SiswaDrawer, ModalSiswa } from './sections/PageSiswa';
import PageKelas, { ModalKelas } from './sections/PageKelas';
import PageIkhtisar from './sections/PageIkhtisar';
import PageKurikulum from './sections/KurikulumSection';

const AdminContent = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const {
    guruList, siswaList, kelasList, mapelList,
    setKelasList, setGuruList, setSiswaList, setMapelList,
    saveGuru, saveSiswa, saveKelas,
  } = useAdmin();

  /* ── Navigation state ───────────────────────────────────────────── */
  const [activePage, setActivePage] = useState("kelas");
  const [selectedGuru, setSelectedGuru] = useState(null);
  const [selectedSiswa, setSelectedSiswa] = useState(null);
  const [selectedKelas, setSelectedKelas] = useState(null);
  const [modal, setModal] = useState(null);
  const [modalData, setModalData] = useState(null);
  const [toast, setToast] = useState(null);

  /* ── Toast ──────────────────────────────────────────────────────── */
  const showToast = (msg, color = C.green) => {
    setToast({ msg, color });
    setTimeout(() => setToast(null), 3000);
  };

  /* ── Helpers ────────────────────────────────────────────────────── */
  const getKelas = (id) => kelasList.find(k => k.id === id);
  const getGuru = (id) => guruList.find(g => g.id === id);
  const getMapel = (id) => mapelList.find(m => m.id === id);
  const getSiswaOfKelas = (kelasId) => siswaList.filter(s => s.kelasId === kelasId);

  /* ── Save wrappers with toast ───────────────────────────────────── */
  const handleSaveGuru = async (data) => {
    await saveGuru(data);
    showToast(data.id ? `✅ Data ${data.nama} diperbarui` : `✅ Guru ${data.nama} ditambahkan`);
    setModal(null);
  };
  const handleSaveSiswa = async (data) => {
    await saveSiswa(data);
    showToast(data.id ? `✅ Data ${data.nama} diperbarui` : `✅ Siswa ${data.nama} ditambahkan`);
    setModal(null);
  };
  const handleSaveKelas = async (data) => {
    await saveKelas(data);
    showToast(data.id ? `✅ Kelas ${data.nama} diperbarui` : `✅ Kelas ${data.nama} dibuat`);
    setModal(null);
  };

  /* ── Shared props bundles ───────────────────────────────────────── */
  const sharedLookup = { getKelas, getGuru, getMapel, getSiswaOfKelas };

  const navItems = [
    { id: "kelas", icon: "📚", label: "Manajemen Kelas" },
    { id: "guru", icon: "👨‍🏫", label: "Manajemen Guru" },
    { id: "kurikulum", icon: "📋", label: "Kurikulum & Mapel" },
  ];

  return (
    <div className="admin-view" style={{ background: C.cream }}>

      {/* ── Sidebar ──────────────────────────────────────────────── */}
      <div className="admin-sidebar" style={{ background: C.dark }}>
        {/* Logo */}
        <div style={{ padding: "16px", borderBottom: "1px solid rgba(255,255,255,.07)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <span style={{ fontSize: 22 }}>🏫</span>
            <div>
              <div style={{ color: C.white, fontWeight: 700, fontSize: 13 }}>Sekolah Rakyat</div>
              <div style={{ color: "rgba(255,255,255,.35)", fontSize: 9 }}>Portal Admin</div>
            </div>
          </div>
        </div>

        {/* Profile */}
        <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,.07)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <div style={{
              width: 36, height: 36, borderRadius: "50%", background: `linear-gradient(135deg,${C.amber},${C.orange})`,
              display: "flex", alignItems: "center", justifyContent: "center", color: C.dark, fontWeight: 800, fontSize: 14, flexShrink: 0
            }}>A</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: C.white, fontWeight: 700, fontSize: 12 }}>Admin</div>
              <div style={{ color: "rgba(255,255,255,.4)", fontSize: 10, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>SR Kota Malang</div>
              <div style={{ color: C.amber, fontSize: 10, fontWeight: 700 }}>🔑 Administrator</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <div style={{ flex: 1, padding: "8px 6px", overflowY: "auto" }}>
          {navItems.map(item => (
            <button key={item.id}
              onClick={() => { setActivePage(item.id); if (item.id !== "kelas") setSelectedKelas(null); }}
              style={{
                width: "100%", display: "flex", alignItems: "center", gap: 9, padding: "9px 10px",
                background: activePage === item.id ? "rgba(13,92,99,.5)" : "transparent",
                border: "none", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", marginBottom: 2, transition: "all .15s"
              }}
              onMouseEnter={e => { if (activePage !== item.id) e.currentTarget.style.background = "rgba(255,255,255,.06)"; }}
              onMouseLeave={e => { if (activePage !== item.id) e.currentTarget.style.background = "transparent"; }}>
              <span style={{ fontSize: 15 }}>{item.icon}</span>
              <span style={{
                fontSize: 12, fontWeight: activePage === item.id ? 700 : 400,
                color: activePage === item.id ? C.white : "rgba(255,255,255,.55)"
              }}>{item.label}</span>
              {activePage === item.id && <span style={{ marginLeft: "auto", width: 4, height: 4, borderRadius: "50%", background: C.amber }} />}
            </button>
          ))}
        </div>

        {/* Logout */}
        <div style={{ padding: "8px", borderTop: "1px solid rgba(255,255,255,.07)" }}>
          <button onClick={() => { logout(); navigate('/login', { replace: true }); }}
            style={{
              width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
              background: "rgba(229,62,62,.12)", border: "1px solid rgba(229,62,62,.2)",
              borderRadius: 8, padding: "8px", color: "rgba(229,62,62,.75)", fontSize: 11, cursor: "pointer", fontFamily: "inherit"
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(229,62,62,.22)"; e.currentTarget.style.color = "#E53E3E"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(229,62,62,.12)"; e.currentTarget.style.color = "rgba(229,62,62,.75)"; }}>
            🚪 Keluar / Logout
          </button>
        </div>
      </div>

      {/* ── Main content ─────────────────────────────────────────── */}
      <div className="admin-main">
        {activePage === "kelas" && (
          <PageKelas kelasList={kelasList} guruList={guruList} siswaList={siswaList} mapelList={mapelList}
            {...sharedLookup} setKelasList={setKelasList} setSiswaList={setSiswaList}
            selectedKelas={selectedKelas} setSelectedKelas={setSelectedKelas}
            setModalData={setModalData} setModal={setModal}
            showToast={showToast} saveKelas={handleSaveKelas} />
        )}
        {activePage === "guru" && (
          <PageGuru guruList={guruList} mapelList={mapelList} kelasList={kelasList}
            {...sharedLookup} setSelectedGuru={setSelectedGuru}
            setModalData={setModalData} setModal={setModal} />
        )}
        {activePage === "kurikulum" && (
          <PageKurikulum mapelList={mapelList} kelasList={kelasList} guruList={guruList}
            setMapelList={setMapelList} setGuruList={setGuruList} showToast={showToast} />
        )}
      </div>

      {/* ── Drawers ──────────────────────────────────────────────── */}
      {selectedGuru && (
        <GuruDrawer guruId={selectedGuru} guruList={guruList} kelasList={kelasList}
          getMapel={getMapel} getKelas={getKelas}
          setSelectedGuru={setSelectedGuru} setModalData={setModalData} setModal={setModal} />
      )}
      {selectedSiswa && (
        <SiswaDrawer siswaId={selectedSiswa} siswaList={siswaList} kelasList={kelasList}
          getKelas={getKelas} setSelectedSiswa={setSelectedSiswa}
          setModalData={setModalData} setModal={setModal}
          setSiswaList={setSiswaList} setKelasList={setKelasList} showToast={showToast} />
      )}

      {/* ── Modals ───────────────────────────────────────────────── */}
      {(modal === "tambah-guru" || modal === "edit-guru") && (
        <ModalGuru modalData={modalData} mapelList={mapelList} kelasList={kelasList}
          saveGuru={handleSaveGuru} onClose={() => setModal(null)} />
      )}
      {(modal === "tambah-siswa" || modal === "edit-siswa") && (
        <ModalSiswa modalData={modalData} kelasList={kelasList}
          saveSiswa={handleSaveSiswa} onClose={() => setModal(null)} />
      )}
      {(modal === "tambah-kelas" || modal === "edit-kelas") && (
        <ModalKelas modalData={modalData} guruList={guruList}
          saveKelas={handleSaveKelas} onClose={() => setModal(null)} />
      )}

      {/* ── Toast ────────────────────────────────────────────────── */}
      {toast && (
        <div className="bounce-in" style={{
          position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)",
          background: toast.color, color: "#fff", borderRadius: 99, padding: "10px 24px",
          fontSize: 13, fontWeight: 700, zIndex: 9999, boxShadow: "0 4px 20px rgba(0,0,0,.25)", whiteSpace: "nowrap"
        }}>
          {toast.msg}
        </div>
      )}
    </div>
  );
};

export default AdminContent;
