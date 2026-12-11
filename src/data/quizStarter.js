// Starter questions for the daily quiz (Quiz page → "Add starter questions"). Each is written from a
// page of the app that names its sources (`item` is that page's id). They are added as drafts: an
// admin reads and approves them before any can be used.
// [topic, item, question en, question hi, 'right en/hi', three wrong 'en/hi' …]; years need no Hindi.
const Q = [
  // Rezang La and 1962
  ['rezangla', 'h-rezangla', 'In which year was the Battle of Rezang La fought?', 'रेज़ांग ला का युद्ध किस वर्ष हुआ था?', '1962', '1947', '1965', '1971'],
  ['rezangla', 'h-rezangla', 'On which date is Rezang La Day remembered every year?', 'हर वर्ष रेज़ांग ला दिवस किस तारीख़ को मनाया जाता है?', '18 November/18 नवंबर', '26 July/26 जुलाई', '16 December/16 दिसंबर', '15 January/15 जनवरी'],
  ['rezangla', 'h-rezangla', 'Which battalion held Rezang La?', 'रेज़ांग ला की रक्षा किस बटालियन ने की थी?', '13 Kumaon/13 कुमाऊँ', '4 Kumaon/4 कुमाऊँ', '18 Grenadiers/18 ग्रेनेडियर्स', '11 Gorkha Rifles/11 गोरखा राइफ़ल्स'],
  ['rezangla', 'h-rezangla', 'Which company of 13 Kumaon fought at Rezang La?', '13 कुमाऊँ की कौन-सी कंपनी रेज़ांग ला में लड़ी थी?', 'Charlie Company/चार्ली कंपनी', 'Alpha Company/अल्फ़ा कंपनी', 'Bravo Company/ब्रावो कंपनी', 'Delta Company/डेल्टा कंपनी'],
  ['rezangla', 'hero-shaitan', 'Who commanded the company at Rezang La?', 'रेज़ांग ला में कंपनी के कमांडर कौन थे?', 'Major Shaitan Singh/मेजर शैतान सिंह', 'Major Somnath Sharma/मेजर सोमनाथ शर्मा', 'Captain Vikram Batra/कैप्टन विक्रम बत्रा', 'Jemadar Surja Ram/जमादार सुरजा राम'],
  ['rezangla', 'hero-shaitan', 'Which award did Major Shaitan Singh receive after his death?', 'मेजर शैतान सिंह को मरणोपरांत कौन-सा सम्मान मिला?', 'Param Vir Chakra/परमवीर चक्र', 'Maha Vir Chakra/महावीर चक्र', 'Ashoka Chakra/अशोक चक्र', 'Kirti Chakra/कीर्ति चक्र'],
  ['rezangla', 'h-rezangla', 'Rezang La guards the approach to which place in Ladakh?', 'रेज़ांग ला लद्दाख में किस जगह के रास्ते पर है?', 'Chushul/चुशूल', 'Dras/द्रास', 'Siachen/सियाचिन', 'Batalik/बटालिक'],
  ['rezangla', 'h-rezangla', 'After the war, what was Charlie Company of 13 Kumaon renamed?', 'युद्ध के बाद 13 कुमाऊँ की चार्ली कंपनी का नया नाम क्या हुआ?', 'Rezang La Company/रेज़ांग ला कंपनी', 'Chushul Company/चुशूल कंपनी', 'Ladakh Company/लद्दाख कंपनी', 'Himalaya Company/हिमालय कंपनी'],
  ['rezangla', 'p-rezangla-rewari', 'In which city of Haryana is the Rezang La Shaurya Smarak?', 'रेज़ांग ला शौर्य स्मारक हरियाणा के किस शहर में है?', 'Rewari/रेवाड़ी', 'Hisar/हिसार', 'Panipat/पानीपत', 'Karnal/करनाल'],
  ['rezangla', 'hero-surja', 'Jemadar Surja Ram, who led No. 7 Platoon at Rezang La, received which award?', 'रेज़ांग ला में 7 नंबर प्लाटून के कमांडर जमादार सुरजा राम को कौन-सा सम्मान मिला?', 'Vir Chakra/वीर चक्र', 'Param Vir Chakra/परमवीर चक्र', 'Victoria Cross/विक्टोरिया क्रॉस', 'Shaurya Chakra/शौर्य चक्र'],
  ['rezangla', 'h-rezangla', 'The Battle of Rezang La was part of a war with which country?', 'रेज़ांग ला का युद्ध किस देश से हुई लड़ाई का हिस्सा था?', 'China/चीन', 'Pakistan/पाकिस्तान', 'Japan/जापान', 'Britain/ब्रिटेन'],
  ['rezangla', 'h-rezangla', 'The soldiers of the Rezang La company came mostly from which region?', 'रेज़ांग ला की कंपनी के अधिकतर सैनिक किस क्षेत्र से थे?', 'Ahirwal/अहीरवाल', 'Bundelkhand/बुंदेलखंड', 'Marwar/मारवाड़', 'Vidarbha/विदर्भ'],

  // Kargil and Yogendra Singh Yadav
  ['kargil', 'hero-yogendra', 'Who is the youngest recipient of the Param Vir Chakra?', 'परमवीर चक्र पाने वाले सबसे कम उम्र के वीर कौन हैं?', 'Yogendra Singh Yadav/योगेंद्र सिंह यादव', 'Vikram Batra/विक्रम बत्रा', 'Manoj Kumar Pandey/मनोज कुमार पांडेय', 'Sanjay Kumar/संजय कुमार'],
  ['kargil', 'hero-yogendra', 'Yogendra Singh Yadav showed his courage on which peak of Kargil?', 'योगेंद्र सिंह यादव ने कारगिल की किस चोटी पर वीरता दिखाई?', 'Tiger Hill/टाइगर हिल', 'Tololing/तोलोलिंग', 'Zulu Top/ज़ुलु टॉप', 'Khalubar/खालूबार'],
  ['kargil', 'hero-yogendra', 'How old was Yogendra Singh Yadav when he fought at Tiger Hill?', 'टाइगर हिल की लड़ाई के समय योगेंद्र सिंह यादव की उम्र कितनी थी?', '19 years/19 वर्ष', '23 years/23 वर्ष', '27 years/27 वर्ष', '31 years/31 वर्ष'],
  ['kargil', 'hero-yogendra', 'In which unit did Yogendra Singh Yadav serve in the Kargil war?', 'कारगिल युद्ध में योगेंद्र सिंह यादव किस यूनिट में थे?', '18 Grenadiers/18 ग्रेनेडियर्स', '13 Kumaon/13 कुमाऊँ', '9 PARA (SF)/9 पैरा (एसएफ़)', '13 JAK Rifles/13 जैक राइफ़ल्स'],
  ['kargil', 'hero-yogendra', 'Param Vir Chakra hero Yogendra Singh Yadav was born in which district?', 'परमवीर चक्र विजेता योगेंद्र सिंह यादव का जन्म किस ज़िले में हुआ?', 'Bulandshahr/बुलंदशहर', 'Etawah/इटावा', 'Rewari/रेवाड़ी', 'Azamgarh/आज़मगढ़'],
  ['kargil', 'b-tigerhill', 'In which year was Tiger Hill captured in the Kargil war?', 'कारगिल युद्ध में टाइगर हिल पर कब्ज़ा किस वर्ष हुआ?', '1999', '1971', '1984', '2002'],
  ['kargil', 'hero-kaushal', 'Naik Kaushal Yadav, killed at Zulu Top in the Kargil war, served in which unit?', 'कारगिल युद्ध में ज़ुलु टॉप पर शहीद नायक कौशल यादव किस यूनिट में थे?', '9 PARA (SF)/9 पैरा (एसएफ़)', '13 Kumaon/13 कुमाऊँ', '18 Grenadiers/18 ग्रेनेडियर्स', '21 Mahar/21 महार'],
  ['kargil', 'hero-kaushal', 'Which award did Naik Kaushal Yadav receive for the Kargil war?', 'कारगिल युद्ध के लिए नायक कौशल यादव को कौन-सा सम्मान मिला?', 'Vir Chakra/वीर चक्र', 'Ashoka Chakra/अशोक चक्र', 'Kirti Chakra/कीर्ति चक्र', 'Padma Shri/पद्म श्री'],
  ['kargil', 'h-1965-1971', "Yogendra Singh Yadav's father, Karan Singh Yadav, served in which regiment?", 'योगेंद्र सिंह यादव के पिता करन सिंह यादव किस रेजिमेंट में थे?', 'Kumaon Regiment/कुमाऊँ रेजिमेंट', 'Sikh Regiment/सिख रेजिमेंट', 'Madras Regiment/मद्रास रेजिमेंट', 'Assam Regiment/असम रेजिमेंट'],

  // Umrao Singh VC
  ['umrao', 'h-umrao-singh', 'Which award did Umrao Singh Yadav win in the Second World War?', 'दूसरे विश्व युद्ध में उमराव सिंह यादव को कौन-सा सम्मान मिला?', 'Victoria Cross/विक्टोरिया क्रॉस', 'Param Vir Chakra/परमवीर चक्र', 'Vir Chakra/वीर चक्र', 'Sena Medal/सेना मेडल'],
  ['umrao', 'h-umrao-singh', 'Where did Umrao Singh Yadav win the Victoria Cross?', 'उमराव सिंह यादव को विक्टोरिया क्रॉस कहाँ की लड़ाई के लिए मिला?', 'Burma/बर्मा', 'France/फ़्रांस', 'Egypt/मिस्र', 'Italy/इटली'],
  ['umrao', 'h-umrao-singh', 'Victoria Cross hero Umrao Singh Yadav was born in which district of Haryana?', 'विक्टोरिया क्रॉस विजेता उमराव सिंह यादव का जन्म हरियाणा के किस ज़िले में हुआ?', 'Jhajjar/झज्जर', 'Ambala/अंबाला', 'Sirsa/सिरसा', 'Karnal/करनाल'],
  ['umrao', 'h-umrao-singh', "Umrao Singh Yadav served in which arm in 1944?", '1944 में उमराव सिंह यादव सेना के किस अंग में थे?', 'Artillery/तोपखाना', 'Signals/सिग्नल', 'Cavalry/घुड़सवार सेना', 'Engineers/इंजीनियर'],
  ['umrao', 'h-umrao-singh', 'When his bullets ran out, Umrao Singh Yadav fought with what?', 'गोलियाँ ख़त्म होने पर उमराव सिंह यादव किस चीज़ से लड़े?', 'An iron gun-bearer/लोहे की गन-बेयरर', 'A sword/तलवार', 'A bow/धनुष', 'A spade/फावड़ा'],

  // 1965, 1971 and other gallantry
  ['gallantry', 'b-trident', 'Who led the Navy missile-boat strike on Karachi in 1971?', '1971 में कराची पर नौसेना की मिसाइल बोट के हमले का नेतृत्व किसने किया?', 'Babru Bhan Yadav/बब्रू भान यादव', 'J. B. S. Yadava/जे. बी. एस. यादव', 'Umrao Singh Yadav/उमराव सिंह यादव', 'Nand Kishore Yadav/नंद किशोर यादव'],
  ['gallantry', 'hero-babrubhan', 'Which award did Commander Babru Bhan Yadav receive for the Karachi strike?', 'कराची हमले के लिए कमांडर बब्रू भान यादव को कौन-सा सम्मान मिला?', 'Maha Vir Chakra/महावीर चक्र', 'Vir Chakra/वीर चक्र', 'Ashoka Chakra/अशोक चक्र', 'Sena Medal/सेना मेडल'],
  ['gallantry', 'b-trident', "What was the code name of the Navy's first strike on Karachi in December 1971?", 'दिसंबर 1971 में कराची पर नौसेना के पहले हमले का नाम क्या था?', 'Operation Trident/ऑपरेशन ट्राइडेंट', 'Operation Vijay/ऑपरेशन विजय', 'Operation Meghdoot/ऑपरेशन मेघदूत', 'Operation Rakshak/ऑपरेशन रक्षक'],
  ['gallantry', 'hero-babrubhan', 'Commodore Babru Bhan Yadav was born in which district of Haryana?', 'कमोडोर बब्रू भान यादव का जन्म हरियाणा के किस ज़िले में हुआ?', 'Rewari/रेवाड़ी', 'Rohtak/रोहतक', 'Ambala/अंबाला', 'Sirsa/सिरसा'],
  ['gallantry', 'hero-nandkishore', 'Subedar Nand Kishore Yadav led the attack on Ring Contour in which year?', 'सूबेदार नंद किशोर यादव ने रिंग कंटूर पर हमले का नेतृत्व किस वर्ष किया?', '1965', '1948', '1971', '1999'],
  ['gallantry', 'hero-jbs', 'Lt Gen J. B. S. Yadava later held which post in the Army?', 'लेफ़्टिनेंट जनरल जे. बी. एस. यादव बाद में सेना में किस पद पर रहे?', 'Deputy Chief of the Army Staff/सेना उप प्रमुख', 'Chief of Defence Staff/चीफ़ ऑफ़ डिफ़ेंस स्टाफ़', 'Chief of the Naval Staff/नौसेना प्रमुख', 'Defence Secretary/रक्षा सचिव'],
  ['gallantry', 'hero-jbs', 'J. B. S. Yadava won the Vir Chakra in which war?', 'जे. बी. एस. यादव को वीर चक्र किस युद्ध में मिला?', '1971', '1947', '1962', '1999'],
  ['gallantry', 'hero-kamlesh', 'Constable Kamlesh Kumari Yadav gave her life stopping the attack on which place in 2001?', 'कांस्टेबल कमलेश कुमारी यादव ने 2001 में किस जगह पर हमला रोकते हुए बलिदान दिया?', 'Parliament of India/भारत की संसद', 'Red Fort/लाल क़िला', 'Akshardham Temple/अक्षरधाम मंदिर', 'Pathankot air base/पठानकोट एयर बेस'],
  ['gallantry', 'hero-kamlesh', 'Which award did Constable Kamlesh Kumari Yadav receive after her death?', 'कांस्टेबल कमलेश कुमारी यादव को मरणोपरांत कौन-सा सम्मान मिला?', 'Ashoka Chakra/अशोक चक्र', 'Vir Chakra/वीर चक्र', 'Padma Bhushan/पद्म भूषण', 'Shaurya Chakra/शौर्य चक्र'],
  ['gallantry', 'hero-kamlesh', 'Kamlesh Kumari Yadav served in which force?', 'कमलेश कुमारी यादव किस बल में थीं?', 'CRPF/सीआरपीएफ़', 'BSF/बीएसएफ़', 'CISF/सीआईएसएफ़', 'ITBP/आईटीबीपी'],
  ['gallantry', 'hero-sureshchand', 'NSG commando Subedar Suresh Chand Yadav was killed in the 2002 operation at which temple?', 'एनएसजी कमांडो सूबेदार सुरेश चंद यादव 2002 में किस मंदिर के ऑपरेशन में शहीद हुए?', 'Akshardham, Gandhinagar/अक्षरधाम, गांधीनगर', 'Somnath/सोमनाथ', 'Dwarkadhish/द्वारकाधीश', 'Raghunath, Jammu/रघुनाथ, जम्मू'],
  ['gallantry', 'hero-sujjan', 'Which award did Subedar Sujjan Singh Yadav of 13 Kumaon receive after his death?', '13 कुमाऊँ के सूबेदार सुज्जन सिंह यादव को मरणोपरांत कौन-सा सम्मान मिला?', 'Ashoka Chakra/अशोक चक्र', 'Vir Chakra/वीर चक्र', 'Victoria Cross/विक्टोरिया क्रॉस', 'Sena Medal/सेना मेडल'],
  ['awards', 'hero-yogendra', "Which is India's highest wartime gallantry award?", 'युद्ध में वीरता के लिए भारत का सर्वोच्च सम्मान कौन-सा है?', 'Param Vir Chakra/परमवीर चक्र', 'Ashoka Chakra/अशोक चक्र', 'Maha Vir Chakra/महावीर चक्र', 'Vir Chakra/वीर चक्र'],
  ['awards', 'hero-sujjan', "Which is India's highest peacetime gallantry award?", 'शांतिकाल में वीरता के लिए भारत का सर्वोच्च सम्मान कौन-सा है?', 'Ashoka Chakra/अशोक चक्र', 'Param Vir Chakra/परमवीर चक्र', 'Kirti Chakra/कीर्ति चक्र', 'Shaurya Chakra/शौर्य चक्र'],

  // Rao Tula Ram and 1857
  ['tularam', 'h-tularam', 'Rao Tula Ram was the ruler of which place?', 'राव तुला राम कहाँ के शासक थे?', 'Rewari/रेवाड़ी', 'Jhansi/झाँसी', 'Gwalior/ग्वालियर', 'Bharatpur/भरतपुर'],
  ['tularam', 'h-tularam', 'In which battle did the forces of Rao Tula Ram fight the British on 16 November 1857?', '16 नवंबर 1857 को राव तुला राम की सेना अंग्रेज़ों से किस युद्ध में लड़ी?', 'Nasibpur/नसीबपुर', 'Panipat/पानीपत', 'Plassey/प्लासी', 'Buxar/बक्सर'],
  ['tularam', 'h-tularam', 'In which city did Rao Tula Ram die in 1863?', '1863 में राव तुला राम का निधन किस शहर में हुआ?', 'Kabul/काबुल', 'Rangoon/रंगून', 'Tehran/तेहरान', 'Kathmandu/काठमांडू'],
  ['tularam', 'p-rampura', 'Rao Tula Ram was born in 1825 at which place near Rewari?', 'राव तुला राम का जन्म 1825 में रेवाड़ी के पास कहाँ हुआ?', 'Rampura/रामपुरा', 'Narnaul/नारनौल', 'Kanina/कनीना', 'Kosli/कोसली'],
  ['tularam', 'h-tularam', "Who was Rao Tula Ram's cousin and commander-in-chief in 1857?", '1857 में राव तुला राम के चचेरे भाई और सेनापति कौन थे?', 'Rao Gopal Dev/राव गोपाल देव', 'Tatya Tope/तात्या टोपे', 'Kunwar Singh/कुँवर सिंह', 'Nana Saheb/नाना साहेब'],
  ['tularam', 'h-tularam', 'After Nasibpur, whose forces did Rao Tula Ram join in Rajasthan?', 'नसीबपुर के बाद राव तुला राम राजस्थान में किसकी सेना से जुड़े?', 'Tatya Tope/तात्या टोपे', 'Rani Lakshmibai/रानी लक्ष्मीबाई', 'Begum Hazrat Mahal/बेगम हज़रत महल', 'Mangal Pandey/मंगल पांडे'],
  ['tularam', 'h-tularam', 'In which year did India Post issue a stamp in honour of Rao Tula Ram?', 'भारतीय डाक ने राव तुला राम के सम्मान में डाक टिकट किस वर्ष जारी किया?', '2001', '1957', '1985', '2015'],
  ['tularam', 'h-tularam', 'Which British officer was mortally wounded at the Battle of Nasibpur?', 'नसीबपुर के युद्ध में कौन-सा अंग्रेज़ अफ़सर घातक रूप से घायल हुआ?', 'Colonel Gerrard/कर्नल जेरार्ड', 'General Dyer/जनरल डायर', 'Robert Clive/रॉबर्ट क्लाइव', 'Lord Dalhousie/लॉर्ड डलहौज़ी'],
  ['tularam', 'h-tularam', 'Rao Tula Ram sent money and supplies in 1857 to which emperor in Delhi?', '1857 में राव तुला राम ने दिल्ली में किस बादशाह को धन और रसद भेजी?', 'Bahadur Shah Zafar/बहादुर शाह ज़फ़र', 'Akbar/अकबर', 'Aurangzeb/औरंगज़ेब', 'Shah Jahan/शाहजहाँ'],
  ['tularam', 'nasibpur', 'Nasibpur is close to which town of Haryana?', 'नसीबपुर हरियाणा के किस शहर के पास है?', 'Narnaul/नारनौल', 'Panipat/पानीपत', 'Hisar/हिसार', 'Ambala/अंबाला'],

  // Seuna Yadavas, Abhiras, early history
  ['devagiri', 'h-seuna', 'What was the capital of the Seuna (Yadava) dynasty?', 'सेउण (यादव) राजवंश की राजधानी क्या थी?', 'Devagiri/देवगिरि', 'Hampi/हम्पी', 'Badami/बादामी', 'Thanjavur/तंजावुर'],
  ['devagiri', 'p-devagiri', 'What is Devagiri called today?', 'देवगिरि को आज किस नाम से जाना जाता है?', 'Daulatabad/दौलताबाद', 'Faridabad/फ़रीदाबाद', 'Hyderabad/हैदराबाद', 'Ahmedabad/अहमदाबाद'],
  ['devagiri', 'h-seuna', 'Which king made Devagiri the Yadava capital around 1187?', 'लगभग 1187 में किस राजा ने देवगिरि को यादव राजधानी बनाया?', 'Bhillama V/भिल्लम पंचम', 'Ramachandra/रामचंद्र', 'Simhana II/सिंहण द्वितीय', 'Mahadeva/महादेव'],
  ['devagiri', 'h-seuna', 'Under which king was the Yadava kingdom of Devagiri at its strongest?', 'देवगिरि का यादव राज्य किस राजा के समय सबसे शक्तिशाली था?', 'Simhana II/सिंहण द्वितीय', 'Bhillama V/भिल्लम पंचम', 'Jaitugi/जैतुगी', 'Ramachandra/रामचंद्र'],
  ['devagiri', 'h-seuna', 'Who attacked Devagiri in the 1290s?', '1290 के दशक में देवगिरि पर किसने हमला किया?', 'Alauddin Khalji/अलाउद्दीन ख़िलजी', 'Babur/बाबर', 'Sher Shah Suri/शेर शाह सूरी', 'Mahmud of Ghazni/महमूद ग़ज़नवी'],
  ['devagiri', 'h-seuna', 'Which general took Devagiri in 1307–08?', '1307–08 में किस सेनापति ने देवगिरि पर कब्ज़ा किया?', 'Malik Kafur/मलिक काफ़ूर', 'Man Singh/मान सिंह', 'Bairam Khan/बैरम ख़ाँ', 'Mir Jafar/मीर जाफ़र'],
  ['devagiri', 'p-devagiri', 'Devagiri Fort is in which state today?', 'देवगिरि क़िला आज किस राज्य में है?', 'Maharashtra/महाराष्ट्र', 'Karnataka/कर्नाटक', 'Telangana/तेलंगाना', 'Gujarat/गुजरात'],
  ['ancient', 'h-yadu-rigveda', 'The Yadus are one of how many peoples named together in the Rigveda?', 'ऋग्वेद में यदु कितने जनों के समूह में गिने गए हैं?', 'Five/पाँच', 'Three/तीन', 'Seven/सात', 'Nine/नौ'],
  ['ancient', 'h-yadu-rigveda', 'In the Rigveda, the Yadus are often named alongside which people?', 'ऋग्वेद में यदुओं का नाम अक्सर किन लोगों के साथ आता है?', 'Turvashas/तुर्वश', 'Mauryas/मौर्य', 'Cholas/चोल', 'Guptas/गुप्त'],
  ['ancient', 'h-origins', 'In the epics and Puranas, Yadu was the eldest son of which king?', 'महाकाव्यों और पुराणों में यदु किस राजा के सबसे बड़े पुत्र थे?', 'Yayati/ययाति', 'Dasharatha/दशरथ', 'Shantanu/शांतनु', 'Harishchandra/हरिश्चंद्र'],
  ['ancient', 'h-origins', 'What does the word "Yadava" mean?', '"यादव" शब्द का अर्थ क्या है?', 'Descendant of Yadu/यदु के वंशज', 'Keeper of horses/घोड़ों के रक्षक', 'Lord of the sea/समुद्र के स्वामी', 'Son of the sun/सूर्य के पुत्र'],
  ['ancient', 'h-abhira', 'Who is seen as the founder of the Abhira dynasty of the Nashik region?', 'नासिक क्षेत्र के आभीर राजवंश का संस्थापक किसे माना जाता है?', 'Ishwarsena/ईश्वरसेन', 'Chandragupta/चंद्रगुप्त', 'Harsha/हर्ष', 'Kanishka/कनिष्क'],
  ['ancient', 'h-inscriptions', 'An inscription of the Abhira king Ishwarsena is found in the caves of which place?', 'आभीर राजा ईश्वरसेन का शिलालेख किस जगह की गुफाओं में है?', 'Nashik/नासिक', 'Ajanta/अजंता', 'Elephanta/एलिफ़ेंटा', 'Bhimbetka/भीमबेटका'],

  // Krishna, Dwarka, Mahabharata
  ['krishna', 'h-dwarka', 'In the Mahabharata, the Yadavas left Mathura and settled in which city?', 'महाभारत में यादव मथुरा छोड़कर किस नगर में बसे?', 'Dwarka/द्वारका', 'Hastinapur/हस्तिनापुर', 'Ayodhya/अयोध्या', 'Ujjain/उज्जैन'],
  ['krishna', 'h-dwarka', "Whose repeated attacks made the Yadavas leave Mathura in the Mahabharata?", 'महाभारत में किसके बार-बार हमलों के कारण यादवों ने मथुरा छोड़ी?', 'Jarasandha/जरासंध', 'Duryodhana/दुर्योधन', 'Ravana/रावण', 'Shakuni/शकुनि'],
  ['krishna', 'h-yadavas-kurukshetra', 'What was the role of Shri Krishna in the Kurukshetra war?', 'कुरुक्षेत्र युद्ध में श्रीकृष्ण की भूमिका क्या थी?', "Arjuna's charioteer/अर्जुन के सारथी", 'Commander of the Kauravas/कौरवों के सेनापति', 'Archer of the Pandavas/पांडवों के धनुर्धर', 'King of Hastinapur/हस्तिनापुर के राजा'],
  ['krishna', 'h-yadavas-kurukshetra', 'Which Yadava warrior fought for the Pandavas at Kurukshetra?', 'कुरुक्षेत्र में कौन-सा यादव योद्धा पांडवों की ओर से लड़ा?', 'Satyaki/सात्यकि', 'Kritavarma/कृतवर्मा', 'Ashwatthama/अश्वत्थामा', 'Karna/कर्ण'],
  ['krishna', 'h-yadavas-kurukshetra', 'Which Yadava warrior fought for the Kauravas at Kurukshetra?', 'कुरुक्षेत्र में कौन-सा यादव योद्धा कौरवों की ओर से लड़ा?', 'Kritavarma/कृतवर्मा', 'Satyaki/सात्यकि', 'Bhima/भीम', 'Abhimanyu/अभिमन्यु'],
  ['krishna', 'h-yadavas-kurukshetra', "Who was Shri Krishna's elder brother, who took no side in the war?", 'श्रीकृष्ण के बड़े भाई कौन थे, जिन्होंने युद्ध में किसी का पक्ष नहीं लिया?', 'Balarama/बलराम', 'Satyaki/सात्यकि', 'Uddhava/उद्धव', 'Vidura/विदुर'],
  ['krishna', 'h-yadavas-kurukshetra', 'Satyaki belonged to which Yadava clan?', 'सात्यकि किस यादव कुल के थे?', 'Vrishni/वृष्णि', 'Bhoja/भोज', 'Kuru/कुरु', 'Ikshvaku/इक्ष्वाकु'],
  ['krishna', 'kurukshetra', 'How many days did the Kurukshetra war last in the Mahabharata?', 'महाभारत में कुरुक्षेत्र का युद्ध कितने दिन चला?', '18 days/18 दिन', '10 days/10 दिन', '14 days/14 दिन', '21 days/21 दिन'],
  ['krishna', 'h-dwarka', 'Which part of the Mahabharata tells of the end of the Yadavas of Dwarka?', 'द्वारका के यादवों के अंत की कथा महाभारत के किस पर्व में है?', 'Mausala Parva/मौसल पर्व', 'Adi Parva/आदि पर्व', 'Bhishma Parva/भीष्म पर्व', 'Vana Parva/वन पर्व'],
  ['krishna', 'p-dwarka', 'Dwarka is in which state?', 'द्वारका किस राज्य में है?', 'Gujarat/गुजरात', 'Rajasthan/राजस्थान', 'Odisha/ओडिशा', 'Uttar Pradesh/उत्तर प्रदेश'],
  ['krishna', 'h-dwarka', 'What have marine archaeologists reported under the sea off Dwarka?', 'द्वारका के पास समुद्र में पुरातत्वविदों को क्या मिला?', 'Stone walls and anchors/पत्थर की दीवारें और लंगर', 'A gold chariot/सोने का रथ', 'An iron bridge/लोहे का पुल', 'A glass palace/काँच का महल'],

  // Festivals and culture
  ['culture', 'f-govardhan', 'Govardhan Puja is celebrated the day after which festival?', 'गोवर्धन पूजा किस त्योहार के अगले दिन होती है?', 'Diwali/दीवाली', 'Holi/होली', 'Dussehra/दशहरा', 'Raksha Bandhan/रक्षाबंधन'],
  ['culture', 'f-govardhan', 'In the story of Govardhan, Krishna sheltered the people of Braj from the rain of which god?', 'गोवर्धन की कथा में कृष्ण ने ब्रज के लोगों को किस देवता की वर्षा से बचाया?', 'Indra/इंद्र', 'Agni/अग्नि', 'Vayu/वायु', 'Yama/यम'],
  ['culture', 'f-annakut', 'What does "Annakut" mean?', '"अन्नकूट" का अर्थ क्या है?', 'A mountain of food/अन्न का पर्वत', 'A river of milk/दूध की नदी', 'A field of wheat/गेहूँ का खेत', 'A pot of butter/मक्खन की मटकी'],
  ['culture', 'f-janmashtami', 'Janmashtami celebrates the birth of whom?', 'जन्माष्टमी किसके जन्म का पर्व है?', 'Shri Krishna/श्रीकृष्ण', 'Shri Ram/श्रीराम', 'Hanuman/हनुमान', 'Ganesha/गणेश'],
  ['culture', 'f-janmashtami', 'In tradition, at what time was Shri Krishna born?', 'परंपरा के अनुसार श्रीकृष्ण का जन्म किस समय हुआ?', 'Midnight/आधी रात', 'Sunrise/सूर्योदय', 'Noon/दोपहर', 'Sunset/सूर्यास्त'],
  ['culture', 'f-janmashtami', 'In Dahi Handi, what do the teams form to break the pot of curd?', 'दही हांडी में मटकी फोड़ने के लिए टोलियाँ क्या बनाती हैं?', 'A human pyramid/मानव पिरामिड', 'A wooden tower/लकड़ी का टावर', 'A rope bridge/रस्सी का पुल', 'A boat/नाव'],
  ['culture', 'c-lathmar-holi', 'Lathmar Holi is a famous tradition of which town of Braj?', 'लठमार होली ब्रज के किस क़स्बे की प्रसिद्ध परंपरा है?', 'Barsana/बरसाना', 'Agra/आगरा', 'Aligarh/अलीगढ़', 'Etawah/इटावा'],
  ['culture', 'c-surdas', 'Which blind poet and singer is known for his songs in praise of Krishna?', 'कृष्ण भक्ति के पदों के लिए कौन-से नेत्रहीन कवि और गायक प्रसिद्ध हैं?', 'Surdas/सूरदास', 'Tulsidas/तुलसीदास', 'Kabir/कबीर', 'Rahim/रहीम'],
  ['culture', 'c-biraha', 'Biraha is a folk song form of which language region?', 'बिरहा किस भाषा क्षेत्र का लोकगीत है?', 'Bhojpuri/भोजपुरी', 'Punjabi/पंजाबी', 'Tamil/तमिल', 'Gujarati/गुजराती'],
  ['culture', 'c-ahirwati', 'What is Ahirwati?', 'अहीरवाटी क्या है?', 'A dialect/एक बोली', 'A dance/एक नृत्य', 'A sweet/एक मिठाई', 'A river/एक नदी'],
  ['culture', 'c-guruvayur-temple', 'The Guruvayur temple of Krishna is in which state?', 'कृष्ण का गुरुवायूर मंदिर किस राज्य में है?', 'Kerala/केरल', 'Gujarat/गुजरात', 'Odisha/ओडिशा', 'Rajasthan/राजस्थान'],
  ['culture', 'c-govind-dev-ji-temple', 'In which city is the Govind Dev Ji temple?', 'गोविंद देव जी मंदिर किस शहर में है?', 'Jaipur/जयपुर', 'Udupi/उडुपी', 'Puri/पुरी', 'Dwarka/द्वारका'],

  // Public life
  ['leaders', 'per-bpmandal', 'Who was the chairman of the Mandal Commission?', 'मंडल आयोग के अध्यक्ष कौन थे?', 'B. P. Mandal/बी. पी. मंडल', 'Sharad Yadav/शरद यादव', 'Ram Naresh Yadav/राम नरेश यादव', 'Chandrajit Yadav/चंद्रजीत यादव'],
  ['leaders', 'per-brahmprakash', 'Who was the first Chief Minister of Delhi?', 'दिल्ली के पहले मुख्यमंत्री कौन थे?', 'Chaudhary Brahm Prakash/चौधरी ब्रह्म प्रकाश', 'B. P. Mandal/बी. पी. मंडल', 'Rao Birender Singh/राव बीरेंद्र सिंह', 'Babulal Gaur/बाबूलाल गौर'],
  ['leaders', 'per-rabri', 'Who was the first woman Chief Minister of Bihar?', 'बिहार की पहली महिला मुख्यमंत्री कौन थीं?', 'Rabri Devi/राबड़ी देवी', 'Annpurna Devi/अन्नपूर्णा देवी', 'Dimple Yadav/डिंपल यादव', 'Sucheta Kripalani/सुचेता कृपलानी'],
  ['leaders', 'per-mulayam', 'In which year did Mulayam Singh Yadav found the Samajwadi Party?', 'मुलायम सिंह यादव ने समाजवादी पार्टी किस वर्ष बनाई?', '1992', '1977', '1985', '2004'],
  ['leaders', 'per-mulayam', 'Which Union ministry did Mulayam Singh Yadav hold from 1996 to 1998?', '1996 से 1998 तक मुलायम सिंह यादव के पास कौन-सा केंद्रीय मंत्रालय था?', 'Defence/रक्षा', 'Railways/रेल', 'Finance/वित्त', 'Agriculture/कृषि'],
  ['leaders', 'per-lalu', 'Which Union ministry did Lalu Prasad Yadav hold from 2004 to 2009?', '2004 से 2009 तक लालू प्रसाद यादव के पास कौन-सा केंद्रीय मंत्रालय था?', 'Railways/रेल', 'Defence/रक्षा', 'Textiles/कपड़ा', 'Education/शिक्षा'],
  ['leaders', 'per-raobirender', 'Rao Birender Singh was the second Chief Minister of which state?', 'राव बीरेंद्र सिंह किस राज्य के दूसरे मुख्यमंत्री थे?', 'Haryana/हरियाणा', 'Bihar/बिहार', 'Rajasthan/राजस्थान', 'Punjab/पंजाब'],
  ['leaders', 'per-ramnaresh', 'Ram Naresh Yadav, former Chief Minister of Uttar Pradesh, was later Governor of which state?', 'उत्तर प्रदेश के पूर्व मुख्यमंत्री राम नरेश यादव बाद में किस राज्य के राज्यपाल रहे?', 'Madhya Pradesh/मध्य प्रदेश', 'Bihar/बिहार', 'Haryana/हरियाणा', 'Gujarat/गुजरात'],

  // Sport and film
  ['sport', 'per-suryakumar', 'Which cricketer is known as "Mr. 360" of India?', 'भारत के "मिस्टर 360" किस क्रिकेटर को कहते हैं?', 'Suryakumar Yadav/सूर्यकुमार यादव', 'Kuldeep Yadav/कुलदीप यादव', 'Umesh Yadav/उमेश यादव', 'Jayant Yadav/जयंत यादव'],
  ['sport', 'per-kuldeep', 'What kind of bowler is Kuldeep Yadav?', 'कुलदीप यादव किस तरह के गेंदबाज़ हैं?', 'Left-arm wrist spinner/बाएँ हाथ के रिस्ट स्पिनर', 'Right-arm fast/दाएँ हाथ के तेज़ गेंदबाज़', 'Left-arm fast/बाएँ हाथ के तेज़ गेंदबाज़', 'Right-arm off spinner/दाएँ हाथ के ऑफ़ स्पिनर'],
  ['sport', 'per-umesh', "Who was India's top wicket-taker at the 2015 World Cup?", '2015 विश्व कप में भारत के लिए सबसे ज़्यादा विकेट किसने लिए?', 'Umesh Yadav/उमेश यादव', 'Kuldeep Yadav/कुलदीप यादव', 'Zaheer Khan/ज़हीर ख़ान', 'Anil Kumble/अनिल कुंबले'],
  ['sport', 'per-narsingh', 'Narsingh Yadav won gold at the 2010 Commonwealth Games in which sport?', 'नरसिंह यादव ने 2010 राष्ट्रमंडल खेलों में किस खेल में स्वर्ण जीता?', 'Wrestling/कुश्ती', 'Boxing/मुक्केबाज़ी', 'Shooting/निशानेबाज़ी', 'Hockey/हॉकी'],
  ['film', 'per-nirahua', 'Dinesh Lal Yadav is better known by which name?', 'दिनेश लाल यादव किस नाम से मशहूर हैं?', 'Nirahua/निरहुआ', 'Khesari/खेसारी', 'Mr. 360/मिस्टर 360', 'Elvish/एल्विश'],
  ['film', 'per-rajpal', 'Which was the first film of actor Rajpal Yadav?', 'अभिनेता राजपाल यादव की पहली फ़िल्म कौन-सी थी?', 'Shool/शूल', 'Hungama/हंगामा', 'Jungle/जंगल', 'Kick 2/किक 2'],

  // Institutions
  ['institutions', 's-aiym', 'In which year was the All India Yadav Mahasabha founded?', 'अखिल भारतीय यादव महासभा की स्थापना किस वर्ष हुई?', '1924', '1857', '1947', '1969'],
  ['institutions', 's-ahir-college', 'Ahir College, started in 1945, is in which city?', '1945 में शुरू हुआ अहीर कॉलेज किस शहर में है?', 'Rewari/रेवाड़ी', 'Madurai/मदुरै', 'Patna/पटना', 'Etawah/इटावा'],
  ['institutions', 's-yadava-college', 'Yadava College, set up in 1969, is in which city of Tamil Nadu?', '1969 में बना यादव कॉलेज तमिलनाडु के किस शहर में है?', 'Madurai/मदुरै', 'Chennai/चेन्नई', 'Coimbatore/कोयंबटूर', 'Salem/सेलम'],
];

const text = pair => {
  const at = pair.indexOf('/');
  return at < 0 ? { en: pair, hi: pair } : { en: pair.slice(0, at), hi: pair.slice(at + 1) };
};

export const STARTER_QUESTIONS = Q.map(([topic, itemId, en, hi, ...options], i) => ({
  id: `qz-${topic}-${String(i + 1).padStart(3, '0')}`,
  topic,
  itemId,
  q: { en, hi },
  options: options.map(text),
  answer: 0, // the app shows the options in a different order to every player
  fact: { en: '', hi: '' },
  source: `YaduSetu app page "${itemId}"`,
}));
