export function parseBooleanParam(value: string | null): boolean {
  if (!value) return false;
  return value === "true" || value === "1";
}

export function parseNumberParam(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseBrandsParam(value: string | null): string[] {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return [];
  return trimmed
    .split(",")
    .map((b) => b.trim())
    .filter(Boolean);
}

export function clampPagination(
  pageRaw: string | null,
  limitRaw: string | null,
  defaultLimit = 12,
  maxLimit = 60
): { page: number; limit: number; offset: number } {
  const page = Math.max(1, Math.floor(parseNumberParam(pageRaw) ?? 1));
  const limit = Math.min(
    maxLimit,
    Math.max(1, Math.floor(parseNumberParam(limitRaw) ?? defaultLimit))
  );
  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
}

export function calculateTotalPages(totalItems: number, limit: number): number {
  if (totalItems <= 0 || limit <= 0) return 0;
  return Math.ceil(totalItems / limit);
}
