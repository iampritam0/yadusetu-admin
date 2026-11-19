// Edits any app item field by field, whatever its type: Hindi/English texts, plain texts, numbers,
// yes/no, lists (add, remove, reorder) and nested groups. Images get their own box: a photo that is
// inside the app ({ bundled } marker) can be kept or replaced with an https address plus credit.
import { useState } from 'react';
import { Bilingual } from './ui';

// Icons the app knows (app/src/components/content/contentIcons.js).
export const APP_ICONS = ['castle', 'crown', 'flag', 'lotus', 'mountains', 'path', 'scroll', 'student', 'sword', 'waves', 'film', 'megaphone', 'video', 'mic', 'trophy', 'medal', 'medalPlain', 'briefcase', 'atom', 'microscope', 'pen', 'heartHand', 'certificate', 'book', 'flame', 'hands', 'sparkle', 'bank', 'pin', 'map', 'cap', 'shield', 'palette', 'store', 'aid', 'drop', 'users', 'calendar', 'news', 'cow', 'house', 'heart', 'plant'];
const TONES = ['warm', 'green', 'gold', 'blue', 'maroon'];
const LOCKED = new Set(['id', 'module', 'type']);

export const isMarker = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v) && typeof v.bundled === 'string' && Object.keys(v).length === 1;
const isObject = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
export const isBilingual = v => isObject(v) && Object.keys(v).length > 0 && Object.keys(v).every(k => k === 'en' || k === 'hi') && Object.values(v).every(x => typeof x === 'string');
const isImage = v => isObject(v) && !isBilingual(v) && ('uri' in v || isMarker(v.image) || ('credit' in v && 'licence' in v));

const NAMES = { en: 'English', hi: 'Hindi', p: 'Paragraph', h: 'Heading', uri: 'Image address', geo: 'Map position', lat: 'Latitude', lng: 'Longitude', ids: 'Ids', story: 'Full story', bio: 'Biography', body: 'Text' };
export const label = key =>
  String(key)
    .split(' ')
    .map(word => NAMES[word] ?? word)
    .join(' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]/g, ' ')
    .replace(/^./, c => c.toUpperCase());

// An empty value of the same shape, used for "Add" in lists and for new items copied from another.
export function blank(v) {
  if (isMarker(v)) return null;
  if (isBilingual(v)) return { en: '', hi: '' };
  if (Array.isArray(v)) return [];
  if (isObject(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)]));
  if (typeof v === 'number') return 0;
  if (typeof v === 'boolean') return false;
  if (typeof v === 'string') return '';
  return null;
}

function ImageBox({ name, value, onChange }) {
  const inApp = isMarker(value.image);
  const setField = (k, x) => onChange({ ...value, [k]: x });
  return (
    <fieldset className="fe-group fe-image">
      <legend>{label(name)}</legend>
      <div className="row">
        {value.uri ? <img src={value.uri} alt="" className="media-preview" /> : null}
        {inApp && !value.uri ? <span className="pill">Photo inside the app</span> : null}
      </div>
      <div className="field">
        <label>{inApp ? 'Replace with an image address (https)' : 'Image address (https)'}</label>
        <input
          value={value.uri ?? ''}
          placeholder="https://upload.wikimedia.org/…"
          onChange={e => {
            const { image: _bundled, ...rest } = value;
            const uri = e.target.value.trim();
            onChange(uri ? { ...rest, uri } : inApp ? { ...rest, image: value.image } : { ...rest, uri: '' });
          }}
        />
      </div>
      <div className="grid2">
        {['credit', 'licence', 'page'].map(k => (
          <div className="field" key={k}>
            <label>{label(k)}</label>
            <input value={typeof value[k] === 'string' ? value[k] : ''} onChange={e => setField(k, e.target.value)} />
          </div>
        ))}
      </div>
      <button className="btn small ghost" type="button" onClick={() => onChange(null)}>
        Remove image
      </button>
    </fieldset>
  );
}

function ListEditor({ name, value, template, onChange, depth }) {
  const shape = value[0] ?? template?.[0];
  const move = (i, d) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <details className="fe-group" open={depth < 1 && value.length <= 12}>
      <summary>
        {label(name)} <span className="muted small">({value.length})</span>
      </summary>
      {value.map((entry, i) => (
        <div className="fe-entry" key={i}>
          <div className="fe-entry-tools">
            <span className="muted small">{i + 1}</span>
            <button type="button" className="btn small ghost" disabled={i === 0} onClick={() => move(i, -1)} title="Move up">
              ↑
            </button>
            <button type="button" className="btn small ghost" disabled={i === value.length - 1} onClick={() => move(i, 1)} title="Move down">
              ↓
            </button>
            <button type="button" className="btn small ghost" onClick={() => onChange(value.filter((_, j) => j !== i))} title="Remove">
              ✕
            </button>
          </div>
          <FieldEditor name={`${name} ${i + 1}`} value={entry} template={shape} onChange={x => onChange(value.map((y, j) => (j === i ? x : y)))} depth={depth + 1} />
        </div>
      ))}
      <button type="button" className="btn small" onClick={() => onChange([...value, shape === undefined ? '' : blank(shape)])}>
        + Add {label(name).toLowerCase()}
      </button>
    </details>
  );
}

export function FieldEditor({ name, value, template, onChange, depth = 0 }) {
  const key = String(name).split(' ').pop();
  if (isMarker(value)) {
    return (
      <div className="field">
        <label>{label(name)}</label>
        <div className="row">
          <span className="pill">Photo inside the app</span>
          <button type="button" className="btn small ghost" onClick={() => onChange({ uri: '', credit: '', licence: '', page: '' })}>
            Replace
          </button>
          <button type="button" className="btn small ghost" onClick={() => onChange(null)}>
            Remove
          </button>
        </div>
      </div>
    );
  }
  if ((value === null || value === undefined) && (key === 'photo' || key === 'image' || isImage(template))) {
    return (
      <div className="field">
        <label>{label(name)}</label>
        <button type="button" className="btn small" onClick={() => onChange({ uri: '', credit: '', licence: '', page: '' })}>
          + Add image
        </button>
      </div>
    );
  }
  if (isBilingual(value)) {
    const long = (value.en?.length ?? 0) > 90 || (value.hi?.length ?? 0) > 90;
    return <Bilingual label={label(name)} value={value} onChange={onChange} multiline={long} />;
  }
  if (isImage(value)) return <ImageBox name={name} value={value} onChange={onChange} />;
  if (Array.isArray(value)) return <ListEditor name={name} value={value} template={template} onChange={onChange} depth={depth} />;
  if (isObject(value)) {
    return (
      <details className="fe-group" open={depth < 1}>
        <summary>{label(name)}</summary>
        {Object.entries(value).map(([k, v]) => (
          <FieldEditor key={k} name={k} value={v} template={isObject(template) ? template[k] : undefined} onChange={x => onChange({ ...value, [k]: x })} depth={depth + 1} />
        ))}
      </details>
    );
  }
  if (typeof value === 'boolean') {
    return (
      <label className="switch small fe-bool">
        <input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} /> {label(name)}
      </label>
    );
  }
  if (typeof value === 'number') {
    return (
      <div className="field">
        <label>{label(name)}</label>
        <input type="number" value={value} onChange={e => onChange(e.target.value === '' ? 0 : Number(e.target.value))} />
      </div>
    );
  }
  if (key === 'icon') {
    return (
      <div className="field">
        <label>Icon</label>
        <select value={value ?? ''} onChange={e => onChange(e.target.value)}>
          {[value, ...APP_ICONS].filter((x, i, a) => x && a.indexOf(x) === i).map(x => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
    );
  }
  if (key === 'origin') {
    // Historical Battles chapters: the app shows "Draft, not yet reviewed" until this is "reviewed".
    return (
      <div className="field">
        <label>Checked by a person?</label>
        <select value={value ?? ''} onChange={e => onChange(e.target.value)}>
          <option value="ai-draft">No: AI-assisted draft (the app shows "not yet reviewed")</option>
          <option value="reviewed">Yes: reviewed by our team</option>
          {value && !['ai-draft', 'reviewed'].includes(value) ? <option value={value}>{value}</option> : null}
        </select>
      </div>
    );
  }
  if (key === 'tone') {
    return (
      <div className="field">
        <label>Colour tone</label>
        <select value={value ?? ''} onChange={e => onChange(e.target.value)}>
          {[value, ...TONES].filter((x, i, a) => x && a.indexOf(x) === i).map(x => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
    );
  }
  // Text (or empty): a textarea for long texts; typing into an empty field makes it text.
  const text = value ?? '';
  const Tag = String(text).length > 90 ? 'textarea' : 'input';
  return (
    <div className="field">
      <label>
        {label(name)}
        {value === null ? <span className="muted small"> (empty)</span> : null}
      </label>
      <Tag value={text} onChange={e => onChange(e.target.value === '' && value === null ? null : e.target.value)} />
    </div>
  );
}

// The whole item: locked id/module/type on top, every other field below.
export function ItemFields({ item, template, onChange }) {
  return (
    <div className="fe-root">
      {Object.entries(item)
        .filter(([k]) => !LOCKED.has(k))
        .map(([k, v]) => (
          <FieldEditor key={k} name={k} value={v} template={template?.[k]} onChange={x => onChange({ ...item, [k]: x })} />
        ))}
    </div>
  );
}

// Advanced: the item as JSON, for fields the form cannot show well.
export function JsonBox({ item, onChange }) {
  const [text, setText] = useState(() => JSON.stringify(item, null, 2));
  const [error, setError] = useState(null);
  return (
    <div className="field">
      <textarea
        className="mono"
        rows={18}
        value={text}
        onChange={e => {
          setText(e.target.value);
          try {
            onChange(JSON.parse(e.target.value));
            setError(null);
          } catch (err) {
            setError(err.message);
          }
        }}
      />
      {error ? <span className="error small">Not valid JSON yet: {error}</span> : <span className="muted small">Changes here apply to the form above.</span>}
    </div>
  );
}
