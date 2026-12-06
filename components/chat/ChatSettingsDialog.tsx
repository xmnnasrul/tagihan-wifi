'use client';

import { type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/responsive-dialog';
import { Label } from '@/components/ui/label';
import {
  CHAT_AI_PROVIDERS,
  ChatAIProvider,
  ChatAISettings,
  getCloudflareWorkersAIBaseURL,
  normalizeCloudflareAccountID,
} from '@/lib/chat-answer';

type ChatSettingsDialogProps = {
  open: boolean;
  onOpenChange: Dispatch<SetStateAction<boolean>>;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  selectedProvider: ChatAIProvider;
  chooseProvider: (provider: ChatAIProvider) => void;
  cloudflareAccountID: string;
  setCloudflareAccountID: Dispatch<SetStateAction<string>>;
  baseURL: string;
  setBaseURL: Dispatch<SetStateAction<string>>;
  apiKeyInput: string;
  setApiKeyInput: Dispatch<SetStateAction<string>>;
  availableModels: string[];
  setAvailableModels: Dispatch<SetStateAction<string[]>>;
  loadingModels: boolean;
  loadModels: () => void;
  modelsError: string;
  setModelsError: Dispatch<SetStateAction<string>>;
  model: string;
  setModel: Dispatch<SetStateAction<string>>;
  settingsError: string;
  settingsSaved: boolean;
  setSettingsSaved: Dispatch<SetStateAction<boolean>>;
  config: ChatAISettings | null;
  clearSettings: () => void;
};

export default function ChatSettingsDialog({
  open,
  onOpenChange,
  onSubmit,
  selectedProvider,
  chooseProvider,
  cloudflareAccountID,
  setCloudflareAccountID,
  baseURL,
  setBaseURL,
  apiKeyInput,
  setApiKeyInput,
  availableModels,
  setAvailableModels,
  loadingModels,
  loadModels,
  modelsError,
  setModelsError,
  model,
  setModel,
  settingsError,
  settingsSaved,
  setSettingsSaved,
  config,
  clearSettings,
}: ChatSettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="chat-settings-dialog ledger-sheet gap-5 rounded-[26px] border-0 p-6 md:max-h-[min(85dvh,52rem)] md:overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="ledger-mono text-[var(--ll-muted)]">Pengaturan Koneksi AI</DialogTitle>
          <DialogDescription className="text-[var(--ll-ink)]">
            Atur penyedia, API key, dan model untuk chat ini.
          </DialogDescription>
        </DialogHeader>
          <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2 md:col-span-2">
              <p className="text-[13px] font-medium leading-none text-[var(--ll-ink)]">Penyedia AI</p>
              <div className="-mx-1 overflow-x-auto px-1 scrollbar-hidden">
                <div className="flex min-w-max border-b border-[var(--ll-line)]" role="group" aria-label="Pilih penyedia AI">
                  {CHAT_AI_PROVIDERS.map((provider) => (
                    <button
                      key={provider.id}
                      type="button"
                      aria-pressed={selectedProvider === provider.id}
                      onClick={() => chooseProvider(provider.id)}
                      className={`min-h-10 shrink-0 border-b-2 px-3 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] ${
                        selectedProvider === provider.id
                          ? 'border-[var(--ll-accent)] font-medium text-[var(--ll-accent)]'
                          : 'border-transparent text-[var(--ll-muted)] hover:text-[var(--ll-ink)]'
                      }`}
                    >
                      {provider.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {selectedProvider === 'cloudflare' && (
              <div className="grid gap-2">
                <Label htmlFor="chat-ai-cloudflare-account-id" className="text-[13px] font-medium text-[var(--ll-ink)]">Cloudflare Account ID</Label>
                <input
                  id="chat-ai-cloudflare-account-id"
                  type="text"
                  className="ledger-field"
                  value={cloudflareAccountID}
                  onChange={(event) => {
                    const nextAccountID = event.target.value;
                    const normalizedAccountID = normalizeCloudflareAccountID(nextAccountID);
                    setCloudflareAccountID(nextAccountID);
                    setBaseURL(normalizedAccountID ? getCloudflareWorkersAIBaseURL(normalizedAccountID) || '' : '');
                    setModelsError('');
                    setSettingsSaved(false);
                  }}
                  autoComplete="off"
                  maxLength={32}
                  pattern="[a-fA-F0-9]{32}"
                  title="Account ID harus terdiri dari 32 karakter heksadesimal."
                  aria-describedby="chat-ai-cloudflare-account-hint"
                  required
                />
                <p id="chat-ai-cloudflare-account-hint" className="text-xs leading-5 text-[var(--ll-muted)]">
                  Salin Account ID 32 karakter dari dashboard Cloudflare. Endpoint akan terisi otomatis.
                </p>
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="chat-ai-base-url" className="text-[13px] font-medium text-[var(--ll-ink)]">Base URL</Label>
              <input
                id="chat-ai-base-url"
                type="url"
                className="ledger-field read-only:opacity-70"
                value={baseURL}
                onChange={(event) => {
                  if (selectedProvider !== 'custom') return;
                  setBaseURL(event.target.value);
                  setAvailableModels([]);
                  setModelsError('');
                  setSettingsSaved(false);
                }}
                readOnly={selectedProvider !== 'custom'}
                autoComplete="url"
                required={selectedProvider !== 'cloudflare'}
              />
              {selectedProvider === 'custom' && (
                <p className="text-xs leading-5 text-[var(--ll-muted)]">
                  Custom API harus memakai HTTPS.
                </p>
              )}
            </div>
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor="chat-ai-api-key" className="text-[13px] font-medium text-[var(--ll-ink)]">
                {selectedProvider === 'cloudflare' ? 'Cloudflare API Token' : 'API Key'}
              </Label>
              <input
                id="chat-ai-api-key"
                type="password"
                className="ledger-field"
                value={apiKeyInput}
                onBlur={(event) => {
                  const nextTarget = event.relatedTarget;
                  if (
                    apiKeyInput.trim()
                    && !(nextTarget instanceof HTMLButtonElement)
                    && selectedProvider !== 'cloudflare'
                    && !loadingModels
                    && availableModels.length === 0
                  ) {
                    loadModels();
                  }
                }}
                onChange={(event) => {
                  setApiKeyInput(event.target.value);
                  setAvailableModels([]);
                  setModelsError('');
                  setSettingsSaved(false);
                }}
                autoComplete="new-password"
                maxLength={500}
                aria-describedby={selectedProvider === 'cloudflare' ? 'chat-ai-key-hint' : undefined}
              />
              {selectedProvider === 'cloudflare' && (
                <p id="chat-ai-key-hint" className="text-xs leading-5 text-[var(--ll-muted)]">
                  Gunakan API Token dengan izin Account &gt; Workers AI &gt; Read.
                </p>
              )}
            </div>
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor="chat-ai-model" className="text-[13px] font-medium text-[var(--ll-ink)]">Model AI</Label>
              {selectedProvider === 'cloudflare' ? (
                <input
                  id="chat-ai-model"
                  type="text"
                  className="ledger-field"
                  value={model}
                  onChange={(event) => {
                    setModel(event.target.value);
                    setSettingsSaved(false);
                  }}
                  maxLength={120}
                  autoComplete="off"
                  required
                  aria-describedby="chat-ai-model-hint"
                />
              ) : (
                <select
                  id="chat-ai-model"
                  value={availableModels.includes(model) ? model : ''}
                  onFocus={() => {
                    if (
                      !apiKeyInput.trim() && config?.provider === selectedProvider
                      && config.hasApiKey && !loadingModels && availableModels.length === 0
                    ) {
                      loadModels();
                    }
                  }}
                  onChange={(event) => {
                    setModel(event.target.value);
                    setSettingsSaved(false);
                  }}
                  required
                  className="h-14 w-full rounded-[14px] border border-[var(--ll-line)] bg-[var(--ll-field)] px-4 text-base text-[var(--ll-ink)] outline-none transition-shadow focus:ring-2 focus:ring-[var(--ll-accent)] focus:ring-offset-0"
                >
                  <option value="" disabled>
                    {loadingModels
                      ? 'Memuat daftar model…'
                      : availableModels.length > 0
                        ? 'Pilih model AI'
                        : apiKeyInput.trim() || config?.hasApiKey
                          ? 'Pilih model AI'
                          : 'Isi API Key dulu'}
                  </option>
                  {availableModels.map((modelID) => <option key={modelID} value={modelID}>{modelID}</option>)}
                </select>
              )}
              {selectedProvider === 'cloudflare' && (
                <p id="chat-ai-model-hint" className="text-xs leading-5 text-[var(--ll-muted)]">
                  Gunakan ID dari katalog Cloudflare: @cf/meta/llama-3.1-8b-instruct atau google/gemini-4-argon.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                {loadingModels && (
                  <span className="inline-flex items-center gap-2 text-sm text-[var(--ll-muted)]" role="status">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Memuat model…
                  </span>
                )}
                {availableModels.length > 0 && (
                  <span className="text-sm text-[var(--ll-muted)]" role="status">
                    {availableModels.length} model tersedia
                  </span>
                )}
              </div>
              {modelsError && <p className="text-sm text-[var(--ll-error-ink)]" role="alert">{modelsError}</p>}
            </div>
            {settingsError && (
              <p className="text-sm text-[var(--ll-error-ink)] md:col-span-2" role="alert">{settingsError}</p>
            )}
            {settingsSaved && (
              <p className="text-sm text-[var(--ll-muted)] md:col-span-2" role="status">Pengaturan AI tersimpan.</p>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2 md:col-span-2">
              {config && (
                <button
                  type="button"
                  className="mr-auto inline-flex min-h-11 items-center rounded-full border border-[var(--ll-line)] px-4 text-xs font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] sm:text-sm"
                  onClick={clearSettings}
                >
                  Hapus konfigurasi
                </button>
              )}
              <button
                type="submit"
                className="ledger-cta inline-flex min-h-11 items-center rounded-full px-5 text-xs font-medium sm:text-sm"
              >
                Simpan pengaturan
              </button>
            </div>
          </form>
      </DialogContent>
    </Dialog>
  );
}
