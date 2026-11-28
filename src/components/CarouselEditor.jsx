// Home carousel (config/home.carousel): slides that show in the app's hero spot and move on their
// own. Each slide is a picture (uploaded here or an https address) with optional text and button.
import { useState } from 'react';
import { uploadHomeImage } from '../services/data';
import { Bilingual } from './ui';
import { emulated } from '../services/firebase';

export const MAX_SLIDES = 10;
const newSlide = () => ({ id: `s${Date.now().toString(36)}`, imageUrl: '', overline: { en: '', hi: '' }, title: { en: '', hi: '' }, cta: { label: { en: '', hi: '' } } });

// Uploads give https addresses; the local emulator's are http://127.0.0.1.
const pictureOk = url => /^https:\/\/\S+$/.test(url ?? '') || (emulated && /^http:\/\/127\.0\.0\.1:\d+\//.test(url ?? ''));

export function carouselProblems(carousel) {
  const problems = [];
  (carousel?.slides ?? []).forEach((s, i) => {
    if (!pictureOk(s.imageUrl)) problems.push(`Carousel slide ${i + 1} needs a picture.`);
    if (s.cta?.url !== undefined && !/^https:\/\/\S+$/.test(s.cta.url)) problems.push(`Carousel slide ${i + 1}: the link must start with https://`);
    if (s.from && s.until && s.until < s.from) problems.push(`Carousel slide ${i + 1}: "Show until" is before "Show from".`);
  });
  return problems;
}

function PictureField({ value, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const pick = async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await uploadHomeImage(file));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="field">
      <label>Picture (wide, about 16:9; shows edge to edge)</label>
      {value ? <img src={value} alt="" className="slide-preview" /> : null}
      <div className="row">
        <label className="btn small">
          {busy ? 'Uploading…' : value ? 'Change picture' : 'Upload picture'}
          <input type="file" accept="image/*" hidden disabled={busy} onChange={pick} />
        </label>
        <input value={value ?? ''} placeholder="…or paste an https:// image address" onChange={e => onChange(e.target.value.trim())} style={{ flex: 1 }} />
      </div>
      {error ? <span className="error small">{error}</span> : <span className="muted small">Use pictures you own or with a free licence. Big photos are shrunk before upload.</span>}
    </div>
  );
}

// LinkPicker and DateWindow come from the Home screen page so slides work like the banner and hero.
export default function CarouselEditor({ carousel, onChange, LinkPicker, DateWindow }) {
  const value = carousel ?? { keepDefault: true, slides: [] };
  const slides = value.slides ?? [];
  const setSlides = next => onChange({ ...value, slides: next });
  const setSlide = (i, slide) => setSlides(slides.map((s, j) => (j === i ? slide : s)));
  const move = (i, by) => {
    const next = [...slides];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    setSlides(next);
  };
  return (
    <>
      <p className="muted small">Slides show where the Home hero is and move every 5 seconds. Phones show changes when the app opens, on pull-to-refresh, or within 5 minutes.</p>
      <label className="switch">
        <input type="checkbox" checked={value.keepDefault !== false} onChange={e => onChange({ ...value, keepDefault: e.target.checked })} /> Keep the YaduSetu hero as the first slide
      </label>
      {slides.map((slide, i) => (
        <div key={slide.id} className="slide-card">
          <div className="row">
            <strong>Slide {i + 1}</strong>
            <span style={{ flex: 1 }} />
            <button className="btn small ghost" type="button" disabled={i === 0} onClick={() => move(i, -1)} title="Move up">↑</button>
            <button className="btn small ghost" type="button" disabled={i === slides.length - 1} onClick={() => move(i, 1)} title="Move down">↓</button>
            <button className="btn small ghost" type="button" onClick={() => setSlides(slides.filter((_, j) => j !== i))}>Remove</button>
          </div>
          <PictureField value={slide.imageUrl} onChange={imageUrl => setSlide(i, { ...slide, imageUrl })} />
          <Bilingual label="Small line above the title (optional)" value={slide.overline} onChange={v => setSlide(i, { ...slide, overline: v })} />
          <Bilingual label="Title (optional; leave empty for a picture only)" value={slide.title} onChange={v => setSlide(i, { ...slide, title: v })} />
          <LinkPicker label="Tap opens" value={slide.cta} onChange={link => setSlide(i, { ...slide, cta: { label: slide.cta?.label, ...link } })} />
          {slide.cta?.module || slide.cta?.url !== undefined ? <Bilingual label="Button text (optional)" value={slide.cta?.label} onChange={v => setSlide(i, { ...slide, cta: { ...slide.cta, label: v } })} /> : null}
          <DateWindow value={slide} onChange={v => setSlide(i, v)} />
        </div>
      ))}
      {slides.length < MAX_SLIDES ? (
        <button className="btn small" type="button" onClick={() => setSlides([...slides, newSlide()])}>
          + Add slide
        </button>
      ) : (
        <p className="muted small">Up to {MAX_SLIDES} slides.</p>
      )}
    </>
  );
}
