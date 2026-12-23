import { randomUUID } from "expo-crypto";

export function newId(): string {
  return randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function normalizeIso(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toISOString();
}

export type SyncColumns = {
  updated_at: string;
  dirty: number;
  synced: number;
  rejected: number;
};
