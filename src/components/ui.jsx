// Small shared pieces: status pill, bilingual field, async loader hook, toast-like message.
import { useCallback, useEffect, useState } from 'react';

export function StatusPill({ status }) {
  return <span className={`pill pill-${status}`}>{status}</span>;
}

export function Bilingual({ label, value, onChange, multiline = false, required = false }) {
  const Tag = multiline ? 'textarea' : 'input';
  return (
    <div className="field">
      <label>
        {label}
        {required ? ' *' : ''}
      </label>
      <div className="bi">
        <Tag className="hi" placeholder="हिन्दी" value={value?.hi ?? ''} onChange={e => onChange({ ...value, hi: e.target.value })} />
        <Tag placeholder="English" value={value?.en ?? ''} onChange={e => onChange({ ...value, en: e.target.value })} />
      </div>
    </div>
  );
}

export function useLoad(load, deps = []) {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const reload = useCallback(() => {
    setState(s => ({ ...s, loading: true }));
    load()
      .then(data => setState({ loading: false, data, error: null }))
      .catch(error => setState({ loading: false, data: null, error: error.message }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(reload, [reload]);
  return { ...state, reload };
}

// Grey placeholder blocks shaped like the content while it loads.
export function Skeleton({ rows = 5 }) {
  return (
    <div className="skeleton" aria-busy="true" aria-label="Loading">
      <span className="sk sk-title" />
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="sk sk-row" style={{ width: `${92 - ((i * 13) % 30)}%` }} />
      ))}
    </div>
  );
}

export function Empty({ children }) {
  return (
    <div className="empty">
      <span className="empty-icon">○</span>
      <p>{children}</p>
    </div>
  );
}

export function Loadable({ state, empty, children }) {
  if (state.loading) return <Skeleton />;
  if (state.error) return <p className="error">Could not load: {state.error}</p>;
  if (!state.data || (Array.isArray(state.data) && state.data.length === 0)) return <Empty>{empty}</Empty>;
  return children(state.data);
}

// Warns before closing or reloading the tab while there are unsaved changes.
export function useUnsavedWarning(dirty) {
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = e => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
}

export const when = ts => (ts?.toDate ? ts.toDate().toLocaleString('en-IN') : ts ? new Date(ts).toLocaleString('en-IN') : '—');
