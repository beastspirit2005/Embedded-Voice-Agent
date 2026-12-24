import { useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  HiOutlineArrowPath,
  HiOutlineMicrophone,
  HiOutlinePaperAirplane,
  HiOutlineSpeakerWave,
  HiOutlineSpeakerXMark,
} from "react-icons/hi2";
import { ServerUrl } from "../utils/config";

const THEME_CLASSES = {
  light: {
    shell: "bg-white border-slate-200 text-slate-900",
    header: "bg-gradient-to-r from-purple-500 to-emerald-500 text-white",
    botBubble: "bg-slate-100 text-slate-900",
    input: "bg-slate-50 border-slate-200 text-slate-900",
  },
  dark: {
    shell: "bg-slate-900 border-slate-700 text-slate-100",
    header: "bg-gradient-to-r from-violet-700 to-emerald-600 text-white",
    botBubble: "bg-slate-800 text-slate-100",
    input: "bg-slate-800 border-slate-700 text-white",
  },
  glass: {
    shell: "bg-white/75 backdrop-blur-xl border-purple-200 text-slate-900",
    header: "bg-gradient-to-r from-purple-500/90 to-emerald-500/90 text-white",
    botBubble: "bg-white/90 border border-slate-200/70 text-slate-900",
    input: "bg-white/85 border-slate-300 text-slate-900",
  },
  neon: {
    shell: "bg-zinc-950 border-emerald-500/60 text-emerald-50 shadow-[0_0_30px_rgba(16,185,129,0.2)]",
    header: "bg-gradient-to-r from-cyan-500 to-emerald-500 text-teal-950",
    botBubble: "bg-zinc-900 border border-emerald-500/30 text-emerald-100",
    input: "bg-zinc-900 border-emerald-500/40 text-emerald-50",
  },
};

function pickAudioMime() {
  if (typeof window === "undefined" || !window.MediaRecorder?.isTypeSupported) {
    return "";
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  return candidates.find((c) => window.MediaRecorder.isTypeSupported(c)) || "";
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function AssistantPreview({ user, setUser, draftConfig }) {
  const activeConfig = draftConfig || user;
  const themeStyle = THEME_CLASSES[activeConfig?.theme] || THEME_CLASSES.light;
  const SpeechRecognition =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;
  const canRecordAudio =
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

  const [messages, setMessages] = useState([
    {
      role: "bot",
      text: `Hi! I'm ${activeConfig?.assistantName || "Ronin"}. Try speaking or typing a question—or say "Go to pricing" to test Smart Navigation.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [interactionId, setInteractionId] = useState("");
  const [currentRoute, setCurrentRoute] = useState("/");
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const voiceEnabled = Boolean(activeConfig?.enableVoice ?? true) && !voiceMuted;

  const recognitionRef = useRef(null);
  const speechBlockedRef = useRef(!SpeechRecognition);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const recordTimerRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const speak = (text) => {
    if (!voiceEnabled || !("speechSynthesis" in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.02;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore synthesis failure
    }
  };

  const sendPayload = async (payload, placeholderText) => {
    if (sending) return;

    const clientId = `${Date.now()}-${Math.random()}`;
    setMessages((prev) => [
      ...prev,
      { id: clientId, role: "user", text: placeholderText || payload.message },
    ]);
    if (payload.message) {
      setInput("");
    }
    setSending(true);
    setStatusNote("Thinking with Gemini...");

    try {
      const res = await axios.post(
        `${ServerUrl}/api/user/chat`,
        {
          message: payload.message || "",
          audioBase64: payload.audioBase64 || "",
          mimeType: payload.mimeType || "",
          currentPath: currentRoute,
          previousInteractionId: interactionId,
        },
        { withCredentials: true }
      );

      const data = res.data;
      if (data.interactionId) {
        setInteractionId(data.interactionId);
      }
      if (data.user) {
        setUser(data.user);
      }

      const navInfo =
        data.action === "navigate" && data.targetPath
          ? `${data.targetPageName || data.targetPath} (${data.targetPath})`
          : "";

      if (data.action === "navigate" && data.targetPath) {
        setCurrentRoute(data.targetPath);
      }

      setMessages((prev) => {
        const updated =
          payload.audioBase64 && data.transcript
            ? prev.map((m) => (m.id === clientId ? { ...m, text: data.transcript } : m))
            : prev;
        return [...updated, { role: "bot", text: data.reply, navInfo, targetPath: data.targetPath }];
      });
      speak(data.reply);
      setStatusNote(navInfo ? `Preview switched to ${navInfo}` : "");
    } catch (error) {
      const errData = error?.response?.data;
      if (errData?.user) {
        setUser(errData.user);
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: errData?.message || "Failed to get response from assistant.",
        },
      ]);
      setStatusNote("");
    } finally {
      setSending(false);
    }
  };

  const stopMediaRecording = () => {
    if (recordTimerRef.current) {
      clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const startAudioRecording = async () => {
    if (!canRecordAudio) {
      setStatusNote("Voice recording is not supported in this browser.");
      return;
    }
    setStatusNote("Requesting microphone...");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const mime = pickAudioMime();
      const chunks = [];
      const recorder = mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = async () => {
        setListening(false);
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
        const actualMime = recorder.mimeType || mime || "audio/webm";
        const blob = new Blob(chunks, { type: actualMime });
        if (blob.size < 200) {
          setStatusNote("No audio captured. Hold mic slightly longer.");
          return;
        }
        try {
          const b64 = await blobToBase64(blob);
          sendPayload(
            { audioBase64: b64, mimeType: actualMime },
            "🎙️ Voice message..."
          );
        } catch {
          setStatusNote("Could not process audio recording.");
        }
      };

      setListening(true);
      setStatusNote("Recording... click mic to stop");
      recorder.start();
      recordTimerRef.current = setTimeout(stopMediaRecording, 10000);
    } catch (err) {
      setListening(false);
      if (err?.name === "NotAllowedError") {
        setStatusNote("Microphone permission denied. Allow mic access in browser settings.");
      } else if (err?.name === "NotFoundError") {
        setStatusNote("No microphone device found.");
      } else {
        setStatusNote("Could not access microphone.");
      }
    }
  };

  const toggleMic = () => {
    if (sending) return;

    if (listening) {
      if (mediaRecorderRef.current?.state === "recording") {
        stopMediaRecording();
      } else if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      return;
    }

    if (speechBlockedRef.current || !SpeechRecognition) {
      startAudioRecording();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    let finalText = "";
    let hadError = false;
    setListening(true);
    setStatusNote("Listening... speak now");

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += transcript;
        } else {
          interim += transcript;
        }
      }
      setInput((finalText || interim).trim());
    };

    recognition.onerror = (event) => {
      hadError = true;
      setListening(false);
      const code = event?.error;
      if ((code === "network" || code === "service-not-allowed") && canRecordAudio) {
        speechBlockedRef.current = true;
        setStatusNote("Switching to direct mic recording...");
        startAudioRecording();
        return;
      }
      if (code === "not-allowed") {
        setStatusNote("Microphone permission denied. Allow mic access in browser settings.");
      } else if (code === "no-speech") {
        setStatusNote("No speech detected. Try again or type.");
      } else if (code === "audio-capture") {
        setStatusNote("No microphone detected.");
      } else {
        setStatusNote(`Speech error (${code || "unknown"}).`);
      }
    };

    recognition.onend = () => {
      if (mediaRecorderRef.current?.state === "recording") {
        return;
      }
      setListening(false);
      if (finalText.trim()) {
        setStatusNote("");
        sendPayload({ message: finalText.trim() });
      } else if (!hadError) {
        setStatusNote("No speech heard. Click mic and speak.");
      }
    };

    try {
      recognition.start();
    } catch {
      setListening(false);
      startAudioRecording();
    }
  };

  const resetChat = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setInteractionId("");
    setCurrentRoute("/");
    setStatusNote("");
    setMessages([
      {
        role: "bot",
        text: `Fresh conversation started with ${activeConfig?.assistantName || "Ronin"}.`,
      },
    ]);
  };

  return (
    <div
      className={`rounded-3xl border overflow-hidden shadow-lg flex flex-col h-[520px] ${themeStyle.shell}`}
    >
      {/* Header */}
      <div className={`px-5 py-4 flex items-center justify-between ${themeStyle.header}`}>
        <div>
          <div className="font-bold text-base">
            {activeConfig?.assistantName || "Ronin"}
          </div>
          <div className="text-xs opacity-90">
            Live Preview • {activeConfig?.tone || "Professional"} Tone
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const nextMuted = !voiceMuted;
              setVoiceMuted(nextMuted);
              if (nextMuted && "speechSynthesis" in window) {
                window.speechSynthesis.cancel();
              }
            }}
            className="w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
            title={voiceEnabled ? "Mute voice output" : "Enable voice output"}
          >
            {voiceEnabled ? <HiOutlineSpeakerWave /> : <HiOutlineSpeakerXMark />}
          </button>
          <button
            type="button"
            onClick={resetChat}
            className="w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
            title="Reset preview chat"
          >
            <HiOutlineArrowPath />
          </button>
        </div>
      </div>

      {/* Simulated Browser Route Bar */}
      <div className="px-4 py-2 border-b border-black/10 flex items-center justify-between gap-2 text-xs bg-black/5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="opacity-70 shrink-0">Simulated Page:</span>
          <span className="font-mono font-semibold text-emerald-500 truncate">
            {currentRoute}
          </span>
        </div>
        <a
          href={`/demo.html?id=${encodeURIComponent(user?._id || "")}&page=${encodeURIComponent(currentRoute)}`}
          target="_blank"
          rel="noreferrer"
          className="text-[11px] font-semibold underline opacity-85 hover:opacity-100 shrink-0"
        >
          Test Real Nav ↗
        </a>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, idx) => (
          <div
            key={msg.id || idx}
            className={`flex flex-col ${
              msg.role === "user" ? "items-end" : "items-start"
            }`}
          >
            <div
              className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-gradient-to-r from-purple-500 to-emerald-500 text-white rounded-br-sm"
                  : `${themeStyle.botBubble} rounded-bl-sm`
              }`}
            >
              {msg.text}
            </div>
            {msg.navInfo && (
              <span className="mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-500">
                Smart Nav → {msg.navInfo}
              </span>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Status */}
      <div className="px-4 py-1 text-xs opacity-75 min-h-[22px]">
        {statusNote}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = input.trim();
          if (trimmed) sendPayload({ message: trimmed });
        }}
        className="p-3 border-t border-black/10 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Test voice or type a message..."
          className={`flex-1 h-10 px-3.5 rounded-xl border text-sm focus:outline-none ${themeStyle.input}`}
        />
        {activeConfig?.enableVoice && (SpeechRecognition || canRecordAudio) && (
          <button
            type="button"
            onClick={toggleMic}
            className={`w-10 h-10 rounded-xl flex items-center justify-center border transition cursor-pointer ${
              listening
                ? "bg-red-500 border-red-500 text-white animate-pulse"
                : `${themeStyle.input} hover:opacity-80`
            }`}
            title="Speak command"
          >
            <HiOutlineMicrophone className="text-lg" />
          </button>
        )}
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="h-10 px-4 rounded-xl bg-gradient-to-r from-purple-500 to-emerald-500 text-white text-sm font-semibold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
        >
          <HiOutlinePaperAirplane />
        </button>
      </form>
    </div>
  );
}

export default AssistantPreview;
