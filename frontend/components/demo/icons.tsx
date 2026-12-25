const box = { viewBox: "0 0 20 20", width: 16, height: 16, "aria-hidden": true } as const;

export function PlayIcon({ fast = false }: { fast?: boolean }) {
  return (
    <svg {...box} fill="currentColor">
      {fast ? <path d="M2.5 4.2v11.6L10 10 2.5 4.2Zm8 0v11.6L18 10l-7.5-5.8Z" /> : <path d="M5 3.4v13.2L16.4 10 5 3.4Z" />}
    </svg>
  );
}

export function PauseIcon() {
  return (
    <svg {...box} fill="currentColor">
      <path d="M5 3.5h3.4v13H5zM11.6 3.5H15v13h-3.4z" />
    </svg>
  );
}

export function ReplayIcon() {
  return (
    <svg {...box} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.2 10a5.9 5.9 0 1 0 1.9-4.3" />
      <path d="M6.4 2.6v3.4h3.4" />
    </svg>
  );
}
