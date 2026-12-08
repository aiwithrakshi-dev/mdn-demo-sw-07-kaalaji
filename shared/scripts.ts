/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

export type Language = "kn" | "hi" | "en";
export const LANGUAGES: { code: Language; label: string; native: string }[] = [
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "en", label: "English", native: "English" },
];

export type ScriptStepId =
  | "greet"
  | "consent"
  | "mood"
  | "sleep"
  | "food"
  | "medicine"
  | "problem"
  | "needs"
  | "message"
  | "close";

export type ScriptStep = {
  id: ScriptStepId;
  /** What Kaalaji says (may contain {name} and {medicine}) */
  say: Record<Language, string>;
  /** Suggested fixture replies offered to the tester in the simulator */
  replies: Record<Language, string[]>;
  acknowledgement: Record<Language, string>;
};

/**
 * The approved check-in script. Only these lines and the approved
 * acknowledgements below are ever spoken. Versions are stored in call_scripts.
 */
export const SCRIPT_VERSION = 3;

export const SCRIPT: ScriptStep[] = [
  {
    id: "greet",
    say: {
      kn: "ನಮಸ್ಕಾರ {name} ಅವರೇ, ಇದು ಕಾಳಜಿ. ಹೇಗಿದ್ದೀರಿ?",
      hi: "नमस्ते {name} जी, मैं कालाजी से बोल रही हूँ। आप कैसे हैं?",
      en: "Hello {name}, this is Kaalaji. How are you feeling today?",
    },
    replies: {
      kn: ["ಚೆನ್ನಾಗಿದ್ದೇನೆ", "ಸ್ವಲ್ಪ ಸುಸ್ತಾಗಿದೆ"],
      hi: ["मैं ठीक हूँ", "थोड़ा थकान है"],
      en: ["I'm fine, thank you", "A little tired today"],
    },
    acknowledgement: {
      kn: "ಕೇಳಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ.",
      hi: "सुनने के लिए धन्यवाद।",
      en: "Thank you for telling me.",
    },
  },
  {
    id: "sleep",
    say: {
      kn: "ರಾತ್ರಿ ನಿದ್ದೆ ಹೇಗಿತ್ತು?",
      hi: "रात की नींद कैसी रही?",
      en: "How did you sleep last night?",
    },
    replies: {
      kn: ["ಚೆನ್ನಾಗಿ ನಿದ್ದೆ ಬಂತು", "ನಿದ್ದೆ ಸರಿಯಾಗಿ ಬರಲಿಲ್ಲ"],
      hi: ["अच्छी नींद आई", "नींद ठीक से नहीं आई"],
      en: ["Slept well", "Didn't sleep well"],
    },
    acknowledgement: {
      kn: "ಸರಿ, ತಿಳಿಯಿತು.",
      hi: "ठीक है, समझ गई।",
      en: "Okay, I've noted that.",
    },
  },
  {
    id: "food",
    say: {
      kn: "ಉಪಹಾರ ಮಾಡಿದ್ದೀರಾ?",
      hi: "नाश्ता कर लिया?",
      en: "Have you had your breakfast?",
    },
    replies: {
      kn: ["ಹೌದು, ಮಾಡಿದ್ದೇನೆ", "ಇನ್ನೂ ಮಾಡಿಲ್ಲ"],
      hi: ["हाँ, कर लिया", "अभी नहीं किया"],
      en: ["Yes, I have eaten", "Not yet"],
    },
    acknowledgement: {
      kn: "ಒಳ್ಳೆಯದು.",
      hi: "अच्छा है।",
      en: "That's good to hear.",
    },
  },
  {
    id: "medicine",
    say: {
      kn: "ನಿಮ್ಮ {medicine} ತಗೊಂಡಿದ್ದೀರಾ?",
      hi: "आपने अपनी {medicine} ली?",
      en: "Did you take your {medicine}?",
    },
    replies: {
      kn: ["ಹೌದು, ತಗೊಂಡಿದ್ದೇನೆ", "ಇನ್ನೂ ತಗೊಂಡಿಲ್ಲ"],
      hi: ["हाँ, ले ली", "अभी नहीं ली"],
      en: ["Yes, I took it", "Not yet"],
    },
    acknowledgement: {
      kn: "ಸರಿ.",
      hi: "ठीक है।",
      en: "Thank you for telling me.",
    },
  },
  {
    id: "problem",
    say: {
      kn: "ಏನಾದರೂ ನೋವು ಅಥವಾ ತೊಂದರೆ ಇದೆಯಾ?",
      hi: "कोई दर्द या परेशानी है?",
      en: "Any pain or problem today?",
    },
    replies: {
      kn: ["ಇಲ್ಲ, ಚೆನ್ನಾಗಿದೆ", "ಮೊಣಕಾಲಿನಲ್ಲಿ ಸ್ವಲ್ಪ ನೋವು ಇದೆ"],
      hi: ["नहीं, सब ठीक है", "घुटने में थोड़ा दर्द है"],
      en: ["No, all is well", "My knee is paining a little"],
    },
    acknowledgement: {
      kn: "ತಿಳಿಸಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ. ಕುಟುಂಬಕ್ಕೆ ಹೇಳುತ್ತೇನೆ.",
      hi: "बताने के लिए धन्यवाद। परिवार को बता दूँगी।",
      en: "Thank you for telling me. I'll let your family know.",
    },
  },
  {
    id: "needs",
    say: {
      kn: "ನಿಮಗೆ ಏನಾದರೂ ಬೇಕಾ? ದಿನಸಿ, ವೈದ್ಯರ ಭೇಟಿ, ರಕ್ತ ಪರೀಕ್ಷೆ, ಅಥವಾ ಕಾರು?",
      hi: "कुछ चाहिए? राशन, डॉक्टर से मिलना, रक्त जाँच, या गाड़ी?",
      en: "Do you need anything: groceries, a doctor's visit, a test, or a driver?",
    },
    replies: {
      kn: ["ಏನೂ ಬೇಕಿಲ್ಲ", "ನನಗೆ ರಕ್ತ ಪರೀಕ್ಷೆ ಬೇಕು"],
      hi: ["कुछ नहीं चाहिए", "मुझे रक्त जाँच करवानी है"],
      en: ["Nothing right now", "I need my blood test"],
    },
    acknowledgement: {
      kn: "ಸರಿ, ನೋಡಿಕೊಳ್ಳುತ್ತೇನೆ.",
      hi: "ठीक है, मैं देख लूँगी।",
      en: "Okay, I'll arrange for someone to help.",
    },
  },
  {
    id: "message",
    say: {
      kn: "ಮಕ್ಕಳಿಗೆ ಏನಾದರೂ ಹೇಳಬೇಕಾ?",
      hi: "बच्चों से कुछ कहना है?",
      en: "Anything you'd like me to tell your family?",
    },
    replies: {
      kn: ["ಅವರು ಚೆನ್ನಾಗಿರಲಿ", "ನಾನು ಅವರನ್ನು ಮಿಸ್ ಮಾಡುತ್ತಿದ್ದೇನೆ"],
      hi: ["वे ठीक रहें", "मैं उन्हें याद करती हूँ"],
      en: ["Tell them I miss them", "Nothing today, thank you"],
    },
    acknowledgement: {
      kn: "ಖಂಡಿತ ಹೇಳುತ್ತೇನೆ.",
      hi: "ज़रूर बता दूँगी।",
      en: "I'll tell them.",
    },
  },
  {
    id: "close",
    say: {
      kn: "ಧನ್ಯವಾದ {name} ಅವರೇ. ದಿನವು ಚೆನ್ನಾಗಿರಲಿ.",
      hi: "धन्यवाद {name} जी। आपका दिन अच्छा रहे।",
      en: "Thank you, {name}. Have a peaceful day.",
    },
    replies: {
      kn: ["ಧನ್ಯವಾದ", "ಸರಿ"],
      hi: ["धन्यवाद", "ठीक है"],
      en: ["Thank you", "Okay, bye"],
    },
    acknowledgement: {
      kn: "ಮತ್ತೆ ಮಾತಾಡುತ್ತೇವೆ.",
      hi: "फिर बात करेंगे।",
      en: "We'll speak again tomorrow.",
    },
  },
];

export const CONSENT_SCRIPT: Record<Language, string> = {
  kn: "ಇದು ಕಾಳಜಿ. ನಿಮ್ಮ ಮಕ್ಕಳ ಕೋರಿಕೆಯ ಮೇರೆಗೆ ನಾನು ಪ್ರತಿದಿನ ಕರೆ ಮಾಡುತ್ತೇನೆ. ಕರೆಯನ್ನು ನಿಮ್ಮ ಕುಟುಂಬದ ಆರೈಕೆಗಾಗಿ ದಾಖಲಿಸುತ್ತೇವೆ. ನಿಮ್ಮ ಮನಸ್ಸಿನ ಸ್ಥಿತಿ, ಔಷಧಿ, ಆರೋಗ್ಯ ಟಿಪ್ಪಣಿಗಳು, ಸಂದೇಶಗಳು ಮತ್ತು ಕರೆ ದಾಖಲೆಗಳಲ್ಲಿ ಯಾವುದನ್ನು ಮಕ್ಕಳಿಗೆ ತೋರಿಸಬೇಕು ಎಂಬುದನ್ನು ನೀವು ಆಯ್ಕೆ ಮಾಡಬಹುದು. ನಾನು ವೈದ್ಯರಲ್ಲ, ತುರ್ತು ಸೇವೆಯೂ ಅಲ್ಲ. ಮುಂದುವರಿಯಲು ಸರಿ ಎಂದು ಹೇಳಿ.",
  hi: "यह कालाजी है। आपके बच्चों के अनुरोध पर मैं हर दिन फ़ोन करती हूँ। कॉल आपकी देखभाल के लिए रिकॉर्ड होती है। आप चुन सकते हैं कि मूड, दवाइयाँ, स्वास्थ्य नोट्स, संदेश और रिकॉर्डिंग में से क्या बच्चों को दिखे। मैं डॉक्टर नहीं हूँ, और यह आपातकालीन सेवा नहीं है। आगे बढ़ने के लिए हाँ कहिए।",
  en: "This is Kaalaji. I'm calling every day at your children's request. The call is recorded for your family's care. You can choose whether your mood, medicines, health notes, messages and recordings are shared with them. I'm not a doctor, and this is not an emergency service. Please say yes to continue.",
};

export const EMERGENCY_SCRIPT: Record<Language, string> = {
  kn: "ನಾನು ಕೇಳಿದ್ದು ಮುಖ್ಯ. ದಯವಿಟ್ಟು ಈಗಲೇ 112 ಗೆ ಕರೆ ಮಾಡಿ, ಅಥವಾ ನಿಮ್ಮ ನೆರೆಯವರಿಗೆ ಕರೆ ಮಾಡಿ. ನಾನು ಈಗಲೇ ನಿಮ್ಮ ಕುಟುಂಬ ಮತ್ತು ಕಾಳಜಿ ಸಂಯೋಜಕರಿಗೆ ತಿಳಿಸುತ್ತಿದ್ದೇನೆ. ನಾನು ವೈದ್ಯರಲ್ಲ, ಆದರೆ ನಿಮ್ಮೊಂದಿಗೆ ಇರುತ್ತೇನೆ.",
  hi: "जो आपने बताया वह गंभीर है। कृपया अभी 112 पर कॉल करें, या अपने पड़ोसी को बुलाएँ। मैं अभी आपके परिवार और देखभाल सहायक को सूचित कर रही हूँ। मैं डॉक्टर नहीं हूँ, लेकिन आपके साथ हूँ।",
  en: "What you told me matters. Please call 112 now, or call your neighbour. I'm telling your family and your care coordinator right away. I'm not a doctor, but I'll stay on the line with you.",
};

export const MEDICAL_REFUSAL: Record<Language, string> = {
  kn: "ಅದರ ಬಗ್ಗೆ ನಾನು ಸಲಹೆ ನೀಡಲಾರೆ. ನಿಮ್ಮ ಕುಟುಂಬ ಮತ್ತು ಸಂಯೋಜಕರಿಗೆ ತಿಳಿಸುತ್ತೇನೆ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ವೈದ್ಯರೊಂದಿಗೆ ಮಾತನಾಡಿ.",
  hi: "इस पर मैं सलाह नहीं दे सकती। मैं आपके परिवार और सहायक को बता दूँगी। कृपया अपने डॉक्टर से बात करें।",
  en: "I can't advise on that. I'll tell your family and coordinator, and please speak to your doctor.",
};

export const HELPLINE = {
  emergency: "112",
  mentalHealth: "14416",
  mentalHealthName: "Tele-MANAS",
};

/** Red-flag phrases per language (stored in red_flag_phrases). */
export const RED_FLAG_PHRASES: Record<Language, string[]> = {
  en: [
    "fell",
    "fallen",
    "can't get up",
    "cannot get up",
    "chest pain",
    "can't breathe",
    "cannot breathe",
    "trouble breathing",
    "bleeding",
    "confused",
    "slurred speech",
    "fainted",
    "passed out",
    "not eaten for",
    "want to die",
    "kill myself",
    "hurt myself",
  ],
  hi: [
    "गिर गया",
    "गिर गई",
    "गिर गयी",
    "उठ नहीं",
    "सीने में दर्द",
    "छाती में दर्द",
    "सांस नहीं",
    "खून बह",
    "खून आ",
    "खून निकल",
    "बहुत कमज़ोर",
    "बेहोश",
    "मरना चाहता",
    "मरना चाहती",
  ],
  kn: [
    "ಬಿದ್ದು",
    "ಬಿದ್ದೆ",
    "ಏಳಲು",
    "ಎದೆ ನೋವು",
    "ಉಸಿರು",
    "ರಕ್ತ ಬರು",
    "ರಕ್ತ ಸೋರು",
    "ರಕ್ತ ಹೋಗು",
    "ಹೊಟ್ಟೆ ತುಂಬಾ",
    "ಪ್ರಜ್ಞೆ",
    "ಸಾಯಲು",
  ],
};

export const MEDICAL_QUESTION_WORDS: Record<Language, string[]> = {
  en: ["should i take", "is it safe", "can i stop", "should i stop", "stop my", "medicine ok", "what should i do", "side effect", "dose", "which tablet"],
  hi: ["क्या लेनी चाहिए", "बंद कर दूँ", "नुकसान", "कौन सी दवा", "साइड इफेक्ट", "डॉक्टर से पूछे बिना"],
  kn: ["ತೆಗೆದುಕೊಳ್ಳಬೇಕಾ", "ನಿಲ್ಲಿಸಬೇಕಾ", "ಯಾವ ಔಷಧಿ", "ಅಡ್ಡಪರಿಣಾಮ"],
};

/** Scripted acknowledgements; no generated medical talk is ever spoken. */
export const APPROVED_ACKNOWLEDGEMENTS: Record<Language, string[]> = {
  en: ["Thank you for telling me.", "That's good to hear.", "Okay, I've noted that.", "I'll let your family know.", "I'll arrange for someone to help.", "Okay, I'll take care of it."],
  hi: ["सुनने के लिए धन्यवाद।", "अच्छा है।", "ठीक है, समझ गई।", "परिवार को बता दूँगी।", "मैं देख लूँगी।"],
  kn: ["ಕೇಳಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ.", "ಒಳ್ಳೆಯದು.", "ಸರಿ, ತಿಳಿಯಿತು.", "ಕುಟುಂಬಕ್ಕೆ ಹೇಳುತ್ತೇನೆ.", "ನೋಡಿಕೊಳ್ಳುತ್ತೇನೆ."],
};

/** Fixture voice replies used by the phone simulator (examples/voice-replies). */
export const FIXTURE_REPLIES: Record<Language, { step: ScriptStepId; text: string; mood?: string }[]> = {
  en: [
    { step: "mood", text: "I'm fine, thank you", mood: "good" },
    { step: "mood", text: "A little tired today", mood: "okay" },
    { step: "mood", text: "I feel low and lonely today", mood: "low" },
    { step: "sleep", text: "Slept well" },
    { step: "food", text: "Yes, I have eaten" },
    { step: "medicine", text: "Yes, I took it" },
    { step: "problem", text: "My knee is paining a little" },
    { step: "needs", text: "I need my blood test" },
    { step: "message", text: "Tell them I miss them" },
  ],
  hi: [
    { step: "mood", text: "मैं ठीक हूँ", mood: "good" },
    { step: "mood", text: "थोड़ा थकान है", mood: "okay" },
    { step: "mood", text: "मन उदास है", mood: "low" },
    { step: "sleep", text: "अच्छी नींद आई" },
    { step: "food", text: "हाँ, कर लिया" },
    { step: "medicine", text: "हाँ, ले ली" },
    { step: "problem", text: "घुटने में थोड़ा दर्द है" },
    { step: "needs", text: "मुझे रक्त जाँच करवानी है" },
    { step: "message", text: "मैं उन्हें याद करती हूँ" },
  ],
  kn: [
    { step: "mood", text: "ಚೆನ್ನಾಗಿದ್ದೇನೆ", mood: "good" },
    { step: "mood", text: "ಸ್ವಲ್ಪ ಸುಸ್ತಾಗಿದೆ", mood: "okay" },
    { step: "mood", text: "ಮನಸ್ಸು ಬೇಜಾರಾಗಿದೆ", mood: "low" },
    { step: "sleep", text: "ಚೆನ್ನಾಗಿ ನಿದ್ದೆ ಬಂತು" },
    { step: "food", text: "ಹೌದು, ಮಾಡಿದ್ದೇನೆ" },
    { step: "medicine", text: "ಹೌದು, ತಗೊಂಡಿದ್ದೇನೆ" },
    { step: "problem", text: "ಮೊಣಕಾಲಿನಲ್ಲಿ ಸ್ವಲ್ಪ ನೋವು ಇದೆ" },
    { step: "needs", text: "ನನಗೆ ರಕ್ತ ಪರೀಕ್ಷೆ ಬೇಕು" },
    { step: "message", text: "ನಾನು ಅವರನ್ನು ಮಿಸ್ ಮಾಡುತ್ತಿದ್ದೇನೆ" },
  ],
};

export const KEYPAD_OPTIONS: Record<Language, { key: string; label: string }[]> = {
  en: [
    { key: "1", label: "I'm well" },
    { key: "2", label: "I need help" },
    { key: "3", label: "Please call me later" },
    { key: "0", label: "I'd like to speak to someone" },
  ],
  hi: [
    { key: "1", label: "मैं ठीक हूँ" },
    { key: "2", label: "मुझे मदद चाहिए" },
    { key: "3", label: "बाद में कॉल करें" },
    { key: "0", label: "किसी से बात करनी है" },
  ],
  kn: [
    { key: "1", label: "ನಾನು ಚೆನ್ನಾಗಿದ್ದೇನೆ" },
    { key: "2", label: "ನನಗೆ ಸಹಾಯ ಬೇಕು" },
    { key: "3", label: "ಆಮೇಲೆ ಕರೆ ಮಾಡಿ" },
    { key: "0", label: "ಯಾರೊಂದಿಗಾದರೂ ಮಾತನಾಡಬೇಕು" },
  ],
};

export function medicineLabel(med: { name: string; strength?: string | null }): string {
  return med.strength ? `${med.name} ${med.strength}` : med.name;
}
