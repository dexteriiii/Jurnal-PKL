"use client";

import { memo } from "react";
import Image from "next/image";

export type Journal = {
  id: string;
  tanggal: string;
  kegiatan: string;
  catatan: string | null;
  status: string;
  image_url: string | null;
};

const JournalHistoryList = memo(function JournalHistoryList({
  journals,
  onEdit,
  onPreviewImage,
}: {
  journals: Journal[];
  onEdit: (journal: Journal) => void;
  onPreviewImage: (url: string) => void;
}) {
  return (
    <section className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 sm:p-6 shadow-2xl">
      <h2 className="text-base sm:text-lg font-bold mb-4 flex items-center gap-2 text-indigo-300">
        <span>📚</span> Riwayat Jurnal
      </h2>
      {journals && journals.length > 0 ? (
        <div className="space-y-4">
          {journals.map((j, index) => (
            <div
              key={j.id}
              className="bg-black/30 border border-slate-800 rounded-xl p-4 sm:p-5 hover:border-slate-700 transition-colors flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
            >
              <div className="space-y-2 flex-1 w-full">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-indigo-300 text-xs sm:text-sm">{j.tanggal}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-bold uppercase ${
                      j.status === "hadir"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : j.status === "izin"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          : j.status === "sakit"
                            ? "bg-sky-500/20 text-sky-300 border border-sky-500/30"
                            : "bg-slate-500/20 text-slate-300 border border-slate-500/30"
                    }`}
                  >
                    {j.status}
                  </span>
                </div>
                <p className="text-slate-200 text-xs sm:text-sm whitespace-pre-wrap">{j.kegiatan}</p>
                {j.catatan && (
                  <p className="text-slate-400 text-xs italic bg-white/5 p-2 rounded-lg border border-white/5">
                    Catatan: {j.catatan}
                  </p>
                )}
                {j.image_url && (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => onPreviewImage(j.image_url!)}
                      className="cursor-pointer group"
                      title="Klik untuk memperbesar gambar"
                    >
                      <Image
                        src={j.image_url}
                        alt="Lampiran"
                        width={96}
                        height={96}
                        sizes="96px"
                        priority={index === 0}
                        loading={index === 0 ? "eager" : "lazy"}
                        className="h-20 w-20 sm:h-24 sm:w-24 object-cover rounded-xl border border-white/10 group-hover:opacity-90 transition-opacity"
                      />
                    </button>
                  </div>
                )}
              </div>
              <div className="flex sm:flex-col gap-2 w-full sm:w-auto justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-800">
                <button
                  type="button"
                  onClick={() => onEdit(j)}
                  className="flex-1 sm:flex-none px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-medium transition-colors cursor-pointer text-center"
                >
                  Edit
                </button>
                <form
                  action="/api/journals/delete"
                  method="POST"
                  onSubmit={(e) => {
                    if (!confirm("Yakin ingin menghapus jurnal ini?")) e.preventDefault();
                  }}
                  className="flex-1 sm:flex-none"
                >
                  <input type="hidden" name="id" value={j.id} />
                  <button
                    type="submit"
                    className="w-full px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 rounded-lg text-xs font-medium transition-colors cursor-pointer text-center"
                  >
                    Hapus
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 text-slate-500 text-xs sm:text-sm">
          Belum ada catatan jurnal yang tersimpan. Mulai tulis kegiatan pertamamu di atas!
        </div>
      )}
    </section>
  );
});

export default JournalHistoryList;
