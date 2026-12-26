import { useSyncExternalStore } from "react";

export type AttendanceStatus = "hadir" | "izin" | "sakit" | "libur";

export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  "hadir",
  "izin",
  "sakit",
  "libur",
];

const ACCOUNT_NAMES: Record<string, string[]> = {
  "zidan@gmail.com": ["-Almay Sonhaji", "-Zidan Pradana Kusuma"],
  "fajar@gmail.com": ["-Andaryoko W.M", "-Fajar Noval A."],
};

const ABSENSI_TAG_REGEX = /\[Absensi:\s*([^\]]+)\]\s*/i;
const MEMBER_NAMES_EVENT = "jurnal-pkl-members-change";
const snapshotCache = new Map<string, { raw: string | null; names: string[] }>();

function getMemberStorageKey(email: string): string {
  return `jurnal-pkl-member-names:${email.trim().toLowerCase()}`;
}

function subscribeTeamMemberNames(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(MEMBER_NAMES_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(MEMBER_NAMES_EVENT, callback);
  };
}

export function getMemberNamesSnapshot(email: string): string[] {
  const defaults = getCleanMemberNames(email);
  if (typeof window === "undefined") {
    return defaults;
  }
  const key = getMemberStorageKey(email);
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return defaults;
  }

  const cached = snapshotCache.get(key);
  if (cached && cached.raw === raw) {
    return cached.names;
  }

  let parsedNames = defaults;
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === defaults.length) {
        parsedNames = parsed.map((item, idx) => {
          const trimmed = typeof item === "string" ? item.trim() : "";
          return trimmed || defaults[idx];
        });
      }
    } catch {
      parsedNames = defaults;
    }
  }

  snapshotCache.set(key, { raw, names: parsedNames });
  return parsedNames;
}

export function saveTeamMemberNames(email: string, names: string[]): void {
  if (typeof window === "undefined") return;
  const key = getMemberStorageKey(email);
  const defaults = getCleanMemberNames(email);
  const sanitized = defaults.map((def, idx) => names[idx]?.trim() || def);
  try {
    const raw = JSON.stringify(sanitized);
    localStorage.setItem(key, raw);
    snapshotCache.set(key, { raw, names: sanitized });
    window.dispatchEvent(new Event(MEMBER_NAMES_EVENT));
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}

const defaultSnapshotCache = new Map<string, string[]>();

function getDefaultMemberNamesSnapshot(email: string): string[] {
  const key = email.trim().toLowerCase();
  const cached = defaultSnapshotCache.get(key);
  if (cached) return cached;
  const defaults = getCleanMemberNames(email);
  defaultSnapshotCache.set(key, defaults);
  return defaults;
}

export function useTeamMemberNames(email: string): string[] {
  return useSyncExternalStore(
    subscribeTeamMemberNames,
    () => getMemberNamesSnapshot(email),
    () => getDefaultMemberNamesSnapshot(email)
  );
}

export function getRawNamesFromEmail(email: string): string[] {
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

export function getCleanMemberNames(email: string): string[] {
  return getRawNamesFromEmail(email).map((name) => name.replace(/^-+/, "").trim());
}

export function isAttendanceStatus(value: string): value is AttendanceStatus {
  return (
    value === "hadir" ||
    value === "izin" ||
    value === "sakit" ||
    value === "libur"
  );
}

export function parseJournalCatatan(
  catatan: string | null | undefined,
  fallbackStatus: string,
  memberNames: string[]
): {
  cleanCatatan: string;
  memberStatuses: Record<string, AttendanceStatus>;
  hasMixedStatus: boolean;
} {
  const defaultStatus: AttendanceStatus = isAttendanceStatus(fallbackStatus)
    ? fallbackStatus
    : "hadir";
  const memberStatuses: Record<string, AttendanceStatus> = {};
  for (const name of memberNames) {
    memberStatuses[name] = defaultStatus;
  }

  const raw = catatan ?? "";
  const match = raw.match(ABSENSI_TAG_REGEX);
  if (!match) {
    return {
      cleanCatatan: raw.trim(),
      memberStatuses,
      hasMixedStatus: false,
    };
  }

  const entries = match[1].split("|");
  const parsedEntries: Array<{ name: string; statusVal: AttendanceStatus }> = [];
  for (const entry of entries) {
    const eqIndex = entry.lastIndexOf("=");
    if (eqIndex === -1) continue;
    const name = entry.slice(0, eqIndex).trim();
    const statusVal = entry.slice(eqIndex + 1).trim().toLowerCase();
    if (name && isAttendanceStatus(statusVal)) {
      parsedEntries.push({ name, statusVal });
    }
  }

  const matchedIndexes = new Set<number>();
  parsedEntries.forEach((entry, idx) => {
    if (entry.name in memberStatuses) {
      memberStatuses[entry.name] = entry.statusVal;
      matchedIndexes.add(idx);
    }
  });

  // Fallback by index if a team member was renamed after the journal was saved
  parsedEntries.forEach((entry, idx) => {
    if (!matchedIndexes.has(idx) && idx < memberNames.length) {
      memberStatuses[memberNames[idx]] = entry.statusVal;
    }
  });

  const cleanCatatan = raw.replace(ABSENSI_TAG_REGEX, "").trim();
  const uniqueStatuses = new Set(memberNames.map((n) => memberStatuses[n]));
  return {
    cleanCatatan,
    memberStatuses,
    hasMixedStatus: uniqueStatuses.size > 1,
  };
}

export function serializeJournalCatatan(
  cleanCatatan: string,
  memberStatuses: Record<string, AttendanceStatus>,
  memberNames: string[]
): {
  primaryStatus: AttendanceStatus;
  serializedCatatan: string;
} {
  const trimmedNote = cleanCatatan.trim();
  if (memberNames.length <= 1) {
    const singleStatus =
      memberNames.length === 1
        ? memberStatuses[memberNames[0]] ?? "hadir"
        : "hadir";
    return { primaryStatus: singleStatus, serializedCatatan: trimmedNote };
  }

  const statuses = memberNames.map((name) => memberStatuses[name] ?? "hadir");
  const uniqueStatuses = new Set(statuses);
  if (uniqueStatuses.size === 1) {
    return {
      primaryStatus: statuses[0],
      serializedCatatan: trimmedNote,
    };
  }

  // Tim tetap dianggap hadir jika minimal 1 anggota hadir
  const primaryStatus: AttendanceStatus = statuses.includes("hadir")
    ? "hadir"
    : statuses[0];
  const encoded = memberNames
    .map((name) => `${name}=${memberStatuses[name] ?? "hadir"}`)
    .join(" | ");
  const tag = `[Absensi: ${encoded}]`;

  return {
    primaryStatus,
    serializedCatatan: trimmedNote ? `${tag} ${trimmedNote}` : tag,
  };
}

export function formatMemberStatusSummary(
  memberStatuses: Record<string, AttendanceStatus>,
  memberNames: string[],
  fallbackStatus: string
): string {
  if (memberNames.length <= 1) {
    return fallbackStatus.toLowerCase();
  }
  const uniqueStatuses = new Set(memberNames.map((n) => memberStatuses[n]));
  if (uniqueStatuses.size === 1) {
    return (memberStatuses[memberNames[0]] ?? fallbackStatus).toLowerCase();
  }
  return memberNames
    .map((name) => {
      const shortName = name.split(/\s+/)[0] || name;
      return `${shortName}: ${(memberStatuses[name] ?? fallbackStatus).toLowerCase()}`;
    })
    .join("\n");
}
