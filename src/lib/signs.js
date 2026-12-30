// Sign mode: which Indian Sign Language (ISL) clip to show for which word.
//
// The clips are from the INCLUDE dataset (AI4Bharat, IIT Madras; CC BY 4.0): 262 single-word signs performed by
// Deaf students of St. Louis School for the Deaf, Adyar, Chennai. Each id below is a file in public/signs/<id>.mp4.
//
// `en` and `hi` list the words (and short phrases) that show the sign. English words are INCLUDE's own labels plus
// plain plurals and direct synonyms; the Hindi words are everyday equivalents written for Awaaz. Words with two
// meanings that need different signs are left out on purpose, so the app never shows a wrong sign:
//   English: "fall" (autumn / to fall), "flat" (in India usually an apartment), "light" (not heavy / a lamp),
//   "second" (of time / 2nd), "sign", "race", "mean" (unkind / to mean), "watch", "present", "work", "tablet",
//   "ship", "bike", "vote".
//   Hindi: "कल" (both yesterday and tomorrow), "वह"/"वो" (he, she or it), "काम" (job / task), "पता" (address / to
//   know), "जल्दी" (fast / early); "छोटा" shows "small", its usual meaning, not "short".
// Signs are shown word by word: ISL has its own word order and grammar, so this is not a translation.

export const SIGN_CATEGORIES = [
  'greetings', 'pronouns', 'people', 'jobs', 'places', 'home', 'clothes', 'colours', 'time', 'seasons',
  'adjectives', 'animals', 'electronics', 'transport', 'society',
]

// id: [category, English words, Hindi words, optional Hindi label for the sign list (when no Hindi word can be
// matched safely, e.g. "वह" could be he, she or it)]
const TABLE = {
  // Greetings
  hello: ['greetings', ['hello', 'hi'], ['नमस्ते', 'नमस्कार', 'हैलो']],
  'how-are-you': ['greetings', ['how are you'], ['आप कैसे हैं', 'आप कैसी हैं', 'तुम कैसे हो', 'तुम कैसी हो', 'कैसे हो', 'कैसी हो', 'क्या हाल है']],
  alright: ['greetings', ['alright', 'all right'], ['ठीक है', 'ठीक']],
  'good-morning': ['greetings', ['good morning'], ['सुप्रभात', 'शुभ प्रभात']],
  'good-afternoon': ['greetings', ['good afternoon'], ['शुभ दोपहर']],
  'good-evening': ['greetings', ['good evening'], ['शुभ संध्या']],
  'good-night': ['greetings', ['good night'], ['शुभ रात्रि']],
  'thank-you': ['greetings', ['thank you', 'thanks'], ['धन्यवाद', 'शुक्रिया']],
  pleased: ['greetings', ['pleased', 'glad'], ['खुशी हुई']],

  // Pronouns
  i: ['pronouns', ['i', 'me'], ['मैं', 'मुझे', 'मुझको']],
  you: ['pronouns', ['you'], ['आप', 'तुम', 'तू', 'आपको', 'तुम्हें']],
  he: ['pronouns', ['he', 'him'], [], 'वह (पुरुष)'],
  she: ['pronouns', ['she', 'her'], [], 'वह (महिला)'],
  it: ['pronouns', ['it'], ['यह', 'ये']],
  we: ['pronouns', ['we', 'us'], ['हम', 'हमें', 'हमको']],
  'you-plural': ['pronouns', ['you all', 'all of you'], ['आप लोग', 'तुम लोग', 'आप सब', 'तुम सब']],
  they: ['pronouns', ['they', 'them'], ['वे', 'वे लोग', 'वो लोग', 'उन्हें']],

  // People
  son: ['people', ['son', 'sons'], ['बेटा', 'बेटे', 'पुत्र']],
  daughter: ['people', ['daughter', 'daughters'], ['बेटी', 'बेटियाँ', 'पुत्री']],
  mother: ['people', ['mother', 'mom', 'mum', 'mummy'], ['माँ', 'मां', 'माता', 'मम्मी', 'अम्मा']],
  father: ['people', ['father', 'dad', 'papa'], ['पिता', 'पिताजी', 'पापा', 'बाबूजी']],
  parent: ['people', ['parent', 'parents'], ['माता-पिता', 'माँ-बाप']],
  baby: ['people', ['baby', 'babies'], ['बच्चा', 'शिशु']],
  man: ['people', ['man', 'men'], ['आदमी', 'पुरुष', 'मर्द']],
  woman: ['people', ['woman', 'women', 'lady'], ['औरत', 'महिला', 'स्त्री']],
  brother: ['people', ['brother', 'brothers'], ['भाई', 'भैया']],
  sister: ['people', ['sister', 'sisters'], ['बहन', 'बहनें', 'दीदी']],
  family: ['people', ['family', 'families'], ['परिवार', 'घरवाले']],
  grandfather: ['people', ['grandfather', 'grandpa'], ['दादा', 'दादाजी', 'नाना', 'नानाजी']],
  grandmother: ['people', ['grandmother', 'grandma'], ['दादी', 'दादीजी', 'नानी', 'नानीजी']],
  husband: ['people', ['husband'], ['पति']],
  wife: ['people', ['wife'], ['पत्नी']],
  king: ['people', ['king'], ['राजा']],
  queen: ['people', ['queen'], ['रानी']],
  president: ['people', ['president'], ['राष्ट्रपति']],
  neighbour: ['people', ['neighbour', 'neighbor', 'neighbours', 'neighbors'], ['पड़ोसी']],
  boy: ['people', ['boy', 'boys'], ['लड़का', 'लड़के']],
  girl: ['people', ['girl', 'girls'], ['लड़की', 'लड़कियाँ']],
  child: ['people', ['child', 'children', 'kid', 'kids'], ['बच्चे', 'बच्ची', 'बालक']],
  adult: ['people', ['adult', 'adults'], ['वयस्क']],
  friend: ['people', ['friend', 'friends'], ['दोस्त', 'मित्र', 'सहेली']],
  player: ['people', ['player', 'players'], ['खिलाड़ी']],
  crowd: ['people', ['crowd'], ['भीड़']],

  // Jobs
  teacher: ['jobs', ['teacher', 'teachers'], ['शिक्षक', 'अध्यापक', 'टीचर']],
  student: ['jobs', ['student', 'students'], ['छात्र', 'छात्रा', 'विद्यार्थी']],
  lawyer: ['jobs', ['lawyer', 'lawyers'], ['वकील']],
  doctor: ['jobs', ['doctor', 'doctors'], ['डॉक्टर', 'चिकित्सक']],
  patient: ['jobs', ['patient', 'patients'], ['मरीज़', 'रोगी']],
  waiter: ['jobs', ['waiter', 'waiters'], ['वेटर']],
  secretary: ['jobs', ['secretary'], ['सचिव']],
  priest: ['jobs', ['priest'], ['पुजारी']],
  police: ['jobs', ['police', 'policeman', 'policewoman'], ['पुलिस']],
  soldier: ['jobs', ['soldier', 'soldiers'], ['सैनिक', 'फ़ौजी']],
  artist: ['jobs', ['artist', 'artists'], ['कलाकार']],
  author: ['jobs', ['author', 'writer'], ['लेखक', 'लेखिका']],
  manager: ['jobs', ['manager'], ['प्रबंधक', 'मैनेजर']],
  reporter: ['jobs', ['reporter', 'journalist'], ['पत्रकार', 'रिपोर्टर']],
  actor: ['jobs', ['actor', 'actress'], ['अभिनेता', 'अभिनेत्री']],
  job: ['jobs', ['job', 'jobs'], ['नौकरी']],

  // Places
  city: ['places', ['city', 'cities'], ['शहर', 'नगर']],
  house: ['places', ['house', 'home'], ['घर', 'मकान']],
  'street-or-road': ['places', ['street', 'road'], ['सड़क', 'गली', 'रास्ता']],
  'train-station': ['places', ['train station', 'railway station', 'station'], ['स्टेशन', 'रेलवे स्टेशन']],
  restaurant: ['places', ['restaurant', 'hotel'], ['रेस्टोरेंट', 'होटल', 'ढाबा']],
  court: ['places', ['court'], ['अदालत', 'कचहरी']],
  school: ['places', ['school'], ['स्कूल', 'विद्यालय']],
  office: ['places', ['office'], ['दफ़्तर', 'ऑफ़िस', 'कार्यालय']],
  university: ['places', ['university', 'college'], ['विश्वविद्यालय', 'कॉलेज']],
  park: ['places', ['park'], ['पार्क', 'बगीचा']],
  'store-or-shop': ['places', ['shop', 'store', 'shops', 'stores'], ['दुकान']],
  library: ['places', ['library'], ['पुस्तकालय', 'लाइब्रेरी']],
  hospital: ['places', ['hospital'], ['अस्पताल', 'हॉस्पिटल']],
  temple: ['places', ['temple'], ['मंदिर']],
  market: ['places', ['market', 'bazaar'], ['बाज़ार', 'मार्केट']],
  india: ['places', ['india'], ['भारत', 'हिंदुस्तान', 'इंडिया']],
  ground: ['places', ['ground', 'playground'], ['मैदान']],
  bank: ['places', ['bank'], ['बैंक']],
  location: ['places', ['location', 'place'], ['जगह', 'स्थान']],

  // Home
  table: ['home', ['table'], ['मेज़', 'टेबल']],
  chair: ['home', ['chair', 'chairs'], ['कुर्सी']],
  bed: ['home', ['bed'], ['बिस्तर', 'पलंग']],
  dream: ['home', ['dream', 'dreams'], ['सपना', 'सपने']],
  window: ['home', ['window', 'windows'], ['खिड़की']],
  door: ['home', ['door', 'doors'], ['दरवाज़ा', 'दरवाज़े']],
  bedroom: ['home', ['bedroom'], ['सोने का कमरा', 'बेडरूम']],
  kitchen: ['home', ['kitchen'], ['रसोई', 'रसोईघर', 'किचन']],
  bathroom: ['home', ['bathroom', 'toilet', 'washroom'], ['बाथरूम', 'शौचालय', 'टॉयलेट', 'स्नानघर']],
  pencil: ['home', ['pencil'], ['पेंसिल']],
  pen: ['home', ['pen'], ['पेन', 'कलम']],
  photograph: ['home', ['photograph', 'photo', 'picture'], ['फ़ोटो', 'तस्वीर']],
  soap: ['home', ['soap'], ['साबुन']],
  book: ['home', ['book', 'books'], ['किताब', 'किताबें', 'पुस्तक']],
  page: ['home', ['page', 'pages'], ['पन्ना', 'पेज']],
  key: ['home', ['key', 'keys'], ['चाबी', 'चाभी']],
  paint: ['home', ['paint'], ['पेंट', 'रंगना']],
  letter: ['home', ['letter', 'letters'], ['चिट्ठी', 'पत्र']],
  paper: ['home', ['paper'], ['कागज़']],
  lock: ['home', ['lock'], ['ताला']],
  telephone: ['home', ['telephone', 'phone'], ['टेलीफ़ोन', 'फ़ोन']],
  bag: ['home', ['bag', 'bags'], ['थैला', 'बैग', 'झोला']],
  box: ['home', ['box', 'boxes'], ['डिब्बा', 'बक्सा']],
  gift: ['home', ['gift', 'gifts'], ['तोहफ़ा', 'उपहार']],
  card: ['home', ['card', 'cards'], ['कार्ड']],
  ring: ['home', ['ring'], ['अंगूठी']],
  tool: ['home', ['tool', 'tools'], ['औज़ार']],

  // Clothes
  hat: ['clothes', ['hat', 'cap'], ['टोपी']],
  dress: ['clothes', ['dress'], ['फ़्रॉक', 'ड्रेस']],
  suit: ['clothes', ['suit'], ['सूट']],
  skirt: ['clothes', ['skirt'], ['स्कर्ट', 'घाघरा']],
  shirt: ['clothes', ['shirt', 'shirts'], ['कमीज़', 'शर्ट']],
  't-shirt': ['clothes', ['t-shirt', 'tshirt', 't shirt'], ['टी-शर्ट', 'टीशर्ट']],
  pant: ['clothes', ['pant', 'pants', 'trousers'], ['पैंट', 'पतलून']],
  shoes: ['clothes', ['shoes', 'shoe'], ['जूते', 'जूता']],
  pocket: ['clothes', ['pocket'], ['जेब']],
  clothing: ['clothes', ['clothing', 'clothes'], ['कपड़े', 'कपड़ा']],

  // Colours
  red: ['colours', ['red'], ['लाल']],
  green: ['colours', ['green'], ['हरा', 'हरी', 'हरे']],
  blue: ['colours', ['blue'], ['नीला', 'नीली', 'नीले']],
  yellow: ['colours', ['yellow'], ['पीला', 'पीली', 'पीले']],
  brown: ['colours', ['brown'], ['भूरा', 'भूरी', 'भूरे']],
  pink: ['colours', ['pink'], ['गुलाबी']],
  orange: ['colours', ['orange'], ['नारंगी', 'संतरी']],
  black: ['colours', ['black'], ['काला', 'काली', 'काले']],
  white: ['colours', ['white'], ['सफ़ेद']],
  grey: ['colours', ['grey', 'gray'], ['स्लेटी', 'धूसर']],
  colour: ['colours', ['colour', 'color', 'colours', 'colors'], ['रंग']],

  // Days and time
  sunday: ['time', ['sunday'], ['रविवार', 'इतवार']],
  monday: ['time', ['monday'], ['सोमवार']],
  tuesday: ['time', ['tuesday'], ['मंगलवार']],
  wednesday: ['time', ['wednesday'], ['बुधवार']],
  thursday: ['time', ['thursday'], ['गुरुवार', 'बृहस्पतिवार']],
  friday: ['time', ['friday'], ['शुक्रवार']],
  saturday: ['time', ['saturday'], ['शनिवार']],
  today: ['time', ['today'], ['आज']],
  tomorrow: ['time', ['tomorrow'], ['आने वाला कल']],
  yesterday: ['time', ['yesterday'], ['बीता कल', 'बीते कल']],
  week: ['time', ['week', 'weeks'], ['हफ़्ता', 'हफ़्ते', 'सप्ताह']],
  month: ['time', ['month', 'months'], ['महीना', 'महीने']],
  year: ['time', ['year', 'years'], ['साल', 'वर्ष']],
  hour: ['time', ['hour', 'hours'], ['घंटा', 'घंटे']],
  minute: ['time', ['minute', 'minutes'], ['मिनट']],
  second: ['time', ['seconds'], ['सेकंड']],
  morning: ['time', ['morning'], ['सुबह', 'सवेरा']],
  afternoon: ['time', ['afternoon'], ['दोपहर']],
  evening: ['time', ['evening'], ['शाम']],
  night: ['time', ['night'], ['रात']],
  time: ['time', ['time'], ['समय', 'वक़्त']],

  // Seasons
  summer: ['seasons', ['summer'], ['गर्मी', 'गर्मियाँ', 'गरमी']],
  spring: ['seasons', ['spring'], ['वसंत', 'बसंत']],
  winter: ['seasons', ['winter'], ['सर्दी', 'सर्दियाँ', 'जाड़ा']],
  fall: ['seasons', ['autumn'], ['पतझड़']],
  monsoon: ['seasons', ['monsoon', 'rainy season'], ['बरसात', 'मानसून']],
  season: ['seasons', ['season', 'seasons'], ['मौसम', 'ऋतु']],

  // Adjectives
  loud: ['adjectives', ['loud'], ['ज़ोर से', 'तेज़ आवाज़']],
  quiet: ['adjectives', ['quiet'], ['शांत', 'चुप']],
  happy: ['adjectives', ['happy'], ['खुश', 'प्रसन्न']],
  sad: ['adjectives', ['sad'], ['दुखी', 'उदास']],
  beautiful: ['adjectives', ['beautiful', 'pretty'], ['सुंदर', 'खूबसूरत']],
  ugly: ['adjectives', ['ugly'], ['बदसूरत']],
  deaf: ['adjectives', ['deaf'], ['बधिर', 'बहरा', 'बहरी']],
  blind: ['adjectives', ['blind'], ['नेत्रहीन', 'अंधा', 'अंधी', 'दृष्टिहीन']],
  nice: ['adjectives', ['nice'], ['बढ़िया']],
  rich: ['adjectives', ['rich'], ['अमीर', 'धनी']],
  poor: ['adjectives', ['poor'], ['गरीब']],
  thick: ['adjectives', ['thick'], ['मोटा', 'मोटी']],
  thin: ['adjectives', ['thin'], ['पतला', 'पतली']],
  expensive: ['adjectives', ['expensive', 'costly'], ['महँगा', 'महंगा', 'महँगी', 'महंगी']],
  cheap: ['adjectives', ['cheap'], ['सस्ता', 'सस्ती']],
  curved: ['adjectives', ['curved'], ['टेढ़ा', 'मुड़ा हुआ']],
  male: ['adjectives', ['male'], ['नर']],
  female: ['adjectives', ['female'], ['मादा']],
  tight: ['adjectives', ['tight'], ['तंग', 'कसा']],
  loose: ['adjectives', ['loose'], ['ढीला', 'ढीली']],
  high: ['adjectives', ['high'], ['ऊँचा', 'ऊंचा', 'ऊँची']],
  low: ['adjectives', ['low'], ['नीचा', 'नीची']],
  soft: ['adjectives', ['soft'], ['नरम', 'मुलायम']],
  hard: ['adjectives', ['hard'], ['सख़्त', 'कड़ा']],
  deep: ['adjectives', ['deep'], ['गहरा', 'गहरी']],
  shallow: ['adjectives', ['shallow'], ['उथला']],
  clean: ['adjectives', ['clean'], ['साफ़', 'स्वच्छ']],
  dirty: ['adjectives', ['dirty'], ['गंदा', 'गंदी', 'मैला']],
  strong: ['adjectives', ['strong'], ['मज़बूत', 'ताकतवर']],
  weak: ['adjectives', ['weak'], ['कमज़ोर']],
  dead: ['adjectives', ['dead'], ['मरा हुआ', 'मृत']],
  alive: ['adjectives', ['alive'], ['ज़िंदा', 'जीवित']],
  heavy: ['adjectives', ['heavy'], ['भारी']],
  light: ['adjectives', ['lightweight'], ['हल्का', 'हल्की']],
  famous: ['adjectives', ['famous'], ['मशहूर', 'प्रसिद्ध']],
  long: ['adjectives', ['long'], ['लंबा', 'लंबी']],
  short: ['adjectives', ['short'], ['नाटा', 'नाटी']],
  tall: ['adjectives', ['tall'], ['ऊँचे कद का', 'ऊँचे कद की'], 'ऊँचे कद का'],
  wide: ['adjectives', ['wide'], ['चौड़ा', 'चौड़ी']],
  narrow: ['adjectives', ['narrow'], ['सँकरा', 'संकरा', 'तंग गली']],
  'big-large': ['adjectives', ['big', 'large'], ['बड़ा', 'बड़ी', 'बड़े']],
  'small-little': ['adjectives', ['small', 'little'], ['छोटा', 'छोटी', 'छोटे', 'नन्हा']],
  slow: ['adjectives', ['slow', 'slowly'], ['धीमा', 'धीरे', 'धीमी']],
  fast: ['adjectives', ['fast', 'quick', 'quickly'], ['तेज़']],
  hot: ['adjectives', ['hot'], ['गरम', 'गर्म']],
  cold: ['adjectives', ['cold'], ['ठंडा', 'ठंडी', 'ठंड']],
  warm: ['adjectives', ['warm'], ['गुनगुना']],
  cool: ['adjectives', ['cool'], ['शीतल']],
  new: ['adjectives', ['new'], ['नया', 'नई', 'नए']],
  old: ['adjectives', ['old'], ['पुराना', 'पुरानी', 'पुराने', 'बूढ़ा', 'बूढ़ी']],
  young: ['adjectives', ['young'], ['जवान', 'युवा']],
  good: ['adjectives', ['good'], ['अच्छा', 'अच्छी', 'अच्छे']],
  bad: ['adjectives', ['bad'], ['बुरा', 'बुरी', 'खराब', 'ख़राब']],
  wet: ['adjectives', ['wet'], ['गीला', 'गीली']],
  dry: ['adjectives', ['dry'], ['सूखा', 'सूखी']],
  sick: ['adjectives', ['sick', 'ill', 'unwell'], ['बीमार']],
  healthy: ['adjectives', ['healthy'], ['स्वस्थ', 'तंदुरुस्त']],
  mean: ['adjectives', ['unkind', 'cruel'], ['निर्दयी']],

  // Animals
  dog: ['animals', ['dog', 'dogs'], ['कुत्ता', 'कुत्ते']],
  cat: ['animals', ['cat', 'cats'], ['बिल्ली']],
  fish: ['animals', ['fish'], ['मछली']],
  bird: ['animals', ['bird', 'birds'], ['चिड़िया', 'पक्षी']],
  cow: ['animals', ['cow', 'cows'], ['गाय']],
  mouse: ['animals', ['mouse', 'mice', 'rat'], ['चूहा', 'चूहे']],
  horse: ['animals', ['horse', 'horses'], ['घोड़ा', 'घोड़े']],
  animal: ['animals', ['animal', 'animals'], ['जानवर', 'पशु']],

  // Electronics
  clock: ['electronics', ['clock'], ['घड़ी']],
  lamp: ['electronics', ['lamp'], ['लैंप', 'दीया']],
  fan: ['electronics', ['fan'], ['पंखा']],
  'cell-phone': ['electronics', ['cell phone', 'mobile', 'mobile phone', 'cellphone'], ['मोबाइल']],
  computer: ['electronics', ['computer'], ['कंप्यूटर']],
  laptop: ['electronics', ['laptop'], ['लैपटॉप']],
  screen: ['electronics', ['screen'], ['स्क्रीन']],
  camera: ['electronics', ['camera'], ['कैमरा']],
  television: ['electronics', ['television', 'tv'], ['टीवी', 'टेलीविज़न']],
  radio: ['electronics', ['radio'], ['रेडियो']],

  // Transport
  train: ['transport', ['train', 'trains'], ['ट्रेन', 'रेलगाड़ी', 'रेल']],
  plane: ['transport', ['plane', 'aeroplane', 'airplane', 'flight'], ['हवाई जहाज़', 'जहाज़', 'विमान']],
  car: ['transport', ['car', 'cars'], ['कार', 'गाड़ी']],
  truck: ['transport', ['truck', 'lorry'], ['ट्रक']],
  bicycle: ['transport', ['bicycle', 'cycle'], ['साइकिल']],
  bus: ['transport', ['bus', 'buses'], ['बस']],
  boat: ['transport', ['boat', 'boats'], ['नाव', 'कश्ती']],
  'train-ticket': ['transport', ['train ticket', 'ticket'], ['टिकट']],
  transportation: ['transport', ['transportation', 'transport', 'vehicle'], ['वाहन', 'परिवहन']],

  // Society
  religion: ['society', ['religion'], ['धर्म']],
  death: ['society', ['death'], ['मौत', 'मृत्यु']],
  medicine: ['society', ['medicine', 'medicines'], ['दवा', 'दवाई', 'दवाएँ', 'दवाइयाँ']],
  money: ['society', ['money', 'cash'], ['पैसा', 'पैसे', 'रुपया', 'रुपये']],
  bill: ['society', ['bill'], ['बिल']],
  marriage: ['society', ['marriage', 'wedding'], ['शादी', 'विवाह']],
  team: ['society', ['team'], ['टीम']],
  'race-ethnicity': ['society', ['ethnicity'], ['नस्ल']],
  technology: ['society', ['technology'], ['तकनीक', 'टेक्नोलॉजी']],
  energy: ['society', ['energy'], ['ऊर्जा']],
  war: ['society', ['war'], ['युद्ध', 'लड़ाई', 'जंग']],
  peace: ['society', ['peace'], ['शांति']],
  attack: ['society', ['attack'], ['हमला']],
  election: ['society', ['election', 'elections'], ['चुनाव']],
  newspaper: ['society', ['newspaper'], ['अख़बार', 'समाचार पत्र']],
  gun: ['society', ['gun'], ['बंदूक']],
  sport: ['society', ['sport', 'sports', 'game'], ['खेल']],
  exercise: ['society', ['exercise'], ['व्यायाम', 'कसरत']],
  ball: ['society', ['ball'], ['गेंद']],
  price: ['society', ['price', 'cost'], ['कीमत', 'दाम']],
  sign: ['society', ['signboard'], ['साइनबोर्ड']],
  science: ['society', ['science'], ['विज्ञान']],
  god: ['society', ['god'], ['भगवान', 'ईश्वर', 'अल्लाह', 'प्रभु']],
}

export const SIGNS = Object.fromEntries(
  Object.entries(TABLE).map(([id, [category, en, hi, hiLabel]]) => [id, { id, category, en, hi, hiLabel }]),
)

export const signUrl = (id) => `/signs/${id}.mp4`

/**
 * Lower case; Unicode NFC; Hindi nukta and chandrabindu folded (ज़ = ज, ँ = ं) so either spelling matches;
 * curly apostrophes made straight.
 */
export function normaliseWord(word) {
  return String(word)
    .normalize('NFC')
    .toLowerCase()
    .replace(/\u093C/g, '') // nukta
    .replace(/\u0901/g, '\u0902') // chandrabindu → anusvara
    .replace(/[’‘]/g, "'")
}

// Split text into words, keeping each word's original spelling for display. Punctuation separates words
// (but hyphens and apostrophes inside a word stay: "t-shirt", "don't").
export function words(text) {
  return String(text).match(/[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu) ?? []
}

// phrase (normalised words joined by one space) → sign id
const LOOKUP = new Map()
let LONGEST = 1
for (const s of Object.values(SIGNS)) {
  for (const p of [...s.en, ...s.hi]) {
    const key = words(p).map(normaliseWord).join(' ')
    if (LOOKUP.has(key) && LOOKUP.get(key) !== s.id) throw new Error(`"${p}" is listed for two signs`)
    LOOKUP.set(key, s.id)
    LONGEST = Math.max(LONGEST, key.split(' ').length)
  }
}

// English: also try a plain singular ("tickets" → "ticket", "buses" → "bus", "cities" → "city", "teacher's").
function englishForms(w) {
  const out = [w]
  if (w.endsWith("'s")) out.push(w.slice(0, -2))
  if (/^[a-z]+$/.test(w)) {
    if (w.endsWith('ies') && w.length > 4) out.push(`${w.slice(0, -3)}y`)
    if (w.endsWith('es') && w.length > 3) out.push(w.slice(0, -2))
    if (w.endsWith('s') && !w.endsWith('ss') && w.length > 3) out.push(w.slice(0, -1))
  }
  return out
}

const lookup = (key) => LOOKUP.get(key) ?? null

/**
 * Turn a sentence into a list of steps: { text, sign } where sign is a sign id, or null when there's no sign for
 * that word. Longest phrase first ("good morning" is one sign, "thank you" is one sign), left to right.
 */
export function toSigns(text) {
  const ws = words(text)
  const norm = ws.map(normaliseWord)
  const steps = []
  for (let i = 0; i < ws.length; ) {
    let found = null
    for (let n = Math.min(LONGEST, ws.length - i); n >= 1 && !found; n--) {
      const key = norm.slice(i, i + n).join(' ')
      let id = lookup(key)
      if (!id && n === 1) id = englishForms(key).map(lookup).find(Boolean) ?? null
      if (id) found = { text: ws.slice(i, i + n).join(' '), sign: id, n }
    }
    if (found) {
      steps.push({ text: found.text, sign: found.sign })
      i += found.n
    } else {
      steps.push({ text: ws[i], sign: null })
      i += 1
    }
  }
  return steps
}

/** How many words of a sentence have a sign: { signed, total }. */
export function coverage(steps) {
  return { signed: steps.filter((s) => s.sign).length, total: steps.length }
}

// Credit shown under Sign mode (CC BY 4.0 asks for attribution). Proper names stay in English.
export const SIGN_CREDIT = {
  school: 'St. Louis School for the Deaf, Adyar, Chennai',
  dataset: 'INCLUDE',
  authors: 'Advaith Sridhar, Rohith Gandhi Ganesan, Pratyush Kumar, Mitesh Khapra (AI4Bharat, IIT Madras)',
  license: 'CC BY 4.0',
  url: 'https://zenodo.org/records/4010759',
}

/** The words to show for a sign in a list, in the app language (falls back to English when there's no Hindi word). */
export function signLabel(id, lang) {
  const s = SIGNS[id]
  if (lang === 'hi' && (s.hiLabel || s.hi.length)) return { text: s.hiLabel ?? s.hi[0], lang: 'hi' }
  const en = s.en[0]
  return { text: en.charAt(0).toUpperCase() + en.slice(1), lang: 'en' }
}
