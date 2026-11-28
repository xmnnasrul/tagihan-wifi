export default function Loading() {
  return (
    <div className="ledger-page flex min-h-dvh flex-col">
      <div aria-hidden="true" className="ledger-rules" />
      <div aria-hidden="true" className="ledger-grain" />

      <header className="relative z-10 mx-auto flex w-full max-w-[520px] items-center justify-between px-5 pb-1 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <span className="ledger-mono h-3 w-28 animate-pulse rounded-sm bg-[var(--ll-line)]" />
        <span className="h-11 w-11 animate-pulse rounded-full bg-[var(--ll-chip)]" />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[520px] flex-1 flex-col">
        <section className="px-5 pb-8 pt-6">
          <span className="block h-10 w-[11ch] animate-pulse rounded-md bg-[var(--ll-line)]" />
          <span className="mt-4 block h-4 w-[26ch] max-w-full animate-pulse rounded-sm bg-[var(--ll-line)]" />
        </section>

        <section className="ledger-sheet mt-auto rounded-t-[26px] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 md:mb-10 md:mt-8 md:rounded-[26px] md:pb-7">
          <div className="space-y-4">
            <span className="block h-14 animate-pulse rounded-[14px] bg-[var(--ll-field)]" />
            <span className="block h-14 animate-pulse rounded-[14px] bg-[var(--ll-field)]" />
            <span className="mt-2 block h-14 animate-pulse rounded-full bg-[var(--ll-field)]" />
          </div>
        </section>
      </main>
    </div>
  );
}
