import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readChatCompletionStream } from './chat/response.ts';

function streamResponse(chunks, status = 200) {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(body, { status, headers: { 'Content-Type': 'text/event-stream' } });
}

const sse = (payload) => `data: ${JSON.stringify(payload)}\n\n`;

test('menggabungkan delta streaming dan memanggil onText per potongan', async () => {
  const deltas = [];
  const answer = await readChatCompletionStream(
    streamResponse([
      sse({ choices: [{ delta: { content: 'Halo ' } }] }),
      sse({ choices: [{ delta: { content: 'kak!' } }] }),
      'data: [DONE]\n\n',
    ]),
    'custom',
    '',
    (text) => deltas.push(text),
  );
  assert.equal(answer, 'Halo kak!');
  assert.deepEqual(deltas, ['Halo ', 'kak!']);
});

test('menangani event yang terpotong di antara dua chunk', async () => {
  const full = sse({ choices: [{ delta: { content: 'utuh' } }] });
  const answer = await readChatCompletionStream(
    streamResponse([full.slice(0, 12), full.slice(12), 'data: [DONE]\n\n']),
    'custom',
    '',
    () => {},
  );
  assert.equal(answer, 'utuh');
});

test('membuang emoji dari delta', async () => {
  const answer = await readChatCompletionStream(
    streamResponse([sse({ choices: [{ delta: { content: 'mantap 🚀 banget' } }] })]),
    'custom',
    '',
    () => {},
  );
  assert.equal(answer, 'mantap banget');
});

test('melempar error saat payload berisi error penyedia', async () => {
  await assert.rejects(
    readChatCompletionStream(
      streamResponse([sse({ error: { message: 'kuota habis' } })], 429),
      'custom',
      '',
      () => {},
    ),
    /Kuota atau batas permintaan/,
  );
});

test('melempar error saat format aliran tidak valid', async () => {
  await assert.rejects(
    readChatCompletionStream(streamResponse(['data: bukan-json\n\n']), 'custom', '', () => {}),
    /Format aliran jawaban/,
  );
});

test('mendukung format delta Anthropic', async () => {
  const answer = await readChatCompletionStream(
    streamResponse([
      sse({ type: 'content_block_delta', delta: { type: 'text_delta', text: 'dari ' } }),
      sse({ type: 'content_block_delta', delta: { type: 'text_delta', text: 'anthropic' } }),
    ]),
    'anthropic',
    '',
    () => {},
  );
  assert.equal(answer, 'dari anthropic');
});

test('menyamarkan API Key yang bocor di pesan error', async () => {
  await assert.rejects(
    readChatCompletionStream(
      streamResponse([sse({ error: { message: 'key rahasia-123 salah' } })], 401),
      'custom',
      'rahasia-123',
      () => {},
    ),
    (error) => {
      assert.match(error.message, /\[API Key disamarkan\]/);
      assert.doesNotMatch(error.message, /rahasia-123/);
      return true;
    },
  );
});
