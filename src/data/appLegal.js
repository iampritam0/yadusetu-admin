// COPY of the app's own legal text (yadusetu repo: app/src/data/legal.js). The public /privacy and
// /terms pages show it until the panel publishes its own version (Privacy & terms page).
// Keep in step when the app's text changes: cp ../Test/yadusetu/app/src/data/legal.js here.

// Terms of use and privacy policy, written to match what the app does today (10 Dec 2026):
// phone sign-in on Firebase, profile photo on the server, the optional Vishwa Yadav Parishad
// membership with an Aadhaar check, the daily quiz, polls, reports, AdMob ads and Crashlytics crash reports. Written with the Digital Personal
// Data Protection Act, 2023 in mind. Someone qualified should still review it before release; the
// admin panel's "Privacy & terms" page can replace it and mark it final.
//
// CONSENT_VERSION: everyone ticks the box on the sign-in screen for this version. Raise it whenever
// the policy changes in a way people must agree to again: signed-in users are then asked once more.
const s = (h, p) => ({ h, p });
const b = (en, hi) => ({ en, hi });

export const CONSENT_VERSION = '2026-12-10';
export const LEGAL_UPDATED = b('10 December 2026', '10 दिसंबर 2026');

export const PRIVACY = [
  s(
    b('Who we are and what this covers', 'हम कौन हैं और यह नीति किस बारे में है'),
    b(
      'YaduSetu ("we") runs the YaduSetu app. This policy explains what personal data we collect, why, where it is kept, who can see it, how long we keep it and the rights you have under the Digital Personal Data Protection Act, 2023. By ticking the box on the sign-in screen you give your consent to this policy. You can withdraw it at any time (see "Your rights").',
      'यदुसेतु ("हम") यदुसेतु ऐप चलाता है। यह नीति बताती है कि हम कौन-सा निजी डेटा लेते हैं, क्यों लेते हैं, कहाँ रखते हैं, कौन देख सकता है, कितने समय तक रखते हैं, और डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 के अंतर्गत आपके क्या अधिकार हैं। साइन-इन स्क्रीन पर बॉक्स पर टिक करके आप इस नीति के लिए सहमति देते हैं। आप कभी भी सहमति वापस ले सकते हैं ("आपके अधिकार" देखें)।',
    ),
  ),
  s(
    b('Your account', 'आपका खाता'),
    b(
      'To sign in we need your mobile number. It is sent to our SMS partner (HanuOTP) only to deliver the one-time password, and is kept in our account system (Google Firebase) so you can sign in again. We also keep the name you give, when you joined, your consent record (which version of this policy you agreed to and when) and, only if you choose to share it, your district or state. Your number is never shown to other users.',
      'साइन इन के लिए हमें आपका मोबाइल नंबर चाहिए। यह केवल OTP भेजने के लिए हमारे SMS सहयोगी (HanuOTP) को भेजा जाता है, और हमारे खाता सिस्टम (Google Firebase) में रखा जाता है ताकि आप दोबारा साइन इन कर सकें। हम आपका दिया नाम, जुड़ने की तिथि, आपकी सहमति का रिकॉर्ड (इस नीति के किस संस्करण पर कब सहमति दी) और, केवल अगर आप चुनें तो, आपका ज़िला या राज्य भी रखते हैं। आपका नंबर दूसरे उपयोगकर्ताओं को कभी नहीं दिखाया जाता।',
    ),
  ),
  s(
    b('Profile photo', 'प्रोफ़ाइल फ़ोटो'),
    b(
      'If you add a profile photo, a small compressed copy is kept on your phone and on our server (Firebase Storage). A new photo replaces the old one, which is deleted.',
      'अगर आप प्रोफ़ाइल फ़ोटो लगाते हैं, तो उसकी छोटी, संकुचित प्रति आपके फ़ोन पर और हमारे सर्वर (Firebase Storage) पर रखी जाती है। नई फ़ोटो लगाने पर पुरानी हट जाती है।',
    ),
  ),
  s(
    b('Vishwa Yadav Parishad membership (optional)', 'विश्व यादव परिषद सदस्यता (वैकल्पिक)'),
    b(
      'Joining the Parishad is your choice; the rest of the app works without it. If you join, we collect: your name and father\'s name, gender, date of birth, full address (village, block, district, state, PIN code), occupation, the last 4 digits of your Aadhaar, a photo for your member card and a masked Aadhaar image (first 8 digits hidden), and any post you apply for. We use these only to check that every member is real, issue your member card and manage posts. We never ask for or keep your full Aadhaar number. The Aadhaar image is seen only by the Parishad team and is deleted from our server as soon as it has been checked; after that we keep only "Aadhaar verified". Once your card is approved, anyone who scans its QR code or enters its member number can see what the card shows: name, photo, member number, post, district, state and joining date. Your phone number, date of birth and address are never shown.',
      'परिषद से जुड़ना आपकी इच्छा है; इसके बिना भी बाकी ऐप चलता है। जुड़ने पर हम लेते हैं: आपका और आपके पिता का नाम, लिंग, जन्म तिथि, पूरा पता (गाँव, ब्लॉक, ज़िला, राज्य, पिन कोड), व्यवसाय, आधार के अंतिम 4 अंक, सदस्य कार्ड के लिए फ़ोटो, मास्क्ड आधार की फ़ोटो (पहले 8 अंक छिपे हुए) और जिस पद के लिए आप आवेदन करें। इनका उपयोग केवल यह जाँचने के लिए होता है कि हर सदस्य असली है, आपका सदस्य कार्ड बनाने और पदों के प्रबंधन के लिए। हम आपका पूरा आधार नंबर न माँगते हैं, न रखते हैं। आधार की फ़ोटो केवल परिषद टीम देखती है और जाँच होते ही हमारे सर्वर से हटा दी जाती है; उसके बाद हम केवल "आधार सत्यापित" रखते हैं। कार्ड स्वीकृत होने के बाद, जो भी उसका QR कोड स्कैन करे या सदस्य संख्या डाले, वह वही देख सकता है जो कार्ड पर है: नाम, फ़ोटो, सदस्य संख्या, पद, ज़िला, राज्य और जुड़ने की तिथि। आपका फ़ोन नंबर, जन्म तिथि और पता कभी नहीं दिखाया जाता।',
    ),
  ),
  s(
    b('Daily quiz and Instagram (optional)', 'रोज़ का क्विज़ और इंस्टाग्राम (वैकल्पिक)'),
    b(
      'If you play the daily quiz, we keep your answers, score, time, streak and quiz settings with your account, to rank players and name a champion. You may also add your Instagram username to your profile. The quiz page is seen by other users. Your name appears there in the top 10 or as champion only if you switch on "Show me if I win"; if you are the champion, your profile photo and Instagram username are shown too, after our team has checked them, until the next champion is named. Without that switch your score is listed without a name. Switching it off removes you from the page at once. If quiz notifications are on, we use your streak to decide whether to send the evening reminder.',
      'अगर आप रोज़ का क्विज़ खेलते हैं, तो खिलाड़ियों का क्रम और विजेता तय करने के लिए हम आपके जवाब, अंक, समय, स्ट्रीक और क्विज़ की सेटिंग आपके खाते के साथ रखते हैं। आप चाहें तो प्रोफ़ाइल में अपना इंस्टाग्राम यूज़रनेम भी जोड़ सकते हैं। क्विज़ पेज दूसरे उपयोगकर्ता देखते हैं। टॉप 10 में या विजेता के रूप में आपका नाम वहाँ तभी दिखता है जब आप "जीतने पर मुझे दिखाएँ" चालू करें; विजेता होने पर हमारी टीम की जाँच के बाद आपकी प्रोफ़ाइल फ़ोटो और इंस्टाग्राम यूज़रनेम भी अगला विजेता घोषित होने तक दिखते हैं। यह चालू न हो तो आपका अंक बिना नाम के दिखता है। इसे बंद करते ही आप पेज से हट जाते हैं। क्विज़ की सूचनाएँ चालू हों तो शाम की याद भेजने के लिए हम आपकी स्ट्रीक देखते हैं।',
    ),
  ),
  s(
    b('Polls, reports and feedback', 'पोल, रिपोर्ट और सुझाव'),
    b(
      'When you vote in a poll, a random ID made by the app for your phone is saved with your answer, only to stop the same phone voting twice; it is not linked to your name or number. When you report a mistake or write to us, we keep your message and, if you give one, your email address so we can reply. Do not include other people\'s personal details.',
      'पोल में वोट देने पर ऐप द्वारा आपके फ़ोन के लिए बनाई गई एक यादृच्छिक ID आपके उत्तर के साथ रखी जाती है, केवल इसलिए कि एक फ़ोन दो बार वोट न दे; यह आपके नाम या नंबर से नहीं जुड़ी होती। ग़लती की रिपोर्ट या सुझाव भेजने पर हम आपका संदेश और, अगर आप दें तो, आपका ईमेल रखते हैं ताकि जवाब दे सकें। इसमें दूसरों की निजी जानकारी न लिखें।',
    ),
  ),
  s(
    b('Information kept only on your phone', 'केवल आपके फ़ोन पर रखी जानकारी'),
    b(
      'Your language, notification choices, saved items and reading progress stay on your phone and are not sent to us. If you tap "Near me" in the gaushala directory, your approximate location is used only to sort the list and is never saved or sent to us.',
      'आपकी भाषा, सूचना की पसंद, सहेजे गए आइटम और पढ़ने की प्रगति आपके फ़ोन पर ही रहती है और हमें नहीं भेजी जाती। गौशाला सूची में "मेरे पास" दबाने पर आपका अनुमानित स्थान केवल सूची क्रम में लगाने के लिए उपयोग होता है, न सहेजा जाता है, न हमें भेजा जाता है।',
    ),
  ),
  s(
    b('Security and abuse prevention', 'सुरक्षा और दुरुपयोग रोकना'),
    b(
      'To stop misuse of OTPs we briefly keep the number an OTP was sent to and a scrambled (hashed) form of your internet address. Data travels over encrypted connections, and access rules on our server let each person read only their own account. Only authorised YaduSetu and Parishad team members can see account and membership details, and their actions are logged.',
      'OTP का दुरुपयोग रोकने के लिए हम थोड़े समय के लिए वह नंबर, जिस पर OTP भेजा गया, और आपके इंटरनेट पते का बदला हुआ (हैश) रूप रखते हैं। डेटा एन्क्रिप्टेड कनेक्शन से जाता है, और हमारे सर्वर के नियम हर व्यक्ति को केवल उसका अपना खाता पढ़ने देते हैं। खाते और सदस्यता की जानकारी केवल अधिकृत यदुसेतु और परिषद टीम के सदस्य देख सकते हैं, और उनके काम का रिकॉर्ड रखा जाता है।',
    ),
  ),
  s(
    b('Who we share data with', 'हम डेटा किसके साथ साझा करते हैं'),
    b(
      'We do not sell your personal data, and we do not give it to any political party, candidate or marketer. We use these service providers to run the app: Google Firebase (sign-in, database, file storage and crash reports), HanuOTP (OTP SMS) and Google AdMob (ads). If the app crashes, Firebase Crashlytics receives a crash report: the phone model, Android version, app version and where in the app it failed. It does not include your name, number or messages. We may disclose data if the law or a lawful order of a court or government authority requires it.',
      'हम आपका निजी डेटा नहीं बेचते, और न ही किसी राजनीतिक दल, उम्मीदवार या विज्ञापनदाता को देते हैं। ऐप चलाने के लिए हम इन सेवा प्रदाताओं का उपयोग करते हैं: Google Firebase (साइन-इन, डेटाबेस, फ़ाइल भंडार और क्रैश रिपोर्ट), HanuOTP (OTP SMS) और Google AdMob (विज्ञापन)। ऐप क्रैश होने पर Firebase Crashlytics को क्रैश रिपोर्ट मिलती है: फ़ोन का मॉडल, Android संस्करण, ऐप संस्करण और ऐप में कहाँ गड़बड़ हुई। इसमें आपका नाम, नंबर या संदेश नहीं होते। अगर क़ानून या किसी अदालत या सरकारी प्राधिकरण का वैध आदेश माँगे, तो हम डेटा दे सकते हैं।',
    ),
  ),
  s(
    b('Advertising', 'विज्ञापन'),
    b(
      "The app shows ads from Google AdMob. To show and measure them, Google's software on your phone may collect your device's advertising ID, approximate location from your IP address, and how you interact with ads, under Google's privacy policy. YaduSetu does not give Google your name, number or photo. You can reset or delete the advertising ID in Android settings. Where the law requires your consent, the app asks first, and you can change your choice under Profile → Privacy & account.",
      'ऐप Google AdMob के विज्ञापन दिखाता है। उन्हें दिखाने और मापने के लिए आपके फ़ोन पर Google का सॉफ़्टवेयर आपके डिवाइस की विज्ञापन ID, IP पते से अनुमानित स्थान और विज्ञापनों पर आपकी गतिविधि ले सकता है, जो Google की गोपनीयता नीति के अंतर्गत है। यदुसेतु आपका नाम, नंबर या फ़ोटो Google को नहीं देता। विज्ञापन ID को आप Android सेटिंग्स में रीसेट कर सकते हैं या हटा सकते हैं। जहाँ क़ानून के अनुसार सहमति ज़रूरी है, वहाँ ऐप पहले पूछता है, और आप प्रोफ़ाइल → गोपनीयता और खाता में अपनी पसंद बदल सकते हैं।',
    ),
  ),
  s(
    b('Images and links', 'चित्र और लिंक'),
    b(
      'Some photos load from Wikimedia Commons, and links open other websites (Wikipedia, government portals, maps, YouTube). Those services receive the normal information a browser sends, under their own privacy policies.',
      'कुछ चित्र विकिमीडिया कॉमन्स से लोड होते हैं, और लिंक दूसरी वेबसाइटें (विकिपीडिया, सरकारी पोर्टल, मैप्स, YouTube) खोलते हैं। ये सेवाएँ अपनी गोपनीयता नीतियों के अनुसार वह सामान्य जानकारी पाती हैं जो कोई ब्राउज़र भेजता है।',
    ),
  ),
  s(
    b('How long we keep data', 'हम डेटा कितने समय तक रखते हैं'),
    b(
      'Account and membership details: until you delete your account or leave the Parishad. Quiz answers and results: until you delete your account. Masked Aadhaar image: only until it is checked. OTP records: a short time. Reports and feedback: until they are dealt with. Records the law requires us to keep may be kept longer, only for that purpose.',
      'खाते और सदस्यता की जानकारी: जब तक आप खाता न हटाएँ या परिषद न छोड़ें। क्विज़ के जवाब और नतीजे: जब तक आप खाता न हटाएँ। मास्क्ड आधार फ़ोटो: केवल जाँच होने तक। OTP रिकॉर्ड: थोड़े समय तक। रिपोर्ट और सुझाव: उन पर काम होने तक। जो रिकॉर्ड क़ानून के अनुसार रखने ज़रूरी हैं, वे केवल उसी उद्देश्य से अधिक समय तक रखे जा सकते हैं।',
    ),
  ),
  s(
    b('Your rights', 'आपके अधिकार'),
    b(
      'You can: see and download your data (Profile → Privacy & account → Download my data); correct your name and photo in Profile, and ask the Parishad team to correct membership details; withdraw your consent and erase your data with Profile → Privacy & account → Delete account, which removes your sign-in, profile, photo, quiz data and Parishad membership with its images and card from our server; nominate someone to use these rights for you if you die or cannot act; and raise a complaint with us. Withdrawing consent does not affect what was done before it.',
      'आप: अपना डेटा देख और डाउनलोड कर सकते हैं (प्रोफ़ाइल → गोपनीयता और खाता → मेरा डेटा डाउनलोड करें); प्रोफ़ाइल में अपना नाम और फ़ोटो सुधार सकते हैं, और सदस्यता की जानकारी सुधारने के लिए परिषद टीम से कह सकते हैं; प्रोफ़ाइल → गोपनीयता और खाता → खाता हटाएँ से सहमति वापस लेकर अपना डेटा मिटा सकते हैं, जिससे आपका साइन-इन, प्रोफ़ाइल, फ़ोटो, क्विज़ का डेटा और परिषद सदस्यता उसकी फ़ोटो और कार्ड सहित हमारे सर्वर से हट जाती है; मृत्यु या असमर्थता की स्थिति में इन अधिकारों के उपयोग के लिए किसी को नामित कर सकते हैं; और हमसे शिकायत कर सकते हैं। सहमति वापस लेने से पहले हुए काम पर असर नहीं पड़ता।',
    ),
  ),
  s(
    b('Complaints (grievance redressal)', 'शिकायत निवारण'),
    b(
      'For any question or complaint about your data, use Profile → Help & contact → Write to us. We aim to reply within 7 days and to resolve complaints within 30 days. If you are not satisfied, you may complain to the Data Protection Board of India.',
      'अपने डेटा से जुड़े किसी प्रश्न या शिकायत के लिए प्रोफ़ाइल → सहायता और संपर्क → हमें लिखें का उपयोग करें। हम 7 दिनों में जवाब देने और 30 दिनों में शिकायत सुलझाने का प्रयास करते हैं। संतुष्ट न होने पर आप भारतीय डेटा संरक्षण बोर्ड से शिकायत कर सकते हैं।',
    ),
  ),
  s(
    b('Age', 'आयु'),
    b(
      'You must be 18 or older to create an account. We do not knowingly collect personal data from anyone under 18; if we learn we have, we delete it.',
      'खाता बनाने के लिए आपकी आयु 18 वर्ष या अधिक होनी चाहिए। हम जानबूझकर 18 वर्ष से कम आयु के किसी व्यक्ति का निजी डेटा नहीं लेते; पता चलने पर उसे हटा देते हैं।',
    ),
  ),
  s(
    b('Changes to this policy', 'इस नीति में बदलाव'),
    b(
      'If we change what we collect or how we use it, we will update this policy and the date below, and ask for your consent again in the app before the change applies to you.',
      'अगर हम यह बदलें कि क्या लेते हैं या कैसे उपयोग करते हैं, तो हम यह नीति और नीचे की तिथि बदलेंगे, और बदलाव आप पर लागू होने से पहले ऐप में फिर से आपकी सहमति माँगेंगे।',
    ),
  ),
];

export const TERMS = [
  s(
    b('About YaduSetu', 'यदुसेतु के बारे में'),
    b(
      'YaduSetu is a free app about Yadav and Ahir history, people and culture, supported by ads. Ads come from an ad network, and showing an ad does not mean we endorse it. It is not run by, or affiliated with, any government body, the Indian Army or any political party.',
      'यदुसेतु यादव और अहीर इतिहास, व्यक्तित्वों और संस्कृति पर एक निःशुल्क ऐप है, जो विज्ञापनों से चलता है। विज्ञापन एक विज्ञापन नेटवर्क से आते हैं, और किसी विज्ञापन के दिखने का अर्थ यह नहीं कि हम उसका समर्थन करते हैं। यह ऐप किसी सरकारी संस्था, भारतीय सेना या किसी राजनीतिक दल द्वारा संचालित या उससे संबद्ध नहीं है।',
    ),
  ),
  s(
    b('Content and sources', 'सामग्री और स्रोत'),
    b(
      "Every article shows its sources and an evidence label (tradition, epic narrative, official record or historian's view). Text from Wikipedia is used under CC BY-SA 4.0 and links to its article. Photos are used only under free licences and are credited. Government lists (such as gaushala registers and Lok Sabha records) are shown as published, with a link.",
      'हर लेख अपने स्रोत और साक्ष्य लेबल (परंपरा, महाकाव्य कथा, आधिकारिक अभिलेख या इतिहासकार का मत) दिखाता है। विकिपीडिया का पाठ CC BY-SA 4.0 के अंतर्गत उपयोग होता है और उसके लेख से जुड़ा है। चित्र केवल मुक्त लाइसेंस के साथ और श्रेय देकर उपयोग होते हैं। सरकारी सूचियाँ (जैसे गौशाला रजिस्टर और लोकसभा अभिलेख) प्रकाशित रूप में, लिंक के साथ दिखाई जाती हैं।',
    ),
  ),
  s(
    b('Accuracy', 'सटीकता'),
    b(
      'We try to be accurate, but history is often disputed and records can be wrong or out of date. Gaushalas marked "Not yet verified" have not been checked by us. Please verify before donating, travelling or relying on any information, and report mistakes from any page.',
      'हम सटीक रहने का प्रयास करते हैं, पर इतिहास पर अक्सर मतभेद होते हैं और अभिलेख ग़लत या पुराने हो सकते हैं। "अभी सत्यापित नहीं" वाली गौशालाओं की हमने जाँच नहीं की है। दान, यात्रा या किसी जानकारी पर भरोसा करने से पहले स्वयं जाँचें, और किसी भी पृष्ठ से ग़लती की रिपोर्ट करें।',
    ),
  ),
  s(
    b('Community and identity', 'समुदाय और पहचान'),
    b(
      'A person is described as Yadav or Ahir only where a cited source says so; a surname alone is not treated as proof. Listing someone does not mean they endorse the app.',
      'किसी व्यक्ति को यादव या अहीर तभी बताया जाता है जब कोई उद्धृत स्रोत ऐसा कहता है; केवल उपनाम को प्रमाण नहीं माना जाता। किसी का नाम होने का अर्थ यह नहीं कि वे ऐप का समर्थन करते हैं।',
    ),
  ),
  s(
    b('Who can use the app', 'ऐप कौन उपयोग कर सकता है'),
    b(
      'You must be 18 or older and sign in with a mobile number and OTP. You are responsible for the number you sign in with and for what is done from your account. By ticking the box on the sign-in screen you accept these terms and the privacy policy.',
      'आपकी आयु 18 वर्ष या अधिक होनी चाहिए और आप मोबाइल नंबर और OTP से साइन इन करते हैं। जिस नंबर से आप साइन इन करते हैं, उसकी और आपके खाते से होने वाले काम की ज़िम्मेदारी आपकी है। साइन-इन स्क्रीन पर बॉक्स पर टिक करके आप ये शर्तें और गोपनीयता नीति स्वीकार करते हैं।',
    ),
  ),
  s(
    b('Vishwa Yadav Parishad', 'विश्व यादव परिषद'),
    b(
      'Membership of the Vishwa Yadav Parishad is voluntary and free. The details and documents you give must be true and your own. The Parishad team may check them, turn down an application, or remove a member or post-holder who gave false details or broke these terms. A member card or post is a sign of community membership only; it gives no official, government or legal authority.',
      'विश्व यादव परिषद की सदस्यता स्वैच्छिक और निःशुल्क है। आपकी दी गई जानकारी और दस्तावेज़ सच्चे और आपके अपने होने चाहिए। परिषद टीम उनकी जाँच कर सकती है, आवेदन अस्वीकार कर सकती है, या झूठी जानकारी देने या इन शर्तों को तोड़ने वाले सदस्य या पदाधिकारी को हटा सकती है। सदस्य कार्ड या पद केवल सामुदायिक सदस्यता का प्रतीक है; इससे कोई आधिकारिक, सरकारी या क़ानूनी अधिकार नहीं मिलता।',
    ),
  ),
  s(
    b('Daily quiz', 'रोज़ का क्विज़'),
    b(
      'The quiz is free to play. There is no entry fee and no cash or other prize; the champion is only shown on the quiz page, if they agree. Each account can play once a day. More correct answers rank first, then less time, as measured by our server. After a win a player rests for 7 days before they can be champion again. We may leave out a result that comes from cheating or from more than one account, and may choose not to show a photo or Instagram account that breaks these terms. The quiz has no connection with Instagram.',
      'क्विज़ खेलना निःशुल्क है। न कोई प्रवेश शुल्क है, न नकद या कोई और इनाम; विजेता को, उनकी सहमति से, केवल क्विज़ पेज पर दिखाया जाता है। हर खाते से दिन में एक बार खेल सकते हैं। पहले ज़्यादा सही जवाब, फिर कम समय गिना जाता है, जो हमारा सर्वर मापता है। जीतने के बाद खिलाड़ी 7 दिन तक फिर विजेता नहीं बन सकता। नक़ल या एक से अधिक खातों से आया नतीजा हम हटा सकते हैं, और इन शर्तों को तोड़ने वाली फ़ोटो या इंस्टाग्राम खाता न दिखाने का निर्णय ले सकते हैं। इस क्विज़ का इंस्टाग्राम से कोई संबंध नहीं है।',
    ),
  ),
  s(
    b('Acceptable use', 'उचित उपयोग'),
    b(
      'Do not use the app, its posts, polls, reports or member cards to: harass or threaten anyone; spread hatred or enmity against any caste, religion or community; ask for votes on the basis of caste or religion; share false information; pretend to be someone else or misuse a member card; or share other people\'s personal details without their permission. We may remove such content and block accounts that break these rules.',
      'ऐप, उसकी पोस्ट, पोल, रिपोर्ट या सदस्य कार्ड का उपयोग इन कामों के लिए न करें: किसी को परेशान करना या धमकाना; किसी जाति, धर्म या समुदाय के विरुद्ध नफ़रत या वैमनस्य फैलाना; जाति या धर्म के आधार पर वोट माँगना; झूठी जानकारी फैलाना; किसी और का रूप धरना या सदस्य कार्ड का दुरुपयोग करना; या दूसरों की निजी जानकारी उनकी अनुमति के बिना साझा करना। ऐसी सामग्री हम हटा सकते हैं और नियम तोड़ने वाले खाते ब्लॉक कर सकते हैं।',
    ),
  ),
  s(
    b('Ending your use', 'उपयोग बंद करना'),
    b(
      'You can delete your account at any time from Profile → Privacy & account. We may suspend or remove an account that breaks these terms or the law.',
      'आप कभी भी प्रोफ़ाइल → गोपनीयता और खाता से अपना खाता हटा सकते हैं। इन शर्तों या क़ानून को तोड़ने वाले खाते को हम निलंबित कर सकते हैं या हटा सकते हैं।',
    ),
  ),
  s(
    b('No warranty', 'कोई गारंटी नहीं'),
    b(
      'The app is provided free and "as is". We do not promise it will always be available or error-free. To the extent the law allows, we are not responsible for losses that come from relying on its content, from third-party sites or ads, or from what other users do.',
      'ऐप निःशुल्क और "जैसा है" वैसा दिया जाता है। हम यह वादा नहीं करते कि यह हमेशा उपलब्ध या त्रुटि-रहित रहेगा। क़ानून जितनी अनुमति देता है, उस सीमा तक हम उसकी सामग्री पर भरोसा करने, तीसरे पक्ष की साइटों या विज्ञापनों, या दूसरे उपयोगकर्ताओं के काम से होने वाले नुक़सान के ज़िम्मेदार नहीं हैं।',
    ),
  ),
  s(
    b('Law and changes', 'क़ानून और बदलाव'),
    b(
      'These terms are governed by the laws of India. They may change as the app grows; the date at the bottom shows the latest version, and for important changes we will ask you to agree again.',
      'ये शर्तें भारत के क़ानूनों के अधीन हैं। ऐप के बढ़ने के साथ ये बदल सकती हैं; नीचे की तिथि नवीनतम संस्करण दिखाती है, और महत्वपूर्ण बदलावों पर हम आपसे फिर से सहमति माँगेंगे।',
    ),
  ),
];
