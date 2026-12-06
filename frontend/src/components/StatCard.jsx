/* src/components/StatCard.jsx — dashboard summary card */

export default function StatCard({ label, value, hint, tone = 'navy' }) {
  return (
    <div className={'stat tone-' + tone}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {hint ? <div className="stat-hint">{hint}</div> : null}
    </div>
  );
}
