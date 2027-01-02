import { makePlan } from './plan.js';
import { bibleServerLinks } from './bibleserver.js';
import { overdueDays } from './catch-up.js';
import { START_DATE_KEY, progressKey, resolveStartDate } from './storage.js';

const $ = selector => document.querySelector(selector);
const labels = {
  nt: { number: '01', tag: 'NEUES TESTAMENT', title: 'Neues Testament', description: 'Jesus begegnen & Glauben leben', symbol: '✳' },
  poetry: { number: '02', tag: 'POETISCHE BÜCHER', title: 'Poesie & Weisheit', description: 'Worte für Herz und Alltag', symbol: '✷' },
  ot: { number: '03', tag: 'ALTES TESTAMENT', title: 'Altes Testament', description: 'Gottes Geschichte entdecken', symbol: '✺' }
};
const formatDate = (date, options) => new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', ...options }).format(new Date(`${date}T00:00:00Z`));
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const readStorage = key => { try { return localStorage.getItem(key); } catch { return null; } };
const writeStorage = (key, value) => { try { localStorage.setItem(key, value); } catch { /* App bleibt ohne Speicher benutzbar. */ } };
const storageKeys = () => {
  try { return Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index)).filter(Boolean); }
  catch { return []; }
};
let startDate = resolveStartDate({
  getItem: readStorage,
  setItem: writeStorage,
  getKeys: storageKeys
}, today());
let plan;
try { plan = makePlan(startDate); } catch {
  startDate = today();
  writeStorage(START_DATE_KEY, startDate);
  plan = makePlan(startDate);
}
let selectedDate = plan.some(day => day.date === today()) ? today() : plan[0].date;
let progress = loadProgress();

function loadProgress() {
  try { return JSON.parse(readStorage(progressKey(startDate)) || '{}') || {}; } catch { return {}; }
}
function saveProgress() { writeStorage(progressKey(startDate), JSON.stringify(progress)); }
function currentDay() { return plan.find(day => day.date === selectedDate) || plan[0]; }
function isDone(date, key) { return Boolean(progress[date]?.[key]); }

function renderCatchUp() {
  const overdue = overdueDays(plan, progress, today());
  const count = overdue.reduce((sum, day) => sum + day.missing.length, 0);
  $('#catch-up-summary').textContent = count ? `${count} offene ${count === 1 ? 'Lesung' : 'Lesungen'} an ${overdue.length} ${overdue.length === 1 ? 'Tag' : 'Tagen'}.` : 'Keine vergangenen Lesungen offen.';
  $('#catch-up-next').disabled = !count;
  $('#catch-up-details').hidden = !count;
  $('#catch-up-list').innerHTML = overdue.map(day => `<button type="button" class="catch-up-day" data-date="${day.date}"><span>${formatDate(day.date, { dateStyle: 'medium' })}</span><span>${day.missing.map(key => labels[key].title).join(' · ')}</span><span aria-hidden="true">→</span></button>`).join('');
}

function goToOverdue(date) {
  if (!plan.some(day => day.date === date)) return;
  selectedDate = date;
  render();
  $('#reading-heading').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#reading-heading').focus({ preventScroll: true });
}

function render() {
  const day = currentDay();
  const yearDays = plan.filter(item => item.year === day.year);
  $('#start-date').value = startDate;
  $('#year-tabs').innerHTML = [1, 2, 3].map(year => {
    const days = plan.filter(item => item.year === year);
    return `<button type="button" class="year-tab ${year === day.year ? 'active' : ''}" data-year="${year}" aria-pressed="${year === day.year}"><span>0${year}</span><strong>Jahr ${year}</strong><small>${formatDate(days[0].date, { day: '2-digit', month: '2-digit', year: 'numeric' })}</small></button>`;
  }).join('');
  $('#day-label').textContent = `JAHR ${day.year}  ·  TAG ${day.day}`;
  const picker = $('#date-picker');
  picker.min = plan[0].date;
  picker.max = plan.at(-1).date;
  picker.value = day.date;
  picker.setAttribute('aria-label', `Datum auswählen, aktuell ${formatDate(day.date, { dateStyle: 'full' })}`);
  $('#previous-day').disabled = day.day === 1;
  $('#next-day').disabled = day.day === plan.length;
  $('#today-button').disabled = today() < plan[0].date || today() > plan.at(-1).date;
  $('#reading-cards').innerHTML = Object.entries(labels).map(([key, info]) => `
    <article class="reading-card ${key}">
      <div class="card-top"><span class="card-number">${info.number} / ${info.tag}</span><span class="card-symbol" aria-hidden="true">${info.symbol}</span></div>
      <h3>${info.title}</h3><p class="card-description">${info.description}</p>
      <div class="card-bottom"><div><span class="reading-label">${day.date === today() ? 'HEUTIGE LESUNG' : 'LESUNG FÜR DIESEN TAG'}</span><p class="passage">${bibleServerLinks(day.readings[key].text)}</p></div><label class="check-label"><input type="checkbox" data-key="${key}" ${isDone(day.date, key) ? 'checked' : ''} aria-label="${info.title} für ${formatDate(day.date, { dateStyle: 'long' })} als gelesen markieren"><span aria-hidden="true">✓</span></label></div>
    </article>`).join('');
  const done = Object.keys(labels).filter(key => isDone(day.date, key)).length;
  $('#progress-text').textContent = done === 3 ? 'Wunderbar, alle Lesungen geschafft!' : `${done} von 3 Lesungen für diesen Tag geschafft`;
  $('#progress-fill').style.width = `${done / 3 * 100}%`;
  $('#print-range').options[0].textContent = `Planjahr ${day.year} (${formatDate(yearDays[0].date, { dateStyle: 'short' })} – ${formatDate(yearDays.at(-1).date, { dateStyle: 'short' })})`;
  renderCatchUp();
}

$('#year-tabs').addEventListener('click', event => {
  const button = event.target.closest('[data-year]');
  if (!button) return;
  const days = plan.filter(day => day.year === Number(button.dataset.year));
  selectedDate = today() >= days[0].date && today() <= days.at(-1).date ? today() : days[0].date;
  render();
});
$('#start-date').addEventListener('change', event => {
  const value = event.target.value;
  let newPlan;
  try { newPlan = makePlan(value); } catch {
    event.target.setCustomValidity('Bitte ein gültiges Datum zwischen 1900 und 9996 eingeben.');
    event.target.reportValidity();
    return;
  }
  event.target.setCustomValidity('');
  startDate = value;
  writeStorage(START_DATE_KEY, startDate);
  plan = newPlan;
  progress = loadProgress();
  selectedDate = today() >= plan[0].date && today() <= plan.at(-1).date ? today() : plan[0].date;
  render();
});
$('#start-date').addEventListener('input', event => event.target.setCustomValidity(''));
$('#date-picker').addEventListener('change', event => {
  if (plan.some(day => day.date === event.target.value)) selectedDate = event.target.value;
  render();
});
$('#previous-day').addEventListener('click', () => { selectedDate = plan[currentDay().day - 2].date; render(); });
$('#next-day').addEventListener('click', () => { selectedDate = plan[currentDay().day].date; render(); });
$('#today-button').addEventListener('click', () => { selectedDate = today(); render(); });
$('#reading-cards').addEventListener('change', event => {
  const key = event.target.dataset.key;
  if (!key || !Object.hasOwn(labels, key)) return;
  progress[selectedDate] ||= {};
  progress[selectedDate][key] = event.target.checked;
  saveProgress();
  render();
});
$('#catch-up-next').addEventListener('click', () => {
  const first = overdueDays(plan, progress, today())[0];
  if (first) goToOverdue(first.date);
});
$('#catch-up-list').addEventListener('click', event => {
  const button = event.target.closest('[data-date]');
  if (button) goToOverdue(button.dataset.date);
});

$('#print-open').addEventListener('click', () => $('#print-dialog').showModal());
$('#print-confirm').addEventListener('click', event => {
  event.preventDefault();
  const selected = $('#print-range').value === 'all' ? plan : plan.filter(day => day.year === currentDay().year);
  const months = new Map();
  for (const day of selected) {
    const month = day.date.slice(0, 7);
    if (!months.has(month)) months.set(month, []);
    months.get(month).push(day);
  }
  const monthSections = [...months.values()].map(days => `<section class="print-month"><header><h2>${formatDate(days[0].date, { month: 'long', year: 'numeric' })}</h2><span>IN GUTER ZEIT · ${formatDate(days[0].date, { dateStyle: 'short' })} – ${formatDate(days.at(-1).date, { dateStyle: 'short' })}</span></header><table><thead><tr><th>Tag</th><th>Neues Testament</th><th>Poesie & Weisheit</th><th>Altes Testament</th></tr></thead><tbody>${days.map(day => `<tr><td>${formatDate(day.date, { day: '2-digit', month: '2-digit' })}</td>${Object.keys(labels).map(key => `<td><span class="print-check">${isDone(day.date, key) ? '☑' : '□'}</span> ${bibleServerLinks(day.readings[key].text, { compact: true })}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`);
  const sheets = [];
  for (let i = 0; i < monthSections.length; i += 2) {
    sheets.push(`<div class="print-sheet">${monthSections.slice(i, i + 2).join('')}<p>Verszählung: Schlachter 1951 · BibleServer (Schlachter 2000): Kapitel und Verse können abweichen</p></div>`);
  }
  $('#print-content').innerHTML = sheets.join('');
  $('#print-dialog').close();
  window.print();
});

render();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}