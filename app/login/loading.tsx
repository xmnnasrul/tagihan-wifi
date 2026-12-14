import LedgerPage from '@/components/LedgerPage';

export default function Loading() {
  return (
    <LedgerPage
      contained
      mainClassName=""
      header={<span className="ledger-mono h-3 w-28 motion-safe:animate-pulse rounded-sm bg-[var(--ll-line)]" />}
      headerRight={<span className="h-11 w-11 motion-safe:animate-pulse rounded-full bg-[var(--ll-chip)]" />}
    >
      <section className="px-5 pb-8 pt-6">
        <span className="block h-10 w-[11ch] motion-safe:animate-pulse rounded-md bg-[var(--ll-line)]" />
        <span className="mt-4 block h-4 w-[26ch] max-w-full motion-safe:animate-pulse rounded-sm bg-[var(--ll-line)]" />
      </section>

      <section className="ledger-sheet mt-auto rounded-t-sheet px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 md:mb-10 md:mt-8 md:rounded-sheet md:pb-7">
        <div className="space-y-4">
          <span className="block h-14 motion-safe:animate-pulse rounded-field bg-[var(--ll-field)]" />
          <span className="block h-14 motion-safe:animate-pulse rounded-field bg-[var(--ll-field)]" />
          <span className="mt-2 block h-14 motion-safe:animate-pulse rounded-full bg-[var(--ll-field)]" />
        </div>
      </section>
    </LedgerPage>
  );
}
