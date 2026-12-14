'use client';

type ChatSignalProps = {
  active: boolean;
  className?: string;
};

export default function ChatSignal({ active, className = '' }: ChatSignalProps) {
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center ${className}`} aria-hidden="true">
      <svg className="h-full w-full text-primary" viewBox="0 0 100 100" fill="none">
        <g className={active ? 'origin-center motion-safe:animate-[spin_6s_linear_infinite]' : ''}>
          <circle cx="50" cy="50" r="36" stroke="currentColor" strokeOpacity=".22" />
          <circle cx="50" cy="50" r="24" stroke="currentColor" strokeOpacity=".28" />
          <path d="M25 35 42 46m33-11L58 46M28 66l15-11m29 11L57 55" stroke="currentColor" strokeOpacity=".35" />
          <circle cx="25" cy="35" r="2" fill="currentColor" />
          <circle cx="75" cy="35" r="2" fill="currentColor" />
          <circle cx="28" cy="66" r="2" fill="currentColor" />
          <circle cx="72" cy="66" r="2" fill="currentColor" />
        </g>
        <circle cx="50" cy="50" r="5" fill="currentColor" fillOpacity=".72" />
      </svg>
    </span>
  );
}
