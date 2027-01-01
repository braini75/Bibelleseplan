export const readingKeys = ['nt', 'poetry', 'ot'];

// Heute ist noch nicht verpasst; auch nach dem Planende bleiben offene Tage auffindbar.
export function overdueDays(plan, progress, today) {
  return plan.filter(day => day.date < today).map(day => ({
    date: day.date,
    missing: readingKeys.filter(key => !progress[day.date]?.[key])
  })).filter(day => day.missing.length > 0);
}