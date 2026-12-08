/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import {
  MEDICAL_QUESTION_WORDS,
  RED_FLAG_PHRASES,
  type Language,
  type ScriptStepId,
} from "./scripts";

export type Mood = "good" | "okay" | "low" | "unknown";
export type Sleep = "good" | "poor" | "unknown";
export type Food = "eaten" | "not_eaten" | "unknown";
export type DoseAnswer = "taken" | "missed" | "unsure" | "unknown";
export type NeedKind = "nurse" | "lab" | "driver" | "physio" | "groceries" | "doctor";

export type Understanding = {
  mood: Mood;
  moodReasonWords: string | null;
  sleep: Sleep;
  food: Food;
  doseAnswer: DoseAnswer;
  problems: string[];
  needs: { kind: NeedKind; details: string }[];
  message: string | null;
  redFlags: string[];
  medicalQuestion: boolean;
  pauseRequest: boolean;
  consentGiven: boolean | null;
  confidence: number;
};

const empty: Understanding = {
  mood: "unknown",
  moodReasonWords: null,
  sleep: "unknown",
  food: "unknown",
  doseAnswer: "unknown",
  problems: [],
  needs: [],
  message: null,
  redFlags: [],
  medicalQuestion: false,
  pauseRequest: false,
  consentGiven: null,
  confidence: 0,
};

const GOOD = ["fine", "good", "well", "happy", "great", "ಚೆನ್ನಾಗ", "ಒಳ್ಳೆ", "ಠೀಕ್", "अच्छ", "ठीक", "खुश"];
const OKAY = ["okay", "ok", "tired", "slightly", "little", "ಸ್ವಲ್ಪ", "ಸುಸ್ತ", "थोड़ा", "थकान", "ठीक हूँ"];
const LOW = ["low", "sad", "lonely", "unhappy", "worried", "depressed", "ಬೇಜಾರ", "ದುಃಖ", "ಒಂಟಿ", "उदास", "अकेला", "परेशान", "दुख"];
const POOR_SLEEP = ["not well", "didn't", "did not", "poor", "bad", "no sleep", "ಸರಿಯಾಗಿ", "ಬರಲಿಲ್ಲ", "नहीं आई", "ठीक से नहीं"];
const NOT_EATEN = ["not yet", "didn't", "did not", "no", "ಮಾಡಿಲ್ಲ", "ಇಲ್ಲ", "नहीं"];
const TAKEN = ["yes", "took", "taken", "ಹೌದು", "ತಗೊಂಡ", "ತೆಗೆದುಕೊಂಡ", "हाँ", "ले ली", "ली"];
const UNSURE = ["don't know", "not sure", "forgot", "ಗೊತ್ತಿಲ್ಲ", "ಮರೆತ", "नहीं पता", "भूल"];
const PAUSE = ["don't call tomorrow", "do not call tomorrow", "not tomorrow", "travelling", "traveling", "ನಾಳೆ ಕರೆ ಮಾಡಬೇಡ", "ಪ್ರಯಾಣ", "कल फ़ोन मत", "कल फोन मत", "फोन मत करना", "कल फोन नहीं", "यात्रा"];
const CONSENT_YES = ["yes", "sure", "okay", "i agree", "ಹೌದು", "ಸರಿ", "ಒಪ್ಪುತ್ತೇನೆ", "हाँ", "ठीक है", "मंज़ूर"];
const NEEDS: { kind: NeedKind; words: string[] }[] = [
  { kind: "lab", words: ["blood test", "lab", "test", "ರಕ್ತ ಪರೀಕ್ಷೆ", "ಪರೀಕ್ಷೆ", "लैब", "रक्त जाँच", "जाँच"] },
  { kind: "nurse", words: ["nurse", "injection", "dressing", "ನರ್ಸ", "ಚುಚ್ಚು", "नर्स", "इंजेक्शन"] },
  { kind: "driver", words: ["driver", "car", "cab", "hospital visit", "ಡ್ರೈವರ್", "ಕಾರು", "ಡ್ರೈವರ್", "गाड़ी", "कार"] },
  { kind: "physio", words: ["physio", "physiotherapy", "exercise", "ಫಿಸಿಯೊ", "ವ್ಯಾಯಾಮ", "फिज़ियो", "फिजियो"] },
  { kind: "groceries", words: ["groceries", "grocer", "vegetables", "milk", "ದಿನಸಿ", "ತರಕಾರಿ", "हाल", "राशन", "सब्ज़ी"] },
  { kind: "doctor", words: ["doctor", "appointment", "clinic", "ವೈದ್ಯ", "ಡಾಕ್ಟರ್", "डॉक्टर", "अपॉइंटमेंट"] },
];

export function detectRedFlags(text: string, lang: Language): string[] {
  const t = text.toLowerCase();
  const hits: string[] = [];
  for (const phrase of RED_FLAG_PHRASES[lang]) {
    if (t.includes(phrase.toLowerCase())) hits.push(phrase);
  }
  // Model-level general phrases that hold across languages.
  const universal = ["chest pain", "can't breathe", "fell down", "i fell", "cannot get up", "want to die"];
  for (const p of universal) if (t.includes(p) && !hits.includes(p)) hits.push(p);
  return hits;
}

export function detectMedicalQuestion(text: string, lang: Language): boolean {
  const t = text.toLowerCase();
  return MEDICAL_QUESTION_WORDS[lang].some((w) => t.includes(w.toLowerCase()));
}

export function detectPauseRequest(text: string): boolean {
  const t = text.toLowerCase();
  return PAUSE.some((w) => t.includes(w));
}

function firstMatch(text: string, words: string[]): string | null {
  const t = text.toLowerCase();
  return words.find((w) => t.includes(w.toLowerCase())) ?? null;
}

/**
 * Deterministic keyword understanding, used alongside the model and as the
 * fallback whenever the model is unavailable. Pure and unit-testable.
 */
export function understandReply(step: ScriptStepId, text: string, lang: Language): Understanding {
  const out: Understanding = { ...empty, problems: [], needs: [], redFlags: [] };
  if (!text.trim()) return out;
  const t = text.toLowerCase();

  out.redFlags = detectRedFlags(text, lang);
  out.medicalQuestion = detectMedicalQuestion(text, lang);
  out.pauseRequest = detectPauseRequest(text);

  switch (step) {
    case "greet": {
      if (firstMatch(t, LOW)) {
        out.mood = "low";
        out.moodReasonWords = text;
      } else if (firstMatch(t, OKAY)) {
        out.mood = "okay";
        out.moodReasonWords = text;
      } else if (firstMatch(t, GOOD)) {
        out.mood = "good";
        out.moodReasonWords = text;
      }
      out.confidence = out.mood === "unknown" ? 0.4 : 0.85;
      break;
    }
    case "consent": {
      out.consentGiven = Boolean(firstMatch(t, CONSENT_YES));
      out.confidence = out.consentGiven ? 0.9 : 0.6;
      break;
    }
    case "sleep": {
      out.sleep = firstMatch(t, POOR_SLEEP) ? "poor" : firstMatch(t, GOOD) ? "good" : "unknown";
      out.confidence = out.sleep === "unknown" ? 0.4 : 0.85;
      break;
    }
    case "food": {
      out.food = firstMatch(t, NOT_EATEN) ? "not_eaten" : firstMatch(t, TAKEN) ? "eaten" : "unknown";
      out.confidence = out.food === "unknown" ? 0.4 : 0.85;
      break;
    }
    case "medicine": {
      out.doseAnswer = firstMatch(t, UNSURE) ? "unsure" : firstMatch(t, TAKEN) ? "taken" : firstMatch(t, NOT_EATEN) ? "missed" : "unknown";
      out.confidence = out.doseAnswer === "unknown" ? 0.4 : 0.9;
      break;
    }
    case "problem": {
      const noProblem = ["no", "nothing", "all is well", "ಇಲ್ಲ", "ಚೆನ್ನಾಗ", "नहीं", "सब ठीक"].some((w) => t.startsWith(w) || t.includes(w));
      if (!noProblem) out.problems.push(text);
      out.confidence = 0.8;
      break;
    }
    case "needs": {
      for (const need of NEEDS) {
        if (need.words.some((w) => t.includes(w.toLowerCase()))) {
          out.needs.push({ kind: need.kind, details: text });
        }
      }
      out.confidence = 0.8;
      break;
    }
    case "message": {
      const nothing = ["nothing", "no", "ಏನೂ", "इल్ల", "नहीं"].some((w) => t.includes(w));
      out.message = nothing && t.length < 20 ? null : text;
      out.confidence = 0.8;
      break;
    }
    default:
      out.confidence = 0.5;
  }
  return out;
}

export function mergeUnderstanding(list: Understanding[]): Understanding {
  const merged: Understanding = { ...empty, problems: [], needs: [], redFlags: [] };
  for (const u of list) {
    if (u.mood !== "unknown") {
      merged.mood = u.mood;
      merged.moodReasonWords = u.moodReasonWords;
    }
    if (u.sleep !== "unknown") merged.sleep = u.sleep;
    if (u.food !== "unknown") merged.food = u.food;
    if (u.doseAnswer !== "unknown") merged.doseAnswer = u.doseAnswer;
    merged.problems.push(...u.problems);
    for (const n of u.needs) if (!merged.needs.some((m) => m.kind === n.kind)) merged.needs.push(n);
    if (u.message) merged.message = u.message;
    merged.redFlags.push(...u.redFlags);
    merged.medicalQuestion = merged.medicalQuestion || u.medicalQuestion;
    merged.pauseRequest = merged.pauseRequest || u.pauseRequest;
    if (u.consentGiven !== null) merged.consentGiven = u.consentGiven;
  }
  merged.redFlags = Array.from(new Set(merged.redFlags));
  merged.confidence = list.length ? Math.round((list.reduce((s, u) => s + u.confidence, 0) / list.length) * 100) / 100 : 0;
  return merged;
}

export const MOOD_LABEL: Record<Mood, string> = { good: "Good", okay: "Okay", low: "Low", unknown: "Not sure" };
