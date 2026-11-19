// Panel-wide feedback: toasts (bottom right) and a confirm dialog that replaces the browser's
// window.confirm / window.alert. Pages call ask() / toast() / notify() directly; <FeedbackHost />
// in main.jsx draws them.
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

let push = null; // set by FeedbackHost
let open = null;
const queue = [];

const isError = text => /^(not |could not|failed)/i.test(String(text ?? ''));

// toast('Saved') · toast('Not saved: …') shows red and stays until closed.
export function toast(text, tone) {
  if (!text) return;
  const entry = { id: `${Date.now()}-${Math.random()}`, text: String(text), tone: tone ?? (isError(text) ? 'error' : 'ok') };
  if (push) push(entry);
  else queue.push(entry);
}

// const ok = await ask('Publish to every phone?', { confirmLabel: 'Publish', danger: false })
export function ask(message, options = {}) {
  if (!open) return Promise.resolve(window.confirm(message));
  return new Promise(resolve => open({ message, ...options, resolve }));
}

// An alert with one button.
export const tell = (message, options = {}) => ask(message, { ...options, alertOnly: true });

// Shows `text` as a toast whenever it changes (pages keep their `message` state as before).
export function Notice({ text }) {
  const last = useRef(null);
  useEffect(() => {
    if (text && text !== last.current) toast(text);
    last.current = text;
  }, [text]);
  return null;
}

const dangerWords = /remove|delete|forget|hide|block|reset|cannot be undone/i;

export function FeedbackHost() {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const confirmRef = useRef(null);

  useEffect(() => {
    push = entry => {
      setToasts(list => [...list.slice(-3), entry]);
      if (entry.tone !== 'error') setTimeout(() => setToasts(list => list.filter(t => t.id !== entry.id)), 5000);
    };
    open = setDialog;
    queue.splice(0).forEach(push);
    return () => {
      push = null;
      open = null;
    };
  }, []);

  useEffect(() => {
    if (!dialog) return undefined;
    confirmRef.current?.focus();
    const onKey = e => {
      if (e.key === 'Escape') close(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialog]);

  const close = value => {
    dialog?.resolve(value);
    setDialog(null);
  };
  const danger = dialog && (dialog.danger ?? dangerWords.test(dialog.message));

  return (
    <>
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`toast toast-${t.tone}`}>
            <Icon name={t.tone === 'error' ? 'alert' : 'check'} size={18} />
            <span>{t.text}</span>
            <button className="toast-x" aria-label="Close" onClick={() => setToasts(list => list.filter(x => x.id !== t.id))}>
              ×
            </button>
          </div>
        ))}
      </div>
      {dialog ? (
        <div className="dialog-scrim" onMouseDown={e => e.target === e.currentTarget && close(false)}>
          <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-text">
            <span className={`dialog-icon ${danger ? 'danger' : ''}`}>
              <Icon name={danger ? 'alert' : dialog.alertOnly ? 'alert' : 'check'} size={22} />
            </span>
            <div className="dialog-body">
              <b>{dialog.title ?? (dialog.alertOnly ? 'Heads up' : danger ? 'Are you sure?' : 'Please confirm')}</b>
              <p id="dialog-text">{dialog.message}</p>
            </div>
            <div className="dialog-actions">
              {dialog.alertOnly ? null : (
                <button className="btn" onClick={() => close(false)}>
                  Cancel
                </button>
              )}
              <button ref={confirmRef} className={`btn ${danger ? 'danger-solid' : 'primary'}`} onClick={() => close(true)}>
                {dialog.confirmLabel ?? (dialog.alertOnly ? 'OK' : danger ? 'Yes, continue' : 'Confirm')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
