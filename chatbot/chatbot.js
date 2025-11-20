// Simple voice-enabled chatbot using GEMINI backend
// Replace the existing chatbot.js with this file.

const messagesDiv = document.getElementById('messages');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const voiceBtn = document.getElementById('voiceBtn');
const statusEl = document.getElementById('status');

function setStatus(s){ statusEl.textContent = 'Status: ' + s; }

// ---------- UI ----------
function appendMessage(who, text) {
    const el = document.createElement('div');
    el.className = 'msg ' + (who === 'You' ? 'you' : 'bot');
    el.innerHTML = `<strong>${who}:</strong> ${text}`;
    messagesDiv.appendChild(el);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// ---------- Speech (TTS) ----------
function speak(text){
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    speechSynthesis.cancel(); // stop any prior utterances
    speechSynthesis.speak(u);
}

// ---------- Voice input (SpeechRecognition) ----------
let recognition = null;
let recognizing = false;

function supportsSpeechRecognition(){
    return ('SpeechRecognition' in window) || ('webkitSpeechRecognition' in window);
}

if (supportsSpeechRecognition()) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SR();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
        recognizing = true;
        voiceBtn.textContent = '● Recording';
        setStatus('Listening...');
    };

    recognition.onresult = (event) => {
        const text = event.results[0][0].transcript;
        userInput.value = text;
        // do not auto-send if you want user to edit — this auto-sends to mirror old behavior
        sendCurrent();
    };

    recognition.onerror = (evt) => {
        console.warn('SpeechRecognition error', evt);
        setStatus('Microphone error: ' + (evt.error || 'unknown'));
    };

    recognition.onend = () => {
        recognizing = false;
        voiceBtn.textContent = '🎤';
        // only set Ready if server isn't busy
        if (statusEl.textContent.indexOf('Thinking') === -1) setStatus('Ready');
    };
} else {
    // fallback: disable voice button and inform user
    voiceBtn.disabled = true;
    voiceBtn.title = 'Speech recognition not supported in this browser';
    setStatus('Voice not supported');
}

// ---------- Gemini backend call ----------
async function sendToAI(message){
    setStatus("Thinking...");
    try {
        const res = await fetch("/chat", { // relative path so it works if hosted together
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message })
        });

        if (!res.ok) {
            setStatus("API error: " + res.status);
            return "Error from AI server.";
        }

        const data = await res.json();
        setStatus("Ready");
        return data.reply || "No reply from server.";
    } catch (err) {
        console.error('sendToAI error', err);
        setStatus("Network/API error");
        return "Could not reach AI server. Check console and server status.";
    }
}

// ---------- Send message ----------
async function sendCurrent(){
    const text = userInput.value.trim();
    if (!text) return;
    appendMessage("You", text);
    userInput.value = "";

    // If recognition is still going, stop it
    if (recognition && recognizing) {
        try { recognition.stop(); } catch(e){ /* ignore */ }
    }

    const reply = await sendToAI(text);
    appendMessage("Bot", reply);
    // speak when supported
    speak(reply);
}

sendBtn.addEventListener("click", sendCurrent);
userInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendCurrent();
});

// voice button toggles recognition start/stop
voiceBtn.addEventListener("click", () => {
    if (!recognition) {
        setStatus('Voice not supported');
        return;
    }
    if (recognizing) {
        try { recognition.stop(); } catch(e){ console.warn(e); }
    } else {
        try {
            recognition.start();
        } catch (e) {
            console.warn('recognition.start error', e);
            // some browsers throw if start called twice quickly
            setStatus('Mic start error');
        }
    }
});

// ---------- Welcome message ----------
appendMessage("Bot", "Hi, I am SoulSpace AI (Gemini). Speak or type to chat!");
setStatus("Ready");
