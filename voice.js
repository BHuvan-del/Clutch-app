var isListening = false;
var recognition = null;

function initVoice() {
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    console.log("Voice not supported in this browser");
    document.getElementById("voiceBtn").style.display = "none";
    return false;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  recognition.onstart = () => {
    isListening = true;
    document.getElementById("voiceBtn").textContent = "⏹️";
    document.getElementById("voiceStatus").classList.remove("hidden");
  };

  recognition.onresult = (event) => {
    let transcript = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    document.getElementById("taskInput").value = transcript;
  };

  recognition.onend = () => {
    isListening = false;
    document.getElementById("voiceBtn").textContent = "🎤";
    document.getElementById("voiceStatus").classList.add("hidden");
  };

  recognition.onerror = (event) => {
    console.error("Voice error:", event.error);
    isListening = false;
    document.getElementById("voiceBtn").textContent = "🎤";
    document.getElementById("voiceStatus").classList.add("hidden");

    if (event.error === 'not-allowed') {
      alert("Microphone access denied. Please allow microphone access and try again.");
    }
  };

  return true;
}

function toggleVoice() {
  if (!recognition) {
    const supported = initVoice();
    if (!supported) {
      alert("Voice input is not supported in this browser. Try Chrome.");
      return;
    }
  }

  if (isListening) {
    recognition.stop();
  } else {
    document.getElementById("taskInput").value = "";
    recognition.start();
  }
}

// Initialize on load
window.addEventListener('load', () => {
  initVoice();
});