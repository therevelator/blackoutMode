/** Parse "08:00, 20:30" style times. Invalid parts are dropped. */
export function parseTimes(s: string): { hour: number; minute: number }[] {
  return s
    .split(/[,;\s]+/)
    .map((p) => /^(\d{1,2})(?::|\.|h)?(\d{2})?$/.exec(p.trim()))
    .filter((x): x is RegExpExecArray => !!x)
    .map((x) => ({ hour: Number(x[1]), minute: Number(x[2] ?? 0) }))
    .filter((t) => t.hour < 24 && t.minute < 60);
}

export function stockDays(stock: number, perDay: number): number | null {
  return perDay > 0 ? Math.floor(stock / perDay) : null;
}
