// helpers to coerce NaN -> null and keep integers/floats clean
export const toFloatOrNull = (v: any): number | null => {
  if (v === null || v === undefined) return null;
  const num = typeof v === "number" ? v : parseFloat(String(v));
  return Number.isFinite(num) ? num : null;
};

export const toIntOrNull = (v: any): number | null => {
  if (v === null || v === undefined) return null;
  const num = typeof v === "number" ? v : parseInt(String(v), 10);
  return Number.isFinite(num) ? num : null;
};

export const cleanRecipe = (r: any) => ({
  cuisine: r.cuisine ?? null,
  title: r.title ?? null,
  rating: toFloatOrNull(r.rating),
  prep_time: toIntOrNull(r.prep_time),
  cook_time: toIntOrNull(r.cook_time),
  total_time: toIntOrNull(r.total_time),
  description: r.description ?? null,
  nutrients: r.nutrients ?? null, // keep as object; DB is JSONB
  serves: r.serves ?? null
});

// Parse operator value strings like "<=400", ">=4.5", "=300"
export const parseOp = (raw?: string): { op: "<" | "<=" | ">" | ">=" | "="; val: number } | null => {
  if (!raw) return null;
  const m = raw.match(/^(<=|>=|=|<|>)(\s*\d+(\.\d+)?)/);
  if (!m) return null;
  return { op: m[1] as any, val: parseFloat(m[2]) };
};
