// A small phone mock-up in the app's colours, so editors see roughly what a phone will show
// before saving. It mirrors the app's Home pieces (banner, hero, thought) and generic cards.
import { useState } from 'react';
import logo from '../assets/logo.png';

const pick = (text, lang) => (text ? text[lang] || text.en || text.hi || '' : '');
const TONES = { info: 'tone-info', festival: 'tone-festival', alert: 'tone-alert' };

export function LangSwitch({ lang, setLang }) {
  return (
    <div className="lang-switch">
      {['en', 'hi'].map(l => (
        <button key={l} type="button" className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>
          {l === 'en' ? 'English' : 'हिन्दी'}
        </button>
      ))}
    </div>
  );
}

export default function PhonePreview({ home, children, title = 'Phone preview' }) {
  const [lang, setLang] = useState('en');
  return (
    <div className="phone-wrap">
      <div className="row between">
        <span className="muted small">{title}</span>
        <LangSwitch lang={lang} setLang={setLang} />
      </div>
      <div className={`phone ${lang === 'hi' ? 'hi' : ''}`}>
        <div className="phone-bar">
          <img src={logo} alt="" />
          <b>
            Yadu<span>Setu</span>
          </b>
        </div>
        <div className="phone-body">
          {typeof children === 'function' ? children(lang) : children}
          {home ? <HomePreview home={home} lang={lang} /> : null}
        </div>
      </div>
    </div>
  );
}

function HomePreview({ home, lang }) {
  const bannerText = pick(home.banner?.text, lang);
  return (
    <>
      {home.banner && bannerText ? (
        <div className={`p-banner ${TONES[home.banner.tone] ?? TONES.info}`}>
          <span>{bannerText}</span>
          <span className="p-x">×</span>
        </div>
      ) : null}
      <div className="p-hero" style={home.hero?.imageUrl ? { backgroundImage: `linear-gradient(90deg, #102a4c 40%, rgba(16,42,76,0.2)), url("${home.hero.imageUrl}")` } : undefined}>
        <small>{pick(home.hero?.overline, lang) || (lang === 'hi' ? 'यदुवंश की विरासत' : 'THE YADUVANSH HERITAGE')}</small>
        <strong>{pick(home.hero?.title, lang) || (lang === 'hi' ? 'इतिहास से जुड़ें' : 'Connect with your history')}</strong>
        <span className="p-btn">{pick(home.hero?.cta?.label, lang) || (lang === 'hi' ? 'विरासत देखें' : 'Explore heritage')}</span>
      </div>
      {home.carousel?.slides?.length ? (
        <div className="p-slides" title="Carousel slides, in order">
          {home.carousel.keepDefault !== false ? <i className="p-slide-default" /> : null}
          {home.carousel.slides.map(slide => (
            <i key={slide.id} style={slide.imageUrl ? { backgroundImage: `url("${slide.imageUrl}")` } : undefined} />
          ))}
        </div>
      ) : null}
      <div className="p-tiles">
        {Array.from({ length: 5 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div className="p-card">
        <small>{lang === 'hi' ? 'आज की विशेष' : "Today's feature"}</small>
        <b>{home.featured?.itemId || (lang === 'hi' ? '(डिफ़ॉल्ट लेख)' : '(default article)')}</b>
      </div>
      {home.poll && pick(home.poll.question, lang) ? (
        <div className="p-card">
          <small>{home.poll.answer != null ? (lang === 'hi' ? 'प्रश्नोत्तरी' : 'Quiz') : lang === 'hi' ? 'आपकी राय' : 'Poll'}</small>
          <b>{pick(home.poll.question, lang)}</b>
          {home.poll.options.map((o, i) => (
            <span key={i} className="p-option">
              {pick(o, lang) || '…'}
            </span>
          ))}
        </div>
      ) : null}
      {pick(home.thought?.text, lang) ? (
        <div className="p-thought">
          <small>{lang === 'hi' ? 'आज का विचार' : 'THOUGHT OF THE DAY'}</small>
          <p>{pick(home.thought.text, lang)}</p>
          {pick(home.thought.by, lang) ? <em>— {pick(home.thought.by, lang)}</em> : null}
        </div>
      ) : null}
    </>
  );
}
