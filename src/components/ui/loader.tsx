export default function Loader({
  label = "Carregando",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`loading-state${compact ? " loading-compact" : ""}`}
      role="status"
      aria-live="polite"
    >
      <span className="loader-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span>
        {label}
        <span className="sr-only">…</span>
      </span>
    </div>
  );
}
