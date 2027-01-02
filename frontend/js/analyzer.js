/* CineMood Review Analyzer Controller — Live /predict & /transcribe Integration */
(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const movieInput = document.getElementById("movieTitle");
    const reviewInput = document.getElementById("reviewText");
    const countsLabel = document.getElementById("countsLabel");
    const voiceBtn = document.getElementById("voiceBtn");
    const voiceLang = document.getElementById("voiceLang");
    const voiceStatus = document.getElementById("voiceStatus");
    const analyzeBtn = document.getElementById("analyzeBtn");
    const clearBtn = document.getElementById("clearBtn");
    const errorBox = document.getElementById("errorBox");
    const verdictIdle = document.getElementById("verdictIdle");
    const verdictResult = document.getElementById("verdictResult");

    function updateCounts() {
      const text = reviewInput.value;
      const trimmed = text.trim();
      const words = trimmed ? trimmed.split(/\s+/).length : 0;
      countsLabel.textContent = `${words} word${words === 1 ? "" : "s"} · ${text.length} / 10,000`;
    }

    function showError(msg) {
      errorBox.textContent = msg;
      errorBox.style.display = "block";
    }

    function hideError() {
      errorBox.style.display = "none";
      errorBox.textContent = "";
    }

    function renderVerdict(movieTitle, data) {
      verdictIdle.style.display = "none";
      verdictResult.style.display = "flex";

      const isPos = data.sentiment === "POSITIVE";
      const conf = Number(data.confidence);
      verdictResult.classList.toggle("is-neg", !isPos);

      document.getElementById("verdictMovie").textContent = movieTitle;
      document.getElementById("verdictLatency").textContent = `${Number(data.latency_ms).toFixed(2)} ms`;

      const badge = document.getElementById("verdictBadge");
      badge.className = `cm-pill ${isPos ? "cm-pill-pos" : "cm-pill-neg"}`;
      badge.textContent = isPos ? "Positive" : "Negative";

      const labelEl = document.getElementById("verdictLabel");
      labelEl.className = isPos ? "cm-verdict-pos" : "cm-verdict-neg";
      labelEl.textContent = isPos ? "Positive" : "Negative";

      const strength = conf >= 85 ? "Strong" : conf >= 65 ? "Clear" : "Mild";
      document.getElementById("verdictSubtitle").textContent =
        `${strength} ${isPos ? "positive" : "negative"} audience sentiment detected.`;

      const ringFg = document.getElementById("verdictRingFg");
      const ringPct = document.getElementById("verdictRingPct");
      const circumference = 2 * Math.PI * 76;
      ringFg.style.stroke = isPos ? "var(--pos)" : "var(--neg)";
      ringFg.style.strokeDasharray = `${circumference}`;
      ringFg.style.strokeDashoffset = `${circumference * (1 - Math.max(0, Math.min(100, conf)) / 100)}`;
      ringPct.textContent = `${conf.toFixed(1)}%`;

      const rawPos = Number(data.positive_probability);
      const posProb = rawPos <= 1 ? rawPos * 100 : rawPos;
      const negProb = Math.max(0, 100 - posProb);

      document.getElementById("verdictPosPct").textContent = `${posProb.toFixed(2)}%`;
      document.getElementById("verdictNegPct").textContent = `${negProb.toFixed(2)}%`;
      document.getElementById("splitPosBar").style.width = `${posProb}%`;
      document.getElementById("splitNegBar").style.width = `${negProb}%`;
    }

    reviewInput.addEventListener("input", updateCounts);
    reviewInput.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        analyzeBtn.click();
      }
    });

    clearBtn.addEventListener("click", () => {
      movieInput.value = "";
      reviewInput.value = "";
      hideError();
      updateCounts();
      verdictIdle.style.display = "flex";
      verdictResult.style.display = "none";
      voiceStatus.textContent = "";
    });

    analyzeBtn.addEventListener("click", async () => {
      hideError();
      const review = reviewInput.value.trim();
      const title = movieInput.value.trim() || "Untitled Film";
      if (!review) {
        showError("Please enter a movie review before analyzing.");
        return;
      }

      analyzeBtn.disabled = true;
      analyzeBtn.textContent = "Analyzing...";
      try {
        const payload = await window.CineMoodAPI.predictReview(review);
        renderVerdict(title, payload);
        window.CineMood.addHistoryItem({
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          dateLabel: new Date().toLocaleString([], {
            month: "short",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
          }),
          movieTitle: title,
          review,
          sentiment: payload.sentiment,
          confidence: Number(payload.confidence).toFixed(1),
          latencyMs: Number(payload.latency_ms).toFixed(2),
        });
        window.CineMood.showToast(`Saved "${title}" to Review History.`, "success");
      } catch (err) {
        showError(err.message || "Could not analyze review.");
      } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = 'Analyze Review <i data-lucide="arrow-right"></i>';
        window.CineMood.refreshIcons();
      }
    });

    // Voice Input via 16-bit PCM WAV -> POST /transcribe
    let audioCtx = null;
    let micStream = null;
    let sourceNode = null;
    let processorNode = null;
    let pcmChunks = [];
    let inputSampleRate = 16000;
    let recording = false;

    function setVoiceIdle(msg, isError) {
      recording = false;
      voiceBtn.disabled = false;
      voiceBtn.classList.remove("cm-btn-listening");
      voiceBtn.innerHTML = '<i data-lucide="mic"></i> Voice Input';
      voiceStatus.textContent = msg || "";
      voiceStatus.style.color = isError ? "var(--neg)" : "var(--text-muted)";
      window.CineMood.refreshIcons();
    }

    function encodeWav(chunks, sampleRate) {
      let totalLen = 0;
      for (const c of chunks) totalLen += c.length;
      const merged = new Float32Array(totalLen);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.length;
      }
      const buffer = new ArrayBuffer(44 + merged.length * 2);
      const view = new DataView(buffer);
      const writeStr = (pos, s) => {
        for (let i = 0; i < s.length; i++) view.setUint8(pos + i, s.charCodeAt(i));
      };
      writeStr(0, "RIFF");
      view.setUint32(4, 36 + merged.length * 2, true);
      writeStr(8, "WAVE");
      writeStr(12, "fmt ");
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, 1, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * 2, true);
      view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      writeStr(36, "data");
      view.setUint32(40, merged.length * 2, true);
      let idx = 44;
      for (let i = 0; i < merged.length; i++, idx += 2) {
        const s = Math.max(-1, Math.min(1, merged[i]));
        view.setInt16(idx, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      }
      return new Blob([buffer], { type: "audio/wav" });
    }

    function cleanupAudio() {
      if (processorNode) { processorNode.disconnect(); processorNode = null; }
      if (sourceNode) { sourceNode.disconnect(); sourceNode = null; }
      if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
      if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
    }

    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !AudioContextCtor) {
      voiceBtn.disabled = true;
      voiceStatus.textContent = "Microphone recording not supported in this browser.";
    } else {
      voiceBtn.addEventListener("click", async () => {
        if (!recording) {
          hideError();
          try {
            micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioCtx = new AudioContextCtor({ sampleRate: 16000 });
            inputSampleRate = audioCtx.sampleRate || 16000;
            pcmChunks = [];
            sourceNode = audioCtx.createMediaStreamSource(micStream);
            processorNode = audioCtx.createScriptProcessor(4096, 1, 1);
            processorNode.onaudioprocess = (e) => {
              if (!recording) return;
              pcmChunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
            };
            sourceNode.connect(processorNode);
            processorNode.connect(audioCtx.destination);
            recording = true;
            voiceBtn.classList.add("cm-btn-listening");
            voiceBtn.innerHTML = '<i data-lucide="square"></i> Stop & Transcribe';
            voiceStatus.style.color = "var(--neg)";
            voiceStatus.textContent = "Recording — speak clearly, then click Stop & Transcribe.";
            window.CineMood.refreshIcons();
          } catch (err) {
            cleanupAudio();
            setVoiceIdle(
              err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError")
                ? "Microphone permission denied. Allow microphone access in your browser."
                : `Microphone error: ${err.message || err}`,
              true
            );
          }
        } else {
          recording = false;
          const rate = inputSampleRate;
          const chunks = pcmChunks.slice();
          cleanupAudio();
          const wavBlob = encodeWav(chunks, rate);
          if (wavBlob.size <= 44) {
            setVoiceIdle("No audio recorded. Please try again.", true);
            return;
          }
          voiceBtn.disabled = true;
          voiceBtn.textContent = "Transcribing...";
          voiceStatus.style.color = "var(--text-muted)";
          voiceStatus.textContent = "Transcribing speech...";
          try {
            const lang = voiceLang ? voiceLang.value : "en-IN";
            const data = await window.CineMoodAPI.transcribeAudio(wavBlob, lang);
            const spoken = (data.text || "").trim();
            if (!spoken) {
              setVoiceIdle("No speech recognized. Try speaking closer to the microphone.", false);
              return;
            }
            const existing = reviewInput.value.trim();
            reviewInput.value = existing ? `${existing} ${spoken}` : spoken;
            updateCounts();
            setVoiceIdle(`Voice added (${Number(data.latency_ms).toFixed(0)} ms).`, false);
          } catch (err) {
            setVoiceIdle(err.message || "Transcription failed.", true);
          }
        }
      });
    }

    updateCounts();
  });
})();
