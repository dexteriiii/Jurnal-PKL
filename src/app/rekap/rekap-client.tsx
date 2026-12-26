"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { generateAndDownloadDocx } from "@/lib/export-docx";
import {
  formatMemberStatusSummary,
  parseJournalCatatan,
} from "@/lib/team-attendance";
import { useTeamMemberNames } from "@/lib/use-team-members";

type Journal = {
  id: string;
  tanggal: string;
  kegiatan: string;
  catatan: string | null;
  status: string;
  image_url: string | null;
};

const BULAN_INDO = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const HARI_INDO = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function formatTanggalIndo(dateStr: string): string {
  if (!dateStr) return "-";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) return dateStr;
  return `${day} ${BULAN_INDO[month] ?? ""} ${year}`;
}

function formatHariTanggalIndo(dateStr: string): string {
  if (!dateStr) return "-";
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  const hari = HARI_INDO[date.getDay()];
  return `${hari}, ${formatTanggalIndo(dateStr)}`;
}

function getTodayIso(): string {
  return new Date().toISOString().split("T")[0];
}

const ASAL_SEKOLAH = "SMKN 5 Surakarta";

const TEMPAT_PKL_STORAGE_KEY = "jurnal-pkl-tempat-pkl";

function subscribeToTempatPkl(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("jurnal-pkl-tempat-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("jurnal-pkl-tempat-change", callback);
  };
}

function getTempatPklSnapshot(): string {
  try {
    return localStorage.getItem(TEMPAT_PKL_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export default function RekapClient({
  userEmail,
  initialJournals,
}: {
  userEmail: string;
  initialJournals: Journal[];
}) {
  const earliestDate = initialJournals.length > 0 ? initialJournals[0].tanggal : getTodayIso();
  const latestDate =
    initialJournals.length > 0 ? initialJournals[initialJournals.length - 1].tanggal : getTodayIso();

  const [startDate, setStartDate] = useState(earliestDate);
  const [endDate, setEndDate] = useState(latestDate);
  const [activePreset, setActivePreset] = useState<"all" | "week" | "month" | "custom">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "hadir" | "izin" | "sakit" | "libur">("all");
  const [includeImages, setIncludeImages] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);

  const memberNames = useTeamMemberNames(userEmail);
  const tempatPkl = useSyncExternalStore(subscribeToTempatPkl, getTempatPklSnapshot, () => "");

  const handleTempatPklChange = (val: string) => {
    try {
      localStorage.setItem(TEMPAT_PKL_STORAGE_KEY, val);
      window.dispatchEvent(new Event("jurnal-pkl-tempat-change"));
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  };

  const handleStartDateChange = (val: string) => {
    setActivePreset("custom");
    setStartDate(val);
    if (endDate && val && val > endDate) {
      setEndDate(val);
    }
  };

  const handleEndDateChange = (val: string) => {
    setActivePreset("custom");
    setEndDate(val);
    if (startDate && val && val < startDate) {
      setStartDate(val);
    }
  };

  const applyPreset = (preset: "all" | "week" | "month") => {
    setActivePreset(preset);
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];
    if (preset === "all") {
      setStartDate(earliestDate);
      setEndDate(latestDate);
      return;
    }
    if (preset === "week") {
      const weekAgo = new Date(today);
      weekAgo.setDate(today.getDate() - 6);
      setStartDate(weekAgo.toISOString().split("T")[0]);
      setEndDate(todayStr);
      return;
    }
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const yyyy = firstDay.getFullYear();
    const mm = String(firstDay.getMonth() + 1).padStart(2, "0");
    setStartDate(`${yyyy}-${mm}-01`);
    setEndDate(todayStr);
  };

  const filteredJournals = useMemo(() => {
    return initialJournals
      .map((j) => {
        const parsed = parseJournalCatatan(j.catatan, j.status, memberNames);
        return {
          ...j,
          cleanCatatan: parsed.cleanCatatan,
          memberStatuses: parsed.memberStatuses,
          statusLabel: formatMemberStatusSummary(
            parsed.memberStatuses,
            memberNames,
            j.status
          ),
        };
      })
      .filter((j) => {
        if (startDate && j.tanggal < startDate) return false;
        if (endDate && j.tanggal > endDate) return false;
        if (statusFilter !== "all") {
          const matchesPrimary = j.status === statusFilter;
          const matchesMember = memberNames.some(
            (name) => j.memberStatuses[name] === statusFilter
          );
          if (!matchesPrimary && !matchesMember) return false;
        }
        return true;
      });
  }, [initialJournals, startDate, endDate, statusFilter, memberNames]);

  const stats = useMemo(() => {
    return filteredJournals.reduce(
      (acc, j) => {
        acc.total += 1;
        if (j.status === "hadir") acc.hadir += 1;
        else if (j.status === "izin") acc.izin += 1;
        else if (j.status === "sakit") acc.sakit += 1;
        else if (j.status === "libur") acc.libur += 1;
        return acc;
      },
      { total: 0, hadir: 0, izin: 0, sakit: 0, libur: 0 }
    );
  }, [filteredJournals]);

  const memberStats = useMemo(() => {
    return memberNames.map((name) => {
      const counts = { hadir: 0, izin: 0, sakit: 0, libur: 0 };
      for (const j of filteredJournals) {
        const st = j.memberStatuses[name] ?? "hadir";
        counts[st] += 1;
      }
      return { name, ...counts };
    });
  }, [filteredJournals, memberNames]);

  const handleDownloadWord = async () => {
    if (isExportingDocx) return;
    setIsExportingDocx(true);
    try {
      await generateAndDownloadDocx({
        fileName: `Rekap-Jurnal-PKL-${startDate || "awal"}-sd-${endDate || "akhir"}.docx`,
        periodLabel: `${formatTanggalIndo(startDate)} – ${formatTanggalIndo(endDate)}`,
        memberNames,
        tempatPkl,
        asalSekolah: ASAL_SEKOLAH,
        stats,
        memberStats,
        includeImages,
        rows: filteredJournals.map((j) => ({
          tanggalLabel: formatHariTanggalIndo(j.tanggal),
          statusLabel: j.statusLabel,
          kegiatan: j.kegiatan,
          catatan: j.cleanCatatan || "-",
          imageUrl: j.image_url,
        })),
      });
    } finally {
      setIsExportingDocx(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100 p-4 sm:p-6 md:p-8 print:bg-white print:bg-none print:text-black print:p-0 print:min-h-0">
      <div className="mx-auto max-w-5xl space-y-6 print:max-w-none print:space-y-0">
        {/* Control Panel (Disembunyikan saat cetak PDF) */}
        <div className="space-y-6 print:hidden">
          <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 sm:p-6 shadow-2xl gap-4">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-indigo-300 bg-indigo-500/15 border border-indigo-500/25 px-2.5 py-0.5 rounded-full font-semibold text-[11px] mb-2">
                <span>📝</span> Rekapitulasi & Export Laporan
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                Rekap Jurnal PKL
              </h1>
              <p className="text-slate-400 text-xs sm:text-sm mt-0.5 truncate">{userEmail}</p>
            </div>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full lg:w-auto shrink-0">
              <Link
                href="/dashboard"
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-10 bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15 px-4 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-all"
              >
                <span>←</span>
                <span>Dashboard</span>
              </Link>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-10 bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 border border-emerald-500/40 px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer shadow-lg shadow-emerald-500/10"
              >
                <span>🖨️</span>
                <span>Cetak / PDF</span>
              </button>
              <button
                type="button"
                disabled={isExportingDocx}
                onClick={handleDownloadWord}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-10 bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 disabled:opacity-60 disabled:cursor-not-allowed text-white px-5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shadow-lg shadow-indigo-500/25 transition-all cursor-pointer"
              >
                <span>📝</span>
                <span>{isExportingDocx ? "Membuat DOCX..." : "Download Word (.docx)"}</span>
              </button>
            </div>
          </header>

          {/* Filter Rentang Tanggal & Ringkasan */}
          <section className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div>
                <h2 className="text-base font-bold text-indigo-300 flex items-center gap-2">
                  <span>📅</span> Filter Rentang Waktu Tanggal
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Periode aktif:{" "}
                  <span className="text-slate-200 font-medium">
                    {formatTanggalIndo(startDate)} – {formatTanggalIndo(endDate)}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "all", label: "Semua Data" },
                    { id: "week", label: "7 Hari Terakhir" },
                    { id: "month", label: "Bulan Ini" },
                  ] as const
                ).map((preset) => {
                  const isActive = activePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                        isActive
                          ? "bg-indigo-500/30 border-indigo-400/60 text-white shadow-sm shadow-indigo-500/20"
                          : "bg-white/5 hover:bg-white/15 border-white/10 text-slate-300"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-black/25 border border-white/10 rounded-xl p-3.5 focus-within:border-indigo-500/70 transition-colors">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Dari Tanggal
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  onClick={(e) => {
                    try {
                      e.currentTarget.showPicker?.();
                    } catch {
                      // Abaikan jika browser tidak mendukung showPicker
                    }
                  }}
                  className="w-full bg-transparent text-white focus:outline-none text-sm font-medium cursor-pointer [color-scheme:dark]"
                />
              </div>
              <div className="bg-black/25 border border-white/10 rounded-xl p-3.5 focus-within:border-indigo-500/70 transition-colors">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Sampai Tanggal
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => handleEndDateChange(e.target.value)}
                  onClick={(e) => {
                    try {
                      e.currentTarget.showPicker?.();
                    } catch {
                      // Abaikan jika browser tidak mendukung showPicker
                    }
                  }}
                  className="w-full bg-transparent text-white focus:outline-none text-sm font-medium cursor-pointer [color-scheme:dark]"
                />
              </div>
              <div className="bg-black/25 border border-white/10 rounded-xl p-3.5 focus-within:border-indigo-500/70 transition-colors">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Filter Status
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as "all" | "hadir" | "izin" | "sakit" | "libur")
                  }
                  className="w-full bg-slate-900/90 rounded-lg px-2 py-1 text-white focus:outline-none text-sm font-medium cursor-pointer"
                >
                  <option value="all">Semua Status</option>
                  <option value="hadir">Masuk (Hadir)</option>
                  <option value="sakit">Sakit</option>
                  <option value="izin">Izin</option>
                  <option value="libur">Libur</option>
                </select>
              </div>
            </div>

            {/* Statistik Ringkas */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="bg-black/30 border border-slate-800 rounded-xl p-3 text-center">
                <p className="text-[11px] uppercase text-slate-400 font-semibold">Total Catatan</p>
                <p className="text-xl font-bold text-white mt-0.5">{stats.total}</p>
              </div>
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-center">
                <p className="text-[11px] uppercase text-emerald-300 font-semibold">Hadir</p>
                <p className="text-xl font-bold text-emerald-300 mt-0.5">{stats.hadir}</p>
              </div>
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-center">
                <p className="text-[11px] uppercase text-amber-300 font-semibold">Izin</p>
                <p className="text-xl font-bold text-amber-300 mt-0.5">{stats.izin}</p>
              </div>
              <div className="bg-sky-500/10 border border-sky-500/20 rounded-xl p-3 text-center">
                <p className="text-[11px] uppercase text-sky-300 font-semibold">Sakit</p>
                <p className="text-xl font-bold text-sky-300 mt-0.5">{stats.sakit}</p>
              </div>
              <div className="bg-slate-500/10 border border-slate-500/20 rounded-xl p-3 text-center col-span-2 sm:col-span-1">
                <p className="text-[11px] uppercase text-slate-300 font-semibold">Libur</p>
                <p className="text-xl font-bold text-slate-300 mt-0.5">{stats.libur}</p>
              </div>
            </div>

            <div className="pt-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Tempat PKL (Isi Sendiri)
              </label>
              <input
                type="text"
                value={tempatPkl}
                onChange={(e) => handleTempatPklChange(e.target.value)}
                placeholder="Contoh: UPT KOMPUTER UNISRI"
                className="w-full bg-black/40 border border-slate-700 rounded-xl px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeImages}
                  onChange={(e) => setIncludeImages(e.target.checked)}
                  className="rounded border-slate-600 bg-black/40 text-indigo-500 focus:ring-indigo-500"
                />
                Sertakan lampiran foto di tabel Word
              </label>
              <p className="text-xs text-slate-400">
                💡 Klik <strong className="text-slate-200">Download Word (.docx)</strong> untuk mengunduh laporan yang rapi dibuka di Google Docs maupun Microsoft Word.
              </p>
            </div>
          </section>
        </div>

        {/* Area Pratinjau & Export Word */}
        <article className="bg-white text-black rounded-2xl p-6 sm:p-8 shadow-2xl print:shadow-none print:rounded-none print:p-0 font-serif space-y-4">
          {/* Kop Laporan */}
          <header className="text-center border-b-2 border-black pb-3">
            <h2 className="text-sm sm:text-base font-bold uppercase tracking-wide">
              Laporan Rekapitulasi Jurnal Praktik Kerja Lapangan (PKL)
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
              Periode: {formatTanggalIndo(startDate)} – {formatTanggalIndo(endDate)}
            </p>
          </header>

          {/* Identitas Rapi */}
          <div className="grid grid-cols-1 sm:grid-cols-[1.1fr_1fr] print:grid-cols-[1.1fr_1fr] gap-3 text-xs sm:text-sm print:text-xs bg-slate-50 border border-slate-300 rounded-lg p-3.5 print:bg-transparent print:border-black print:rounded-none">
            <div className="space-y-1">
              <div className="flex items-start gap-1.5">
                <span className="font-bold w-20 sm:w-24 print:w-[72px] shrink-0 whitespace-nowrap">Nama Tim</span>
                <span className="shrink-0">:</span>
                <div className="space-y-0.5 min-w-0">
                  {memberNames.map((n, i) => (
                    <div key={n} className="font-medium whitespace-nowrap">
                      {memberNames.length > 1 ? `${i + 1}. ${n}` : n}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-start gap-1.5">
                <span className="font-bold w-24 sm:w-28 print:w-[82px] shrink-0 whitespace-nowrap">Tempat PKL</span>
                <span className="shrink-0">:</span>
                <span className="break-words">{tempatPkl.trim() || "-"}</span>
              </div>
              <div className="flex items-start gap-1.5">
                <span className="font-bold w-24 sm:w-28 print:w-[82px] shrink-0 whitespace-nowrap">Asal Sekolah</span>
                <span className="shrink-0">:</span>
                <span>{ASAL_SEKOLAH}</span>
              </div>
            </div>
          </div>

          {/* Ringkasan Kehadiran */}
          {memberStats.length > 1 ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold">Ringkasan Kehadiran</span>
                <span className="text-slate-700">
                  Total Catatan: <strong>{stats.total} hari</strong>
                  {stats.libur > 0 ? ` (termasuk ${stats.libur} hari libur)` : ""}
                </span>
              </div>
              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full border-collapse border border-black text-xs">
                  <thead>
                    <tr className="bg-slate-100 print:bg-slate-100">
                      <th className="border border-black px-2.5 py-1.5 text-left">Nama Anggota Tim</th>
                      <th className="border border-black px-2 py-1.5 text-center w-16">Hadir</th>
                      <th className="border border-black px-2 py-1.5 text-center w-16">Izin</th>
                      <th className="border border-black px-2 py-1.5 text-center w-16">Sakit</th>
                      <th className="border border-black px-2 py-1.5 text-center w-16">Libur</th>
                      <th className="border border-black px-2 py-1.5 text-center w-24">Kehadiran</th>
                    </tr>
                  </thead>
                  <tbody>
                    {memberStats.map((m) => {
                      const activeWorkDays = m.hadir + m.izin + m.sakit;
                      const pct = activeWorkDays > 0 ? Math.round((m.hadir / activeWorkDays) * 100) : 0;
                      return (
                        <tr key={m.name}>
                          <td className="border border-black px-2.5 py-1.5 font-medium">{m.name}</td>
                          <td className="border border-black px-2 py-1.5 text-center">{m.hadir}</td>
                          <td className="border border-black px-2 py-1.5 text-center">{m.izin}</td>
                          <td className="border border-black px-2 py-1.5 text-center">{m.sakit}</td>
                          <td className="border border-black px-2 py-1.5 text-center">{m.libur}</td>
                          <td className="border border-black px-2 py-1.5 text-center font-bold">{pct}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              <div className="border border-black bg-slate-50 px-3 py-2 text-center print:bg-transparent">
                <div className="text-[10px] uppercase tracking-wider text-slate-600 font-bold">Total Catatan</div>
                <div className="text-sm sm:text-base font-bold mt-0.5">{stats.total} hari</div>
              </div>
              <div className="border border-black bg-emerald-50 px-3 py-2 text-center print:bg-transparent">
                <div className="text-[10px] uppercase tracking-wider text-emerald-800 font-bold">Hadir</div>
                <div className="text-sm sm:text-base font-bold text-emerald-900 mt-0.5">{stats.hadir}</div>
              </div>
              <div className="border border-black bg-amber-50 px-3 py-2 text-center print:bg-transparent">
                <div className="text-[10px] uppercase tracking-wider text-amber-800 font-bold">Izin</div>
                <div className="text-sm sm:text-base font-bold text-amber-900 mt-0.5">{stats.izin}</div>
              </div>
              <div className="border border-black bg-sky-50 px-3 py-2 text-center print:bg-transparent">
                <div className="text-[10px] uppercase tracking-wider text-sky-800 font-bold">Sakit</div>
                <div className="text-sm sm:text-base font-bold text-sky-900 mt-0.5">{stats.sakit}</div>
              </div>
              <div className="border border-black bg-slate-50 px-3 py-2 text-center col-span-2 sm:col-span-1 print:bg-transparent">
                <div className="text-[10px] uppercase tracking-wider text-slate-600 font-bold">Libur</div>
                <div className="text-sm sm:text-base font-bold mt-0.5">{stats.libur}</div>
              </div>
            </div>
          )}

          {/* Tabel Rekapitulasi Jurnal */}
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full border-collapse border border-black text-xs print:table-fixed">
              <thead>
                <tr className="bg-slate-100 print:bg-slate-100">
                  <th className="border border-black px-2 py-2 text-center w-9 print:w-8">No</th>
                  <th className="border border-black px-2.5 py-2 text-left w-36 print:w-28">Hari / Tanggal</th>
                  <th className="border border-black px-2 py-2 text-center w-24 print:w-20">Status</th>
                  <th className="border border-black px-2.5 py-2 text-left">Uraian Kegiatan</th>
                  <th className="border border-black px-2.5 py-2 text-left w-40 print:w-36">Catatan / Kendala</th>
                  {includeImages && (
                    <th className="border border-black px-2 py-2 text-center w-24 print:w-20">Lampiran</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredJournals.length > 0 ? (
                  filteredJournals.map((j, idx) => (
                    <tr key={j.id} className="break-inside-avoid">
                      <td className="border border-black px-2 py-2 text-center align-top">{idx + 1}</td>
                      <td className="border border-black px-2.5 py-2 align-top">
                        {formatHariTanggalIndo(j.tanggal)}
                      </td>
                      <td className="border border-black px-2 py-2 text-center align-top whitespace-pre-line">
                        {j.statusLabel}
                      </td>
                      <td className="border border-black px-2.5 py-2 align-top whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                        {j.kegiatan}
                      </td>
                      <td className="border border-black px-2.5 py-2 align-top whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                        {j.cleanCatatan || "-"}
                      </td>
                      {includeImages && (
                        <td className="border border-black px-2 py-2 text-center align-top">
                          {j.image_url ? (
                            <Image
                              src={j.image_url}
                              alt={`Lampiran ${j.tanggal}`}
                              width={64}
                              height={64}
                              unoptimized
                              className="h-16 w-16 object-cover mx-auto border border-slate-300"
                            />
                          ) : (
                            "-"
                          )}
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={includeImages ? 6 : 5}
                      className="border border-black px-4 py-8 text-center italic text-slate-600"
                    >
                      Tidak ada data jurnal pada rentang tanggal yang dipilih.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

        </article>
      </div>
    </div>
  );
}
