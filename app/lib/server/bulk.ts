import { ValidationError } from "./validate";

// Max records one bulk delete may touch (keeps a single request bounded).
export const BULK_MAX = 2000;

// Body of a bulk delete: { keys: ["a", "b", ...] } → unique, non-empty strings.
export function bulkKeys(raw: unknown): string[] {
  const keys = (raw && typeof raw === "object" ? (raw as { keys?: unknown }).keys : undefined) as unknown;
  if (!Array.isArray(keys) || keys.length === 0) throw new ValidationError("Nothing selected to delete");
  if (keys.length > BULK_MAX) throw new ValidationError(`Too many at once (max ${BULK_MAX})`);
  if (!keys.every((k) => typeof k === "string" && k.length > 0 && k.length <= 200)) {
    throw new ValidationError("Invalid selection");
  }
  return [...new Set(keys as string[])];
}
