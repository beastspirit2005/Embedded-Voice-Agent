(function () {
  if (window.__RONIN_WIDGET_LOADED__) return;
  window.__RONIN_WIDGET_LOADED__ = true;

  var scriptEl =
    document.currentScript ||
    document.querySelector(
      'script[src*="widget.js"][data-id], script[src*="widget.js"][data-assistant-id]'
    );

  if (!scriptEl) {
    console.warn("[Ronin] Could not locate widget script tag.");
    return;
  }

  var assistantId =
    scriptEl.getAttribute("data-id") ||
    scriptEl.getAttribute("data-assistant-id") ||
    "";

  if (!assistantId) {
    console.warn("[Ronin] Missing data-id attribute on widget script.");
    return;
  }

  var apiBase = "";
  try {
    apiBase = new URL(scriptEl.src, window.location.href).origin;
  } catch {
    apiBase = window.location.origin;
  }

  var STORAGE_KEY = "ronin_widget_session_" + assistantId;
  var SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;
  var canRecordAudio = Boolean(
    navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia &&
      window.MediaRecorder
  );

  function loadSession() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return { messages: [], interactionId: "" };
      var parsed = JSON.parse(raw);
      return {
        messages: Array.isArray(parsed.messages) ? parsed.messages.slice(-20) : [],
        interactionId:
          typeof parsed.interactionId === "string" ? parsed.interactionId : "",
      };
    } catch {
      return { messages: [], interactionId: "" };
    }
  }

  function saveSession(messages, interactionId) {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          messages: messages.slice(-20),
          interactionId: interactionId || "",
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  var THEMES = {
    light: {
      panelBg: "#ffffff",
      panelBorder: "rgba(15, 23, 42, 0.1)",
      text: "#0f172a",
      muted: "#64748b",
      headerBg: "linear-gradient(135deg, #8b5cf6, #10b981)",
      headerText: "#ffffff",
      botBubbleBg: "#f1f5f9",
      botBubbleText: "#0f172a",
      userBubbleBg: "linear-gradient(135deg, #8b5cf6, #10b981)",
      userBubbleText: "#ffffff",
      inputBg: "#f8fafc",
      inputBorder: "#cbd5e1",
      launcherBg: "linear-gradient(135deg, #8b5cf6, #10b981)",
      accent: "#8b5cf6",
      shadow: "0 20px 60px rgba(15, 23, 42, 0.18)",
    },
    dark: {
      panelBg: "#0f172a",
      panelBorder: "rgba(148, 163, 184, 0.2)",
      text: "#f8fafc",
      muted: "#94a3b8",
      headerBg: "linear-gradient(135deg, #6d28d9, #059669)",
      headerText: "#ffffff",
      botBubbleBg: "#1e293b",
      botBubbleText: "#e2e8f0",
      userBubbleBg: "linear-gradient(135deg, #8b5cf6, #10b981)",
      userBubbleText: "#ffffff",
      inputBg: "#1e293b",
      inputBorder: "#334155",
      launcherBg: "linear-gradient(135deg, #7c3aed, #10b981)",
      accent: "#a78bfa",
      shadow: "0 24px 70px rgba(0, 0, 0, 0.55)",
    },
    glass: {
      panelBg: "rgba(255, 255, 255, 0.78)",
      panelBorder: "rgba(255, 255, 255, 0.55)",
      text: "#0f172a",
      muted: "#475569",
      headerBg: "linear-gradient(135deg, rgba(139,92,246,0.9), rgba(16,185,129,0.9))",
      headerText: "#ffffff",
      botBubbleBg: "rgba(255, 255, 255, 0.85)",
      botBubbleText: "#0f172a",
      userBubbleBg: "linear-gradient(135deg, #8b5cf6, #10b981)",
      userBubbleText: "#ffffff",
      inputBg: "rgba(255, 255, 255, 0.85)",
      inputBorder: "rgba(148, 163, 184, 0.45)",
      launcherBg: "linear-gradient(135deg, #8b5cf6, #10b981)",
      accent: "#8b5cf6",
      shadow: "0 24px 60px rgba(15, 23, 42, 0.22)",
      backdrop: "blur(18px)",
    },
    neon: {
      panelBg: "#09090b",
      panelBorder: "rgba(16, 185, 129, 0.55)",
      text: "#ecfdf5",
      muted: "#6ee7b7",
      headerBg: "linear-gradient(135deg, #06b6d4, #10b981)",
      headerText: "#042f2e",
      botBubbleBg: "#18181b",
      botBubbleText: "#d1fae5",
      userBubbleBg: "linear-gradient(135deg, #06b6d4, #10b981)",
      userBubbleText: "#042f2e",
      inputBg: "#18181b",
      inputBorder: "rgba(16, 185, 129, 0.45)",
      launcherBg: "linear-gradient(135deg, #06b6d4, #10b981)",
      accent: "#10b981",
      shadow: "0 0 36px rgba(16, 185, 129, 0.35)",
    },
  };

  function createStyles(t) {
    return [
      ":host { all: initial; font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif; }",
      "* { box-sizing: border-box; }",
      ".ronin-root { position: fixed; right: 20px; bottom: 20px; z-index: 2147483647; display: flex; flex-direction: column; align-items: flex-end; gap: 12px; }",
      ".ronin-launcher { width: 60px; height: 60px; border-radius: 9999px; border: none; cursor: pointer; background: " + t.launcherBg + "; color: #fff; box-shadow: " + t.shadow + "; display: flex; align-items: center; justify-content: center; transition: transform 0.2s ease; }",
      ".ronin-launcher:hover { transform: scale(1.06); }",
      ".ronin-panel { width: min(370px, calc(100vw - 32px)); height: min(540px, calc(100vh - 110px)); border-radius: 22px; overflow: hidden; display: flex; flex-direction: column; background: " + t.panelBg + "; color: " + t.text + "; border: 1px solid " + t.panelBorder + "; box-shadow: " + t.shadow + "; " + (t.backdrop ? "backdrop-filter: " + t.backdrop + "; -webkit-backdrop-filter: " + t.backdrop + ";" : "") + " }",
      ".ronin-panel.hidden { display: none; }",
      ".ronin-header { padding: 14px 16px; background: " + t.headerBg + "; color: " + t.headerText + "; display: flex; align-items: center; justify-content: space-between; gap: 8px; }",
      ".ronin-title { font-weight: 700; font-size: 15px; line-height: 1.2; }",
      ".ronin-sub { font-size: 11px; opacity: 0.88; margin-top: 2px; }",
      ".ronin-header-actions { display: flex; align-items: center; gap: 6px; }",
      ".ronin-icon-btn { background: rgba(255,255,255,0.18); border: none; color: inherit; width: 30px; height: 30px; border-radius: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 14px; }",
      ".ronin-icon-btn:hover { background: rgba(255,255,255,0.28); }",
      ".ronin-messages { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px; }",
      ".ronin-bubble { max-width: 85%; padding: 10px 13px; border-radius: 16px; font-size: 13.5px; line-height: 1.45; word-break: break-word; }",
      ".ronin-bubble.bot { align-self: flex-start; background: " + t.botBubbleBg + "; color: " + t.botBubbleText + "; border-bottom-left-radius: 4px; }",
      ".ronin-bubble.user { align-self: flex-end; background: " + t.userBubbleBg + "; color: " + t.userBubbleText + "; border-bottom-right-radius: 4px; }",
      ".ronin-nav-pill { display: inline-block; margin-top: 6px; font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 999px; background: rgba(16, 185, 129, 0.16); color: " + t.accent + "; }",
      ".ronin-status-bar { padding: 6px 14px; font-size: 11.5px; color: " + t.muted + "; min-height: 24px; display: flex; align-items: center; gap: 6px; }",
      ".ronin-form { padding: 10px 12px 12px; border-top: 1px solid " + t.panelBorder + "; display: flex; align-items: center; gap: 8px; }",
      ".ronin-input { flex: 1; height: 38px; border-radius: 12px; border: 1px solid " + t.inputBorder + "; background: " + t.inputBg + "; color: " + t.text + "; padding: 0 12px; font-size: 13px; outline: none; }",
      ".ronin-mic { width: 38px; height: 38px; border-radius: 12px; border: 1px solid " + t.inputBorder + "; background: " + t.inputBg + "; color: " + t.text + "; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }",
      ".ronin-mic.listening { background: #ef4444; border-color: #ef4444; color: #fff; animation: roninPulse 1.2s infinite; }",
      ".ronin-send { height: 38px; padding: 0 14px; border-radius: 12px; border: none; background: " + t.launcherBg + "; color: #fff; font-weight: 600; font-size: 13px; cursor: pointer; flex-shrink: 0; }",
      ".ronin-send:disabled { opacity: 0.55; cursor: not-allowed; }",
      "@keyframes roninPulse { 0% { box-shadow: 0 0 0 0 rgba(239,68,68,0.55); } 70% { box-shadow: 0 0 0 10px rgba(239,68,68,0); } 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0); } }",
    ].join("\n");
  }

  function speakText(text, enabled) {
    if (!enabled || !("speechSynthesis" in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors
    }
  }

  function performNavigation(path, pageName) {
    if (!path || typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) {
      return;
    }
    var evt = new CustomEvent("ronin:navigate", {
      detail: { path: path, pageName: pageName || path },
      cancelable: true,
    });
    var shouldProceed = window.dispatchEvent(evt);
    if (shouldProceed) {
      window.location.assign(path);
    }
  }

  function pickAudioMime() {
    if (!window.MediaRecorder || !window.MediaRecorder.isTypeSupported) return "";
    var candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg;codecs=opus",
    ];
    for (var i = 0; i < candidates.length; i++) {
      if (window.MediaRecorder.isTypeSupported(candidates[i])) {
        return candidates[i];
      }
    }
    return "";
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onloadend = function () {
        var result = typeof reader.result === "string" ? reader.result : "";
        var comma = result.indexOf(",");
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  fetch(apiBase + "/api/embed/config/" + encodeURIComponent(assistantId))
    .then(function (r) {
      if (!r.ok) throw new Error("Config unavailable");
      return r.json();
    })
    .then(function (config) {
      var theme = THEMES[config.theme] || THEMES.light;
      var session = loadSession();
      var voiceOutEnabled = Boolean(config.enableVoice);
      var isOpen = false;
      var isBusy = false;
      var isListening = false;
      var speechBlockedByBrowser = !SpeechRecognition;
      var recognition = null;
      var mediaRecorder = null;
      var mediaStream = null;
      var recordTimer = null;

      var host = document.createElement("div");
      host.id = "ronin-assistant-host";
      document.body.appendChild(host);
      var shadow = host.attachShadow({ mode: "open" });

      var styleEl = document.createElement("style");
      styleEl.textContent = createStyles(theme);
      shadow.appendChild(styleEl);

      var root = document.createElement("div");
      root.className = "ronin-root";

      var panel = document.createElement("div");
      panel.className = "ronin-panel hidden";

      var header = document.createElement("div");
      header.className = "ronin-header";
      header.innerHTML =
        '<div><div class="ronin-title"></div><div class="ronin-sub"></div></div>' +
        '<div class="ronin-header-actions">' +
        '<button type="button" class="ronin-icon-btn" data-role="voice-toggle" title="Toggle voice output"></button>' +
        '<button type="button" class="ronin-icon-btn" data-role="close" title="Close">✕</button>' +
        "</div>";

      header.querySelector(".ronin-title").textContent =
        config.assistantName || "Ronin";
      header.querySelector(".ronin-sub").textContent =
        config.businessName || "AI Voice Assistant";

      var voiceToggleBtn = header.querySelector('[data-role="voice-toggle"]');
      function updateVoiceToggleIcon() {
        voiceToggleBtn.textContent = voiceOutEnabled ? "🔊" : "🔇";
      }
      updateVoiceToggleIcon();

      var messagesEl = document.createElement("div");
      messagesEl.className = "ronin-messages";

      var statusBar = document.createElement("div");
      statusBar.className = "ronin-status-bar";

      var form = document.createElement("form");
      form.className = "ronin-form";

      var input = document.createElement("input");
      input.type = "text";
      input.className = "ronin-input";
      input.placeholder = "Ask or say a command...";
      input.maxLength = 1000;

      var micBtn = document.createElement("button");
      micBtn.type = "button";
      micBtn.className = "ronin-mic";
      micBtn.title = "Speak to assistant";
      micBtn.textContent = "🎙️";
      if ((!SpeechRecognition && !canRecordAudio) || !config.enableVoice) {
        micBtn.style.display = "none";
      }

      var sendBtn = document.createElement("button");
      sendBtn.type = "submit";
      sendBtn.className = "ronin-send";
      sendBtn.textContent = "Send";

      form.appendChild(input);
      form.appendChild(micBtn);
      form.appendChild(sendBtn);

      panel.appendChild(header);
      panel.appendChild(messagesEl);
      panel.appendChild(statusBar);
      panel.appendChild(form);

      var launcher = document.createElement("button");
      launcher.type = "button";
      launcher.className = "ronin-launcher";
      launcher.setAttribute("aria-label", "Open AI Assistant");
      launcher.innerHTML =
        '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>';

      root.appendChild(panel);
      root.appendChild(launcher);
      shadow.appendChild(root);

      if (session.messages.length === 0) {
        var greeting = config.limitReached
          ? "This assistant has reached its current free response limit."
          : "Hi! I'm " +
            (config.assistantName || "Ronin") +
            ". Ask me anything" +
            (config.enableNavigation ? " or tell me where you'd like to go." : ".");
        session.messages.push({ role: "bot", text: greeting });
      }

      function renderMessages() {
        messagesEl.innerHTML = "";
        session.messages.forEach(function (m) {
          var div = document.createElement("div");
          div.className = "ronin-bubble " + (m.role === "user" ? "user" : "bot");
          div.textContent = m.text;
          if (m.navLabel) {
            var pill = document.createElement("div");
            pill.className = "ronin-nav-pill";
            pill.textContent = "Navigating → " + m.navLabel;
            div.appendChild(document.createElement("br"));
            div.appendChild(pill);
          }
          messagesEl.appendChild(div);
        });
        messagesEl.scrollTop = messagesEl.scrollHeight;
      }

      renderMessages();

      function setStatus(txt) {
        statusBar.textContent = txt || "";
      }

      function sendPayload(payload, placeholderLabel) {
        if (isBusy) return;

        isBusy = true;
        sendBtn.disabled = true;
        if (payload.message) {
          input.value = "";
        }
        setStatus("Thinking...");

        var userBubble = { role: "user", text: placeholderLabel || payload.message };
        session.messages.push(userBubble);
        renderMessages();
        saveSession(session.messages, session.interactionId);

        fetch(apiBase + "/api/embed/chat/" + encodeURIComponent(assistantId), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: payload.message || "",
            audioBase64: payload.audioBase64 || "",
            mimeType: payload.mimeType || "",
            currentPath: window.location.pathname + window.location.search,
            previousInteractionId: session.interactionId,
          }),
        })
          .then(function (res) {
            return res.json().then(function (data) {
              return { ok: res.ok, data: data };
            });
          })
          .then(function (resp) {
            if (!resp.ok) {
              throw new Error(resp.data?.message || "Assistant could not respond.");
            }
            var data = resp.data;
            if (data.interactionId) {
              session.interactionId = data.interactionId;
            }
            if (payload.audioBase64 && data.transcript) {
              userBubble.text = data.transcript;
            }
            var navLabel =
              data.action === "navigate" && data.targetPath
                ? data.targetPageName || data.targetPath
                : "";

            session.messages.push({
              role: "bot",
              text: data.reply,
              navLabel: navLabel,
            });
            renderMessages();
            saveSession(session.messages, session.interactionId);
            speakText(data.reply, voiceOutEnabled);

            if (data.action === "navigate" && data.targetPath) {
              setStatus("Navigating to " + navLabel + "...");
              setTimeout(function () {
                performNavigation(data.targetPath, data.targetPageName);
              }, 850);
            } else {
              setStatus("");
            }
          })
          .catch(function (err) {
            session.messages.push({
              role: "bot",
              text: err.message || "Something went wrong.",
            });
            renderMessages();
            setStatus("");
          })
          .finally(function () {
            isBusy = false;
            sendBtn.disabled = false;
          });
      }

      function stopMediaRecording() {
        if (recordTimer) {
          clearTimeout(recordTimer);
          recordTimer = null;
        }
        if (mediaRecorder && mediaRecorder.state !== "inactive") {
          mediaRecorder.stop();
        }
      }

      function startAudioRecording() {
        if (!canRecordAudio) {
          setStatus("Voice recording is not supported in this browser.");
          return;
        }
        setStatus("Requesting microphone...");
        navigator.mediaDevices
          .getUserMedia({ audio: true })
          .then(function (stream) {
            mediaStream = stream;
            var mime = pickAudioMime();
            var chunks = [];
            mediaRecorder = mime
              ? new MediaRecorder(stream, { mimeType: mime })
              : new MediaRecorder(stream);

            mediaRecorder.ondataavailable = function (ev) {
              if (ev.data && ev.data.size > 0) chunks.push(ev.data);
            };

            mediaRecorder.onstop = function () {
              isListening = false;
              micBtn.classList.remove("listening");
              if (mediaStream) {
                mediaStream.getTracks().forEach(function (t) {
                  t.stop();
                });
                mediaStream = null;
              }
              var actualMime = (mediaRecorder && mediaRecorder.mimeType) || mime || "audio/webm";
              var blob = new Blob(chunks, { type: actualMime });
              if (blob.size < 200) {
                setStatus("No audio captured. Hold mic slightly longer.");
                return;
              }
              blobToBase64(blob)
                .then(function (b64) {
                  sendPayload(
                    { audioBase64: b64, mimeType: actualMime },
                    "🎙️ Voice message..."
                  );
                })
                .catch(function () {
                  setStatus("Could not process audio recording.");
                });
            };

            isListening = true;
            micBtn.classList.add("listening");
            setStatus("Recording... click mic to stop");
            mediaRecorder.start();
            recordTimer = setTimeout(stopMediaRecording, 10000);
          })
          .catch(function (err) {
            isListening = false;
            micBtn.classList.remove("listening");
            var msg =
              err && err.name === "NotAllowedError"
                ? "Microphone permission denied. Allow mic access in browser settings."
                : err && err.name === "NotFoundError"
                  ? "No microphone device found."
                  : "Could not access microphone.";
            setStatus(msg);
          });
      }

      launcher.addEventListener("click", function () {
        isOpen = !isOpen;
        panel.classList.toggle("hidden", !isOpen);
        if (isOpen) input.focus();
      });

      header
        .querySelector('[data-role="close"]')
        .addEventListener("click", function () {
          isOpen = false;
          panel.classList.add("hidden");
        });

      voiceToggleBtn.addEventListener("click", function () {
        voiceOutEnabled = !voiceOutEnabled;
        if (!voiceOutEnabled && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        updateVoiceToggleIcon();
      });

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var trimmed = (input.value || "").trim();
        if (trimmed) sendPayload({ message: trimmed });
      });

      micBtn.addEventListener("click", function () {
        if (isBusy) return;

        if (isListening) {
          if (mediaRecorder && mediaRecorder.state === "recording") {
            stopMediaRecording();
          } else if (recognition) {
            recognition.stop();
          }
          return;
        }

        if (speechBlockedByBrowser || !SpeechRecognition) {
          startAudioRecording();
          return;
        }

        recognition = new SpeechRecognition();
        recognition.lang = "en-US";
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        var finalTranscript = "";
        var hadError = false;
        isListening = true;
        micBtn.classList.add("listening");
        setStatus("Listening... speak now");

        recognition.onresult = function (event) {
          var interim = "";
          for (var i = event.resultIndex; i < event.results.length; i++) {
            var transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interim += transcript;
            }
          }
          input.value = (finalTranscript || interim).trim();
        };

        recognition.onerror = function (event) {
          hadError = true;
          isListening = false;
          micBtn.classList.remove("listening");
          var code = event && event.error;
          if ((code === "network" || code === "service-not-allowed") && canRecordAudio) {
            speechBlockedByBrowser = true;
            setStatus("Switching to direct mic recording...");
            startAudioRecording();
            return;
          }
          if (code === "not-allowed") {
            setStatus("Microphone permission denied. Allow mic access in browser settings.");
          } else if (code === "no-speech") {
            setStatus("No speech detected. Try again or type.");
          } else if (code === "audio-capture") {
            setStatus("No microphone detected.");
          } else {
            setStatus("Speech error (" + (code || "unknown") + ").");
          }
        };

        recognition.onend = function () {
          if (mediaRecorder && mediaRecorder.state === "recording") {
            return;
          }
          isListening = false;
          micBtn.classList.remove("listening");
          if (finalTranscript.trim()) {
            setStatus("");
            sendPayload({ message: finalTranscript.trim() });
          } else if (!hadError) {
            setStatus("No speech heard. Click mic and speak.");
          }
        };

        try {
          recognition.start();
        } catch {
          isListening = false;
          micBtn.classList.remove("listening");
          startAudioRecording();
        }
      });
    })
    .catch(function (err) {
      console.warn("[Ronin] Failed to initialize assistant:", err.message);
    });
})();
