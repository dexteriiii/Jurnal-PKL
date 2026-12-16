"use client";

import { useRef, useState } from "react";
import Link from "next/link";

type Journal = {
  id: string;
  tanggal: string;
  kegiatan: string;
  catatan: string | null;
  status: string;
  image_url: string | null;
};

export default function DashboardClient({
  userEmail,
  initialJournals,
  errorMessage,
}: {
  userEmail: string;
  initialJournals: Journal[];
  errorMessage?: string | null;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tanggal, setTanggal] = useState(new Date().toISOString().split("T")[0]);
  const [status, setStatus] = useState("hadir");
  const [kegiatan, setKegiatan] = useState("");
  const [catatan, setCatatan] = useState("");
  const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewModalUrl, setPreviewModalUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const clearSelectedFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleEditClick = (j: Journal) => {
    setEditingId(j.id);
    setTanggal(j.tanggal);
    setStatus(j.status);
    setKegiatan(j.kegiatan);
    setCatatan(j.catatan || "");
    setCurrentImageUrl(j.image_url);
    setRemoveImage(false);
    clearSelectedFile();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTanggal(new Date().toISOString().split("T")[0]);
    setStatus("hadir");
    setKegiatan("");
    setCatatan("");
    setCurrentImageUrl(null);
    setRemoveImage(false);
    clearSelectedFile();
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
              📄 Rekap & Cetak PDF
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

        <section className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 sm:p-6 shadow-2xl">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-base sm:text-lg font-bold flex items-center gap-2 text-indigo-300">
              <span>✍️</span> {editingId ? "Edit Jurnal PKL" : "Catat Jurnal Hari Ini"}
            </h2>
            {editingId && <button type="button" onClick={handleCancelEdit} className="text-xs text-slate-400 hover:text-white underline cursor-pointer">Batal Edit</button>}
          </div>

          <form action="/api/journals" method="POST" encType="multipart/form-data" className="space-y-4">
            {editingId && <input type="hidden" name="id" value={editingId} />}
            {editingId && <input type="hidden" name="remove_image" value={removeImage ? "true" : "false"} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Tanggal</label>
                <input type="date" name="tanggal" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required className="w-full bg-black/40 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Status Kehadiran</label>
                <select name="status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm">
                  <option value="hadir">Hadir</option>
                  <option value="izin">Izin</option>
                  <option value="sakit">Sakit</option>
                  <option value="libur">Libur</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Uraian Kegiatan</label>
              <textarea name="kegiatan" rows={3} value={kegiatan} onChange={(e) => setKegiatan(e.target.value)} required placeholder="Ceritakan apa saja yang dikerjakan hari ini..." className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"></textarea>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Catatan / Kendala (Opsional)</label>
              <input type="text" name="catatan" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Kendala atau catatan tambahan..." className="w-full bg-black/40 border border-slate-700 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm" />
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
                      <img src={currentImageUrl} alt="Lampiran saat ini" className="h-20 w-20 object-cover rounded-xl border border-white/20 group-hover:opacity-90 transition-opacity shadow-md" />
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
                  <img src={previewUrl} alt="Preview baru" className="h-20 w-20 object-cover rounded-xl border border-indigo-500/50 group-hover:opacity-90 transition-opacity shadow-lg" />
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

            <button type="submit" className="w-full bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white font-semibold py-3 px-6 rounded-xl shadow-lg shadow-indigo-500/25 transition-all duration-200 text-sm cursor-pointer">
              {editingId ? "Perbarui Jurnal PKL" : "Simpan Jurnal PKL"}
            </button>
          </form>
        </section>

        {errorMessage && (
          <div className="bg-rose-500/20 border border-rose-500/40 text-rose-200 rounded-2xl p-4 text-xs sm:text-sm font-medium shadow-lg">
            ⚠️ {errorMessage}
          </div>
        )}

        <section className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 sm:p-6 shadow-2xl">
          <h2 className="text-base sm:text-lg font-bold mb-4 flex items-center gap-2 text-indigo-300">
            <span>📚</span> Riwayat Jurnal
          </h2>
          {initialJournals && initialJournals.length > 0 ? (
            <div className="space-y-4">
              {initialJournals.map((j) => (
                <div key={j.id} className="bg-black/30 border border-slate-800 rounded-xl p-4 sm:p-5 hover:border-slate-700 transition-all flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="space-y-2 flex-1 w-full">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-indigo-300 text-xs sm:text-sm">{j.tanggal}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-bold uppercase ${
                        j.status === "hadir" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" :
                        j.status === "izin" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" :
                        j.status === "sakit" ? "bg-sky-500/20 text-sky-300 border border-sky-500/30" : "bg-slate-500/20 text-slate-300 border border-slate-500/30"
                      }`}>
                        {j.status}
                      </span>
                    </div>
                    <p className="text-slate-200 text-xs sm:text-sm whitespace-pre-wrap">{j.kegiatan}</p>
                    {j.catatan && <p className="text-slate-400 text-xs italic bg-white/5 p-2 rounded-lg border border-white/5">Catatan: {j.catatan}</p>}
                    {j.image_url && (
                      <div className="mt-2">
                        <button
                          type="button"
                          onClick={() => setPreviewModalUrl(j.image_url)}
                          className="cursor-pointer group"
                          title="Klik untuk memperbesar gambar"
                        >
                          <img src={j.image_url} alt="Lampiran" className="h-20 w-20 sm:h-24 sm:w-24 object-cover rounded-xl border border-white/10 group-hover:opacity-90 transition-opacity" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex sm:flex-col gap-2 w-full sm:w-auto justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-800">
                    <button onClick={() => handleEditClick(j)} className="flex-1 sm:flex-none px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-medium transition-colors cursor-pointer text-center">Edit</button>
                    <form action="/api/journals/delete" method="POST" onSubmit={(e) => { if (!confirm("Yakin ingin menghapus jurnal ini?")) e.preventDefault(); }} className="flex-1 sm:flex-none">
                      <input type="hidden" name="id" value={j.id} />
                      <button type="submit" className="w-full px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 rounded-lg text-xs font-medium transition-colors cursor-pointer text-center">Hapus</button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500 text-xs sm:text-sm">Belum ada catatan jurnal yang tersimpan. Mulai tulis kegiatan pertamamu di atas!</div>
          )}
        </section>
      </div>

      {previewModalUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewModalUrl(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-slate-900 border border-white/15 rounded-2xl p-4 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-200">Pratinjau Gambar Lampiran</span>
              <div className="flex items-center gap-2">
                <a
                  href={previewModalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-medium transition-colors"
                >
                  Buka di Tab Baru
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewModalUrl(null)}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
            <div className="max-h-[75vh] overflow-auto flex items-center justify-center bg-black/50 rounded-xl p-2">
              <img
                src={previewModalUrl}
                alt="Pratinjau lampiran"
                className="max-h-[70vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
