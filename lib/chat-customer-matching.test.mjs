import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  getChatContextFollowUpQuestion,
  getChatContextTopics,
  getChatCustomerAddressQualifierTerms,
  getChatNewCustomerPeriod,
  getChatUnpaidMonthThreshold,
} from './chat-answer.ts';

test('membaca batas tunggakan "N bulan atau lebih" sebagai N', () => {
  assert.equal(getChatUnpaidMonthThreshold('Pelanggan yang nunggak 2 bulan atau lebih'), 2);
  assert.equal(getChatUnpaidMonthThreshold('yang nunggak dua bulan ke atas'), 2);
});

test('membaca "minimal N bulan" sebagai N', () => {
  assert.equal(getChatUnpaidMonthThreshold('yang nunggak minimal 3 bulan'), 3);
});

test('membaca "lebih dari N bulan" sebagai N+1', () => {
  assert.equal(getChatUnpaidMonthThreshold('Pelanggan yang nunggak lebih dari 2 bulan'), 3);
});

test('mengembalikan null bila tidak ada batas bulan', () => {
  assert.equal(getChatUnpaidMonthThreshold('tagihan belum lunas'), null);
});

test('frasa tunggakan tidak dianggap penanda alamat', () => {
  for (const question of [
    'Pelanggan yang nunggak 2 bulan atau lebih',
    'yang nunggak minimal 3 bulan',
    'Pelanggan yang nunggak lebih dari 2 bulan',
  ]) {
    assert.deepEqual(getChatCustomerAddressQualifierTerms(question, ''), [], question);
  }
});

test('kata alamat asli tetap dikenali sebagai penanda', () => {
  assert.deepEqual(getChatCustomerAddressQualifierTerms('Budi di jalan mawar', 'Budi'), ['jalan', 'mawar']);
});

test('rentang waktu bukan penanda alamat', () => {
  assert.deepEqual(getChatCustomerAddressQualifierTerms('uang masuk minggu ini', ''), []);
});

test('nama bulan tanpa kata "bulan" tetap dibaca', () => {
  assert.deepEqual(getChatNewCustomerPeriod('pelanggan baru november'), { month: 'November' });
  assert.equal(getChatNewCustomerPeriod('pelanggan baru'), 'current');
});

test('"nunggak N bulan" tanpa pembanding dianggap minimal N', () => {
  assert.equal(getChatUnpaidMonthThreshold('pelanggan yang nunggak 2 bulan'), 2);
});

test('pertanyaan paket superlatif dikenali sebagai topik paket', () => {
  assert.ok(getChatContextTopics('paket termahal').includes('packages'));
  assert.ok(getChatContextTopics('paket tercepat').includes('packages'));
});

test('gelar nama bukan penanda alamat', () => {
  for (const [question, name] of [
    ['bu Sari', 'Sari'],
    ['pak Budi', 'Budi'],
    ['mas Andi', 'Andi'],
    ['mbak Rina', 'Rina'],
  ]) {
    assert.deepEqual(getChatCustomerAddressQualifierTerms(question, name), [], question);
  }
});

test('kata rujukan menyambung ke pertanyaan data sebelumnya', () => {
  const history = [
    { role: 'user', content: 'halo, kamu siapa?' },
    { role: 'assistant', content: 'Hai, aku Rexxaa' },
    { role: 'user', content: 'tagihan Budi?' },
  ];
  assert.equal(
    getChatContextFollowUpQuestion('dia itu siapa', history),
    'tagihan Budi?\ndia itu siapa\ndaftar pelanggan',
  );
  assert.equal(
    getChatContextFollowUpQuestion('yang tadi gimana', history),
    'tagihan Budi?\nyang tadi gimana',
  );
});

test('rujukan tanpa nama tidak menambah filter nama pelanggan', () => {
  const history = [{ role: 'user', content: 'tagihan Budi?' }];
  assert.equal(
    getChatContextFollowUpQuestion('dia siapa nunggak', history),
    'tagihan Budi?\ndia siapa nunggak',
  );
  assert.equal(
    getChatContextFollowUpQuestion('dia itu siapa', history),
    'tagihan Budi?\ndia itu siapa\ndaftar pelanggan',
  );
});
