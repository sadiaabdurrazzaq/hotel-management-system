/* src/components/Alert.jsx — success / error / info messages */

const ICONS = {
  error: '!',
  success: '✓',
  info: 'i',
  warning: '!'
};

export default function Alert({ type = 'info', children, onClose, title }) {
  if (!children && !title) return null;

  return (
    <div
      className={'alert alert-' + type}
      role={type === 'error' ? 'alert' : 'status'}
    >
      <span className="alert-icon" aria-hidden="true">
        {ICONS[type] || 'i'}
      </span>

      <div className="grow">
        {title ? <strong>{title}</strong> : null}
        {title && children ? <br /> : null}
        {children}
      </div>

      {onClose ? (
        <button
          type="button"
          className="alert-close"
          onClick={onClose}
          aria-label="Dismiss message"
        >
          ×
        </button>
      ) : null}
    </div>
  );
}
