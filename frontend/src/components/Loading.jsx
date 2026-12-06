/* src/components/Loading.jsx — loading indicators */

export default function Loading({ label = 'Loading…' }) {
  return (
    <div className="loading" role="status" aria-live="polite">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}

/* Small inline spinner, for use next to a button or heading. */
export function InlineLoading({ label = 'Working…' }) {
  return (
    <span className="inline-load" role="status" aria-live="polite">
      <span className="spinner sm" />
      {label}
    </span>
  );
}
