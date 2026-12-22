export const JAKARTA_TIME_ZONE = 'Asia/Jakarta';

const DATE_FORMAT = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: JAKARTA_TIME_ZONE,
});

const TODAY_FORMAT = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: JAKARTA_TIME_ZONE,
});

export function formatDateKey(value) {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? '' : DATE_FORMAT.format(date);
}

export function formatNoteDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return DATE_TIME_FORMAT.formatToParts(date)
    .map((part) => (part.type === 'literal' ? part.value.replace(/\./g, ':') : part.value))
    .join('');
}

export function jakartaToday(now = new Date()) {
  return TODAY_FORMAT.format(now);
}

export function isOverdue(note, today = jakartaToday()) {
  return Boolean(note.remindOn) && !note.completed && note.remindOn < today;
}

export function isEdited(note) {
  if (!note.updatedAt || !note.createdAt) return false;
  const created = Date.parse(note.createdAt);
  const updated = Date.parse(note.updatedAt);
  return Number.isFinite(created) && Number.isFinite(updated) && updated - created > 60_000;
}

function compareRemindOn(a, b) {
  if (a && b) return a.localeCompare(b);
  if (a) return -1;
  if (b) return 1;
  return 0;
}

export function sortNotes(notes) {
  return [...notes].sort((a, b) =>
    Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
    || Number(Boolean(a.completed)) - Number(Boolean(b.completed))
    || compareRemindOn(a.remindOn, b.remindOn)
    || Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}
