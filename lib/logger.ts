interface ErrorLogEntry {
  level: 'error';
  message: string;
  error: unknown;
  timestamp: string;
}

type ErrorSink = (entry: ErrorLogEntry) => void;

let errorSink: ErrorSink | null = null;

export function setErrorSink(sink: ErrorSink | null): void {
  errorSink = sink;
}

export function logError(message: string, error?: unknown): void {
  const entry: ErrorLogEntry = {
    level: 'error',
    message,
    error,
    timestamp: new Date().toISOString(),
  };

  if (errorSink) {
    try {
      errorSink(entry);
    } catch {
    }
  }

  console.error(`[error] ${entry.timestamp} ${message}`, error ?? '');
}
