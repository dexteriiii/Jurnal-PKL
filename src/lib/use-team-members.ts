"use client";

import { useSyncExternalStore } from "react";
import { getCleanMemberNames } from "./team-attendance";

const MEMBER_NAMES_EVENT = "jurnal-pkl-members-change";
const snapshotCache = new Map<string, { raw: string | null; names: string[] }>();
const defaultSnapshotCache = new Map<string, string[]>();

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

function getDefaultMemberNamesSnapshot(email: string): string[] {
  const key = email.trim().toLowerCase();
  const cached = defaultSnapshotCache.get(key);
  if (cached) return cached;
  const defaults = getCleanMemberNames(email);
  defaultSnapshotCache.set(key, defaults);
  return defaults;
}

export function getMemberNamesSnapshot(email: string): string[] {
  const defaults = getDefaultMemberNamesSnapshot(email);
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
  const defaults = getDefaultMemberNamesSnapshot(email);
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

export function useTeamMemberNames(email: string): string[] {
  return useSyncExternalStore(
    subscribeTeamMemberNames,
    () => getMemberNamesSnapshot(email),
    () => getDefaultMemberNamesSnapshot(email)
  );
}
