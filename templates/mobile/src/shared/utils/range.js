/** createdAt filter for the report periods: today, week, month or custom (local dates). */
export function dateRange(period, from, to) {
  if (period === 'custom') return { $gte: new Date(`${from}T00:00:00`), $lte: new Date(`${to}T23:59:59.999`) };
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  if (period === 'week') start.setDate(start.getDate() - 7);
  if (period === 'month') start.setMonth(start.getMonth() - 1);
  return { $gte: start, $lte: end };
}
