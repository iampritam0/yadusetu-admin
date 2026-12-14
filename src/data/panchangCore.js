// ESM copy of the app's panchang engine (yadusetu app/src/utils/panchangCore.js): the same file
// with `import`/`export default` in place of require/module.exports, for Vite. Copy again when
// the app's file changes.
// Aaj ka panchang and rashifal (owner's request, 14 Dec 2026), worked out on the phone with no
// paid service: the Sun and Moon positions come from astronomy-engine (MIT), and everything else is
// the classical arithmetic on top of them.
//
// This one file is used by the app (app/src/utils/panchangCore.js) and by the server's 8 am push
// (functions/panchangCore.js). The two copies must stay the same; a test in the app checks that.
//
// Conventions, chosen for the app's North Indian users:
//   - sidereal positions with the Lahiri (Chitrapaksha) ayanamsa, as in Indian government almanacs;
//   - the day's tithi, nakshatra, yoga and karana are the ones running at local sunrise, each with
//     the time it ends;
//   - months are purnimanta (a month ends on the full moon), as in UP, Haryana and Rajasthan;
//   - all clock times are India time (IST), whatever the phone's own time zone.
import * as Astronomy from 'astronomy-engine';

const IST_MS = 330 * 60 * 1000;
const HOUR_MS = 3600 * 1000;
const DAY_MS = 24 * HOUR_MS;
const NAK = 360 / 27;

// Default place when the user has not shared a location: New Delhi.
const DEFAULT_PLACE = { lat: 28.6139, lng: 77.209, name: 'delhi' };

const TITHI = [
  { en: 'Pratipada', hi: 'प्रतिपदा' },
  { en: 'Dwitiya', hi: 'द्वितीया' },
  { en: 'Tritiya', hi: 'तृतीया' },
  { en: 'Chaturthi', hi: 'चतुर्थी' },
  { en: 'Panchami', hi: 'पंचमी' },
  { en: 'Shashthi', hi: 'षष्ठी' },
  { en: 'Saptami', hi: 'सप्तमी' },
  { en: 'Ashtami', hi: 'अष्टमी' },
  { en: 'Navami', hi: 'नवमी' },
  { en: 'Dashami', hi: 'दशमी' },
  { en: 'Ekadashi', hi: 'एकादशी' },
  { en: 'Dwadashi', hi: 'द्वादशी' },
  { en: 'Trayodashi', hi: 'त्रयोदशी' },
  { en: 'Chaturdashi', hi: 'चतुर्दशी' },
];
const PURNIMA = { en: 'Purnima', hi: 'पूर्णिमा' };
const AMAVASYA = { en: 'Amavasya', hi: 'अमावस्या' };

const PAKSHA = [
  { en: 'Shukla Paksha', hi: 'शुक्ल पक्ष' },
  { en: 'Krishna Paksha', hi: 'कृष्ण पक्ष' },
];

const NAKSHATRA = [
  { en: 'Ashwini', hi: 'अश्विनी' },
  { en: 'Bharani', hi: 'भरणी' },
  { en: 'Krittika', hi: 'कृत्तिका' },
  { en: 'Rohini', hi: 'रोहिणी' },
  { en: 'Mrigashira', hi: 'मृगशिरा' },
  { en: 'Ardra', hi: 'आर्द्रा' },
  { en: 'Punarvasu', hi: 'पुनर्वसु' },
  { en: 'Pushya', hi: 'पुष्य' },
  { en: 'Ashlesha', hi: 'आश्लेषा' },
  { en: 'Magha', hi: 'मघा' },
  { en: 'Purva Phalguni', hi: 'पूर्वाफाल्गुनी' },
  { en: 'Uttara Phalguni', hi: 'उत्तराफाल्गुनी' },
  { en: 'Hasta', hi: 'हस्त' },
  { en: 'Chitra', hi: 'चित्रा' },
  { en: 'Swati', hi: 'स्वाती' },
  { en: 'Vishakha', hi: 'विशाखा' },
  { en: 'Anuradha', hi: 'अनुराधा' },
  { en: 'Jyeshtha', hi: 'ज्येष्ठा' },
  { en: 'Mula', hi: 'मूल' },
  { en: 'Purva Ashadha', hi: 'पूर्वाषाढ़ा' },
  { en: 'Uttara Ashadha', hi: 'उत्तराषाढ़ा' },
  { en: 'Shravana', hi: 'श्रवण' },
  { en: 'Dhanishta', hi: 'धनिष्ठा' },
  { en: 'Shatabhisha', hi: 'शतभिषा' },
  { en: 'Purva Bhadrapada', hi: 'पूर्वाभाद्रपद' },
  { en: 'Uttara Bhadrapada', hi: 'उत्तराभाद्रपद' },
  { en: 'Revati', hi: 'रेवती' },
];

const YOGA = [
  { en: 'Vishkambha', hi: 'विष्कुम्भ' },
  { en: 'Priti', hi: 'प्रीति' },
  { en: 'Ayushman', hi: 'आयुष्मान' },
  { en: 'Saubhagya', hi: 'सौभाग्य' },
  { en: 'Shobhana', hi: 'शोभन' },
  { en: 'Atiganda', hi: 'अतिगण्ड' },
  { en: 'Sukarma', hi: 'सुकर्मा' },
  { en: 'Dhriti', hi: 'धृति' },
  { en: 'Shula', hi: 'शूल' },
  { en: 'Ganda', hi: 'गण्ड' },
  { en: 'Vriddhi', hi: 'वृद्धि' },
  { en: 'Dhruva', hi: 'ध्रुव' },
  { en: 'Vyaghata', hi: 'व्याघात' },
  { en: 'Harshana', hi: 'हर्षण' },
  { en: 'Vajra', hi: 'वज्र' },
  { en: 'Siddhi', hi: 'सिद्धि' },
  { en: 'Vyatipata', hi: 'व्यतीपात' },
  { en: 'Variyana', hi: 'वरीयान' },
  { en: 'Parigha', hi: 'परिघ' },
  { en: 'Shiva', hi: 'शिव' },
  { en: 'Siddha', hi: 'सिद्ध' },
  { en: 'Sadhya', hi: 'साध्य' },
  { en: 'Shubha', hi: 'शुभ' },
  { en: 'Shukla', hi: 'शुक्ल' },
  { en: 'Brahma', hi: 'ब्रह्म' },
  { en: 'Indra', hi: 'इन्द्र' },
  { en: 'Vaidhriti', hi: 'वैधृति' },
];

const KARANA_MOVING = [
  { en: 'Bava', hi: 'बव' },
  { en: 'Balava', hi: 'बालव' },
  { en: 'Kaulava', hi: 'कौलव' },
  { en: 'Taitila', hi: 'तैतिल' },
  { en: 'Garaja', hi: 'गर' },
  { en: 'Vanija', hi: 'वणिज' },
  { en: 'Vishti (Bhadra)', hi: 'विष्टि (भद्रा)' },
];
const KARANA_FIXED = {
  0: { en: 'Kimstughna', hi: 'किंस्तुघ्न' },
  57: { en: 'Shakuni', hi: 'शकुनि' },
  58: { en: 'Chatushpada', hi: 'चतुष्पद' },
  59: { en: 'Naga', hi: 'नाग' },
};

const RASHI = [
  { key: 'mesha', en: 'Aries (Mesha)', hi: 'मेष', symbol: '♈' },
  { key: 'vrishabha', en: 'Taurus (Vrishabha)', hi: 'वृषभ', symbol: '♉' },
  { key: 'mithuna', en: 'Gemini (Mithuna)', hi: 'मिथुन', symbol: '♊' },
  { key: 'karka', en: 'Cancer (Karka)', hi: 'कर्क', symbol: '♋' },
  { key: 'simha', en: 'Leo (Simha)', hi: 'सिंह', symbol: '♌' },
  { key: 'kanya', en: 'Virgo (Kanya)', hi: 'कन्या', symbol: '♍' },
  { key: 'tula', en: 'Libra (Tula)', hi: 'तुला', symbol: '♎' },
  { key: 'vrishchika', en: 'Scorpio (Vrishchika)', hi: 'वृश्चिक', symbol: '♏' },
  { key: 'dhanu', en: 'Sagittarius (Dhanu)', hi: 'धनु', symbol: '♐' },
  { key: 'makara', en: 'Capricorn (Makara)', hi: 'मकर', symbol: '♑' },
  { key: 'kumbha', en: 'Aquarius (Kumbha)', hi: 'कुंभ', symbol: '♒' },
  { key: 'meena', en: 'Pisces (Meena)', hi: 'मीन', symbol: '♓' },
];

// The traditional first syllables of a name for each moon sign (naam rashi), for people who
// do not know their own.
const NAME_LETTERS = [
  'चू चे चो ला ली लू ले लो अ',
  'इ उ ए ओ वा वी वू वे वो',
  'का की कू घ ङ छ के को हा',
  'ही हू हे हो डा डी डू डे डो',
  'मा मी मू मे मो टा टी टू टे',
  'टो पा पी पू ष ण ठ पे पो',
  'रा री रू रे रो ता ती तू ते',
  'तो ना नी नू ने नो या यी यू',
  'ये यो भा भी भू धा फा ढा भे',
  'भो जा जी खी खू खे खो गा गी',
  'गू गे गो सा सी सू से सो दा',
  'दी दू थ झ ञ दे दो चा ची',
];

// Lunar months from Chaitra.
const MONTH = [
  { en: 'Chaitra', hi: 'चैत्र' },
  { en: 'Vaishakha', hi: 'वैशाख' },
  { en: 'Jyeshtha', hi: 'ज्येष्ठ' },
  { en: 'Ashadha', hi: 'आषाढ़' },
  { en: 'Shravana', hi: 'श्रावण' },
  { en: 'Bhadrapada', hi: 'भाद्रपद' },
  { en: 'Ashwin', hi: 'आश्विन' },
  { en: 'Kartik', hi: 'कार्तिक' },
  { en: 'Margashirsha', hi: 'मार्गशीर्ष' },
  { en: 'Pausha', hi: 'पौष' },
  { en: 'Magha', hi: 'माघ' },
  { en: 'Phalguna', hi: 'फाल्गुन' },
];
const ADHIK = { en: 'Adhik', hi: 'अधिक' };

const VAAR = [
  { en: 'Sunday (Ravivar)', hi: 'रविवार' },
  { en: 'Monday (Somvar)', hi: 'सोमवार' },
  { en: 'Tuesday (Mangalvar)', hi: 'मंगलवार' },
  { en: 'Wednesday (Budhvar)', hi: 'बुधवार' },
  { en: 'Thursday (Guruvar)', hi: 'गुरुवार' },
  { en: 'Friday (Shukravar)', hi: 'शुक्रवार' },
  { en: 'Saturday (Shanivar)', hi: 'शनिवार' },
];

// Which eighth of the daytime each period takes, Sunday first.
const RAHU_PART = [8, 2, 7, 5, 6, 4, 3];
const YAMA_PART = [5, 4, 3, 2, 1, 7, 6];
const GULIKA_PART = [7, 6, 5, 4, 3, 2, 1];

// ---------- positions ----------

const mod = (x, m) => ((x % m) + m) % m;

// Lahiri ayanamsa in degrees: 23°51'25.5" at J2000 (1 Jan 2000, 12:00 UT) plus the general
// precession since. Checked against Drik Panchang (New Delhi) for 14 and 20 Dec 2026.
function ayanamsa(date) {
  const years = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / (365.25 * DAY_MS);
  return 23.85708 + (50.2788 * years) / 3600;
}

const sunTropical = date => Astronomy.SunPosition(date).elon;
const moonTropical = date => Astronomy.EclipticGeoMoon(date).lon;
const sunSidereal = date => mod(sunTropical(date) - ayanamsa(date), 360);
const moonSidereal = date => mod(moonTropical(date) - ayanamsa(date), 360);
const elongation = date => mod(moonTropical(date) - sunTropical(date), 360);

// Each limb: the angle it runs on and how wide one step is.
const LIMBS = {
  tithi: { angle: elongation, width: 12, steps: 30 },
  karana: { angle: elongation, width: 6, steps: 60 },
  nakshatra: { angle: moonSidereal, width: NAK, steps: 27 },
  yoga: { angle: date => mod(sunSidereal(date) + moonSidereal(date), 360), width: NAK, steps: 27 },
  moonRashi: { angle: moonSidereal, width: 30, steps: 12 },
  sunRashi: { angle: sunSidereal, width: 30, steps: 12 },
};

// The step a limb is on at `date`, and when that step ends (to the minute).
function stepAt(name, date) {
  const limb = LIMBS[name];
  const index = Math.floor(limb.angle(date) / limb.width) % limb.steps;
  const ends = endOfStep(limb, index, date);
  return { index, ends };
}

function endOfStep(limb, index, from) {
  const inStep = t => Math.floor(limb.angle(t) / limb.width) % limb.steps === index;
  // Walk forward in 2-hour hops (no step is shorter than that), then halve down to a minute.
  // The Sun's rashi lasts a month, so its hop is a day.
  const hop = limb === LIMBS.sunRashi ? DAY_MS : 2 * HOUR_MS;
  let lo = from.getTime();
  let hi = lo + hop;
  for (let i = 0; i < 40 && inStep(new Date(hi)); i += 1) {
    lo = hi;
    hi += hop;
  }
  while (hi - lo > 30 * 1000) {
    const mid = (lo + hi) / 2;
    if (inStep(new Date(mid))) lo = mid;
    else hi = mid;
  }
  return new Date(hi);
}

// ---------- the day ----------

// 'YYYY-MM-DD' of the India date at `now`.
function istDate(now = new Date()) {
  return new Date(now.getTime() + IST_MS).toISOString().slice(0, 10);
}

// Midnight IST of an India date, as a Date.
const istMidnight = iso => new Date(Date.parse(`${iso}T00:00:00Z`) - IST_MS);

function riseSet(body, place, iso) {
  const observer = new Astronomy.Observer(place.lat, place.lng, 0);
  const start = Astronomy.MakeTime(istMidnight(iso));
  const rise = Astronomy.SearchRiseSet(body, observer, +1, start, 1);
  const set = Astronomy.SearchRiseSet(body, observer, -1, start, 1);
  return { rise: rise ? rise.date : null, set: set ? set.date : null };
}

const tithiName = index => (index === 14 ? PURNIMA : index === 29 ? AMAVASYA : TITHI[index % 15]);
const karanaName = index => KARANA_FIXED[index] ?? KARANA_MOVING[(index - 1) % 7];

// The lunar month at `date`: the new moon before it fixes the amanta month (the month that begins
// while the Sun is in Meena is Chaitra); with no sankranti before the next new moon it is adhik.
// In the dark half the purnimanta month is already the next one.
function lunarMonth(date, krishna) {
  const back = Astronomy.SearchMoonPhase(0, Astronomy.MakeTime(new Date(date.getTime() - 32 * DAY_MS)), 40);
  let newMoon = back.date;
  for (;;) {
    const next = Astronomy.SearchMoonPhase(0, Astronomy.MakeTime(new Date(newMoon.getTime() + DAY_MS)), 40).date;
    if (next > date) {
      const startRashi = Math.floor(sunSidereal(newMoon) / 30);
      const endRashi = Math.floor(sunSidereal(next) / 30);
      const amanta = (startRashi + 1) % 12;
      return { amanta, adhik: startRashi === endRashi, index: krishna ? (amanta + 1) % 12 : amanta };
    }
    newMoon = next;
  }
}

// One of the eight parts of the daytime, numbered from 1.
function part(sunrise, sunset, n) {
  const eighth = (sunset - sunrise) / 8;
  return { start: new Date(sunrise.getTime() + (n - 1) * eighth), end: new Date(sunrise.getTime() + n * eighth) };
}

// Fasts and days that follow from the tithi at sunrise alone (festivals with their own rules come
// from the admin panel's special days).
function vratOf(tithiIndex, sankranti) {
  const tags = [];
  if (tithiIndex === 10 || tithiIndex === 25) tags.push({ key: 'ekadashi', en: 'Ekadashi fast', hi: 'एकादशी व्रत' });
  if (tithiIndex === 14) tags.push({ key: 'purnima', en: 'Purnima', hi: 'पूर्णिमा' });
  if (tithiIndex === 29) tags.push({ key: 'amavasya', en: 'Amavasya', hi: 'अमावस्या' });
  if (tithiIndex === 18) tags.push({ key: 'sankashti', en: 'Sankashti Chaturthi', hi: 'संकष्टी चतुर्थी' });
  if (tithiIndex === 3) tags.push({ key: 'vinayaka', en: 'Vinayaka Chaturthi', hi: 'विनायक चतुर्थी' });
  if (tithiIndex === 12 || tithiIndex === 27) tags.push({ key: 'pradosh', en: 'Pradosh fast', hi: 'प्रदोष व्रत' });
  if (tithiIndex === 22) tags.push({ key: 'krishnaAshtami', en: 'Krishna Ashtami', hi: 'कृष्ण अष्टमी' });
  if (sankranti) tags.push({ key: 'sankranti', en: `${RASHI[sankranti.rashi].key[0].toUpperCase()}${RASHI[sankranti.rashi].key.slice(1)} Sankranti`, hi: `${RASHI[sankranti.rashi].hi} संक्रांति` });
  return tags;
}

// The whole panchang of the India date `iso` ('YYYY-MM-DD') at `place` ({ lat, lng }).
function panchangFor(iso, place = DEFAULT_PLACE) {
  const sun = riseSet(Astronomy.Body.Sun, place, iso);
  const moon = riseSet(Astronomy.Body.Moon, place, iso);
  // Near the poles there may be no sunrise; India always has one, but stay safe.
  const sunrise = sun.rise ?? new Date(istMidnight(iso).getTime() + 6 * HOUR_MS);
  const sunset = sun.set && sun.set > sunrise ? sun.set : new Date(sunrise.getTime() + 11 * HOUR_MS);
  const weekday = new Date(`${iso}T00:00:00Z`).getUTCDay();

  const tithi = stepAt('tithi', sunrise);
  const nextTithi = (tithi.index + 1) % 30;
  const nakshatra = stepAt('nakshatra', sunrise);
  const yoga = stepAt('yoga', sunrise);
  const karana = stepAt('karana', sunrise);
  const moonRashi = stepAt('moonRashi', sunrise);
  const sunRashi = stepAt('sunRashi', sunrise);
  const krishna = tithi.index >= 15;
  const month = lunarMonth(sunrise, krishna);

  // A sankranti is kept on the day when the Sun changes sign before sunset; one after sunset
  // belongs to the next day (so Makar Sankranti 2027 is 15 January, as in the almanacs).
  const sinceLastSunset = stepAt('sunRashi', new Date(sunset.getTime() - DAY_MS));
  const sankranti = sinceLastSunset.ends <= sunset ? { rashi: (sinceLastSunset.index + 1) % 12, at: sinceLastSunset.ends } : null;

  const gYear = Number(iso.slice(0, 4));
  const gMonth = Number(iso.slice(5, 7));
  // Vikram Samvat turns on Chaitra Shukla Pratipada; before it, in Jan to Apr, it is one less.
  const vikram = gYear + (gMonth <= 4 && month.amanta >= 9 ? 56 : 57);

  const dayLength = sunset - sunrise;
  const noon = new Date(sunrise.getTime() + dayLength / 2);
  const muhurta = dayLength / 15;

  return {
    date: iso,
    place,
    weekday,
    vaar: VAAR[weekday],
    sunrise,
    sunset,
    moonrise: moon.rise,
    moonset: moon.set,
    paksha: PAKSHA[krishna ? 1 : 0],
    tithi: { index: tithi.index, number: (tithi.index % 15) + 1, name: tithiName(tithi.index), ends: tithi.ends, next: tithiName(nextTithi) },
    nakshatra: { index: nakshatra.index, name: NAKSHATRA[nakshatra.index], ends: nakshatra.ends, next: NAKSHATRA[(nakshatra.index + 1) % 27] },
    yoga: { index: yoga.index, name: YOGA[yoga.index], ends: yoga.ends, next: YOGA[(yoga.index + 1) % 27] },
    karana: { index: karana.index, name: karanaName(karana.index), ends: karana.ends, next: karanaName((karana.index + 1) % 60) },
    moonRashi: { index: moonRashi.index, rashi: RASHI[moonRashi.index], ends: moonRashi.ends, next: RASHI[(moonRashi.index + 1) % 12] },
    sunRashi: { index: sunRashi.index, rashi: RASHI[sunRashi.index] },
    month: { name: MONTH[month.index], adhik: month.adhik ? ADHIK : null, amanta: MONTH[month.amanta] },
    samvat: { vikram, shaka: vikram - 135 },
    rahuKaal: part(sunrise, sunset, RAHU_PART[weekday]),
    yamaganda: part(sunrise, sunset, YAMA_PART[weekday]),
    gulika: part(sunrise, sunset, GULIKA_PART[weekday]),
    // The eighth of the day's fifteen muhurtas; traditionally not taken on Wednesdays.
    abhijit: weekday === 3 ? null : { start: new Date(noon.getTime() - muhurta / 2), end: new Date(noon.getTime() + muhurta / 2) },
    vrat: vratOf(tithi.index, sankranti),
  };
}

// ---------- rashifal (Chandra gochar) ----------

// Where today's Moon stands counted from one's own moon sign (1 = in the same sign) decides the
// day, in the classical Chandra gochar reading: 1, 3, 6, 7, 10 and 11 are good, 4, 8 and 12 call
// for care, 2, 5 and 9 are mixed. Stars are out of 5. Three wordings per house, turned by date,
// so the text does not read the same each time the Moon comes back.
const HOUSE = {
  1: { stars: 4, areas: ['mind', 'health'], text: [
    { en: 'The Moon is in your own sign: the mind is clear and spirits are high. A good day to start something you have been putting off.', hi: 'चंद्रमा आपकी अपनी राशि में है: मन साफ़ और उत्साह ऊँचा रहेगा। जो काम टाल रहे थे, उसे शुरू करने का अच्छा दिन है।' },
    { en: 'You will feel confident and people will listen to you. Good food and good company are likely today.', hi: 'आत्मविश्वास बढ़ा रहेगा और लोग आपकी बात सुनेंगे। आज अच्छा भोजन और अच्छी संगत मिलने के योग हैं।' },
    { en: 'A fresh and steady day. Keep your routine and give time to your own health and family.', hi: 'ताज़गी भरा और स्थिर दिन। दिनचर्या बनाए रखें, अपनी सेहत और परिवार को समय दें।' },
  ] },
  2: { stars: 3, areas: ['money', 'family'], text: [
    { en: 'Watch your spending and your words today; a sharp remark can upset someone close. Money matters move slowly.', hi: 'आज खर्च और वाणी दोनों पर ध्यान रखें; तीखी बात किसी अपने को दुखी कर सकती है। धन के काम धीरे चलेंगे।' },
    { en: 'Family needs will take your time. Avoid lending money today and keep accounts clear.', hi: 'परिवार की ज़रूरतों में समय जाएगा। आज उधार देने से बचें और हिसाब साफ़ रखें।' },
    { en: 'A mixed day for money. Small expenses add up, so plan purchases before you go out.', hi: 'धन के मामले में मिला-जुला दिन। छोटे खर्च जुड़ते जाएँगे, इसलिए खरीदारी पहले से तय करें।' },
  ] },
  3: { stars: 5, areas: ['work', 'courage'], text: [
    { en: 'Courage and energy are high. Efforts made today bring results, and help from brothers and friends is likely.', hi: 'साहस और ऊर्जा भरपूर रहेगी। आज की मेहनत फल देगी, भाइयों और मित्रों से मदद मिल सकती है।' },
    { en: 'A good day for short trips, calls and getting pending work done. Your initiative will be noticed.', hi: 'छोटी यात्रा, बातचीत और अटके काम पूरे करने के लिए अच्छा दिन। आपकी पहल पर लोगों का ध्यान जाएगा।' },
    { en: 'Success comes through your own effort today. Speak up in meetings; your ideas will be heard.', hi: 'आज सफलता अपनी मेहनत से मिलेगी। बैठक में अपनी बात रखें, आपके विचार सुने जाएँगे।' },
  ] },
  4: { stars: 2, areas: ['home', 'mind'], text: [
    { en: 'The mind may feel unsettled and small matters at home can irritate. Stay calm and avoid long drives if you can.', hi: 'मन कुछ बेचैन रह सकता है और घर की छोटी बातें खटक सकती हैं। शांत रहें, हो सके तो लंबी गाड़ी यात्रा टालें।' },
    { en: 'Give time to your mother and home today. Avoid big decisions about property or vehicles.', hi: 'आज माता और घर को समय दें। ज़मीन-जायदाद या वाहन से जुड़े बड़े फ़ैसले टालें।' },
    { en: 'A slow day for comfort. Rest well, keep expectations low and things will pass smoothly.', hi: 'सुख-सुविधा के लिए धीमा दिन। अच्छे से आराम करें, उम्मीदें कम रखें तो दिन आराम से निकलेगा।' },
  ] },
  5: { stars: 3, areas: ['children', 'study'], text: [
    { en: 'Ideas come easily but work may face small delays. Pay attention to children and their studies today.', hi: 'विचार अच्छे आएँगे पर काम में छोटी रुकावटें आ सकती हैं। आज बच्चों और उनकी पढ़ाई पर ध्यान दें।' },
    { en: 'Avoid risky money moves and bets today. Study, reading and planning go well.', hi: 'आज जोखिम वाले पैसे के काम और दाँव से बचें। पढ़ाई, पढ़ना और योजना बनाना अच्छा रहेगा।' },
    { en: 'A thoughtful day. Think before you act; a little patience saves a lot of effort.', hi: 'सोच-विचार का दिन। काम से पहले सोचें; थोड़ा धैर्य बहुत मेहनत बचाएगा।' },
  ] },
  6: { stars: 5, areas: ['health', 'work'], text: [
    { en: 'You will get the better of rivals and obstacles. Health improves and pending disputes can be settled.', hi: 'विरोधियों और रुकावटों पर आप भारी पड़ेंगे। सेहत सुधरेगी और अटके विवाद सुलझ सकते हैं।' },
    { en: 'A strong day for work and service. Debts and dues can be cleared; colleagues will support you.', hi: 'काम और सेवा के लिए मज़बूत दिन। कर्ज़ और बकाया निपट सकते हैं, साथी सहयोग करेंगे।' },
    { en: 'Hard work pays today. A good day to start exercise or a health routine.', hi: 'आज मेहनत का पूरा फल मिलेगा। व्यायाम या सेहत की नई दिनचर्या शुरू करने का अच्छा दिन।' },
  ] },
  7: { stars: 4, areas: ['partner', 'travel'], text: [
    { en: 'Support from your spouse or partner makes the day easy. Good for meetings, deals and travel.', hi: 'जीवनसाथी या साझेदार का साथ दिन आसान बनाएगा। मुलाक़ात, सौदे और यात्रा के लिए अच्छा।' },
    { en: 'Social life is lively today. An outing or a meal with family is likely to go well.', hi: 'आज मेल-जोल बढ़ेगा। परिवार के साथ घूमना या भोजन अच्छा रहेगा।' },
    { en: 'Partnerships bring gains. Listen to the other side and agreements will come easily.', hi: 'साझेदारी से लाभ होगा। दूसरे की बात सुनें तो समझौते आसानी से होंगे।' },
  ] },
  8: { stars: 2, areas: ['health', 'caution'], text: [
    { en: 'A day for care. Look after your health, drive carefully and keep secrets to yourself.', hi: 'सावधानी का दिन। सेहत का ध्यान रखें, गाड़ी सँभलकर चलाएँ और अपनी बातें अपने तक रखें।' },
    { en: 'Unexpected delays are possible. Avoid new ventures and arguments; prayer and rest help.', hi: 'अचानक देरी हो सकती है। नए काम और बहस से बचें; पूजा-पाठ और आराम से मन हल्का होगा।' },
    { en: 'Keep a low profile today. Check papers twice and do not sign in a hurry.', hi: 'आज ज़्यादा दिखावे से बचें। कागज़ दो बार जाँचें और जल्दबाज़ी में दस्तख़त न करें।' },
  ] },
  9: { stars: 3, areas: ['luck', 'faith'], text: [
    { en: 'Luck is mixed: some work goes smoothly, some needs a second try. Blessings of elders help.', hi: 'भाग्य मिला-जुला रहेगा: कुछ काम आसानी से होंगे, कुछ दोबारा कोशिश माँगेंगे। बड़ों का आशीर्वाद काम आएगा।' },
    { en: 'A good day for worship, a temple visit or helping someone. Long journeys need planning.', hi: 'पूजा, मंदिर दर्शन या किसी की मदद के लिए अच्छा दिन। लंबी यात्रा सोच-समझकर करें।' },
    { en: 'Guidance from a teacher or elder will be useful. Do not rely on luck alone today.', hi: 'गुरु या बड़ों की सलाह काम आएगी। आज केवल भाग्य के भरोसे न रहें।' },
  ] },
  10: { stars: 5, areas: ['work', 'respect'], text: [
    { en: 'Work goes well and seniors notice your effort. A good day for important tasks and interviews.', hi: 'काम अच्छा चलेगा और बड़े अधिकारी आपकी मेहनत देखेंगे। ज़रूरी काम और इंटरव्यू के लिए अच्छा दिन।' },
    { en: 'Respect and recognition come your way. Take the lead on what matters to you.', hi: 'मान-सम्मान मिलेगा। जो काम आपके लिए ज़रूरी है, उसमें आगे बढ़कर पहल करें।' },
    { en: 'Business and job matters move forward. Finish pending work before the evening.', hi: 'व्यापार और नौकरी के काम आगे बढ़ेंगे। अटके काम शाम से पहले पूरे करें।' },
  ] },
  11: { stars: 5, areas: ['gain', 'friends'], text: [
    { en: 'A day of gains. Money due may come in and friends bring good news.', hi: 'लाभ का दिन। रुका पैसा आ सकता है और मित्रों से अच्छी ख़बर मिलेगी।' },
    { en: 'Wishes are fulfilled more easily today. Good for networking and asking for help.', hi: 'आज इच्छाएँ आसानी से पूरी होंगी। लोगों से मिलने और मदद माँगने के लिए अच्छा दिन।' },
    { en: 'Income and social circle both grow. Share your plans with people you trust.', hi: 'आमदनी और जान-पहचान दोनों बढ़ेंगी। अपनी योजनाएँ भरोसेमंद लोगों से साझा करें।' },
  ] },
  12: { stars: 2, areas: ['money', 'rest'], text: [
    { en: 'Expenses may run high and you may feel tired. Sleep well and avoid needless purchases.', hi: 'खर्च बढ़ सकता है और थकान रह सकती है। अच्छी नींद लें और बेवजह की खरीदारी से बचें।' },
    { en: 'A quiet day suits you. Spend on good causes rather than show; charity brings peace.', hi: 'शांत दिन आपके लिए ठीक रहेगा। दिखावे के बजाय अच्छे काम पर खर्च करें; दान से मन को शांति मिलेगी।' },
    { en: 'Travel or hospital visits may come up. Keep some money aside and do not over-commit.', hi: 'यात्रा या अस्पताल जाना पड़ सकता है। कुछ पैसा बचाकर रखें और ज़्यादा वादे न करें।' },
  ] },
};

// Colours of the weekday's planet, Sunday first.
const DAY_COLOUR = [
  { en: 'Orange', hi: 'नारंगी' },
  { en: 'White', hi: 'सफ़ेद' },
  { en: 'Red', hi: 'लाल' },
  { en: 'Green', hi: 'हरा' },
  { en: 'Yellow', hi: 'पीला' },
  { en: 'Pink', hi: 'गुलाबी' },
  { en: 'Blue', hi: 'नीला' },
];
// The number of each sign's ruling planet, Mesha first.
const RASHI_NUMBER = [9, 6, 5, 2, 1, 5, 6, 9, 3, 8, 8, 3];

const dayNumber = iso => Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY_MS);

// The rashifal of one sign (0 = Mesha) for a panchang day. The Moon's sign at sunrise is used.
function rashifalOf(day, rashiIndex) {
  const house = mod(day.moonRashi.index - rashiIndex, 12) + 1;
  const entry = HOUSE[house];
  const text = entry.text[mod(dayNumber(day.date) + rashiIndex, entry.text.length)];
  return {
    rashi: RASHI[rashiIndex],
    rashiIndex,
    house,
    stars: entry.stars,
    areas: entry.areas,
    text,
    colour: DAY_COLOUR[day.weekday],
    number: RASHI_NUMBER[rashiIndex],
  };
}

const rashifalAll = day => RASHI.map((_, i) => rashifalOf(day, i));

// ---------- display ----------

// 'h:mm AM' in India time.
function istTime(date, language = 'en') {
  if (!date) return '—';
  const d = new Date(Math.round((date.getTime() + IST_MS) / 60000) * 60000); // to the nearest minute
  const h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, '0');
  const h12 = h % 12 || 12;
  // Hindi says the part of the day first, as people speak: सुबह 8:23, शाम 5:26.
  if (language === 'hi') return `${h < 4 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात'} ${h12}:${m}`;
  return `${h12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
}

// The India date a time falls on, so an end time after midnight can say "tomorrow".
const dayOffset = (date, iso) => Math.round((Date.parse(istDate(date)) - Date.parse(iso)) / DAY_MS);

// A one-line summary for pushes and cards: "Pausha Krishna Dashami · Ekadashi fast".
function summaryLine(day, language = 'en') {
  const pick = v => (v ? v[language] ?? v.en : '');
  const pakshaWord = day.tithi.index >= 15 ? (language === 'hi' ? 'कृष्ण' : 'Krishna') : language === 'hi' ? 'शुक्ल' : 'Shukla';
  const isFullOrNew = day.tithi.index === 14 || day.tithi.index === 29;
  const base = `${day.month.adhik ? `${pick(day.month.adhik)} ` : ''}${pick(day.month.name)} ${isFullOrNew ? '' : `${pakshaWord} `}${pick(day.tithi.name)}`;
  const vrat = day.vrat.map(pick).join(', ');
  return vrat && !isFullOrNew ? `${base} · ${vrat}` : base;
}

const panchang = {
  DEFAULT_PLACE,
  RASHI,
  NAME_LETTERS,
  istDate,
  istTime,
  dayOffset,
  panchangFor,
  rashifalOf,
  rashifalAll,
  summaryLine,
  // exposed for tests
  _internal: { ayanamsa, elongation, moonSidereal, sunSidereal, lunarMonth },
};

export default panchang;
