"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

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

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMultilineHtml(text: string): string {
  return escapeHtml(text).replace(/\r?\n/g, "<br/>");
}

const ACCOUNT_NAMES: Record<string, string[]> = {
  "zidan@gmail.com": ["-Almay Sonhaji", "-Zidan Pradana Kusuma"],
  "fajar@gmail.com": ["-Andaryoko W.M", "-Fajar Noval A."],
};

function getNamesFromEmail(email: string): string[] {
  if (!email) return ["-"];
  const normalized = email.trim().toLowerCase();
  if (ACCOUNT_NAMES[normalized]) {
    return ACCOUNT_NAMES[normalized];
  }
  const localPart = email.split("@")[0] || email;
  const words = localPart
    .replace(/[._-]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return [email];
  return [
    words
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" "),
  ];
}

const ASAL_SEKOLAH = "SMKN 5 Surakarta";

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
  const [statusFilter, setStatusFilter] = useState<"all" | "hadir" | "izin" | "sakit" | "libur">("all");
  const [includeImages, setIncludeImages] = useState(false);

  const autoNames = useMemo(() => getNamesFromEmail(userEmail), [userEmail]);
  const [tempatPkl, setTempatPkl] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("jurnal-pkl-tempat-pkl");
      if (saved !== null) {
        setTempatPkl(saved);
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, []);

  const handleTempatPklChange = (val: string) => {
    setTempatPkl(val);
    try {
      localStorage.setItem("jurnal-pkl-tempat-pkl", val);
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  };

  const applyPreset = (preset: "all" | "week" | "month") => {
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
    return initialJournals.filter((j) => {
      if (startDate && j.tanggal < startDate) return false;
      if (endDate && j.tanggal > endDate) return false;
      if (statusFilter !== "all" && j.status !== statusFilter) return false;
      return true;
    });
  }, [initialJournals, startDate, endDate, statusFilter]);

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

  const handleDownloadWord = () => {
    const rowsHtml =
      filteredJournals.length > 0
        ? filteredJournals
            .map(
              (j, idx) => `
          <tr>
            <td style="border:1px solid #000;padding:6px 8px;text-align:center;vertical-align:top;">${idx + 1}</td>
            <td style="border:1px solid #000;padding:6px 8px;vertical-align:top;">${escapeHtml(formatHariTanggalIndo(j.tanggal))}</td>
            <td style="border:1px solid #000;padding:6px 8px;text-align:center;vertical-align:top;">${escapeHtml(j.status.toLowerCase())}</td>
            <td style="border:1px solid #000;padding:6px 8px;vertical-align:top;">${formatMultilineHtml(j.kegiatan)}</td>
            <td style="border:1px solid #000;padding:6px 8px;vertical-align:top;">${j.catatan ? formatMultilineHtml(j.catatan) : "-"}</td>
            ${
              includeImages
                ? `<td style="border:1px solid #000;padding:6px 8px;text-align:center;vertical-align:top;">${
                    j.image_url
                      ? `<img src="${escapeHtml(j.image_url)}" width="64" height="64" alt="Lampiran" />`
                      : "-"
                  }</td>`
                : ""
            }
          </tr>`
            )
            .join("")
        : `
          <tr>
            <td colspan="${includeImages ? 6 : 5}" style="border:1px solid #000;padding:16px;text-align:center;font-style:italic;">
              Tidak ada data jurnal pada rentang tanggal yang dipilih.
            </td>
          </tr>`;

    const displayTempat = tempatPkl.trim() || "-";
    const namaLinesHtml =
      autoNames.length > 0
        ? autoNames.map((n) => escapeHtml(n)).join("<br/>")
        : "-";

    const wordHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>Rekap Jurnal PKL</title>
  <style>
    @page { size: A4 portrait; margin: 1.5cm; }
    body { font-family: "Times New Roman", Times, serif; font-size: 11pt; color: #000; }
    table { border-collapse: collapse; width: 100%; }
  </style>
</head>
<body>
  <div style="margin-bottom:10px;font-size:11pt;line-height:1.5;">
    <table style="border-collapse:collapse;width:auto;margin:0;padding:0;font-size:11pt;line-height:1.5;">
      <tr>
        <td style="border:none;padding:0 4px 0 0;vertical-align:top;white-space:nowrap;width:1%;"><strong>Nama :</strong></td>
        <td style="border:none;padding:0;vertical-align:top;">${namaLinesHtml}</td>
      </tr>
    </table>
    <div><strong>Tempat pkl :</strong> ${escapeHtml(displayTempat)}</div>
    <div><strong>Asal Sekolah :</strong> ${escapeHtml(ASAL_SEKOLAH)}</div>
  </div>

  <div style="border:1px solid #000;padding:8px 12px;margin-bottom:12px;font-size:10.5pt;">
    <strong>Total Jurnal:</strong> ${stats.total} hari &nbsp;&nbsp;&nbsp;
    <strong>Hadir:</strong> ${stats.hadir} &nbsp;&nbsp;&nbsp;
    <strong>Izin:</strong> ${stats.izin} &nbsp;&nbsp;&nbsp;
    <strong>Sakit:</strong> ${stats.sakit} &nbsp;&nbsp;&nbsp;
    <strong>Libur:</strong> ${stats.libur}
  </div>

  <table style="width:100%;border-collapse:collapse;font-size:10.5pt;">
    <thead>
      <tr style="background-color:#f1f5f9;">
        <th style="border:1px solid #000;padding:6px 8px;text-align:center;width:36px;">No</th>
        <th style="border:1px solid #000;padding:6px 8px;text-align:left;width:130px;">Hari / Tanggal</th>
        <th style="border:1px solid #000;padding:6px 8px;text-align:center;width:65px;">Status</th>
        <th style="border:1px solid #000;padding:6px 8px;text-align:left;">Uraian Kegiatan</th>
        <th style="border:1px solid #000;padding:6px 8px;text-align:left;width:140px;">Catatan / Kendala</th>
        ${
          includeImages
            ? `<th style="border:1px solid #000;padding:6px 8px;text-align:center;width:80px;">Lampiran</th>`
            : ""
        }
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
</body>
</html>`;

    const blob = new Blob(["\ufeff", wordHtml], {
      type: "application/msword;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Rekap-Jurnal-PKL-${startDate || "awal"}-sd-${endDate || "akhir"}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100 p-4 sm:p-6 md:p-8 print:bg-white print:text-black print:p-0 print:min-h-0">
      <div className="mx-auto max-w-5xl space-y-6 print:max-w-none print:space-y-0">
        {/* Control Panel (Disembunyikan saat cetak PDF) */}
        <div className="space-y-6 print:hidden">
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 sm:p-6 shadow-2xl gap-4">
            <div>
              <div className="flex items-center gap-2 text-indigo-400 font-semibold text-xs sm:text-sm mb-1">
                <span>📝</span> Rekapitulasi & Export Word
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                Rekap & Download Word Jurnal PKL
              </h1>
              <p className="text-slate-400 text-xs sm:text-sm mt-0.5">{userEmail}</p>
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <Link
                href="/dashboard"
                className="flex-1 sm:flex-none text-center bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all"
              >
                ← Kembali ke Dashboard
              </Link>
              <button
                type="button"
                onClick={handleDownloadWord}
                className="flex-1 sm:flex-none bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold shadow-lg shadow-indigo-500/25 transition-all cursor-pointer"
              >
                📝 Download Word (.doc)
              </button>
            </div>
          </header>

          {/* Filter Rentang Tanggal & Ringkasan */}
          <section className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-bold text-indigo-300 flex items-center gap-2">
                <span>📅</span> Filter Rentang Waktu Tanggal
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applyPreset("all")}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-medium text-slate-300 cursor-pointer"
                >
                  Semua Data
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("week")}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-medium text-slate-300 cursor-pointer"
                >
                  7 Hari Terakhir
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("month")}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-medium text-slate-300 cursor-pointer"
                >
                  Bulan Ini
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Dari Tanggal
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-black/40 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Sampai Tanggal
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-black/40 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Filter Status
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as "all" | "hadir" | "izin" | "sakit" | "libur")
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm"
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
                💡 Klik <strong className="text-slate-200">Download Word (.doc)</strong> untuk mengunduh laporan yang bisa langsung diedit di Microsoft Word / Google Docs.
              </p>
            </div>
          </section>
        </div>

        {/* Area Pratinjau & Export Word */}
        <article className="bg-white text-black rounded-2xl p-6 sm:p-8 shadow-2xl print:shadow-none print:rounded-none print:p-0 font-serif">
          {/* Header Identitas Singkat */}
          <div className="mb-3 text-xs sm:text-sm leading-relaxed">
            <div className="flex items-start gap-1">
              <strong className="whitespace-nowrap">Nama :</strong>
              <div>
                {autoNames.map((n) => (
                  <div key={n}>{n}</div>
                ))}
              </div>
            </div>
            <div>
              <strong>Tempat pkl :</strong> {tempatPkl.trim() || "-"}
            </div>
            <div>
              <strong>Asal Sekolah :</strong> {ASAL_SEKOLAH}
            </div>
          </div>

          {/* Ringkasan Kehadiran */}
          <div className="mb-4 text-xs border border-black px-3 py-2 flex flex-wrap gap-x-6 gap-y-1 bg-slate-50 print:bg-transparent">
            <span>
              <strong>Total Jurnal:</strong> {stats.total} hari
            </span>
            <span>
              <strong>Hadir:</strong> {stats.hadir}
            </span>
            <span>
              <strong>Izin:</strong> {stats.izin}
            </span>
            <span>
              <strong>Sakit:</strong> {stats.sakit}
            </span>
            <span>
              <strong>Libur:</strong> {stats.libur}
            </span>
          </div>

          {/* Tabel Rekapitulasi Jurnal */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-black text-xs">
              <thead>
                <tr className="bg-slate-100 print:bg-slate-100">
                  <th className="border border-black px-2 py-2 text-center w-9">No</th>
                  <th className="border border-black px-2.5 py-2 text-left w-36">Hari / Tanggal</th>
                  <th className="border border-black px-2 py-2 text-center w-16">Status</th>
                  <th className="border border-black px-2.5 py-2 text-left">Uraian Kegiatan</th>
                  <th className="border border-black px-2.5 py-2 text-left w-40">Catatan / Kendala</th>
                  {includeImages && (
                    <th className="border border-black px-2 py-2 text-center w-24">Lampiran</th>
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
                      <td className="border border-black px-2 py-2 text-center align-top">
                        {j.status.toLowerCase()}
                      </td>
                      <td className="border border-black px-2.5 py-2 align-top whitespace-pre-wrap">
                        {j.kegiatan}
                      </td>
                      <td className="border border-black px-2.5 py-2 align-top whitespace-pre-wrap">
                        {j.catatan || "-"}
                      </td>
                      {includeImages && (
                        <td className="border border-black px-2 py-2 text-center align-top">
                          {j.image_url ? (
                            <img
                              src={j.image_url}
                              alt={`Lampiran ${j.tanggal}`}
                              width={64}
                              height={64}
                              decoding="async"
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
