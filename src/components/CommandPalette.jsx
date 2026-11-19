// Ctrl+K / ⌘K anywhere: jump to any page or start a common task by typing a few letters.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../i18n';
import Icon from './Icon';

const TASKS = [
  { to: '/items?module=ahirRegiment', label: 'Edit a battle or soldier', icon: 'items', group: 'Tasks', words: 'ahir regiment rezang' },
  { to: '/items?module=personalities', label: 'Edit a person', icon: 'users', group: 'Tasks', words: 'personality biography' },
  { to: '/items?module=gaushala', label: 'Edit a gaushala', icon: 'cow', group: 'Tasks', words: 'cow shelter' },
  { to: '/push', label: 'Send a notification', icon: 'send', group: 'Tasks', words: 'push broadcast' },
  { to: '/home-screen', label: 'Put up a Home banner', icon: 'home', group: 'Tasks', words: 'poster festival announcement' },
  { to: '/special-days', label: 'Add a special day', icon: 'calendar', group: 'Tasks', words: 'shaurya diwas festival janmashtami' },
  { to: '/users', label: 'Block or add a user', icon: 'users', group: 'Tasks', words: 'ban phone number' },
  { to: '/texts', label: 'Change an app text', icon: 'type', group: 'Tasks', words: 'wording label translate' },
];

export default function CommandPalette({ nav, open, onClose }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [index, setIndex] = useState(0);
  const input = useRef(null);
  const all = useMemo(() => [...nav.flatMap(s => s.items.map(i => ({ ...i, group: s.group }))), ...TASKS], [nav]);
  const needle = q.trim().toLowerCase();
  const results = needle ? all.filter(i => `${t(i.label)} ${i.label} ${t(i.group)} ${i.words ?? ''}`.toLowerCase().includes(needle)) : all;

  useEffect(() => {
    if (open) {
      setQ('');
      setIndex(0);
      setTimeout(() => input.current?.focus(), 0);
    }
  }, [open]);
  useEffect(() => setIndex(0), [q]);
  if (!open) return null;

  const go = item => {
    onClose();
    navigate(item.to);
  };
  const onKey = e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndex(i => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndex(i => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[index]) {
      go(results[index]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  let lastGroup = null;
  return (
    <div className="palette-scrim" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Go to">
        <label className="palette-input">
          <Icon name="search" size={18} />
          <input ref={input} value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKey} placeholder={t('Type a page or a task…')} />
          <kbd>Esc</kbd>
        </label>
        <div className="palette-list">
          {results.length === 0 ? <p className="palette-empty">{t('No page matches')}</p> : null}
          {results.map((item, i) => {
            const head = item.group !== lastGroup ? <p className="palette-group">{t(item.group)}</p> : null;
            lastGroup = item.group;
            return (
              <div key={`${item.group}-${item.to}-${item.label}`}>
                {head}
                <button className={`palette-item ${i === index ? 'on' : ''}`} onMouseEnter={() => setIndex(i)} onClick={() => go(item)}>
                  <Icon name={item.icon} size={17} />
                  <span>{t(item.label)}</span>
                  {i === index ? <Icon name="arrow" size={14} className="palette-go" /> : null}
                </button>
              </div>
            );
          })}
        </div>
        <div className="palette-foot">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> {t('to move')}
          </span>
          <span>
            <kbd>Enter</kbd> {t('to open')}
          </span>
        </div>
      </div>
    </div>
  );
}
