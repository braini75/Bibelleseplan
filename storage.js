export const START_DATE_KEY = 'bibelleseplan-start-date';
export const START_YEAR_KEY = 'bibelleseplan-start-year';

export function resolveStartDate(storage, today) {
  let startDate = null;
  try { startDate = storage.getItem(START_DATE_KEY); } catch {}

  if (!startDate) {
    let previousYear = null;
    try { previousYear = Number(storage.getItem(START_YEAR_KEY)); } catch {}
    if (Number.isInteger(previousYear) && previousYear >= 1900 && previousYear <= 9996) {
      startDate = `${previousYear}-01-01`;
    } else {
      let progressStartDates = [];
      try { progressStartDates = storage.getKeys?.() || []; } catch {}
      progressStartDates = progressStartDates
        .filter(key => key.startsWith('bibelleseplan-progress-'))
        .map(key => key.slice('bibelleseplan-progress-'.length))
        .map(value => /^\d{4}$/.test(value) ? `${value}-01-01` : value)
        .filter(value => /^\d{4}-\d{2}-\d{2}$/.test(value))
        .sort();

      startDate = progressStartDates.at(-1) || today;
    }
  }

  try { storage.setItem(START_DATE_KEY, startDate); } catch {}
  return startDate;
}

export function progressKey(startDate) {
  return `bibelleseplan-progress-${startDate.endsWith('-01-01') ? startDate.slice(0, 4) : startDate}`;
}
