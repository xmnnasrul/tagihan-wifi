'use client';

import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import {
  ChatAIConfig,
  ChatAISettings,
  ChatAIProvider,
  DEFAULT_CHAT_AI_CONFIG,
  getChatProviderBaseURL,
  getCloudflareAccountIDFromBaseURL,
  isCloudflareAIModel,
  normalizeChatAIConfig,
  normalizeChatBaseURL,
  normalizeChatModel,
  normalizeCloudflareWorkersAIBaseURL,
  AI_CONFIG_STORAGE_KEY,
} from '@/lib/chat-answer';
import { getResponseError, isChatAISettings, readResponseData } from '@/components/chat/chat-message-content';

type ChatAIModelConfig = Pick<ChatAISettings, 'provider' | 'baseURL' | 'model'> & { apiKey?: string };

export interface ChatSettingsController {
  config: ChatAISettings | null;
  configLoaded: boolean;
  selectedProvider: ChatAIProvider;
  baseURL: string;
  cloudflareAccountID: string;
  setCloudflareAccountID: Dispatch<SetStateAction<string>>;
  model: string;
  setModel: Dispatch<SetStateAction<string>>;
  apiKeyInput: string;
  setApiKeyInput: Dispatch<SetStateAction<string>>;
  availableModels: string[];
  setAvailableModels: Dispatch<SetStateAction<string[]>>;
  loadingModels: boolean;
  modelsError: string;
  setModelsError: Dispatch<SetStateAction<string>>;
  settingsError: string;
  settingsSaved: boolean;
  setSettingsSaved: Dispatch<SetStateAction<boolean>>;
  settingsOpen: boolean;
  setSettingsOpen: Dispatch<SetStateAction<boolean>>;
  setBaseURL: Dispatch<SetStateAction<string>>;
  chooseProvider: (provider: ChatAIProvider) => void;
  loadSettings: () => Promise<void>;
  loadModels: (overrides?: ChatAIModelConfig) => Promise<void>;
  saveSettings: (event: { preventDefault: () => void }) => Promise<void>;
  clearSettings: () => Promise<void>;
}

// State formulir pengaturan AI: nilai tersimpan (config) plus draf yang sedang diedit.
export function useChatSettings(canManageSettings: boolean): ChatSettingsController {
  const [config, setConfig] = useState<ChatAISettings | null>(null);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<ChatAIProvider>(DEFAULT_CHAT_AI_CONFIG.provider);
  const [baseURL, setBaseURL] = useState(DEFAULT_CHAT_AI_CONFIG.baseURL);
  const [cloudflareAccountID, setCloudflareAccountID] = useState('');
  const [model, setModel] = useState(DEFAULT_CHAT_AI_CONFIG.model);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelsError, setModelsError] = useState('');
  const [settingsError, setSettingsError] = useState('');
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  function applyConfig(resolvedConfig: ChatAISettings) {
    setConfig(resolvedConfig);
    setSelectedProvider(resolvedConfig.provider);
    setBaseURL(resolvedConfig.baseURL);
    if (resolvedConfig.provider === 'cloudflare') {
      setCloudflareAccountID(getCloudflareAccountIDFromBaseURL(resolvedConfig.baseURL) || '');
    }
    setModel(resolvedConfig.model);
  }

  async function loadSettings() {
    let legacyConfig: ChatAIConfig | null = null;
    let resolvedConfig: ChatAISettings | null = null;
    try {
      const stored = window.localStorage.getItem(AI_CONFIG_STORAGE_KEY);
      if (stored) legacyConfig = normalizeChatAIConfig(JSON.parse(stored) as unknown);
      window.localStorage.removeItem(AI_CONFIG_STORAGE_KEY);
    } catch {
      setSettingsError('Konfigurasi AI lama tidak dapat dibaca atau dihapus dari browser.');
    }

    try {
      const response = await fetch('/api/chat/settings', { cache: 'no-store' });
      const data: unknown = await response.json();
      if (!response.ok) throw new Error(getResponseError(data, 'Pengaturan AI gagal dimuat.'));
      const serverConfig = typeof data === 'object' && data !== null && 'config' in data
        && isChatAISettings(data.config) ? data.config : null;
      if (serverConfig) {
        resolvedConfig = serverConfig;
      } else if (legacyConfig && canManageSettings) {
        const migrationResponse = await fetch('/api/chat/settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(legacyConfig),
        });
        const migrationData: unknown = await migrationResponse.json();
        if (!migrationResponse.ok) {
          throw new Error(getResponseError(migrationData, 'Konfigurasi AI lama gagal dipindahkan ke server.'));
        }
        const migratedConfig = typeof migrationData === 'object' && migrationData !== null
          && 'config' in migrationData ? migrationData.config : null;
        if (!isChatAISettings(migratedConfig)) throw new Error('Respons pengaturan AI dari server tidak valid.');
        resolvedConfig = migratedConfig;
      } else if (legacyConfig && !canManageSettings) {
        setSettingsError('Konfigurasi AI lama telah dihapus dari browser. Minta superadmin menyimpan konfigurasi AI di server.');
      }

      if (resolvedConfig) applyConfig(resolvedConfig);
    } catch (error) {
      if (legacyConfig && canManageSettings) {
        setSelectedProvider(legacyConfig.provider);
        setBaseURL(legacyConfig.baseURL);
        if (legacyConfig.provider === 'cloudflare') {
          setCloudflareAccountID(getCloudflareAccountIDFromBaseURL(legacyConfig.baseURL) || '');
        }
        setModel(legacyConfig.model);
        setApiKeyInput(legacyConfig.apiKey);
        setSettingsOpen(true);
      }
      setSettingsError(error instanceof Error ? error.message : 'Pengaturan AI gagal dimuat.');
    } finally {
      setConfigLoaded(true);
    }
  }

  function chooseProvider(provider: ChatAIProvider) {
    if (provider === selectedProvider) return;
    setSelectedProvider(provider);
    setBaseURL(getChatProviderBaseURL(provider));
    setCloudflareAccountID('');
    setApiKeyInput('');
    setModel('');
    setAvailableModels([]);
    setModelsError('');
    setSettingsError('');
    setSettingsSaved(false);
  }

  async function loadModels(overrides?: ChatAIModelConfig) {
    if (!canManageSettings) {
      setModelsError('Hanya superadmin yang dapat mengubah pengaturan AI.');
      return;
    }

    const provider = overrides?.provider || selectedProvider;
    const apiKey = overrides?.apiKey || apiKeyInput.trim();
    const providerBaseURL = overrides?.baseURL || baseURL;
    const normalizedBaseURL = provider === 'custom'
      ? normalizeChatBaseURL(providerBaseURL)
      : provider === 'cloudflare'
        ? normalizeCloudflareWorkersAIBaseURL(providerBaseURL)
        : getChatProviderBaseURL(provider);
    setModelsError('');

    if (!normalizedBaseURL) {
      setModelsError('Base URL harus berupa alamat HTTPS yang valid (HTTP hanya di localhost).');
      return;
    }
    if (!apiKey && !(config && config.provider === provider && config.hasApiKey && config.baseURL === normalizedBaseURL)) {
      setModelsError('Masukkan API Key terlebih dahulu.');
      return;
    }

    setLoadingModels(true);
    setAvailableModels([]);
    try {
      const response = await fetch('/api/chat/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          baseURL: normalizedBaseURL,
          ...(apiKey ? { apiKey } : {}),
        }),
      });
      const responseData = await readResponseData(response);
      if (!response.ok) {
        throw new Error(getResponseError(responseData, 'Daftar model gagal dimuat.'));
      }

      const modelIDs = typeof responseData === 'object' && responseData !== null
        && 'models' in responseData && Array.isArray(responseData.models)
        ? responseData.models.filter((modelID): modelID is string => typeof modelID === 'string')
        : [];
      if (modelIDs.length === 0) {
        setModelsError(provider === 'codex'
          ? 'Tidak ada model Codex yang tersedia untuk API Key ini.'
          : 'Penyedia AI tidak mengembalikan daftar model. Periksa API Key dan Base URL.');
        return;
      }
      const selectedModel = modelIDs.includes(overrides?.model || model) ? overrides?.model || model : modelIDs[0];
      setAvailableModels(modelIDs);
      setModel(selectedModel);
    } catch (error) {
      setModelsError(error instanceof TypeError
        ? 'Tidak dapat terhubung ke server aplikasi.'
        : error instanceof Error ? error.message : 'Daftar model gagal dimuat.');
    } finally {
      setLoadingModels(false);
    }
  }

  async function saveSettings(event: { preventDefault: () => void }) {
    event.preventDefault();
    setSettingsError('');
    setSettingsSaved(false);
    if (!canManageSettings) {
      setSettingsError('Hanya superadmin yang dapat mengubah pengaturan AI.');
      return;
    }

    const normalizedBaseURL = selectedProvider === 'custom'
      ? normalizeChatBaseURL(baseURL)
      : selectedProvider === 'cloudflare'
        ? normalizeCloudflareWorkersAIBaseURL(baseURL)
        : getChatProviderBaseURL(selectedProvider);
    if (!normalizedBaseURL) {
      setSettingsError(selectedProvider === 'cloudflare'
        ? 'Masukkan Account ID Cloudflare yang valid.'
        : 'Base URL harus berupa alamat HTTPS yang valid (HTTP hanya di localhost).');
      return;
    }
    const normalizedModel = normalizeChatModel(model);
    if (!normalizedModel) {
      setSettingsError('Nama model wajib diisi dan maksimal 120 karakter.');
      return;
    }
    if (selectedProvider === 'cloudflare' && !isCloudflareAIModel(normalizedModel)) {
      setSettingsError('ID model Cloudflare tidak valid. Gunakan format @cf/provider/model atau provider/model.');
      return;
    }
    if (selectedProvider !== 'cloudflare' && !availableModels.includes(normalizedModel)) {
      setSettingsError('Pilih model AI dari daftar yang tersedia terlebih dahulu.');
      return;
    }
    if (!apiKeyInput.trim() && !(config?.provider === selectedProvider && config.hasApiKey)) {
      setSettingsError('Masukkan API Key yang valid untuk menyimpan konfigurasi.');
      return;
    }

    try {
      const response = await fetch('/api/chat/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedProvider,
          baseURL: normalizedBaseURL,
          model: normalizedModel,
          ...(apiKeyInput.trim() ? { apiKey: apiKeyInput.trim() } : {}),
        }),
      });
      const data: unknown = await readResponseData(response);
      if (!response.ok) throw new Error(getResponseError(data, 'Konfigurasi AI gagal disimpan.'));
      const savedConfig = typeof data === 'object' && data !== null && 'config' in data ? data.config : null;
      if (!isChatAISettings(savedConfig)) throw new Error('Respons pengaturan AI dari server tidak valid.');

      applyConfig(savedConfig);
      setApiKeyInput('');
      setSettingsSaved(true);
      setSettingsOpen(false);
      if (savedConfig.provider !== 'cloudflare') {
        void loadModels({
          provider: savedConfig.provider,
          baseURL: savedConfig.baseURL,
          model: savedConfig.model,
          ...(apiKeyInput.trim() ? { apiKey: apiKeyInput.trim() } : {}),
        });
      }
    } catch (error) {
      setSettingsError(error instanceof TypeError
        ? 'Pengaturan AI tidak dapat disimpan ke server.'
        : error instanceof Error ? error.message : 'Pengaturan AI gagal disimpan.');
    }
  }

  async function clearSettings() {
    if (!canManageSettings) {
      setSettingsError('Hanya superadmin yang dapat mengubah pengaturan AI.');
      return;
    }

    try {
      const response = await fetch('/api/chat/settings', { method: 'DELETE' });
      const data: unknown = await readResponseData(response);
      if (!response.ok) throw new Error(getResponseError(data, 'Pengaturan AI gagal dihapus.'));
      setConfig(null);
      setSelectedProvider(DEFAULT_CHAT_AI_CONFIG.provider);
      setApiKeyInput('');
      setBaseURL(DEFAULT_CHAT_AI_CONFIG.baseURL);
      setCloudflareAccountID('');
      setModel(DEFAULT_CHAT_AI_CONFIG.model);
      setAvailableModels([]);
      setModelsError('');
      setSettingsError('');
      setSettingsSaved(false);
    } catch (error) {
      setSettingsError(error instanceof TypeError
        ? 'Pengaturan AI tidak dapat dihapus dari server.'
        : error instanceof Error ? error.message : 'Pengaturan AI gagal dihapus.');
    }
  }

  return {
    config,
    configLoaded,
    selectedProvider,
    baseURL,
    cloudflareAccountID,
    setCloudflareAccountID,
    model,
    setModel,
    apiKeyInput,
    setApiKeyInput,
    availableModels,
    setAvailableModels,
    loadingModels,
    modelsError,
    setModelsError,
    settingsError,
    settingsSaved,
    setSettingsSaved,
    settingsOpen,
    setSettingsOpen,
    setBaseURL,
    chooseProvider,
    loadSettings,
    loadModels,
    saveSettings,
    clearSettings,
  };
}
