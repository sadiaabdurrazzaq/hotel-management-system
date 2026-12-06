/* src/components/EmptyState.jsx — shown whenever a list has no rows */

export default function EmptyState({
  mark = '○',
  title = 'Nothing here yet',
  message = '',
  action = null
}) {
  return (
    <div className="empty">
      <div className="empty-mark" aria-hidden="true">
        {mark}
      </div>
      <h3>{title}</h3>
      {message ? <p>{message}</p> : null}
      {action ? <div style={{ marginTop: 16 }}>{action}</div> : null}
    </div>
  );
}
