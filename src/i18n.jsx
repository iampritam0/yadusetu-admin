// Panel language (Phase 12: English by default, each admin can switch to Hindi in Settings).
// Keys are the English text, so anything not in the table simply stays in English.
// The choice is kept in this browser only.
import { createContext, useContext, useEffect, useState } from 'react';

const HI = {
  Overview: 'सारांश',
  Dashboard: 'डैशबोर्ड',
  Content: 'सामग्री',
  'All content': 'सारी सामग्री',
  "Find a page": "पेज खोजें",
  "No page matches": "कोई पेज नहीं मिला",
  "Good morning": "सुप्रभात",
  "Good afternoon": "नमस्कार",
  "Good evening": "शुभ संध्या",
  "Everything in the app is run from here: content, Home, notifications, users and branding.": "ऐप की हर चीज़ यहीं से चलती है: सामग्री, होम, सूचनाएँ, उपयोगकर्ता और ब्रांडिंग।",
  "Send notification": "सूचना भेजें",
  "Work waiting": "बाकी काम",
  "Quick actions": "झटपट काम",
  "App right now": "ऐप अभी",
  "Coming up": "आने वाले दिन",
  "Edit app items": "ऐप की प्रविष्टियाँ बदलें",
  "Send a notification": "सूचना भेजें",
  "Change Home": "होम बदलें",
  "Manage users": "उपयोगकर्ता सँभालें",
  "Change": "बदलें",
  "Today": "आज",
  "in": "",
  "days": "दिन में",
  "Add some": "जोड़ें",
  "No special days yet.": "अभी कोई विशेष दिन नहीं।",
  "Maintenance mode is ON": "मेंटेनेंस मोड चालू है",
  "App is open for everyone": "ऐप सबके लिए खुला है",
  "Ads are off": "विज्ञापन बंद हैं",
  "Ads are on": "विज्ञापन चालू हैं",
  "A Home banner is set": "होम बैनर लगा है",
  "No Home banner": "कोई होम बैनर नहीं",
  "Hidden sections": "छिपे सेक्शन",
  "All sections are shown": "सारे सेक्शन दिख रहे हैं",
  "Custom branding is in use": "नई ब्रांडिंग लगी है",
  "The app's own branding": "ऐप की अपनी ब्रांडिंग",
  'App items': 'ऐप की प्रविष्टियाँ',
  'Sections & categories': 'सेक्शन और श्रेणियाँ',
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
  'Special days': 'विशेष दिन',
  'Push notifications': 'पुश सूचनाएँ',
  'App users': 'ऐप उपयोगकर्ता',
  'App config': 'ऐप सेटिंग',
  Branding: 'ब्रांडिंग',
  Texts: 'ऐप के शब्द',
  'Privacy & terms': 'गोपनीयता और शर्तें',
  Ads: 'विज्ञापन',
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
