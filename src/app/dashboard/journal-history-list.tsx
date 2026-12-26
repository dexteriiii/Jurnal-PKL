"use client";

import { memo, useMemo, useState } from "react";
import Image from "next/image";
import {
  formatMemberStatusSummary,
  parseJournalCatatan,
} from "@/lib/team-attendance";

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
  memberNames = [],
  onEdit,
  onPreviewImage,
}: {
  journals: Journal[];
  memberNames?: string[];
  onEdit: (journal: Journal) => void;
  onPreviewImage: (url: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "hadir" | "izin" | "sakit" | "libur">("all");

  const filteredJournals = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return journals
      .map((j) => ({
        journal: j,
        parsed: parseJournalCatatan(j.catatan, j.status, memberNames),
      }))
      .filter(({ journal, parsed }) => {
        if (statusFilter !== "all") {
          const matchesPrimary = journal.status === statusFilter;
          const matchesMember = memberNames.some(
            (name) => parsed.memberStatuses[name] === statusFilter
          );
          if (!matchesPrimary && !matchesMember) return false;
        }
        if (query) {
          const inKegiatan = journal.kegiatan.toLowerCase().includes(query);
          const inCatatan = parsed.cleanCatatan.toLowerCase().includes(query);
          const inTanggal = journal.tanggal.toLowerCase().includes(query);
          if (!inKegiatan && !inCatatan && !inTanggal) return false;
        }
        return true;
      });
  }, [journals, memberNames, searchQuery, statusFilter]);

  return (
    <section className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-base sm:text-lg font-bold flex items-center gap-2 text-indigo-300">
          <span>📚</span> Riwayat Jurnal ({filteredJournals.length})
        </h2>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kegiatan / tanggal..."
            className="w-full sm:w-52 bg-black/40 border border-slate-700 rounded-xl px-3.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | "hadir" | "izin" | "sakit" | "libur")
            }
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="all">Semua Status</option>
            <option value="hadir">Hadir</option>
            <option value="izin">Izin</option>
            <option value="sakit">Sakit</option>
            <option value="libur">Libur</option>
          </select>
        </div>
      </div>

      {filteredJournals.length > 0 ? (
        <div className="space-y-4">
          {filteredJournals.map(({ journal: j, parsed }, index) => {
            const statusLabel = formatMemberStatusSummary(
              parsed.memberStatuses,
              memberNames,
              j.status
            );
            return (
            <div
              key={j.id}
              className="bg-black/30 border border-slate-800 rounded-xl p-4 sm:p-5 hover:border-slate-700 transition-colors flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
            >
              <div className="space-y-2 flex-1 w-full">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <span className="font-semibold text-indigo-300 text-xs sm:text-sm">{j.tanggal}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-bold uppercase ${
                      parsed.hasMixedStatus
                        ? "bg-amber-500/20 text-amber-200 border border-amber-500/30"
                        : j.status === "hadir"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : j.status === "izin"
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                            : j.status === "sakit"
                              ? "bg-sky-500/20 text-sky-300 border border-sky-500/30"
                              : "bg-slate-500/20 text-slate-300 border border-slate-500/30"
                    }`}
                  >
                    {statusLabel}
                  </span>
                </div>
                <p className="text-slate-200 text-xs sm:text-sm whitespace-pre-wrap">{j.kegiatan}</p>
                {parsed.cleanCatatan && (
                  <p className="text-slate-400 text-xs italic bg-white/5 p-2 rounded-lg border border-white/5">
                    Catatan: {parsed.cleanCatatan}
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
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 text-slate-500 text-xs sm:text-sm">
          {journals.length === 0
            ? "Belum ada catatan jurnal yang tersimpan. Mulai tulis kegiatan pertamamu di atas!"
            : "Tidak ada jurnal yang cocok dengan pencarian atau filter status."}
        </div>
      )}
    </section>
  );
});

export default JournalHistoryList;
