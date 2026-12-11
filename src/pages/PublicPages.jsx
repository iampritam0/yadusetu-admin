// Public pages, no admin sign-in (pre-launch audit C4 and C5, 11 Dec 2026). Google Play needs a public
// privacy policy address and a web page where people can delete their account without the app.
//   /privacy          privacy policy   (the panel's published text, or the app's own)
//   /terms            terms of use
//   /delete-account   delete a YaduSetu account: sign in with the mobile number and OTP, then the
//                     deleteMyAccount Cloud Function erases the data and the sign-in
// The build writes each of these as its own index.html (scripts/spa-fallback.mjs), so they answer
// 200 on GitHub Pages instead of the 404 fallback.
import { useEffect, useState } from 'react';
import { usePanelBrand } from '../services/brand';
import { callFn, logOut, sendOtp } from '../services/firebase';
import { getTextsDoc } from '../services/data';
import { LEGAL_UPDATED, PRIVACY, TERMS } from '../data/appLegal';

const base = import.meta.env.BASE_URL;

function Shell({ title, lang, setLang, children }) {
  const brand = usePanelBrand();
  useEffect(() => {
    document.title = `${title} · YaduSetu`;
  }, [title]);
  return (
    <div className="public">
      <header className="public-head">
        <img src={brand.logo} alt="" className="public-logo" />
        <div className="public-brand">
          <b>YaduSetu</b>
          <span>{title}</span>
        </div>
        {setLang ? (
          <div className="public-lang" role="group" aria-label="Language">
            <button type="button" className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>
              English
            </button>
            <button type="button" className={lang === 'hi' ? 'on' : ''} onClick={() => setLang('hi')}>
              हिंदी
            </button>
          </div>
        ) : null}
      </header>
      <main className="public-body">{children}</main>
      <footer className="public-foot">
        <a href={`${base}privacy`}>Privacy policy</a>
        <a href={`${base}terms`}>Terms of use</a>
        <a href={`${base}delete-account`}>Delete account</a>
      </footer>
    </div>
  );
}

const startLang = () => (navigator.language?.startsWith('hi') ? 'hi' : 'en');

export function LegalPublicPage({ kind }) {
  const [lang, setLang] = useState(startLang);
  const [legal, setLegal] = useState({ privacy: PRIVACY, terms: TERMS, updated: LEGAL_UPDATED, final: false, loading: true });

  useEffect(() => {
    getTextsDoc()
      .then(texts => {
        const p = texts?.legal;
        setLegal({ privacy: p?.privacy?.length ? p.privacy : PRIVACY, terms: p?.terms?.length ? p.terms : TERMS, updated: p?.updated ?? LEGAL_UPDATED, final: Boolean(p?.final), loading: false });
      })
      .catch(() => setLegal(l => ({ ...l, loading: false })));
  }, []);

  const parts = kind === 'terms' ? legal.terms : legal.privacy;
  const title = kind === 'terms' ? { en: 'Terms of use', hi: 'उपयोग की शर्तें' } : { en: 'Privacy policy', hi: 'गोपनीयता नीति' };
  const pick = v => (typeof v === 'string' ? v : v?.[lang] || v?.en || '');

  return (
    <Shell title={pick(title)} lang={lang} setLang={setLang}>
      <h1>{pick(title)}</h1>
      <p className="public-muted">
        {lang === 'hi' ? 'अंतिम अपडेट' : 'Last updated'}: {pick(legal.updated)}
      </p>
      {!legal.loading && !legal.final ? <p className="public-note">{lang === 'hi' ? 'यह मसौदा है, समीक्षा बाकी है।' : 'Draft, review pending.'}</p> : null}
      {parts.map((part, i) => (
        <section key={i} className="public-section">
          <h2>{pick(part.h)}</h2>
          {pick(part.p)
            .split('\n')
            .filter(Boolean)
            .map((para, j) => (
              <p key={j}>{para}</p>
            ))}
        </section>
      ))}
      {kind !== 'terms' ? (
        <section className="public-section">
          <h2>{lang === 'hi' ? 'खाता हटाना' : 'Deleting your account'}</h2>
          <p>
            {lang === 'hi' ? 'ऐप में: प्रोफ़ाइल → गोपनीयता और खाता → खाता हटाएँ। ऐप के बिना: ' : 'In the app: Profile → Privacy & account → Delete account. Without the app: '}
            <a href={`${base}delete-account`}>{lang === 'hi' ? 'खाता हटाने का पेज' : 'the account deletion page'}</a>.
          </p>
        </section>
      ) : null}
    </Shell>
  );
}

const WHAT = {
  en: [
    'Your profile: name, mobile number, photo, Instagram, district or state and consent record',
    'Your Vishwa Yadav Parishad membership, member card and the public QR card',
    'Your daily quiz results, streak and badges',
    'The notification token that lets us send you personal notifications',
    'Your sign-in itself, so the number can sign up again as a new account later',
  ],
  hi: [
    'आपकी प्रोफ़ाइल: नाम, मोबाइल नंबर, फ़ोटो, इंस्टाग्राम, ज़िला या राज्य और सहमति का रिकॉर्ड',
    'आपकी विश्व यादव परिषद सदस्यता, सदस्य कार्ड और सार्वजनिक QR कार्ड',
    'आपके दैनिक क्विज़ के नतीजे, स्ट्रीक और बैज',
    'वह नोटिफ़िकेशन टोकन जिससे हम आपको निजी सूचनाएँ भेजते हैं',
    'आपका साइन-इन, ताकि यह नंबर बाद में नए खाते की तरह फिर से जुड़ सके',
  ],
};

export function DeleteAccountPage() {
  const [lang, setLang] = useState(startLang);
  const [step, setStep] = useState('phone'); // phone | code | confirm | done
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [agree, setAgree] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const hi = lang === 'hi';

  const run = async work => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(e?.message?.replace(/^Firebase: /, '') || (hi ? 'कुछ गलत हुआ। फिर से कोशिश करें।' : 'Something went wrong. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const send = () =>
    run(async () => {
      const digits = phone.replace(/\D/g, '').slice(-10);
      if (!/^[6-9]\d{9}$/.test(digits)) throw new Error(hi ? 'सही 10 अंकों का मोबाइल नंबर डालें।' : 'Enter a valid 10-digit mobile number.');
      setConfirmation(await sendOtp(digits));
      setStep('code');
    });

  const verify = () =>
    run(async () => {
      await confirmation.confirm(code.trim());
      setStep('confirm');
    });

  const erase = () =>
    run(async () => {
      await callFn('deleteMyAccount', {});
      await logOut().catch(() => {});
      setStep('done');
    });

  const cancel = async () => {
    await logOut().catch(() => {});
    setStep('phone');
    setCode('');
    setAgree(false);
  };

  return (
    <Shell title={hi ? 'खाता हटाएँ' : 'Delete account'} lang={lang} setLang={setLang}>
      <h1>{hi ? 'यदुसेतु खाता हटाएँ' : 'Delete your YaduSetu account'}</h1>
      <p>
        {hi
          ? 'आप ऐप में भी खाता हटा सकते हैं: प्रोफ़ाइल → गोपनीयता और खाता → खाता हटाएँ। ऐप नहीं है तो यहाँ अपने मोबाइल नंबर से साइन इन करके हटाएँ।'
          : 'You can also do this in the app: Profile → Privacy & account → Delete account. If you no longer have the app, sign in here with your mobile number.'}
      </p>
      <section className="public-section">
        <h2>{hi ? 'क्या हटेगा' : 'What is deleted'}</h2>
        <ul>
          {WHAT[lang].map(line => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="public-muted">
          {hi
            ? 'यह तुरंत होता है और वापस नहीं लिया जा सकता। अगर आपको ब्लॉक किया गया था, तो उस नंबर का ब्लॉक रिकॉर्ड (नंबर नहीं, केवल उसका हैश) सुरक्षा के लिए रहता है। ऐप में बताए गए सार्वजनिक लेख और समाचार किसी उपयोगकर्ता से नहीं जुड़े हैं।'
            : 'This happens at once and cannot be undone. If the number was blocked, the block record (a hash of the number, never the number itself) is kept for safety. Articles and news in the app are not linked to any user.'}
        </p>
      </section>

      <section className="public-card">
        {step === 'phone' ? (
          <>
            <label htmlFor="del-phone">{hi ? 'मोबाइल नंबर' : 'Mobile number'}</label>
            <input id="del-phone" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" value={phone} onChange={e => setPhone(e.target.value)} />
            <button type="button" className="btn primary" onClick={send} disabled={busy}>
              {busy ? '…' : hi ? 'OTP भेजें' : 'Send OTP'}
            </button>
          </>
        ) : null}
        {step === 'code' ? (
          <>
            <label htmlFor="del-code">{hi ? `${phone} पर भेजा गया OTP` : `OTP sent to ${phone}`}</label>
            <input id="del-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e => setCode(e.target.value)} />
            <button type="button" className="btn primary" onClick={verify} disabled={busy || code.trim().length !== 6}>
              {busy ? '…' : hi ? 'आगे बढ़ें' : 'Continue'}
            </button>
            <button type="button" className="btn ghost" onClick={cancel} disabled={busy}>
              {hi ? 'नंबर बदलें' : 'Change number'}
            </button>
          </>
        ) : null}
        {step === 'confirm' ? (
          <>
            <label className="public-check">
              <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} />{' '}
              {hi ? 'मैं समझता/समझती हूँ कि मेरा खाता और ऊपर लिखा सारा डेटा हमेशा के लिए हट जाएगा।' : 'I understand that my account and all the data listed above will be deleted for good.'}
            </label>
            <button type="button" className="btn danger" onClick={erase} disabled={busy || !agree}>
              {busy ? '…' : hi ? 'मेरा खाता हटाएँ' : 'Delete my account'}
            </button>
            <button type="button" className="btn ghost" onClick={cancel} disabled={busy}>
              {hi ? 'रद्द करें' : 'Cancel'}
            </button>
          </>
        ) : null}
        {step === 'done' ? (
          <p className="public-ok">{hi ? '✓ आपका खाता और डेटा हटा दिया गया है।' : '✓ Your account and data have been deleted.'}</p>
        ) : null}
        {error ? <p className="error">{error}</p> : null}
      </section>
    </Shell>
  );
}
