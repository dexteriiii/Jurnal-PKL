"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import JournalHistoryList, { type Journal } from "./journal-history-list";
import {
  type AttendanceStatus,
  isAttendanceStatus,
  parseJournalCatatan,
  serializeJournalCatatan,
} from "@/lib/team-attendance";
import { saveTeamMemberNames, useTeamMemberNames } from "@/lib/use-team-members";

const ImagePreviewModal = dynamic(() => import("./image-preview-modal"), {
  ssr: false,
});

export default function DashboardClient({
  userEmail,
  initialJournals,
  errorMessage,
  successCode,
}: {
  userEmail: string;
  initialJournals: Journal[];
  errorMessage?: string | null;
  successCode?: string | null;
}) {
  const memberNames = useTeamMemberNames(userEmail);
  const [editingMemberIndex, setEditingMemberIndex] = useState<number | null>(null);
  const [editingMemberName, setEditingMemberName] = useState("");
  const buildDefaultMemberStatuses = useCallback(
    (defaultVal: AttendanceStatus = "hadir") => {
      const map: Record<string, AttendanceStatus> = {};
      for (const name of memberNames) {
        map[name] = defaultVal;
      }
      return map;
    },
    [memberNames]
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [tanggal, setTanggal] = useState(new Date().toISOString().split("T")[0]);
  const [status, setStatus] = useState<AttendanceStatus>("hadir");
  const [memberStatuses, setMemberStatuses] = useState<Record<string, AttendanceStatus>>(() =>
    buildDefaultMemberStatuses("hadir")
  );
  const [kegiatan, setKegiatan] = useState("");
  const [catatan, setCatatan] = useState("");
  const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewModalUrl, setPreviewModalUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dismissedSuccess, setDismissedSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const todayIso = useMemo(() => new Date().toISOString().split("T")[0], []);
  const hasTodayEntry = useMemo(
    () => initialJournals.some((j) => j.tanggal === todayIso),
    [initialJournals, todayIso]
  );
  const hasSelectedDateEntry = useMemo(
    () => !editingId && initialJournals.some((j) => j.tanggal === tanggal),
    [editingId, initialJournals, tanggal]
  );
  const successText = useMemo(() => {
    if (dismissedSuccess || !successCode) return null;
    if (successCode === "saved") return "Jurnal baru berhasil disimpan.";
    if (successCode === "updated") return "Perubahan jurnal berhasil diperbarui.";
    if (successCode === "deleted") return "Jurnal berhasil dihapus.";
    return null;
  }, [dismissedSuccess, successCode]);

  const serializedPayload = useMemo(
    () => serializeJournalCatatan(catatan, memberStatuses, memberNames),
    [catatan, memberStatuses, memberNames]
  );

  const hasMixedMemberStatus = useMemo(() => {
    if (memberNames.length <= 1) return false;
    return new Set(memberNames.map((n) => memberStatuses[n] ?? "hadir")).size > 1;
  }, [memberNames, memberStatuses]);

  const clearSelectedFile = useCallback(() => {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleEditClick = useCallback((j: Journal) => {
    const parsed = parseJournalCatatan(j.catatan, j.status, memberNames);
    const nextStatus: AttendanceStatus = isAttendanceStatus(j.status) ? j.status : "hadir";
    setEditingId(j.id);
    setTanggal(j.tanggal);
    setStatus(nextStatus);
    setMemberStatuses(parsed.memberStatuses);
    setKegiatan(j.kegiatan);
    setCatatan(parsed.cleanCatatan);
    setCurrentImageUrl(j.image_url);
    setRemoveImage(false);
    clearSelectedFile();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [clearSelectedFile, memberNames]);

  const handleCancelEdit = () => {
    setEditingId(null);
    setTanggal(new Date().toISOString().split("T")[0]);
    setStatus("hadir");
    setMemberStatuses(buildDefaultMemberStatuses("hadir"));
    setKegiatan("");
    setCatatan("");
    setCurrentImageUrl(null);
    setRemoveImage(false);
    clearSelectedFile();
  };

  const handlePreviewImage = useCallback((url: string) => {
    setPreviewModalUrl(url);
  }, []);

  const startEditMemberName = (idx: number) => {
    setEditingMemberIndex(idx);
    setEditingMemberName(memberNames[idx] ?? "");
  };

  const cancelEditMemberName = () => {
    setEditingMemberIndex(null);
    setEditingMemberName("");
  };

  const saveEditMemberName = () => {
    if (editingMemberIndex === null) return;
    const oldName = memberNames[editingMemberIndex];
    const trimmed = editingMemberName.trim();
    if (!trimmed) {
      cancelEditMemberName();
      return;
    }
    const updatedNames = memberNames.map((n, i) => (i === editingMemberIndex ? trimmed : n));
    saveTeamMemberNames(userEmail, updatedNames);
    if (oldName && oldName !== trimmed) {
      setMemberStatuses((prev) => {
        const next = { ...prev };
        next[trimmed] = prev[oldName] ?? "hadir";
        delete next[oldName];
        return next;
      });
    }
    setEditingMemberIndex(null);
    setEditingMemberName("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100 p-4 sm:p-6 md:p-8">
      <div className="mx-auto max-w-4xl space-y-6 sm:space-y-8">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 sm:p-6 shadow-2xl gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-400 font-semibold text-xs sm:text-sm mb-1">
              <span>⚡</span> Jurnal PKL Digital
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight">Dashboard Aktivitas</h1>
            <p className="text-slate-400 text-xs sm:text-sm mt-0.5 truncate max-w-[250px] sm:max-w-none">{userEmail}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Link href="/rekap" className="w-full sm:w-auto text-center bg-indigo-500/25 hover:bg-indigo-500/40 text-indigo-200 border border-indigo-500/40 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all shadow-lg">
              📝 Rekap & Download Word
            </Link>
            <form action="/auth/signout" method="post" className="w-full sm:w-auto">
              <button type="submit" className="w-full sm:w-auto bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer">Keluar Akun</button>
            </form>
          </div>
        </header>

        {errorMessage && (
          <div className="bg-rose-500/20 border border-rose-500/40 text-rose-200 rounded-2xl p-4 text-xs sm:text-sm font-medium shadow-lg">
            ⚠️ {errorMessage}
          </div>
        )}

        {successText && (
          <div className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 rounded-2xl p-4 text-xs sm:text-sm font-medium shadow-lg flex items-center justify-between gap-3">
            <span>✅ {successText}</span>
            <button
              type="button"
              onClick={() => setDismissedSuccess(true)}
              className="text-xs text-emerald-200/80 hover:text-white cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">Total Jurnal</span>
            <span className="text-base font-bold text-white">{initialJournals.length} hari</span>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">Status Hari Ini</span>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                hasTodayEntry
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                  : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
              }`}
            >
              {hasTodayEntry ? "Sudah Diisi" : "Belum Diisi"}
            </span>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">Anggota Tim</span>
            <span className="text-xs font-semibold text-indigo-200 truncate max-w-[160px]">
              {memberNames.length > 1 ? `${memberNames.length} Orang` : memberNames[0]}
            </span>
          </div>
        </div>

        <section className="bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-2xl p-5 sm:p-7 shadow-2xl">
          <div className="flex flex-wrap justify-between items-center gap-3 pb-4 mb-5 border-b border-white/10">
            <div>
              <h2 className="text-base sm:text-lg font-bold flex items-center gap-2 text-indigo-300">
                <span>✍️</span> {editingId ? "Edit Jurnal PKL" : "Catat Jurnal Hari Ini"}
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Isi kegiatan harian tim beserta status kehadiran masing-masing anggota.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                Batal Edit
              </button>
            )}
          </div>

          <form
            action="/api/journals"
            method="POST"
            encType="multipart/form-data"
            onSubmit={() => setIsSubmitting(true)}
            className="space-y-5"
          >
            {editingId && <input type="hidden" name="id" value={editingId} />}
            {editingId && <input type="hidden" name="remove_image" value={removeImage ? "true" : "false"} />}
            <input type="hidden" name="status" value={serializedPayload.primaryStatus} />
            <input type="hidden" name="catatan" value={serializedPayload.serializedCatatan} />

            {hasSelectedDateEntry && (
              <div className="bg-amber-500/15 border border-amber-500/30 text-amber-200 rounded-xl px-4 py-2.5 text-xs flex items-center gap-2">
                <span>ℹ️</span>
                <span>
                  Tanggal <strong>{tanggal}</strong> sudah memiliki catatan di riwayat. Anda bisa klik <strong>Edit</strong> di riwayat jika ingin memperbarui entri tersebut.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-black/25 border border-white/10 rounded-xl p-3.5 focus-within:border-indigo-500/70 transition-colors">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Tanggal</label>
                <input
                  type="date"
                  name="tanggal"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  onClick={(e) => {
                    try {
                      e.currentTarget.showPicker?.();
                    } catch {
                      // Abaikan jika browser tidak mendukung showPicker
                    }
                  }}
                  required
                  className="w-full bg-transparent text-white focus:outline-none text-sm font-medium cursor-pointer [color-scheme:dark]"
                />
              </div>
              <div className="bg-black/25 border border-white/10 rounded-xl p-3.5 focus-within:border-indigo-500/70 transition-colors">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Status Kehadiran {memberNames.length > 1 ? "(Semua Anggota)" : ""}
                </label>
                <select
                  value={status}
                  onChange={(e) => {
                    const next = isAttendanceStatus(e.target.value) ? e.target.value : "hadir";
                    setStatus(next);
                    setMemberStatuses(buildDefaultMemberStatuses(next));
                  }}
                  className="w-full bg-slate-900/90 rounded-lg px-2 py-1 text-white focus:outline-none text-sm font-medium cursor-pointer"
                >
                  <option value="hadir">Hadir</option>
                  <option value="izin">Izin</option>
                  <option value="sakit">Sakit</option>
                  <option value="libur">Libur</option>
                </select>
              </div>
            </div>

            {memberNames.length > 1 && (
              <div className="bg-black/25 border border-white/10 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                      Kehadiran per Anggota Tim
                    </span>
                    <span className="text-[11px] text-slate-500 hidden sm:inline">
                      • Klik ikon pensil untuk ubah nama
                    </span>
                  </div>
                  {hasMixedMemberStatus && (
                    <span className="text-[11px] text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 rounded-full font-medium">
                      Status anggota berbeda
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {memberNames.map((name, idx) => {
                    const currentMemberStatus = memberStatuses[name] ?? "hadir";
                    const isEditingName = editingMemberIndex === idx;
                    const selectBadgeClass =
                      currentMemberStatus === "hadir"
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                        : currentMemberStatus === "izin"
                          ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                          : currentMemberStatus === "sakit"
                            ? "bg-sky-500/15 text-sky-300 border-sky-500/30"
                            : "bg-slate-500/20 text-slate-300 border-slate-500/30";

                    return (
                      <div
                        key={`${idx}-${name}`}
                        className="flex items-center justify-between gap-2.5 bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 rounded-xl px-3.5 py-2.5 transition-colors"
                      >
                        {isEditingName ? (
                          <div className="flex items-center gap-1.5 flex-1 min-w-0">
                            <input
                              type="text"
                              value={editingMemberName}
                              onChange={(e) => setEditingMemberName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  saveEditMemberName();
                                } else if (e.key === "Escape") {
                                  e.preventDefault();
                                  cancelEditMemberName();
                                }
                              }}
                              autoFocus
                              placeholder="Nama anggota..."
                              className="w-full min-w-0 bg-slate-950 border border-indigo-500/70 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={saveEditMemberName}
                              title="Simpan nama"
                              className="px-2 py-1 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-200 border border-emerald-500/40 text-xs font-semibold cursor-pointer shrink-0"
                            >
                              ✓
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditMemberName}
                              title="Batal"
                              className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 text-xs cursor-pointer shrink-0"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <span className="h-6 w-6 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-[11px] font-bold flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <span className="text-xs sm:text-sm font-medium text-slate-100 truncate">
                                {name}
                              </span>
                              <button
                                type="button"
                                onClick={() => startEditMemberName(idx)}
                                title={`Edit nama ${name}`}
                                aria-label={`Edit nama ${name}`}
                                className="p-1 rounded-md text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/15 transition-colors cursor-pointer shrink-0"
                              >
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  viewBox="0 0 20 20"
                                  fill="currentColor"
                                  className="w-3.5 h-3.5"
                                >
                                  <path d="m5.433 13.917 1.262-3.155A4 4 0 0 1 7.58 9.42l6.92-6.918a2.121 2.121 0 0 1 3 3l-6.92 6.918c-.383.383-.84.685-1.343.886l-3.154 1.262a.5.5 0 0 1-.65-.65Z" />
                                  <path d="M3.5 5.75c0-.69.56-1.25 1.25-1.25H10A.75.75 0 0 0 10 3H4.75A2.75 2.75 0 0 0 2 5.75v9.5A2.75 2.75 0 0 0 4.75 18h9.5A2.75 2.75 0 0 0 17 15.25V10a.75.75 0 0 0-1.5 0v5.25c0 .69-.56 1.25-1.25 1.25h-9.5c-.69 0-1.25-.56-1.25-1.25v-9.5Z" />
                                </svg>
                              </button>
                            </div>
                            <select
                              value={currentMemberStatus}
                              onChange={(e) => {
                                const next = isAttendanceStatus(e.target.value) ? e.target.value : "hadir";
                                setMemberStatuses((prev) => ({ ...prev, [name]: next }));
                              }}
                              className={`border rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none cursor-pointer shrink-0 bg-slate-900 ${selectBadgeClass}`}
                            >
                              <option value="hadir" className="bg-slate-900 text-white">Hadir</option>
                              <option value="izin" className="bg-slate-900 text-white">Izin</option>
                              <option value="sakit" className="bg-slate-900 text-white">Sakit</option>
                              <option value="libur" className="bg-slate-900 text-white">Libur</option>
                            </select>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Uraian Kegiatan</label>
              <textarea name="kegiatan" rows={3} value={kegiatan} onChange={(e) => setKegiatan(e.target.value)} required placeholder="Ceritakan apa saja yang dikerjakan hari ini..." className="w-full bg-black/30 border border-white/10 rounded-xl p-4 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/70 text-sm transition-colors"></textarea>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Catatan / Kendala (Opsional)</label>
              <input type="text" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Kendala atau catatan tambahan..." className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/70 text-sm transition-colors" />
            </div>

            {editingId && (
              currentImageUrl ? (
                removeImage ? (
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3 bg-rose-500/10 p-3 rounded-xl border border-rose-500/30">
                    <p className="text-xs text-rose-300 font-medium">
                      🗑️ Gambar tersimpan akan dihapus saat kamu klik Perbarui Jurnal PKL.
                    </p>
                    <button
                      type="button"
                      onClick={() => setRemoveImage(false)}
                      className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
                    >
                      Urungkan
                    </button>
                  </div>
                ) : (
                  <div className="mb-3 flex flex-wrap items-center gap-3 bg-black/30 p-3 rounded-xl border border-white/10">
                    <button
                      type="button"
                      onClick={() => setPreviewModalUrl(currentImageUrl)}
                      className="cursor-pointer group"
                      title="Klik untuk memperbesar gambar"
                    >
                      <Image
                        src={currentImageUrl}
                        alt="Lampiran saat ini"
                        width={80}
                        height={80}
                        sizes="80px"
                        className="h-20 w-20 object-cover rounded-xl border border-white/20 group-hover:opacity-90 transition-opacity shadow-md"
                      />
                    </button>
                    <div className="flex-1 min-w-[160px]">
                      <p className="text-xs text-indigo-300 font-medium">Foto yang tersimpan saat ini</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Pilih file baru di bawah jika ingin mengganti, atau klik Hapus Gambar.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewModalUrl(currentImageUrl)}
                        className="px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                      >
                        👁️ Lihat Gambar
                      </button>
                      <a
                        href={currentImageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 rounded-lg text-xs font-medium transition-colors"
                      >
                        Tab Baru
                      </a>
                      <button
                        type="button"
                        onClick={() => setRemoveImage(true)}
                        className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                      >
                        🗑️ Hapus Gambar
                      </button>
                    </div>
                  </div>
                )
              ) : (
                <p className="text-xs text-slate-400 mb-2 italic">Belum ada gambar tersimpan pada jurnal ini.</p>
              )
            )}

            {previewUrl && (
              <div className="mb-3 flex flex-wrap items-center gap-3 bg-indigo-500/10 p-3 rounded-xl border border-indigo-500/30">
                <button
                  type="button"
                  onClick={() => setPreviewModalUrl(previewUrl)}
                  className="cursor-pointer group"
                  title="Klik untuk memperbesar preview"
                >
                  <Image
                    src={previewUrl}
                    alt="Preview baru"
                    width={80}
                    height={80}
                    unoptimized
                    className="h-20 w-20 object-cover rounded-xl border border-indigo-500/50 group-hover:opacity-90 transition-opacity shadow-lg"
                  />
                </button>
                <div className="flex-1 min-w-[160px]">
                  <p className="text-xs text-indigo-300 font-medium">Preview Foto Baru yang Dipilih</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Siap diunggah saat menyimpan jurnal.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewModalUrl(previewUrl)}
                    className="px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                  >
                    👁️ Lihat Gambar
                  </button>
                  <button
                    type="button"
                    onClick={clearSelectedFile}
                    className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Lampiran Foto/File (Opsional)</label>
              <input
                ref={fileInputRef}
                type="file"
                name="image"
                accept="image/*"
                onChange={(e) => {
                  if (previewUrl) URL.revokeObjectURL(previewUrl);
                  const file = e.target.files?.[0];
                  if (file) {
                    setPreviewUrl(URL.createObjectURL(file));
                    setRemoveImage(false);
                  } else {
                    setPreviewUrl(null);
                  }
                }}
                className="w-full text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-500/20 file:text-indigo-300 hover:file:bg-indigo-500/35 cursor-pointer"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl shadow-lg shadow-indigo-500/25 transition-all duration-200 text-sm cursor-pointer"
            >
              {isSubmitting
                ? editingId
                  ? "Memperbarui..."
                  : "Menyimpan..."
                : editingId
                  ? "Perbarui Jurnal PKL"
                  : "Simpan Jurnal PKL"}
            </button>
          </form>
        </section>

        <JournalHistoryList
          journals={initialJournals}
          memberNames={memberNames}
          onEdit={handleEditClick}
          onPreviewImage={handlePreviewImage}
        />
      </div>

      {previewModalUrl && (
        <ImagePreviewModal
          url={previewModalUrl}
          onClose={() => setPreviewModalUrl(null)}
        />
      )}
    </div>
  );
}
