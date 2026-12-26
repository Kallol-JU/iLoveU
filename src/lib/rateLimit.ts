const STORAGE_KEY = "iloveyou_mosaic_exports_v1";
export const DAILY_EXPORT_LIMIT = 2;

interface ExportRecord {
  date: string;
  count: number;
}

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function readRecord(): ExportRecord {
  if (typeof window === "undefined") return { date: getTodayKey(), count: 0 };
  const today = getTodayKey();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { date: today, count: 0 };
    const parsed = JSON.parse(raw) as ExportRecord;
    return parsed.date === today && typeof parsed.count === "number" ? parsed : { date: today, count: 0 };
  } catch {
    return { date: today, count: 0 };
  }
}

export function getRemainingExports(): number {
  return Math.max(0, DAILY_EXPORT_LIMIT - readRecord().count);
}

export function consumeExportSlot(): { allowed: boolean; remaining: number } {
  const today = getTodayKey();
  const record = readRecord();
  if (record.count >= DAILY_EXPORT_LIMIT) return { allowed: false, remaining: 0 };
  const updated: ExportRecord = { date: today, count: record.count + 1 };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {}
  return { allowed: true, remaining: Math.max(0, DAILY_EXPORT_LIMIT - updated.count) };
}
