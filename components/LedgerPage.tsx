import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function LedgerSignal() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="ledger-signal"
      viewBox="0 0 640 640"
      fill="none"
    >
      <path className="ledger-arc" d="M0 360A280 280 0 0 1 280 640" />
      <path className="ledger-arc ledger-arc-soft" d="M0 220A420 420 0 0 1 420 640" />
      <path className="ledger-arc ledger-arc-far" d="M0 80A560 560 0 0 1 560 640" />
    </svg>
  );
}

export function LedgerBackdrop() {
  return (
    <div aria-hidden="true" className="ledger-signal-frame">
      <LedgerSignal />
    </div>
  );
}

type LedgerPageProps = {
  header: ReactNode;
  headerRight?: ReactNode;
  maxWidth?: 'default' | 'wide';
  /** Auth/status pages keep the narrow column on desktop instead of going full width. */
  contained?: boolean;
  mainClassName?: string;
  children: ReactNode;
};

export default function LedgerPage({
  header,
  headerRight,
  maxWidth = 'default',
  contained = false,
  mainClassName,
  children,
}: LedgerPageProps) {
  // One desktop switch for every page shell: sm (640px).
  const width = maxWidth === 'wide' ? 'max-w-[620px]' : 'max-w-[520px]';
  return (
    <div className="ledger-page flex min-h-dvh flex-col">
      <LedgerBackdrop />
      <header
        className={cn(
          'relative z-10 mx-auto flex w-full items-center px-5 pb-1 pt-[calc(env(safe-area-inset-top)+0.75rem)]',
          width,
          !contained && 'sm:max-w-[1100px] sm:px-8',
          headerRight && 'justify-between',
        )}
      >
        {header}
        {headerRight}
      </header>
      <main
        className={cn(
          'relative z-10 mx-auto flex w-full flex-1 flex-col',
          width,
          !contained && 'sm:max-w-[1100px] sm:px-8',
          mainClassName ?? 'pb-10',
        )}
      >
        {children}
      </main>
    </div>
  );
}

type LedgerPageIntroProps = {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  breadcrumb?: string[];
  className?: string;
};

export function LedgerPageIntro({
  id,
  title,
  description,
  breadcrumb,
  className,
}: LedgerPageIntroProps) {
  return (
    <section aria-labelledby={id} className={cn('px-5 pb-8 pt-6 sm:px-0', className)}>
      <h1
        id={id}
        className="ledger-title ledger-hero ledger-reveal max-w-[12ch] text-balance font-medium"
        style={{ '--ledger-delay': '0.04s' } as CSSProperties}
      >
        {title}
      </h1>
      {description ? (
        <p
          className="ledger-reveal mt-4 max-w-[34ch] text-prose text-[var(--ll-muted)]"
          style={{ '--ledger-delay': '0.12s' } as CSSProperties}
        >
          {description}
        </p>
      ) : null}
      {breadcrumb?.length ? (
        <p
          className="ledger-mono ledger-reveal mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--ll-muted)]"
          style={{ '--ledger-delay': '0.2s' } as CSSProperties}
        >
          {breadcrumb.map((item, index) => (
            <span key={item} className="flex items-center gap-2">
              {index > 0 ? (
                <span aria-hidden="true" className="text-[var(--ll-line)]">
                  /
                </span>
              ) : null}
              <span>{item}</span>
            </span>
          ))}
        </p>
      ) : null}
    </section>
  );
}
