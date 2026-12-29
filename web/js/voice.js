const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export function createVoice({ onResult, onListenChange, onSpeakChange }) {
  let recognition = null;
  let listening = false;
  let ttsEnabled = true;
  let currentLang = "en-IN";

  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = currentLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript?.trim();
      if (text && onResult) onResult(text);
    };

    recognition.onend = () => {
      listening = false;
      onListenChange?.(false);
    };

    recognition.onerror = () => {
      listening = false;
      onListenChange?.(false);
    };
  }

  function setLang(mode) {
    currentLang = mode === "ta" ? "ta-IN" : "en-IN";
    if (recognition) recognition.lang = currentLang;
  }

  function toggleListen() {
    if (!recognition) {
      alert("Voice input isn't supported in this browser. Try Chrome or Edge.");
      return;
    }
    if (listening) {
      recognition.stop();
      listening = false;
      onListenChange?.(false);
    } else {
      listening = true;
      onListenChange?.(true);
      recognition.start();
    }
  }

  function speak(text) {
    if (!ttsEnabled || !("speechSynthesis" in window)) {
      // Simulate brief lip-sync even when TTS is muted/unavailable
      onSpeakChange?.(true);
      setTimeout(() => onSpeakChange?.(false), Math.min(2200, Math.max(700, text.length * 28)));
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = currentLang;
    utter.pitch = 1.12;
    utter.rate = 1.02;
    utter.onstart = () => onSpeakChange?.(true);
    utter.onend = () => onSpeakChange?.(false);
    utter.onerror = () => onSpeakChange?.(false);
    window.speechSynthesis.speak(utter);
  }

  function setTtsEnabled(enabled) {
    ttsEnabled = enabled;
    if (!enabled && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      onSpeakChange?.(false);
    }
  }

  return { toggleListen, speak, setTtsEnabled, setLang, hasStt: Boolean(recognition) };
}
