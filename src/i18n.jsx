// Panel language (Phase 12: English by default, each admin can switch to Hindi in Settings).
// Keys are the English text, so anything not in the table simply stays in English.
// The choice is kept in this browser only.
import { createContext, useContext, useEffect, useState } from 'react';

const HI = {
  Overview: 'सारांश',
  Dashboard: 'डैशबोर्ड',
  Content: 'सामग्री',
  'All content': 'सारी सामग्री',
  'New item': 'नई प्रविष्टि',
  'Edit item': 'प्रविष्टि बदलें',
  'Population figures': 'जनसंख्या आँकड़े',
  'Gaushala verification': 'गौशाला सत्यापन',
  Workflow: 'कार्य',
  'Review queue': 'समीक्षा सूची',
  'Discovery queue': 'खोजी गई सूची',
  Reports: 'रिपोर्ट',
  Library: 'संग्रह',
  Media: 'मीडिया',
  'Media library': 'मीडिया संग्रह',
  App: 'ऐप',
  'Home screen': 'होम स्क्रीन',
  'Push notifications': 'पुश सूचनाएँ',
  'App users': 'ऐप उपयोगकर्ता',
  'App config': 'ऐप सेटिंग',
  Admin: 'एडमिन',
  Roles: 'भूमिकाएँ',
  'Audit log': 'ऑडिट लॉग',
  Settings: 'सेटिंग',
  'Sign out': 'साइन आउट',
  'Work waiting for the team.': 'टीम के लिए बाकी काम।',
  'Items in review': 'समीक्षा में प्रविष्टियाँ',
  'Open reports': 'खुली रिपोर्ट',
  'Discovered, not yet handled': 'खोजी गईं, अभी देखी नहीं',
  'Gaushalas due for re-verification': 'दोबारा सत्यापन बाकी गौशालाएँ',
  'Broadcast left today': 'आज बाकी ब्रॉडकास्ट',
  'Panel language': 'पैनल की भाषा',
  'Local emulator · test data': 'लोकल एमुलेटर · परीक्षण डेटा',
  'Save draft': 'मसौदा सहेजें',
  'Send to review': 'समीक्षा के लिए भेजें',
  Approve: 'स्वीकृत करें',
  'Approve & publish': 'स्वीकृत करें और प्रकाशित करें',
  'Return with note': 'टिप्पणी के साथ लौटाएँ',
  'Save to app': 'ऐप में सहेजें',
  'Send broadcast': 'ब्रॉडकास्ट भेजें',
  Save: 'सहेजें',
};

const KEY = 'yadusetu-admin.lang';
const LangContext = createContext({ lang: 'en', setLang: () => {}, t: s => s });

function stored() {
  try {
    return localStorage.getItem(KEY) === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(stored);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = next => {
    setLangState(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // the choice lasts for this visit only
    }
  };
  const t = text => (lang === 'hi' ? HI[text] ?? text : text);
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

// <Tr>Dashboard</Tr> renders the Hindi text when the panel is in Hindi.
export function Tr({ children }) {
  return useLang().t(children);
}
