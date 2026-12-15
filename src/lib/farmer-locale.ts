export const FARMER_LANGS = [
  { id: "en", short: "EN", name: "English" },
  { id: "sw", short: "SW", name: "Kiswahili" },
  { id: "trk", short: "TRK", name: "Ng'aturkana" },
  { id: "orm", short: "ORM", name: "Afaan Oromo" },
  { id: "am", short: "AM", name: "አማርኛ" },
] as const;

export type FarmerLang = (typeof FARMER_LANGS)[number]["id"];

export const LANG_STORAGE_KEY = "alma_farmer_lang";

const COPY: Record<
  FarmerLang,
  {
    after: string;
    todo: string;
    alma: string;
    dial: string;
    situation: string;
    youAre: string;
    youShould: string;
    gapTitle: string;
    myCrops: string;
    climateHere: string;
    getBetter: string;
    getHelp: string;
    talkAlma: string;
    almaListening: string;
    how: string;
    afterThis: string;
    markDone: string;
    alreadyDone: string;
    doneOf: (d: number, t: number) => string;
    stillTodo: string;
    allDone: string;
    typeInstead: string;
    speakHint: string;
    playVoice: string;
    loadingTitle: string;
    loadingBody: string;
    errorTitle: string;
    errorBody: string;
    retry: string;
    speakingIn: string;
    rainDrain: string;
    rainDam: string;
    rainJhub: string;
    rainOpenMeteo: string;
    helpSeeded: string;
    hazardWord: string;
    soilTitle: string;
    rainComingTitle: string;
    alsoPlant: string;
    calendarTitle: string;
    irrigationTitle: string;
    lifecycleTitle: string;
    plantMark: string;
    harvestMark: string;
    typicalMonth: string;
    doThis: string;
    hoeHint: string;
    yourPlot: string;
    readiness: string;
    signOn: string;
    signOff: string;
    signHonesty: string;
    signAnswerHint: string;
    signLastAnswer: string;
    signSend: string;
    signSpeak: string;
    signListening: string;
    signPlaceholder: string;
    signNext: string;
    signBefore: string;
    signAfter: string;
    signSos: string;
    signAlert: string;
    signAnswerLabel: string;
    signGuideSays: string;
    signYourAnswer: string;
    signYes: string;
    signNo: string;
    signPause: string;
    signPlay: string;
    signAgain: string;
    signSlower: string;
    signTapsHint: string;
    signLineOf: (n: number, total: number) => string;
    callAlma: string;
    endCall: string;
    callConnecting: string;
    callListening: string;
    callSpeaking: string;
    callVoiceOffline: string;
    callHonesty: string;
    speakAlma: string;
    speakAlmaHint: string;
    quickActions: string;
    askAlma: string;
    plotTip: string;
    elmaTitle: string;
    elmaHonesty: string;
    elmaPaper: string;
    elmaField: string;
    elmaPlotHelp: string;
    elmaUnknown: string;
    plotStatusUnknown: string;
    whyThisPlot: string;
    signOut: string;
  }
> = {
  en: {
    after: "Now",
    todo: "To do",
    alma: "Alma",
    dial: "Dial",
    situation: "What's happening here",
    youAre: "You are here",
    youShould: "You should be",
    gapTitle: "You are vs you should be",
    myCrops: "Your crops, animals, gear",
    climateHere: "Climate here",
    getBetter: "How to get closer to READY",
    getHelp: "Where to get help",
    talkAlma: "Talk to Alma",
    almaListening: "Alma is speaking…",
    how: "How to do it",
    afterThis: "When it is done",
    markDone: "I did this",
    alreadyDone: "What you have done",
    doneOf: (d, t) => `${d} done · ${t - d} still to do`,
    stillTodo: "Still to do",
    allDone: "All current actions are done.",
    typeInstead: "Type instead",
    speakHint: "Hold the mic — Alma talks so you don’t have to type.",
    playVoice: "Play Alma",
    loadingTitle: "Getting this week’s farm brief",
    loadingBody: "Rain from JHub Juja, then what to do. Stay on this screen.",
    errorTitle: "Could not load the farm brief",
    errorBody: "The engine did not answer. Check the connection, then try again. We will not invent rainfall.",
    retry: "Try again",
    speakingIn: "Language",
    rainDrain: "Rain and blocked drains, not a dam.",
    rainDam: "Rain can meet a dam pulse.",
    rainJhub: "Rain is JHub Conduit (JKUAT Juja).",
    rainOpenMeteo: "Rain is Open-Meteo at Juja. JHub did not answer.",
    helpSeeded: "Help offices are named, not a live KALRO API.",
    hazardWord: "Hazard",
    soilTitle: "Your soil",
    rainComingTitle: "If rain comes",
    alsoPlant: "What else can grow here",
    calendarTitle: "Crop calendar",
    irrigationTitle: "Water this week",
    lifecycleTitle: "Plant life",
    plantMark: "Plant",
    harvestMark: "Harvest",
    typicalMonth: "Typical for Juja this month — not your planting date.",
    doThis: "Do this",
    hoeHint: "When the hoe goes in easy and the soil does not smell sour, you can plant.",
    yourPlot: "Your plot",
    readiness: "Readiness",
    signOn: "Sign on",
    signOff: "Sign off",
    signHonesty:
      "Captions are the source of truth. Cartoon poses — not a live interpreter, not certified. ASL glosses (WLASL word-level), not Kenyan Sign Language. Seeking a Kenyan Sign partner. No How2Sign video.",
    signAnswerHint: "Answer in words. The caption is the question.",
    signLastAnswer: "Last answer",
    signSend: "Send answer",
    signSpeak: "Speak",
    signListening: "Listening…",
    signPlaceholder: "Yes / no / a short sentence",
    signNext: "Next question",
    signBefore: "Before",
    signAfter: "After",
    signSos: "SOS",
    signAlert: "Alert",
    signAnswerLabel: "Answer in words",
    signGuideSays: "The guide says",
    signYourAnswer: "Your answer",
    signYes: "Yes",
    signNo: "No",
    signPause: "Pause",
    signPlay: "Play",
    signAgain: "Again",
    signSlower: "Slower",
    signTapsHint: "Answers are taps. The camera stays off. The caption is the question.",
    signLineOf: (n, total) => `Line ${n} of ${total}`,
    callAlma: "Call Alma",
    endCall: "End call",
    callConnecting: "Connecting…",
    callListening: "Your turn — speak",
    callSpeaking: "Alma is speaking…",
    callVoiceOffline: "Voice is offline. Read her words. Not a live phone line.",
    callHonesty:
      "In-app call. Msingi Kenyan voice when it is on. Not Africa’s Talking on a handset.",
    speakAlma: "Speak with Alma",
    speakAlmaHint: "In-app call. Same Alma. Not a live phone line.",
    quickActions: "Quick actions",
    askAlma: "Ask Alma",
    plotTip: "Plot tip",
    elmaTitle: "County plans for this plot",
    elmaHonesty:
      "Seeded paper versus a walk of Juja farm roads. Not live IFMIS. Unknown stays unknown.",
    elmaPaper: "On paper",
    elmaField: "On the ground",
    elmaPlotHelp: "How it helps this plot",
    elmaUnknown: "Unknown",
    plotStatusUnknown: "Plot status unknown",
    whyThisPlot: "What this means here",
    signOut: "Sign out",
  },
  sw: {
    after: "Sasa",
    todo: "Kazi",
    alma: "Alma",
    dial: "Piga",
    situation: "Nini kinaendelea hapa",
    youAre: "Uko hapa",
    youShould: "Unapaswa kuwa",
    gapTitle: "Uko hapa na unapaswa kuwa",
    myCrops: "Mazao, wanyama, vifaa vyako",
    climateHere: "Hali ya hewa hapa",
    getBetter: "Jinsi ya kufika READY",
    getHelp: "Wapi kupata msaada",
    talkAlma: "Ongea na Alma",
    almaListening: "Alma anazungumza…",
    how: "Jinsi ya kufanya",
    afterThis: "Ikimalizika",
    markDone: "Nimefanya",
    alreadyDone: "Uliyofanya",
    doneOf: (d, t) => `${d} zimelika · ${t - d} bado`,
    stillTodo: "Bado",
    allDone: "Kazi zote za sasa zimelika.",
    typeInstead: "Andika",
    speakHint: "Bonyeza maikrofoni — Alma anazungumza, huna haja ya kuandika.",
    playVoice: "Sikiliza Alma",
    loadingTitle: "Tunatafuta taarifa ya shamba",
    loadingBody: "Mvua kutoka JHub Juja, kisha unachopaswa kufanya. Kaa kwenye skrini hii.",
    errorTitle: "Taarifa ya shamba haikupatikana",
    errorBody: "Injini haijajibu. Angalia mtandao, kisha jaribu tena. Hatuwezi kubuni mvua.",
    retry: "Jaribu tena",
    speakingIn: "Lugha",
    rainDrain: "Mvua na mifereji iliyoziba, si bwawa.",
    rainDam: "Mvua inaweza kukutana na pigo la bwawa.",
    rainJhub: "Mvua ni JHub Conduit (JKUAT Juja).",
    rainOpenMeteo: "Mvua ni Open-Meteo Juja. JHub haijajibu.",
    helpSeeded: "Ofisi za msaada zimetajwa — si API hai ya KALRO.",
    hazardWord: "Hatari",
    soilTitle: "Udongo wako",
    rainComingTitle: "Mvua ikija",
    alsoPlant: "Unaweza kupanda nini kingine",
    calendarTitle: "Kalenda ya mazao",
    irrigationTitle: "Maji wiki hii",
    lifecycleTitle: "Maisha ya mmea",
    plantMark: "Panda",
    harvestMark: "Vuna",
    typicalMonth: "Ya kawaida Juja mwezi huu — si siku ulipanda.",
    doThis: "Fanya hivi",
    hoeHint: "Jembe linapoingia rahisi na udongo haunuki, unaweza kupanda.",
    yourPlot: "Shamba lako",
    readiness: "Tayari",
    signOn: "Washa ishara",
    signOff: "Zima ishara",
    signHonesty:
      "Maelezo yaliyoandikwa ndiyo ukweli. Mchoro wa ishara — si mkalimani hai, si mwenye cheti. Gloss za ASL (maneno ya WLASL), si Lugha ya Ishara ya Kenya. Tunatafuta mshirika wa ishara ya Kenya. Hakuna video ya How2Sign.",
    signAnswerHint: "Jibu kwa maneno. Maelezo ndiyo swali.",
    signLastAnswer: "Jibu la mwisho",
    signSend: "Tuma jibu",
    signSpeak: "Sema",
    signListening: "Inasikiliza…",
    signPlaceholder: "Ndiyo / hapana / sentensi fupi",
    signNext: "Swali linalofuata",
    signBefore: "Kabla",
    signAfter: "Baada",
    signSos: "SOS",
    signAlert: "Tahadhari",
    signAnswerLabel: "Jibu kwa maneno",
    signGuideSays: "Mwongozo unasema",
    signYourAnswer: "Jibu lako",
    signYes: "Ndiyo",
    signNo: "Hapana",
    signPause: "Simamisha",
    signPlay: "Cheza",
    signAgain: "Tena",
    signSlower: "Polepole",
    signTapsHint: "Majibu ni kugusa. Kamera imezimwa. Maelezo ndiyo swali.",
    signLineOf: (n, total) => `Mstari ${n} kati ya ${total}`,
    callAlma: "Piga Alma",
    endCall: "Kata",
    callConnecting: "Inaunganisha…",
    callListening: "Zungumza sasa",
    callSpeaking: "Alma anaongea…",
    callVoiceOffline: "Sauti haiko. Soma maneno. Si simu hai.",
    callHonesty: "Simu ndani ya programu. Sauti ya Msingi ya Kenya inapowaka. Si simu ya Africa’s Talking.",
    speakAlma: "Ongea na Alma",
    speakAlmaHint: "Simu ndani ya programu. Alma yule yule. Si simu hai.",
    quickActions: "Vitendo vya haraka",
    askAlma: "Uliza Alma",
    plotTip: "Kidokezo cha shamba",
    elmaTitle: "Mipango ya kaunti kwa shamba hili",
    elmaHonesty:
      "Karatasi dhidi ya matembezi ya mashamba ya Juja. Si IFMIS hai. Tusichojua tunasema hatujui.",
    elmaPaper: "Kwenye karatasi",
    elmaField: "Uwanjani",
    elmaPlotHelp: "Inasaidiaje shamba hili",
    elmaUnknown: "Haijulikani",
    plotStatusUnknown: "Hali ya shamba haijulikani",
    whyThisPlot: "Maana yake hapa",
    signOut: "Toka",
  },
  trk: {
    after: "Now",
    todo: "To do",
    alma: "Alma",
    dial: "Dial",
    situation: "What's happening here",
    youAre: "You are here",
    youShould: "You should be",
    gapTitle: "You are vs you should be",
    myCrops: "Crops, animals, gear",
    climateHere: "Climate here",
    getBetter: "Toward READY",
    getHelp: "Where to get help",
    talkAlma: "Talk to Alma",
    almaListening: "Alma is speaking…",
    how: "How",
    afterThis: "When done",
    markDone: "I did this",
    alreadyDone: "Done",
    doneOf: (d, t) => `${d} / ${t}`,
    stillTodo: "Still to do",
    allDone: "All current actions are done.",
    typeInstead: "Type",
    speakHint: "Alma will speak in Ng'aturkana — tap the mic.",
    playVoice: "Play Alma",
    loadingTitle: "Getting this week’s farm brief",
    loadingBody: "Rain from JHub Juja, then what to do.",
    errorTitle: "Could not load the farm brief",
    errorBody: "The engine did not answer. Try again. We will not invent rainfall.",
    retry: "Try again",
    speakingIn: "Language",
    rainDrain: "Rain and blocked drains, not a dam.",
    rainDam: "Rain can meet a dam pulse.",
    rainJhub: "Rain is JHub Conduit (JKUAT Juja).",
    rainOpenMeteo: "Rain is Open-Meteo at Juja. JHub did not answer.",
    helpSeeded: "Help offices are named, not a live KALRO API.",
    hazardWord: "Hazard",
    soilTitle: "Your soil",
    rainComingTitle: "If rain comes",
    alsoPlant: "What else can grow here",
    calendarTitle: "Crop calendar",
    irrigationTitle: "Water this week",
    lifecycleTitle: "Plant life",
    plantMark: "Plant",
    harvestMark: "Harvest",
    typicalMonth: "Typical for Juja this month — not your planting date.",
    doThis: "Do this",
    hoeHint: "When the hoe goes in easy and the soil does not smell sour, you can plant.",
    yourPlot: "Your plot",
    readiness: "Readiness",
    signOn: "Sign on",
    signOff: "Sign off",
    signHonesty:
      "Captions are the source of truth. Cartoon poses — not a live interpreter, not certified. ASL glosses (WLASL word-level), not Kenyan Sign Language. Seeking a Kenyan Sign partner. No How2Sign video.",
    signAnswerHint: "Answer in words. The caption is the question.",
    signLastAnswer: "Last answer",
    signSend: "Send answer",
    signSpeak: "Speak",
    signListening: "Listening…",
    signPlaceholder: "Yes / no / a short sentence",
    signNext: "Next question",
    signBefore: "Before",
    signAfter: "After",
    signSos: "SOS",
    signAlert: "Alert",
    signAnswerLabel: "Answer in words",
    signGuideSays: "The guide says",
    signYourAnswer: "Your answer",
    signYes: "Yes",
    signNo: "No",
    signPause: "Pause",
    signPlay: "Play",
    signAgain: "Again",
    signSlower: "Slower",
    signTapsHint: "Answers are taps. The camera stays off. The caption is the question.",
    signLineOf: (n, total) => `Line ${n} of ${total}`,
    callAlma: "Call Alma",
    endCall: "End call",
    callConnecting: "Connecting…",
    callListening: "Your turn — speak",
    callSpeaking: "Alma is speaking…",
    callVoiceOffline: "Voice is offline. Read her words. Not a live phone line.",
    callHonesty:
      "In-app call. Msingi Kenyan voice when it is on. Not Africa’s Talking on a handset.",
    speakAlma: "Speak with Alma",
    speakAlmaHint: "In-app call. Same Alma. Not a live phone line.",
    quickActions: "Quick actions",
    askAlma: "Ask Alma",
    plotTip: "Plot tip",
    elmaTitle: "County plans for this plot",
    elmaHonesty:
      "Seeded paper versus a walk of Juja farm roads. Not live IFMIS. Unknown stays unknown.",
    elmaPaper: "On paper",
    elmaField: "On the ground",
    elmaPlotHelp: "How it helps this plot",
    elmaUnknown: "Unknown",
    plotStatusUnknown: "Plot status unknown",
    whyThisPlot: "What this means here",
    signOut: "Sign out",
  },
  orm: {
    after: "Amma",
    todo: "Hojii",
    alma: "Alma",
    dial: "Bilbila",
    situation: "Waan asitti ta'aa jiru",
    youAre: "As jirta",
    youShould: "Tahuun qabda",
    gapTitle: "As jirta fi tahuun qabda",
    myCrops: "Midhaan, horii, meeshaa",
    climateHere: "Haala qilleensaa",
    getBetter: "Gara READY",
    getHelp: "Eessa gargaarsa",
    talkAlma: "Alma waliin dubbadhu",
    almaListening: "Alma dubbachaa jirti…",
    how: "Akkamitti",
    afterThis: "Erga xumuramee",
    markDone: "Nan hojjedhe",
    alreadyDone: "Kan hojjetame",
    doneOf: (d, t) => `${d} / ${t}`,
    stillTodo: "Hafan",
    allDone: "Hojiiwwan ammaa xumuramanii jiru.",
    typeInstead: "Barreessi",
    speakHint: "Alma Afaan Oromootiin dubbatti — maayikiroofoonii tuqi.",
    playVoice: "Alma dhaggeeffadhu",
    loadingTitle: "Getting this week’s farm brief",
    loadingBody: "Rain from JHub Juja, then what to do.",
    errorTitle: "Could not load the farm brief",
    errorBody: "The engine did not answer. Try again. We will not invent rainfall.",
    retry: "Try again",
    speakingIn: "Afaan",
    rainDrain: "Rain and blocked drains, not a dam.",
    rainDam: "Rain can meet a dam pulse.",
    rainJhub: "Rain is JHub Conduit (JKUAT Juja).",
    rainOpenMeteo: "Rain is Open-Meteo at Juja. JHub did not answer.",
    helpSeeded: "Help offices are named, not a live KALRO API.",
    hazardWord: "Hazard",
    soilTitle: "Your soil",
    rainComingTitle: "If rain comes",
    alsoPlant: "What else can grow here",
    calendarTitle: "Crop calendar",
    irrigationTitle: "Water this week",
    lifecycleTitle: "Plant life",
    plantMark: "Plant",
    harvestMark: "Harvest",
    typicalMonth: "Typical for Juja this month — not your planting date.",
    doThis: "Do this",
    hoeHint: "When the hoe goes in easy and the soil does not smell sour, you can plant.",
    yourPlot: "Your plot",
    readiness: "Readiness",
    signOn: "Sign on",
    signOff: "Sign off",
    signHonesty:
      "Captions are the source of truth. Cartoon poses — not a live interpreter, not certified. ASL glosses (WLASL word-level), not Kenyan Sign Language. Seeking a Kenyan Sign partner. No How2Sign video.",
    signAnswerHint: "Answer in words. The caption is the question.",
    signLastAnswer: "Last answer",
    signSend: "Send answer",
    signSpeak: "Speak",
    signListening: "Listening…",
    signPlaceholder: "Yes / no / a short sentence",
    signNext: "Next question",
    signBefore: "Before",
    signAfter: "After",
    signSos: "SOS",
    signAlert: "Alert",
    signAnswerLabel: "Answer in words",
    signGuideSays: "The guide says",
    signYourAnswer: "Your answer",
    signYes: "Yes",
    signNo: "No",
    signPause: "Pause",
    signPlay: "Play",
    signAgain: "Again",
    signSlower: "Slower",
    signTapsHint: "Answers are taps. The camera stays off. The caption is the question.",
    signLineOf: (n, total) => `Line ${n} of ${total}`,
    callAlma: "Call Alma",
    endCall: "End call",
    callConnecting: "Connecting…",
    callListening: "Your turn — speak",
    callSpeaking: "Alma is speaking…",
    callVoiceOffline: "Voice is offline. Read her words. Not a live phone line.",
    callHonesty:
      "In-app call. Msingi Kenyan voice when it is on. Not Africa’s Talking on a handset.",
    speakAlma: "Speak with Alma",
    speakAlmaHint: "In-app call. Same Alma. Not a live phone line.",
    quickActions: "Quick actions",
    askAlma: "Ask Alma",
    plotTip: "Plot tip",
    elmaTitle: "County plans for this plot",
    elmaHonesty:
      "Seeded paper versus a walk of Juja farm roads. Not live IFMIS. Unknown stays unknown.",
    elmaPaper: "On paper",
    elmaField: "On the ground",
    elmaPlotHelp: "How it helps this plot",
    elmaUnknown: "Unknown",
    plotStatusUnknown: "Plot status unknown",
    whyThisPlot: "What this means here",
    signOut: "Sign out",
  },
  am: {
    after: "አሁን",
    todo: "ሥራ",
    alma: "አልማ",
    dial: "ደውል",
    situation: "እዚህ የሚሆነው",
    youAre: "እዚህ ነህ",
    youShould: "መሆን ያለብህ",
    gapTitle: "እዚህ ነህ እና መሆን ያለብህ",
    myCrops: "ሰብል፣ እንስሳ፣ መሣሪያ",
    climateHere: "የአየር ሁኔታ",
    getBetter: "ወደ READY",
    getHelp: "እርዳታ የት",
    talkAlma: "ከአልማ ተነጋገር",
    almaListening: "አልማ ትናገራለች…",
    how: "እንዴት",
    afterThis: "ሲጠናቀቅ",
    markDone: "አደረግሁት",
    alreadyDone: "የተጠናቀቀ",
    doneOf: (d, t) => `${d} / ${t}`,
    stillTodo: "ቀሪ",
    allDone: "ያሁኑ ሥራዎች ተጠናቀዋል።",
    typeInstead: "ጻፍ",
    speakHint: "አልማ በአማርኛ ትናገራለች — ማይክሮፎኑን ነካ።",
    playVoice: "አልማን አጫውት",
    loadingTitle: "Getting this week’s farm brief",
    loadingBody: "Rain from JHub Juja, then what to do.",
    errorTitle: "Could not load the farm brief",
    errorBody: "The engine did not answer. Try again. We will not invent rainfall.",
    retry: "Try again",
    speakingIn: "ቋንቋ",
    rainDrain: "Rain and blocked drains, not a dam.",
    rainDam: "Rain can meet a dam pulse.",
    rainJhub: "Rain is JHub Conduit (JKUAT Juja).",
    rainOpenMeteo: "Rain is Open-Meteo at Juja. JHub did not answer.",
    helpSeeded: "Help offices are named, not a live KALRO API.",
    hazardWord: "አደጋ",
    soilTitle: "Your soil",
    rainComingTitle: "If rain comes",
    alsoPlant: "What else can grow here",
    calendarTitle: "Crop calendar",
    irrigationTitle: "Water this week",
    lifecycleTitle: "Plant life",
    plantMark: "Plant",
    harvestMark: "Harvest",
    typicalMonth: "Typical for Juja this month — not your planting date.",
    doThis: "Do this",
    hoeHint: "When the hoe goes in easy and the soil does not smell sour, you can plant.",
    yourPlot: "Your plot",
    readiness: "Readiness",
    signOn: "Sign on",
    signOff: "Sign off",
    signHonesty:
      "Captions are the source of truth. Cartoon poses — not a live interpreter, not certified. ASL glosses (WLASL word-level), not Kenyan Sign Language. Seeking a Kenyan Sign partner. No How2Sign video.",
    signAnswerHint: "Answer in words. The caption is the question.",
    signLastAnswer: "Last answer",
    signSend: "Send answer",
    signSpeak: "Speak",
    signListening: "Listening…",
    signPlaceholder: "Yes / no / a short sentence",
    signNext: "Next question",
    signBefore: "Before",
    signAfter: "After",
    signSos: "SOS",
    signAlert: "Alert",
    signAnswerLabel: "Answer in words",
    signGuideSays: "The guide says",
    signYourAnswer: "Your answer",
    signYes: "Yes",
    signNo: "No",
    signPause: "Pause",
    signPlay: "Play",
    signAgain: "Again",
    signSlower: "Slower",
    signTapsHint: "Answers are taps. The camera stays off. The caption is the question.",
    signLineOf: (n, total) => `Line ${n} of ${total}`,
    callAlma: "Call Alma",
    endCall: "End call",
    callConnecting: "Connecting…",
    callListening: "Your turn — speak",
    callSpeaking: "Alma is speaking…",
    callVoiceOffline: "Voice is offline. Read her words. Not a live phone line.",
    callHonesty:
      "In-app call. Msingi Kenyan voice when it is on. Not Africa’s Talking on a handset.",
    speakAlma: "Speak with Alma",
    speakAlmaHint: "In-app call. Same Alma. Not a live phone line.",
    quickActions: "Quick actions",
    askAlma: "Ask Alma",
    plotTip: "Plot tip",
    elmaTitle: "County plans for this plot",
    elmaHonesty:
      "Seeded paper versus a walk of Juja farm roads. Not live IFMIS. Unknown stays unknown.",
    elmaPaper: "On paper",
    elmaField: "On the ground",
    elmaPlotHelp: "How it helps this plot",
    elmaUnknown: "Unknown",
    plotStatusUnknown: "Plot status unknown",
    whyThisPlot: "What this means here",
    signOut: "Sign out",
  },
};

export function farmerCopy(lang: FarmerLang) {
  return COPY[lang] || COPY.en;
}
