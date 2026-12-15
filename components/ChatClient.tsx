'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowDown, CircleAlert, Loader2, RotateCcw, Send, Settings, Square, Trash2 } from 'lucide-react';
import ChatSettingsDialog from '@/components/chat/ChatSettingsDialog';
import {
  Message,
  attachChatTablePagination,
  appendChatWebSources,
  getChatWebImages,
  getChatWebSources,
  getResponseError,
  getStructuredChatReply,
  isMessage,
  readResponseData,
  renderChatMessage,
} from '@/components/chat/chat-message-content';
import { useChatSettings } from '@/hooks/use-chat-settings';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  buildChatRequestBody,
  appendChatWebImageMetadata,
  ChatPendingLearning,
  ChatTablePageMetadata,
  getChatNewCustomerFollowUpQuestion,
  getChatBillingFollowUpQuestion,
  getChatContextFollowUpQuestion,
  getChatGreetingReply,
  getChatContextTopics,
  getChatTablePageMetadata,
  getChatLearningAction,
  getPendingChatLearning,
  getChatResponseContent,
  isChatTablePageMetadata,
  isChatStreamingRejectionStatus,
  readChatCompletionStream,
} from '@/lib/chat-answer';
import { shouldSearchChatImages, shouldSearchChatWeb } from '@/lib/chat-web-search.mjs';


import ChatSignal from '@/components/ChatSignal';

function jakartaDayKey(date: Date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(date);
}

function formatMessageTime(iso: string) {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return '';
  const sameDay = jakartaDayKey(date) === jakartaDayKey(new Date());
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    ...(sameDay ? {} : { day: 'numeric', month: 'short' }),
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function RexxaaMark({ className }: { className: string }) {
  return (
    <span
      className={`${className} inline-flex items-center justify-center font-bold leading-none text-[var(--ll-accent)]`}
      aria-hidden="true"
    >
      R
    </span>
  );
}

export default function ChatClient({ canManageSettings }: { canManageSettings: boolean }) {
  const prefersReducedMotion = useReducedMotion();
  const [messages, setMessages] = useState<Message[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const [lastQuestion, setLastQuestion] = useState('');
  const [retryable, setRetryable] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const [searchingWeb, setSearchingWeb] = useState(false);
  const [streamingResponse, setStreamingResponse] = useState(false);
  const [pageLoadingIndex, setPageLoadingIndex] = useState<number | null>(null);
  const [chatError, setChatError] = useState('');
  const [learningError, setLearningError] = useState('');
  const {
    config, configLoaded, selectedProvider, baseURL, cloudflareAccountID, setCloudflareAccountID,
    model, setModel, apiKeyInput, setApiKeyInput, availableModels, setAvailableModels,
    loadingModels, modelsError, setModelsError, settingsError, settingsSaved, setSettingsSaved,
    settingsOpen, setSettingsOpen, setBaseURL, chooseProvider, loadSettings, loadModels, saveSettings, clearSettings,
  } = useChatSettings(canManageSettings);
  const [clearHistoryOpen, setClearHistoryOpen] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);
  const messagesContainerRef = useRef<HTMLElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const [showScrollDown, setShowScrollDown] = useState(false);

  useEffect(() => {
    void loadSettings();
    // loadSettings hanya perlu jalan sekali saat mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (canManageSettings && configLoaded && !config) setSettingsOpen(true);
  }, [canManageSettings, configLoaded, config, setSettingsOpen]);

  useEffect(() => {
    let active = true;
    void fetch('/api/chat/history', { cache: 'no-store' })
      .then(async (response) => {
        const data: unknown = await response.json();
        if (!response.ok) {
          throw new Error(typeof data === 'object' && data !== null
            && 'error' in data && typeof data.error === 'string'
            ? data.error
            : 'Riwayat chat gagal dimuat.');
        }
        if (
          typeof data !== 'object' || data === null || !('messages' in data)
          || !Array.isArray(data.messages) || !data.messages.every(isMessage)
        ) {
          throw new Error('Format riwayat chat tidak valid.');
        }
        if (active) setMessages(data.messages);
      })
      .catch((error: unknown) => {
        if (active) setHistoryError(error instanceof TypeError
          ? 'Riwayat chat tidak dapat dimuat. Periksa koneksi lalu coba lagi.'
          : error instanceof Error ? error.message : 'Riwayat chat gagal dimuat.');
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => { active = false; };
  }, []);


  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    if (shouldAutoScrollRef.current) {
      container.scrollTop = container.scrollHeight;
      setShowScrollDown(false);
      return;
    }

    const distanceToBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    setShowScrollDown(distanceToBottom > 48);
  }, [messages, sending]);

  function handleMessagesScroll() {
    const container = messagesContainerRef.current;
    if (!container) return;
    const distanceToBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    const isNearLatest = distanceToBottom <= 48;
    shouldAutoScrollRef.current = isNearLatest;
    setShowScrollDown(!isNearLatest && container.scrollHeight > container.clientHeight);
  }

  function scrollToLatest() {
    const container = messagesContainerRef.current;
    if (!container) return;
    shouldAutoScrollRef.current = true;
    setShowScrollDown(false);
    container.scrollTo({
      top: container.scrollHeight,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }



  async function saveHistory(messagesToSave: Message[]) {
    const response = await fetch('/api/chat/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: messagesToSave }),
    });
    if (!response.ok) throw new Error('Riwayat chat gagal disimpan.');
  }

  async function clearChatHistory() {
    if (historyLoading || sending || pageLoadingIndex !== null || clearingHistory) return;

    setClearingHistory(true);
    setHistoryError('');
    try {
      const response = await fetch('/api/chat/history', { method: 'DELETE' });
      if (!response.ok) {
        const data = await readResponseData(response);
        const message = typeof data === 'object' && data !== null
          && 'error' in data && typeof data.error === 'string'
          ? data.error
          : 'Riwayat chat gagal dihapus.';
        throw new Error(message);
      }

      setMessages([]);
      setInput('');
      if (textareaRef.current) textareaRef.current.style.height = '40px';
      setChatError('');
      setHistoryError('');
      shouldAutoScrollRef.current = true;
      setShowScrollDown(false);
      setClearHistoryOpen(false);
    } catch (error) {
      setHistoryError(error instanceof TypeError
        ? 'Riwayat chat tidak dapat dihapus. Periksa koneksi lalu coba lagi.'
        : error instanceof Error ? error.message : 'Riwayat chat gagal dihapus.');
    } finally {
      setClearingHistory(false);
    }
  }

  async function sendCompletionWithStreamFallback(
    send: (streaming: boolean) => Promise<Response>,
    fallbackError: string,
  ) {
    const response = await send(true);
    if (response.ok) return response;
    const errorData = await readResponseData(response);
    if (!isChatStreamingRejectionStatus(response.status)) {
      throw new Error(getResponseError(errorData, fallbackError));
    }
    const fallbackResponse = await send(false);
    if (fallbackResponse.ok) return fallbackResponse;
    const fallbackErrorData = await readResponseData(fallbackResponse);
    throw new Error(getResponseError(fallbackErrorData, fallbackError));
  }

  async function appendAssistantMessage(
    content: string,
    userHistorySaved: boolean,
    alreadyDisplayed = false,
    pendingLearning: ChatPendingLearning | null = null,
  ) {
    const assistantMessage: Message = { role: 'assistant', content, createdAt: new Date().toISOString() };
    setMessages((current) => {
      if (!alreadyDisplayed) return [...current, assistantMessage];
      const lastIndex = current.length - 1;
      if (current[lastIndex]?.role !== 'assistant') return [...current, assistantMessage];
      return [...current.slice(0, lastIndex), { ...assistantMessage, createdAt: current[lastIndex].createdAt ?? assistantMessage.createdAt }];
    });
    if (!userHistorySaved) {
      setHistoryError('Jawaban diterima, tetapi riwayat chat tidak dapat disimpan.');
    } else {
      try {
        await saveHistory([assistantMessage]);
        setHistoryError('');
      } catch {
        setHistoryError('Jawaban diterima, tetapi riwayat chat tidak dapat disimpan.');
      }
    }

    const learningAction = getChatLearningAction(content);
    if (pendingLearning && learningAction?.action === 'learn') {
      try {
        const response = await fetch('/api/chat/knowledge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: learningAction.content }),
        });
        const data: unknown = await readResponseData(response);
        if (!response.ok) throw new Error(getResponseError(data, 'Pemahaman Rexxaa gagal disimpan.'));
      } catch (error) {
        setLearningError(error instanceof TypeError
          ? 'Jawaban diterima, tetapi pemahaman Rexxaa belum tersimpan.'
          : error instanceof Error ? error.message : 'Pemahaman Rexxaa gagal disimpan.');
      }
    }
  }

  async function loadTablePage(
    messageIndex: number,
    pagination: ChatTablePageMetadata,
    page: number,
  ) {
    if (page < 1 || pageLoadingIndex !== null || sending) return;
    const originalContent = messages[messageIndex]?.content;
    if (!originalContent || messages[messageIndex]?.role !== 'assistant') return;

    setPageLoadingIndex(messageIndex);
    setChatError('');
    let hasStartedStreaming = false;
    let streamedAnswer = '';
    try {
      const contextResponse = await fetch(
        `/api/chat/context?question=${encodeURIComponent(pagination.question)}&source=${pagination.source}&page=${page}`,
        { cache: 'no-store' },
      );
      const pageContext: unknown = await readResponseData(contextResponse);
      if (!contextResponse.ok) throw new Error(getResponseError(pageContext, 'Halaman tabel gagal dimuat.'));
      if (
        typeof pageContext !== 'object' || pageContext === null || Array.isArray(pageContext)
        || !('data' in pageContext) || !('pagination' in pageContext)
        || !isChatTablePageMetadata(pageContext.pagination)
      ) throw new Error('Respons halaman tabel dari server tidak valid.');

      const pageMetadata = pageContext.pagination;
      const data = pageContext.data;
      let answer = getStructuredChatReply(pageContext);
      if (!answer) {
        if (!config) throw new Error('Pengaturan AI belum tersedia.');
        const activeConfig = config;
        const pageQuestion = [
          `Tampilkan hanya baris data pada halaman ${page} dari tabel untuk pertanyaan berikut.`,
          'Gunakan tabel Markdown dengan judul kolom yang sesuai, tampilkan setiap data yang diberikan tepat satu kali, dan jangan mengarang atau mengulang baris dari halaman lain.',
          `Pertanyaan awal: ${pagination.question}`,
        ].join('\n');
        const requestBody = buildChatRequestBody(
          activeConfig.model,
          pageQuestion,
          data,
          activeConfig.provider,
          messages.slice(0, messageIndex),
        );
        async function sendPageCompletion(streaming: boolean) {
          return fetch('/api/chat/completion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              streaming,
              requestBody: {
                ...requestBody,
                ...(streaming && activeConfig.provider !== 'gemini' ? { stream: true } : {}),
              },
            }),
          });
        }

        const response = await sendCompletionWithStreamFallback(sendPageCompletion, 'Penyedia AI menolak permintaan.');

        if (response.headers.get('content-type')?.toLowerCase().includes('text/event-stream')) {
          answer = await readChatCompletionStream(response, activeConfig.provider, '', (delta) => {
            streamedAnswer += delta;
            hasStartedStreaming = true;
            setMessages((current) => current.map((message, index) =>
              index === messageIndex ? { ...message, content: streamedAnswer } : message));
          });
        } else {
          const responseData = await readResponseData(response);
          answer = getChatResponseContent(responseData, activeConfig.provider);
        }
      }

      if (!answer) throw new Error('Penyedia AI mengirim jawaban kosong atau tidak dikenal.');
      const answerWithPagination = attachChatTablePagination(answer, pageMetadata);
      setMessages((current) => current.map((message, index) =>
        index === messageIndex ? { ...message, content: answerWithPagination } : message));
    } catch (error) {
      if (hasStartedStreaming) {
        setMessages((current) => current.map((message, index) =>
          index === messageIndex ? { ...message, content: originalContent } : message));
      }
      setChatError(error instanceof TypeError
        ? 'Tidak dapat memuat halaman tabel. Periksa koneksi lalu coba lagi.'
        : error instanceof Error ? error.message : 'Halaman tabel gagal dimuat.');
    } finally {
      setPageLoadingIndex(null);
    }
  }



  async function submitQuestion(question: string, resend = false) {
    const trimmed = question.trim();
    if (!trimmed || chatBusy || pageLoadingIndex !== null || historyLoading || !configLoaded || !config) return;
    setLastQuestion(trimmed);
    setChatError('');
    setLearningError('');
    setRetryable(false);
    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    const { signal } = abortController;
    const activeConfig = config;
    const lastMessage = messages.at(-1);
    const previousQuestion = messages.findLast((message) => message.role === 'user')?.content || '';
    const newCustomerQuestion = getChatNewCustomerFollowUpQuestion(trimmed, previousQuestion);
    const questionForProcessing = getChatBillingFollowUpQuestion(newCustomerQuestion, previousQuestion);
    const contextQuestion = getChatContextFollowUpQuestion(trimmed, messages);
    const pendingLearning = lastMessage?.role === 'assistant'
      ? getPendingChatLearning(lastMessage.content, contextQuestion)
      : null;

    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = '40px';
    setChatError('');
    setChatBusy(true);
    setSending(true);
    setStreamingResponse(false);
    const userMessage: Message = { role: 'user', content: trimmed, createdAt: new Date().toISOString() };
    if (!resend) setMessages((current) => [...current, userMessage]);
    let requestingProvider = false;
    let userHistorySaved = false;
    let assistantReplySaved = false;
    let sawAssistantReply = false;
    let sawStreamingText = false;

    try {
      if (resend) {
        userHistorySaved = true;
      } else {
        try {
          await saveHistory([userMessage]);
          userHistorySaved = true;
          setHistoryError('');
        } catch {
          setHistoryError('Pesan terkirim, tetapi riwayat chat tidak dapat disimpan.');
        }
      }

      const greetingReply = getChatGreetingReply(trimmed);
      if (greetingReply) {
        await appendAssistantMessage(greetingReply, userHistorySaved);
        assistantReplySaved = true;
        sawAssistantReply = true;
        return;
      }

      const topics = pendingLearning ? [] : getChatContextTopics(contextQuestion);
      const searchTheWeb = shouldSearchChatWeb(trimmed, topics.length > 0, Boolean(pendingLearning));
      const searchImages = shouldSearchChatImages(trimmed, topics.length > 0, Boolean(pendingLearning));
      let context: unknown = null;
      let tablePagination: ChatTablePageMetadata | null = null;
      if (topics.length > 0) {
        const contextResponse = await fetch(`/api/chat/context?question=${encodeURIComponent(contextQuestion)}`, {
          cache: 'no-store',
          signal,
        });
        const contextData: unknown = await contextResponse.json();
        if (!contextResponse.ok) {
          const errorMessage = typeof contextData === 'object' && contextData !== null
            && 'error' in contextData && typeof contextData.error === 'string'
            ? contextData.error
            : 'Data website gagal dimuat.';
          throw new Error(errorMessage);
        }
        if (
          typeof contextData === 'object' && contextData !== null && !Array.isArray(contextData)
          && 'pagination' in contextData && isChatTablePageMetadata(contextData.pagination)
        ) tablePagination = contextData.pagination;
        const structuredReply = getStructuredChatReply(contextData);
        if (structuredReply) {
          await appendAssistantMessage(
            attachChatTablePagination(structuredReply, tablePagination),
            userHistorySaved,
          );
          assistantReplySaved = true;
          sawAssistantReply = true;
          return;
        }
        context = typeof contextData === 'object' && contextData !== null && 'data' in contextData
          ? contextData.data
          : null;
      }

      requestingProvider = true;
      const baseRequestBody = buildChatRequestBody(
        activeConfig.model,
        questionForProcessing,
        context,
        activeConfig.provider,
        messages,
        pendingLearning,
      );
      async function sendCompletion(streaming: boolean) {
        const requestBody = {
          ...baseRequestBody,
          ...(streaming && activeConfig.provider !== 'gemini' ? { stream: true } : {}),
        };
        return fetch('/api/chat/completion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            streaming,
            requestBody,
            webSearch: searchTheWeb,
            imageSearch: searchImages,
          }),
          signal,
        });
      }

      const response = await sendCompletionWithStreamFallback(
        async (streaming) => {
          setSearchingWeb(searchTheWeb || searchImages);
          try {
            return await sendCompletion(streaming);
          } finally {
            setSearchingWeb(false);
          }
        },
        'Penyedia AI menolak permintaan.',
      );

      let answer: string | null;
      let streamedMessageVisible = false;
      if (response.headers.get('content-type')?.toLowerCase().includes('text/event-stream')) {
        let streamedAnswer = '';
        answer = await readChatCompletionStream(response, activeConfig.provider, '', (delta) => {
          streamedAnswer += delta;
          sawStreamingText = true;
          setStreamingResponse(true);
          const updateVisibleStream = streamedMessageVisible;
          streamedMessageVisible = true;
          setMessages((current) => {
            const lastIndex = current.length - 1;
            if (updateVisibleStream && current[lastIndex]?.role === 'assistant') {
              return [...current.slice(0, lastIndex), { ...current[lastIndex], content: streamedAnswer }];
            }
            return [...current, { role: 'assistant', content: streamedAnswer, createdAt: new Date().toISOString() }];
          });
        });
      } else {
        const responseData = await readResponseData(response);
        answer = getChatResponseContent(responseData, activeConfig.provider);
      }
      if (!answer) throw new Error('Penyedia AI mengirim jawaban kosong atau tidak dikenal.');
      const answerWithWebSources = appendChatWebSources(answer, getChatWebSources(response));
      const answerWithImages = appendChatWebImageMetadata(answerWithWebSources, getChatWebImages(response));
      await appendAssistantMessage(
        attachChatTablePagination(answerWithImages, tablePagination),
        userHistorySaved,
        streamedMessageVisible,
        pendingLearning,
      );
      assistantReplySaved = true;
      sawAssistantReply = true;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        // Potongan jawaban yang dihentikan tidak pernah tersimpan, jadi jangan
        // biarkan tertinggal di layar: kirim ulang pertanyaan harus bersih.
        if (sawStreamingText) {
          setMessages((current) => current.at(-1)?.role === 'assistant' ? current.slice(0, -1) : current);
        }
        setChatError('Permintaan dihentikan.');
        setRetryable(true);
      } else if (error instanceof TypeError) {
        setChatError(requestingProvider
          ? 'Tidak dapat terhubung ke server aplikasi untuk meneruskan permintaan AI.'
          : 'Data website tidak dapat dimuat. Periksa koneksi lalu coba lagi.');
        setRetryable(true);
      } else {
        setChatError(error instanceof Error ? error.message : 'Chat AI gagal memproses pertanyaan.');
        setRetryable(true);
      }
    } finally {
      // Tidak ada balasan Rexxaa yang tersimpan dan belum ada teks yang tampil:
      // pertanyaan terakhir boleh dikirim ulang.
      if (!assistantReplySaved && !sawAssistantReply && !sawStreamingText) setRetryable(true);
      abortControllerRef.current = null;
      setChatBusy(false);
      setSending(false);
      setSearchingWeb(false);
      setStreamingResponse(false);
    }
  }

  function stopResponse() {
    abortControllerRef.current?.abort();
  }

  function retryLastQuestion() {
    if (!lastQuestion || chatBusy) return;
    void submitQuestion(lastQuestion, true);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitQuestion(input);
  }

  const canSend = Boolean(config) && configLoaded && !historyLoading
    && !chatBusy && pageLoadingIndex === null && Boolean(input.trim());

  return (
    <main
      data-chat-page="true"
      className="ledger-page app-page mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-3 overflow-hidden px-5 pt-3 sm:px-8 sm:pt-4"
    >
      <header className="relative z-10 flex min-h-12 shrink-0 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <ChatSignal active={sending} className="size-10" />
          <div className="min-w-0">
            <p className="ledger-mono text-[var(--ll-muted)]">Asisten Tagihan</p>
            <h1 className="truncate text-lg font-medium leading-6 text-[var(--ll-ink)]">Rexxaa</h1>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--ll-line)] bg-[var(--ll-sheet)]/60 px-3 text-xs font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] disabled:pointer-events-none disabled:opacity-50"
            aria-label="Hapus percakapan"
            title="Hapus percakapan"
            disabled={messages.length === 0 || historyLoading || sending || pageLoadingIndex !== null || clearingHistory}
            onClick={() => setClearHistoryOpen(true)}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Hapus</span>
          </button>
          {canManageSettings && (
            <button
              type="button"
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--ll-line)] bg-[var(--ll-sheet)]/60 px-3 text-xs font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
              aria-label="Buka pengaturan AI"
              title="Pengaturan AI"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Pengaturan</span>
            </button>
          )}
        </div>
      </header>
      {canManageSettings && (
        <ChatSettingsDialog
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          onSubmit={saveSettings}
          selectedProvider={selectedProvider}
          chooseProvider={chooseProvider}
          cloudflareAccountID={cloudflareAccountID}
          setCloudflareAccountID={setCloudflareAccountID}
          baseURL={baseURL}
          setBaseURL={setBaseURL}
          apiKeyInput={apiKeyInput}
          setApiKeyInput={setApiKeyInput}
          availableModels={availableModels}
          setAvailableModels={setAvailableModels}
          loadingModels={loadingModels}
          loadModels={() => void loadModels()}
          modelsError={modelsError}
          setModelsError={setModelsError}
          model={model}
          setModel={setModel}
          settingsError={settingsError}
          settingsSaved={settingsSaved}
          setSettingsSaved={setSettingsSaved}
          config={config}
          clearSettings={() => void clearSettings()}
        />
      )}

      <section className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden rounded-sheet border border-[var(--ll-line)] bg-[var(--ll-sheet)]/75 backdrop-blur-sm">
        <div className="relative flex min-h-0 flex-1">
          <section
            ref={messagesContainerRef}
            onScroll={handleMessagesScroll}
            className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6"
            aria-label="Percakapan"
            role="log"
            aria-live={streamingResponse ? 'off' : 'polite'}
            aria-relevant="additions"
          >
            <AnimatePresence initial={false}>
                  {messages.map((message, index) => (
                    <motion.article
                      key={`${index}-${message.role}`}
                      initial={prefersReducedMotion ? false : {
                        opacity: 0,
                        x: message.role === 'user' ? 8 : -8,
                        scale: 0.985,
                      }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {message.role === 'assistant' ? (
                    <>
                      <RexxaaMark className="mt-1 size-7 shrink-0 rounded-full border border-[var(--ll-line)] bg-[var(--ll-chip)] text-xs" />
                      <div className="min-w-0 max-w-[min(90%,48rem)] space-y-1">
                        <p className="px-1 text-xs font-medium text-[var(--ll-muted)]">Rexxaa</p>
                        <div className="min-w-0 rounded-card rounded-tl-md bg-[var(--ll-field)] px-4 py-3 text-sm leading-6 text-[var(--ll-ink)]">
                          {renderChatMessage(
                            message.content,
                            (page) => {
                              const pagination = getChatTablePageMetadata(message.content);
                              if (pagination) void loadTablePage(index, pagination, page);
                            },
                            pageLoadingIndex === index || sending,
                          )}
                        </div>
                        {message.createdAt && (
                          <time dateTime={message.createdAt} className="block px-1 text-[11px] leading-4 text-[var(--ll-muted)]">
                            {formatMessageTime(message.createdAt)}
                          </time>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="flex max-w-[min(88%,42rem)] flex-col items-end gap-1">
                      <div className="rounded-card rounded-tr-md bg-[var(--ll-cta)] px-4 py-3 text-sm leading-6 text-[var(--ll-cta-ink)]">
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      </div>
                      {message.createdAt && (
                        <time dateTime={message.createdAt} className="block px-1 text-[11px] leading-4 text-[var(--ll-muted)]">
                          {formatMessageTime(message.createdAt)}
                        </time>
                      )}
                    </div>
                  )}
                </motion.article>
              ))}
            </AnimatePresence>

            {historyLoading && messages.length === 0 && (
              <div className="mx-auto my-auto flex items-center gap-2 text-sm text-[var(--ll-muted)]" role="status">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Memuat riwayat chat…
              </div>
            )}

            {!historyLoading && messages.length === 0 && !historyError && (
              <div className="mx-auto my-auto w-full max-w-md space-y-4 text-center">
                <RexxaaMark className="mx-auto size-11 rounded-full border border-[var(--ll-line)] bg-[var(--ll-chip)] text-base" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-[var(--ll-ink)]">Hai, aku Rexxaa</p>
                  <p className="text-xs leading-5 text-[var(--ll-muted)]">
                    Tanya soal pelanggan, tagihan, paket, atau penagihan. Coba salah satu:
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {['Pelanggan yang nunggak 2 bulan atau lebih', 'Riwayat tagihan pelanggan', 'Paket yang tersedia', 'Catatan saya'].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void submitQuestion(suggestion)}
                      disabled={!config || chatBusy}
                      className="min-h-9 rounded-full border border-[var(--ll-line)] bg-[var(--ll-sheet)]/60 px-3 text-xs text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] disabled:pointer-events-none disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {historyError && (
              <div role="alert" className="ledger-error flex items-start gap-2.5 rounded-card bg-[var(--ll-error-bg)] px-3.5 py-3 text-sm leading-5 text-[var(--ll-error-ink)]">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{historyError}</span>
              </div>
            )}

            {sending && !streamingResponse && (
              <div className="flex items-center gap-3 text-sm text-[var(--ll-muted)]" role="status">
                <RexxaaMark className="size-7 shrink-0 rounded-full border border-[var(--ll-line)] bg-[var(--ll-chip)] text-xs" />
                <span>
                  {searchingWeb
                    ? 'Bentar, lagi cari di internet…'
                    : streamingResponse ? 'Bentar, lagi ngetik…' : 'Bentar, lagi nyiapin jawaban…'}
                </span>
                <span className="flex items-center gap-1" aria-hidden="true">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      className="size-1 rounded-full bg-[var(--ll-accent)]"
                      animate={prefersReducedMotion ? undefined : { opacity: [0.35, 1, 0.35] }}
                      transition={{ duration: 1.1, repeat: Infinity, delay: dot * 0.16 }}
                    />
                  ))}
                </span>
              </div>
            )}
            {learningError && (
              <div role="alert" className="ledger-error flex items-start gap-2.5 rounded-card bg-[var(--ll-error-bg)] px-3.5 py-3 text-sm leading-5 text-[var(--ll-error-ink)]">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{learningError}</span>
              </div>
            )}
            {chatError && (
              <div role="alert" className="ledger-error flex items-start gap-2.5 rounded-card bg-[var(--ll-error-bg)] px-3.5 py-3 text-sm leading-5 text-[var(--ll-error-ink)]">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1">{chatError}</span>
                {retryable && lastQuestion && !chatBusy && (
                  <button
                    type="button"
                    onClick={retryLastQuestion}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-current/30 px-2.5 py-1 text-xs font-medium transition-colors hover:bg-[var(--ll-error-ink)]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Coba lagi
                  </button>
                )}
              </div>
            )}
          </section>
          {showScrollDown && (
            <button
              type="button"
              onClick={scrollToLatest}
              className="absolute bottom-3 left-1/2 z-10 flex size-10 -translate-x-1/2 items-center justify-center rounded-full border border-[var(--ll-line)] bg-[var(--ll-sheet)] text-[var(--ll-ink)] shadow-sm transition-all duration-150 hover:bg-[var(--ll-chip)] motion-safe:active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
              aria-label="Gulir ke pesan terbaru"
              title="Gulir ke pesan terbaru"
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="shrink-0 border-t border-[var(--ll-line)] bg-[var(--ll-sheet)]/80 p-3 sm:p-4">
          <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-[20px] border border-[var(--ll-line)] bg-[var(--ll-field)] p-2 transition-shadow focus-within:ring-2 focus-within:ring-[var(--ll-accent)]/40">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(event) => {
                setInput(event.target.value);
                event.target.style.height = 'auto';
                event.target.style.height = `${Math.min(event.target.scrollHeight, 128)}px`;
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                  void submitQuestion(input);
                }
              }}
              aria-label="Tulis pertanyaan untuk Rexxaa"
              placeholder="Tulis pertanyaan…"
              rows={1}
              maxLength={500}
              required
              disabled={chatBusy || historyLoading || !configLoaded || !config}
              className="min-w-0 max-h-32 min-h-10 flex-1 resize-none border-0 bg-transparent px-2 py-2 text-sm text-[var(--ll-ink)] outline-none placeholder:text-[var(--ll-placeholder)] disabled:opacity-60"
            />
            {chatBusy ? (
              <button
                type="button"
                onClick={stopResponse}
                aria-label="Hentikan jawaban"
                title="Hentikan jawaban"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-[var(--ll-line)] bg-[var(--ll-sheet)] text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="submit"
                aria-label="Kirim pertanyaan"
                disabled={!canSend}
                className="ledger-cta flex size-10 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] disabled:pointer-events-none"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="mx-auto mt-2 flex max-w-3xl flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-xs leading-5 text-[var(--ll-muted)]">
              Pertanyaan informasi umum otomatis dicari di internet dan disertai sumber.
            </p>
            {configLoaded && !config && (
              <p className="text-xs leading-5 text-[var(--ll-muted)]">
                Pengaturan AI belum tersedia. Hubungi superadmin.
              </p>
            )}
          </div>
        </form>
      </section>
      <AlertDialog open={clearHistoryOpen} onOpenChange={setClearHistoryOpen}>
        <AlertDialogContent className="chat-clear-dialog ledger-sheet rounded-sheet border-0">
          <AlertDialogHeader>
            <AlertDialogTitle className="ledger-mono text-[var(--ll-muted)]">Hapus Percakapan?</AlertDialogTitle>
            <AlertDialogDescription className="text-[var(--ll-ink)]">
              Semua riwayat chat di akun ini akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {historyError && <p className="text-sm text-[var(--ll-error-ink)]" role="alert">{historyError}</p>}
          <AlertDialogFooter className="pt-4">
            <AlertDialogCancel disabled={clearingHistory} className="rounded-full border-[var(--ll-line)] bg-transparent text-[var(--ll-ink)] hover:bg-[var(--ll-field)]">Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={clearingHistory || sending || historyLoading}
              aria-busy={clearingHistory}
              onClick={(event) => {
                event.preventDefault();
                void clearChatHistory();
              }}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {clearingHistory && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              Hapus chat
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
