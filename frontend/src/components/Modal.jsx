/* ============================================================
   src/components/Modal.jsx
   Simple dialog used for create / edit forms and confirmations.
   ============================================================ */

import { useEffect } from 'react';

export default function Modal({ title, onClose, children, footer, wide = false }) {
  /* Escape closes the dialog; the page behind it does not scroll. */
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={wide ? { maxWidth: 780 } : undefined}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button
            type="button"
            className="alert-close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ×
          </button>
        </div>

        <div className="modal-body">{children}</div>

        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}
