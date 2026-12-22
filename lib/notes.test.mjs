import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatDateKey,
  formatNoteDateTime,
  isEdited,
  isOverdue,
  jakartaToday,
  sortNotes,
} from './notes.mjs';

const note = (overrides) => ({
  _id: overrides._id || 'n',
  text: 'catatan',
  completed: false,
  pinned: false,
  remindOn: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  ...overrides,
});

test('sortNotes: pinned, open, nearest reminder, newest', () => {
  const sorted = sortNotes([
    note({ _id: 'done', completed: true }),
    note({ _id: 'later', remindOn: '2026-12-30' }),
    note({ _id: 'overdue', remindOn: '2026-12-01' }),
    note({ _id: 'pinned', pinned: true, remindOn: '2027-01-10' }),
    note({ _id: 'plain', createdAt: '2026-12-10T00:00:00.000Z' }),
    note({ _id: 'no-remind-old', createdAt: '2026-11-01T00:00:00.000Z' }),
  ]);

  assert.deepEqual(sorted.map((item) => item._id), [
    'pinned',
    'overdue',
    'later',
    'plain',
    'no-remind-old',
    'done',
  ]);
});

test('formatDateKey stays on the same calendar day', () => {
  assert.equal(formatDateKey('2026-12-21'), '21 Des 2026');
  assert.equal(formatDateKey(''), '');
});

test('formatNoteDateTime uses Jakarta time and colon', () => {
  assert.equal(formatNoteDateTime('2026-12-21T07:30:00.000Z'), '21 Des 2026, 14:30');
  assert.equal(formatNoteDateTime('bukan tanggal'), '');
});

test('jakartaToday follows WIB across UTC midnight', () => {
  assert.equal(jakartaToday(new Date('2026-12-20T16:59:00.000Z')), '2026-12-20');
  assert.equal(jakartaToday(new Date('2026-12-20T17:00:00.000Z')), '2026-12-21');
});

test('isOverdue ignores completed and empty reminders', () => {
  assert.equal(isOverdue(note({ remindOn: '2026-12-20' }), '2026-12-21'), true);
  assert.equal(isOverdue(note({ remindOn: '2026-12-21' }), '2026-12-21'), false);
  assert.equal(isOverdue(note({ remindOn: '2026-12-20', completed: true }), '2026-12-21'), false);
  assert.equal(isOverdue(note({ remindOn: null }), '2026-12-21'), false);
});

test('isEdited tolerates small timestamp differences', () => {
  const createdAt = '2026-12-21T07:00:00.000Z';
  assert.equal(isEdited({ createdAt, updatedAt: '2026-12-21T07:00:30.000Z' }), false);
  assert.equal(isEdited({ createdAt, updatedAt: '2026-12-21T07:05:00.000Z' }), true);
});
