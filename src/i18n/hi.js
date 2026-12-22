// हिन्दी UI text. Same keys as en.js. Devanagari only: no Latin-script words, so TalkBack's Hindi voice reads it correctly.
export default {
  languageName: 'हिन्दी',
  languageChanged: 'हिन्दी चुनी गई',
  languageSwitchLabel: 'भाषा',

  appName: 'साथी',
  tagline: 'आपका सुलभता साथी',

  talk: {
    heading: 'बातचीत',
    inputLabel: 'जो कहना है, यहाँ लिखिए',
    placeholder: 'यहाँ लिखें…',
    speak: 'बोलें',
    stop: 'रोकें',
    showBig: 'बड़ा दिखाएँ',
    clear: 'मिटाएँ',
    phrasesHeading: 'तैयार वाक्य',
    speaking: 'बोला जा रहा है',
    cleared: 'लिखा हुआ मिटा दिया गया',
    emptyText: 'पहले कुछ लिखिए।',
    noSpeech: 'यह ब्राउज़र लिखे हुए को बोलकर नहीं सुना सकता।',
    noVoice: {
      en: 'इस फ़ोन में अंग्रेज़ी आवाज़ नहीं मिली। फ़ोन की सेटिंग खोलें, ‘टेक्स्ट-टू-स्पीच’ खोजें और अंग्रेज़ी आवाज़ डाउनलोड करें।',
      hi: 'इस फ़ोन में हिन्दी आवाज़ नहीं मिली। फ़ोन की सेटिंग खोलें, ‘टेक्स्ट-टू-स्पीच’ खोजें और हिन्दी आवाज़ डाउनलोड करें।',
    },
  },

  bigView: {
    label: 'बड़े अक्षरों में',
    close: 'बंद करें',
  },

  phrases: {
    hello: 'नमस्ते',
    thanks: 'धन्यवाद',
    yes: 'हाँ',
    no: 'नहीं',
    help: 'कृपया मेरी मदद कीजिए',
    cantSpeak: 'मैं बोलने में असमर्थ हूँ। कृपया मेरा लिखा पढ़िए।', // gender-neutral on purpose
    water: 'मुझे पानी चाहिए',
    toilet: 'शौचालय कहाँ है?',
    price: 'इसकी कीमत कितनी है?',
    wait: 'कृपया थोड़ा रुकिए',
    doctor: 'मुझे डॉक्टर चाहिए',
    emergency: { text: 'आपातकाल! कृपया 112 पर फ़ोन कीजिए', say: 'आपातकाल! कृपया एक एक दो पर फ़ोन कीजिए' },
  },
}
