import { useEffect, useRef } from 'react';
import { IconX } from './Icons.jsx';
export default function Modal({ onClose, children, label, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement; ref.current?.focus();
    const k = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', k);
    return () => { window.removeEventListener('keydown', k); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref} style={wide ? { width: 'min(900px, 100%)' } : undefined}>
        {onClose && <button type="button" className="modal-x" onClick={onClose} aria-label="닫기"><IconX size={20} /></button>}
        {children}
      </div>
    </div>
  );
}
