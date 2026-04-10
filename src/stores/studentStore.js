/**
 * SR MVP — Student Store (Zustand)
 * Tim 6 Fase 2 | src/stores/studentStore.js
 *
 * State belajar siswa: progress, chat messages, quiz, konten.
 * Digunakan oleh semua halaman di StudentView.
 * TODO Fase 3: hydrate dari API saat mount.
 *
 * [Fase 2 — Tim 5 Integrasi] Tambahan:
 *   needsQuizAnalysis: boolean — flag bahwa kuis baru saja selesai
 *   dan Kak Nusa perlu melakukan evaluasi dialogis otomatis.
 *   lastQuizResult: object — snapshot hasil kuis terakhir untuk context injection.
 */

import { create } from 'zustand';
import { PROGRESS_DATA_INIT, KURIKULUM_IPA } from '../data/masterData';

const makeKey = (mapelId, sub) => `${mapelId}__${sub}`;

export const useStudentStore = create((set, get) => ({
  // ── Progress belajar ──────────────────────────────────────────────
  progressData: { ...PROGRESS_DATA_INIT },

  setProgressData: (updater) => set(state => ({
    progressData: typeof updater === 'function'
      ? updater(state.progressData)
      : updater,
  })),

  markTopicOngoing: (materi) => set(state => {
    const { mapelId, subMateri } = materi;
    if (!subMateri) return state;

    // Hanya update jika subMateri ada di kurikulum resmi
    const validSubs = KURIKULUM_IPA[mapelId] || [];
    if (!validSubs.includes(subMateri)) return state;

    const key = makeKey(mapelId, subMateri);

    // Jangan downgrade jika sudah selesai
    const alreadyDone = state.progressData.sudahSelesai.find(
      m => makeKey(m.mapelId, m.subMateri) === key
    );
    if (alreadyDone) return state;

    // Sudah ongoing, tidak perlu duplikat
    const alreadyOngoing = state.progressData.belumSelesai.find(
      m => makeKey(m.mapelId, m.subMateri) === key
    );
    if (alreadyOngoing) return state;

    return {
      progressData: {
        ...state.progressData,
        belumSelesai: [
          ...state.progressData.belumSelesai,
          {
            id: `auto_${Date.now()}`,
            ...materi,
            progress: 10,
            lastChat: 'Baru saja',
            confDone: [],
            quizDone: false,
            quizScore: null,
          },
        ],
      },
    };
  }),

  markTopicComplete: (materi, score) => set(state => {
    const key = makeKey(materi.mapelId, materi.subMateri);
    const bs = state.progressData.belumSelesai.filter(
      m => makeKey(m.mapelId, m.subMateri) !== key
    );
    const ss = state.progressData.sudahSelesai.filter(
      m => makeKey(m.mapelId, m.subMateri) !== key
    );
    const existing = [
      ...state.progressData.belumSelesai,
      ...state.progressData.sudahSelesai,
    ].find(m => makeKey(m.mapelId, m.subMateri) === key);

    return {
      progressData: {
        belumSelesai: bs,
        sudahSelesai: [
          ...ss,
          { ...(existing ?? materi), progress: 100, quizDone: true, quizScore: score, lastChat: 'Baru saja' },
        ],
      },
    };
  }),

  // ── Chat messages per materi ──────────────────────────────────────
  msgsByKey: {},

  setMessages: (key, msgs) => set(state => ({
    msgsByKey: { ...state.msgsByKey, [key]: msgs },
  })),

  appendMessage: (key, msg) => set(state => ({
    msgsByKey: {
      ...state.msgsByKey,
      [key]: [...(state.msgsByKey[key] ?? []), msg],
    },
  })),

  // ── Konten (mindmap, flashcard, catatan) ──────────────────────────
  confContent: {},

  setConfItem: (materiKey, type, data) => set(state => ({
    confContent: {
      ...state.confContent,
      [materiKey]: { ...(state.confContent[materiKey] ?? {}), [type]: data },
    },
  })),

  // ── Active materi ─────────────────────────────────────────────────
  chatMateri: null,
  setChatMateri: (m) => set({ chatMateri: m }),

  // ── [TIM 5 — Evaluasi Dialogis Pasca-Kuis] ───────────────────────
  // needsQuizAnalysis: true → Kak Nusa harus segera memulai dialog
  //   reflektif berdasarkan hasil kuis yang baru saja diselesaikan.
  // Diset true oleh submitCurrentQuiz (ChatSection) setelah submit berhasil.
  // Diset false oleh ChatSection setelah hidden-context message dikirim.
  needsQuizAnalysis: false,

  // lastQuizResult: snapshot hasil kuis terakhir — dipakai sebagai
  //   context injection ke Kak Nusa agar respons relevan dengan performa.
  // Shape: { score, correct, total, topik, mapelLabel, wrongItems: [{soal, jawaban, userAns}] }
  lastQuizResult: null,

  // Trigger: dipanggil tepat setelah submitQuiz() berhasil dijalankan.
  setQuizAnalysisNeeded: (result) => set({
    needsQuizAnalysis: true,
    lastQuizResult: result,
  }),

  // Dipanggil oleh ChatSection setelah berhasil mengirim hidden context message.
  clearQuizAnalysis: () => set({
    needsQuizAnalysis: false,
  }),
}));