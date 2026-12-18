import { useEffect, useState } from "react";
export function useVoice() {
  const [voice, set] = useState<SpeechSynthesisVoice>();
  useEffect(() => {
    if (!window.speechSynthesis) return;
    function load() {
      set(
        speechSynthesis
          .getVoices()
          .find((v) => v.lang.startsWith("de") && v.localService),
      );
    }
    load();
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      speechSynthesis.removeEventListener("voiceschanged", load);
      speechSynthesis.cancel();
    };
  }, []);
  return voice
    ? (text: string) => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = voice.lang;
        u.voice = voice;
        u.rate = 0.88;
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      }
    : null;
}
