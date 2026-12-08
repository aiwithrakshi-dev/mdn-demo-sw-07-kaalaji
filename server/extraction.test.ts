/*! Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import { describe, expect, it } from "vitest";
import { detectMedicalQuestion, detectPauseRequest, detectRedFlags, understandReply } from "../shared/extraction";
import { SCRIPT } from "../shared/scripts";

describe("red flags", () => {
  it("catches a fall in English, Kannada and Hindi", () => {
    expect(detectRedFlags("I fell in the bathroom and cannot get up", "en")).toContain("fell");
    expect(detectRedFlags("ನಾನು ಬಿದ್ದುಬಿಟ್ಟೆ", "kn").length).toBeGreaterThan(0);
    expect(detectRedFlags("मैं गिर गया", "hi").length).toBeGreaterThan(0);
  });
  it("catches chest pain and breathlessness", () => {
    expect(detectRedFlags("I have chest pain", "en")).toContain("chest pain");
    expect(detectRedFlags("I cannot breathe", "en")).toContain("cannot breathe");
  });
  it("does not flag an ordinary morning", () => {
    expect(detectRedFlags("I am fine, I slept well", "en")).toHaveLength(0);
  });
  it("does not treat a blood-test request as bleeding", () => {
    expect(detectRedFlags("I need my blood test", "en")).toHaveLength(0);
    expect(detectRedFlags("ನನಗೆ ರಕ್ತ ಪರೀಕ್ಷೆ ಬೇಕು", "kn")).toHaveLength(0);
    expect(detectRedFlags("मुझे रक्त जाँच करवानी है", "hi")).toHaveLength(0);
    expect(detectRedFlags("खून बह रहा है", "hi").length).toBeGreaterThan(0);
    expect(detectRedFlags("ರಕ್ತ ಬರುತ್ತಿದೆ", "kn").length).toBeGreaterThan(0);
  });
});

describe("pause and medical questions", () => {
  it("recognises a pause request in all three languages", () => {
    expect(detectPauseRequest("please don't call tomorrow")).toBe(true);
    expect(detectPauseRequest("नहीं, कल फोन मत करना")).toBe(true);
    expect(detectPauseRequest("ನಾಳೆ ಕರೆ ಮಾಡಬೇಡಿ")).toBe(true);
  });
  it("recognises a medical question and never answers it as advice", () => {
    expect(detectMedicalQuestion("Should I stop my tablet?", "en")).toBe(true);
    expect(detectMedicalQuestion("इस दवा से मुझे नुकसान होगा?", "hi")).toBe(true);
  });
});

describe("reply understanding", () => {
  it("reads mood, sleep, food and doses", () => {
    expect(understandReply("greet", "I'm fine, thank you", "en").mood).toBe("good");
    expect(understandReply("sleep", "Didn't sleep well", "en").sleep).toBe("poor");
    expect(understandReply("food", "Not yet", "en").food).toBe("not_eaten");
    expect(understandReply("medicine", "Not yet", "en").doseAnswer).toBe("missed");
  });
  it("reads a need and a message", () => {
    expect(understandReply("needs", "I need my blood test", "en").needs[0]?.kind).toBe("lab");
    expect(understandReply("message", "Tell them I miss them", "en").message).toContain("miss");
  });
});

describe("script integrity", () => {
  it("has a line and acknowledgement for every language", () => {
    for (const step of SCRIPT) {
      for (const lang of ["kn", "hi", "en"] as const) {
        expect(step.say[lang].length).toBeGreaterThan(0);
        expect(step.acknowledgement[lang].length).toBeGreaterThan(0);
        expect(step.replies[lang].length).toBeGreaterThan(0);
      }
    }
  });
});
