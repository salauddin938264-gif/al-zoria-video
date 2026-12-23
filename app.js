// AL ZORIA AI VIDEO REMAKER — Mobile Chrome PWA Studio Engine

const STORAGE_WORKER_KEY = "al_zoria_worker_url";

const MUSIC_PRESETS = [
  {
    id: "NONE",
    name: "No Background Music",
    subtitle: "Voiceover & clean studio silence only",
    bpm: 0,
  },
  {
    id: "GLOBAL_PULSE",
    name: "Global Newsroom Pulse",
    subtitle: "Crisp international bulletin synth & bass pulse",
    bpm: 112,
  },
  {
    id: "BREAKING_TENSION",
    name: "Breaking Desk Urgent",
    subtitle: "High-tempo rhythmic percussion & brass stabs",
    bpm: 126,
  },
  {
    id: "DIPLOMATIC_PIANO",
    name: "Diplomatic Brief Piano",
    subtitle: "Measured documentary chords for special reports",
    bpm: 86,
  },
  {
    id: "MIDNIGHT_DRONE",
    name: "Midnight Geopolitics Bed",
    subtitle: "Deep broadcast pad for investigative coverage",
    bpm: 72,
  },
];

const VOICE_PRESETS = {
  PRIME: { label: "Prime Anchor", rate: 0.98, pitch: 1.0 },
  FAST: { label: "Breaking Fast", rate: 1.14, pitch: 1.05 },
  CALM: { label: "Documentary Calm", rate: 0.88, pitch: 0.94 },
};

const state = {
  workerUrl: localStorage.getItem(STORAGE_WORKER_KEY) || "",
  activeStep: "ingest",
  deferredInstallPrompt: null,
  sourceVideo: null, // { file, url, name, sizeBytes, durationSec, width, height, format, keyframes: [{timeSec, timestampLabel, dataUrl, base64}] }
  broadcastStyle: "BREAKING",
  userAngle: "",
  analysis: null,
  categoryTag: "GLOBAL DESK",
  headlineHindi: "ताज़ा अंतरराष्ट्रीय समाचार",
  tickerHindi: "अल ज़ोरिया न्यूज़ डेस्क • ताज़ा अपडेट और विशेष रिपोर्ट",
  scriptHindi: "",
  voicePreset: "PRIME",
  subtitlesEnabled: true,
  subtitleStyle: "NEWSROOM_GOLD",
  subtitleCues: [], // { id, startSec, endSec, text }
  timelineAssets: [], // { id, type: 'video'|'image', name, url, durationSec, isPrimary, licensedConfirmed, videoEl?, imageEl? }
  musicPreset: "GLOBAL_PULSE",
  customMusic: null, // { name, url, file }
  muteOriginalAudio: true,
  musicVolume: 0.22,
  aspectRatio: "16:9",
  cropFill: true,
  previewPlaying: false,
  previewRafId: null,
  previewStartTimeMs: 0,
  previewElapsedSec: 0,
  exporting: false,
  exportAbortRequested: false,
  exportedBlob: null,
  exportedUrl: null,
  musicPreviewCtx: null,
  musicPreviewStopFn: null,
  previewingMusicId: null,
};

// DOM References
const el = {
  installPwaBtn: document.getElementById("installPwaBtn"),
  proxyConfigBtn: document.getElementById("proxyConfigBtn"),
  statusBadge: document.getElementById("statusBadge"),
  statusBadgeText: document.getElementById("statusBadgeText"),
  proxyModal: document.getElementById("proxyModal"),
  workerUrlInput: document.getElementById("workerUrlInput"),
  saveProxyBtn: document.getElementById("saveProxyBtn"),
  closeProxyBtn: document.getElementById("closeProxyBtn"),
  toastBanner: document.getElementById("toastBanner"),

  galleryVideoInput: document.getElementById("galleryVideoInput"),
  filesVideoInput: document.getElementById("filesVideoInput"),
  uploadProgressBox: document.getElementById("uploadProgressBox"),
  uploadProgressLabel: document.getElementById("uploadProgressLabel"),
  uploadProgressPct: document.getElementById("uploadProgressPct"),
  uploadProgressFill: document.getElementById("uploadProgressFill"),
  uploadBytesLabel: document.getElementById("uploadBytesLabel"),
  uploadErrorBox: document.getElementById("uploadErrorBox"),

  selectedVideoCard: document.getElementById("selectedVideoCard"),
  sourcePreviewVideo: document.getElementById("sourcePreviewVideo"),
  sourceThumbnailImg: document.getElementById("sourceThumbnailImg"),
  videoFormatBadge: document.getElementById("videoFormatBadge"),
  videoDurationBadge: document.getElementById("videoDurationBadge"),
  selectedVideoName: document.getElementById("selectedVideoName"),
  selectedVideoSpecs: document.getElementById("selectedVideoSpecs"),
  keyframeCount: document.getElementById("keyframeCount"),
  keyframesStrip: document.getElementById("keyframesStrip"),

  userAngleInput: document.getElementById("userAngleInput"),
  analyzeVideoBtn: document.getElementById("analyzeVideoBtn"),
  aiErrorBox: document.getElementById("aiErrorBox"),
  storyAnalysisCard: document.getElementById("storyAnalysisCard"),
  storyCategoryTag: document.getElementById("storyCategoryTag"),
  storySummaryEn: document.getElementById("storySummaryEn"),
  storySummaryHi: document.getElementById("storySummaryHi"),
  sceneBeatsList: document.getElementById("sceneBeatsList"),
  toScriptBtn: document.getElementById("toScriptBtn"),

  categoryTagInput: document.getElementById("categoryTagInput"),
  headlineHindiInput: document.getElementById("headlineHindiInput"),
  tickerHindiInput: document.getElementById("tickerHindiInput"),
  scriptHindiEditor: document.getElementById("scriptHindiEditor"),
  scriptWordCount: document.getElementById("scriptWordCount"),
  regenerateScriptBtn: document.getElementById("regenerateScriptBtn"),
  previewVoiceBtn: document.getElementById("previewVoiceBtn"),
  stopVoiceBtn: document.getElementById("stopVoiceBtn"),
  voiceStatusText: document.getElementById("voiceStatusText"),
  toMediaBtn: document.getElementById("toMediaBtn"),

  subtitlesEnabledToggle: document.getElementById("subtitlesEnabledToggle"),
  syncSubtitlesBtn: document.getElementById("syncSubtitlesBtn"),
  addSubtitleCueBtn: document.getElementById("addSubtitleCueBtn"),
  subtitleCuesList: document.getElementById("subtitleCuesList"),
  licensedImagesInput: document.getElementById("licensedImagesInput"),
  licensedVideosInput: document.getElementById("licensedVideosInput"),
  timelineAssetsList: document.getElementById("timelineAssetsList"),
  toMusicBtn: document.getElementById("toMusicBtn"),

  customMusicInput: document.getElementById("customMusicInput"),
  musicPresetsList: document.getElementById("musicPresetsList"),
  muteOriginalToggle: document.getElementById("muteOriginalToggle"),
  musicVolumeSlider: document.getElementById("musicVolumeSlider"),
  musicVolumePct: document.getElementById("musicVolumePct"),
  toExportBtn: document.getElementById("toExportBtn"),

  monitorFrame: document.getElementById("monitorFrame"),
  monitorSubtext: document.getElementById("monitorSubtext"),
  broadcastCanvas: document.getElementById("broadcastCanvas"),
  cropFillToggle: document.getElementById("cropFillToggle"),
  playMonitorBtn: document.getElementById("playMonitorBtn"),
  monitorTimecode: document.getElementById("monitorTimecode"),
  exportVideoBtn: document.getElementById("exportVideoBtn"),
  exportProgressBox: document.getElementById("exportProgressBox"),
  exportProgressLabel: document.getElementById("exportProgressLabel"),
  exportProgressPct: document.getElementById("exportProgressPct"),
  exportProgressFill: document.getElementById("exportProgressFill"),
  cancelExportBtn: document.getElementById("cancelExportBtn"),
  exportErrorBox: document.getElementById("exportErrorBox"),
  exportResultBox: document.getElementById("exportResultBox"),
  exportReadyLabel: document.getElementById("exportReadyLabel"),
  exportedPreviewPlayer: document.getElementById("exportedPreviewPlayer"),
  downloadVideoLink: document.getElementById("downloadVideoLink"),
  shareVideoBtn: document.getElementById("shareVideoBtn"),
  videoStage: document.getElementById("videoStage"),
};

// ---------------- UTILITIES ----------------

function showToast(message) {
  el.toastBanner.textContent = message;
  el.toastBanner.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    el.toastBanner.classList.add("hidden");
  }, 4200);
}

function setLiveBadge(isLive, text) {
  el.statusBadgeText.textContent = text;
  el.statusBadge.classList.toggle("live", Boolean(isLive));
}

function formatTime(sec) {
  const safe = Math.max(0, Math.floor(sec || 0));
  const m = String(Math.floor(safe / 60)).padStart(2, "0");
  const s = String(safe % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function formatBytes(bytes) {
  if (!bytes) return "0 MB";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getExtensionBadge(file) {
  const name = (file?.name || "").toLowerCase();
  if (name.endsWith(".mov") || file?.type === "video/quicktime") return "MOV";
  if (name.endsWith(".webm") || file?.type === "video/webm") return "WEBM";
  if (name.endsWith(".mkv") || file?.type === "video/x-matroska") return "MKV";
  return "MP4";
}

function isSupportedVideoFile(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith("video/")) return true;
  return /\.(mp4|m4v|mov|webm|mkv|3gp)$/i.test(file.name || "");
}

function getTotalTimelineDuration() {
  const assetsDuration = state.timelineAssets.reduce(
    (sum, a) => sum + Math.max(1, Number(a.durationSec) || 4),
    0
  );
  if (assetsDuration > 0) return assetsDuration;
  return state.sourceVideo?.durationSec || 12;
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

// ---------------- PWA & NAVIGATION ----------------

function initPwa() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("SW registration skipped:", err);
    });
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.deferredInstallPrompt = event;
    el.installPwaBtn.classList.remove("hidden");
  });

  window.addEventListener("appinstalled", () => {
    state.deferredInstallPrompt = null;
    el.installPwaBtn.classList.add("hidden");
    showToast("Al Zoria installed on your Home Screen.");
  });

  el.installPwaBtn.addEventListener("click", async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    el.installPwaBtn.classList.add("hidden");
  });
}

function goToStep(stepName) {
  state.activeStep = stepName;
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.step === stepName);
  });
  document.querySelectorAll(".step-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `step-${stepName}`);
  });

  if (stepName === "export") {
    if (el.sourcePreviewVideo && !el.sourcePreviewVideo.paused) {
      el.sourcePreviewVideo.pause();
    }
    updateMonitorCanvasDimensions();
    renderMonitorFrameAt(state.previewElapsedSec);
  } else {
    stopMonitorPreview();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function initNavigationAndProxyModal() {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => goToStep(btn.dataset.step));
  });

  el.toScriptBtn.addEventListener("click", () => goToStep("script"));
  el.toMediaBtn.addEventListener("click", () => goToStep("media"));
  el.toMusicBtn.addEventListener("click", () => goToStep("music"));
  el.toExportBtn.addEventListener("click", () => goToStep("export"));

  el.workerUrlInput.value = state.workerUrl;

  const openModal = () => {
    el.workerUrlInput.value = state.workerUrl;
    el.proxyModal.classList.remove("hidden");
    el.proxyModal.setAttribute("aria-hidden", "false");
  };
  const closeModal = () => {
    el.proxyModal.classList.add("hidden");
    el.proxyModal.setAttribute("aria-hidden", "true");
  };

  el.proxyConfigBtn.addEventListener("click", openModal);
  el.closeProxyBtn.addEventListener("click", closeModal);
  el.proxyModal.addEventListener("click", (e) => {
    if (e.target === el.proxyModal) closeModal();
  });

  el.saveProxyBtn.addEventListener("click", () => {
    const raw = el.workerUrlInput.value.trim().replace(/\/+$/, "");
    if (raw && !/^https?:\/\//i.test(raw)) {
      showToast("Please enter a valid https:// Cloudflare Worker URL.");
      return;
    }
    state.workerUrl = raw;
    if (raw) {
      localStorage.setItem(STORAGE_WORKER_KEY, raw);
      showToast("Free Gemini proxy URL saved.");
    } else {
      localStorage.removeItem(STORAGE_WORKER_KEY);
      showToast("Gemini proxy URL cleared.");
    }
    closeModal();
  });
}

// ---------------- REAL VIDEO UPLOAD & KEYFRAME EXTRACTION ----------------

function updateUploadProgress(pct, label, bytesLabel = "") {
  el.uploadProgressBox.classList.remove("hidden");
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  el.uploadProgressLabel.textContent = label;
  el.uploadProgressPct.textContent = `${clamped}%`;
  el.uploadProgressFill.style.width = `${clamped}%`;
  el.uploadBytesLabel.textContent = bytesLabel;
}

function loadVideoMetadata(videoEl, objectUrl) {
  return new Promise((resolve, reject) => {
    const onLoaded = () => {
      cleanup();
      resolve({
        durationSec: Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : 0,
        width: videoEl.videoWidth || 1280,
        height: videoEl.videoHeight || 720,
      });
    };
    const onError = () => {
      cleanup();
      reject(
        new Error(
          "This video format or codec could not be decoded by Android Chrome. Try converting to H.264 MP4 or WebM."
        )
      );
    };
    const cleanup = () => {
      videoEl.removeEventListener("loadedmetadata", onLoaded);
      videoEl.removeEventListener("error", onError);
    };
    videoEl.addEventListener("loadedmetadata", onLoaded);
    videoEl.addEventListener("error", onError);
    videoEl.src = objectUrl;
    videoEl.load();
  });
}

function seekAndCaptureFrame(videoEl, canvas, ctx, targetTimeSec) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      videoEl.removeEventListener("seeked", onSeeked);
      clearTimeout(timeoutId);
      const vw = videoEl.videoWidth || 640;
      const vh = videoEl.videoHeight || 360;
      const scale = Math.min(1, 480 / Math.max(vw, vh));
      canvas.width = Math.max(160, Math.round(vw * scale));
      canvas.height = Math.max(90, Math.round(vh * scale));
      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
      const base64 = dataUrl.split(",")[1] || "";
      resolve({
        timeSec: targetTimeSec,
        timestampLabel: formatTime(targetTimeSec),
        dataUrl,
        base64,
      });
    };
    const onSeeked = () => finish();
    const timeoutId = setTimeout(finish, 1800);
    videoEl.addEventListener("seeked", onSeeked);
    try {
      videoEl.currentTime = Math.max(0.05, targetTimeSec);
    } catch {
      finish();
    }
  });
}

async function handleSelectedSourceVideo(file) {
  el.uploadErrorBox.classList.add("hidden");
  el.aiErrorBox.classList.add("hidden");

  if (!file) return;
  if (!isSupportedVideoFile(file)) {
    el.uploadErrorBox.textContent =
      "Unsupported file selected. Please choose an MP4, MOV, WebM, or MKV video from your phone.";
    el.uploadErrorBox.classList.remove("hidden");
    return;
  }

  try {
    const sizeText = formatBytes(file.size);
    updateUploadProgress(12, "Loading video from phone storage…", `${file.name} • ${sizeText}`);

    // Clean up prior source URL if present
    if (state.sourceVideo?.url) {
      URL.revokeObjectURL(state.sourceVideo.url);
    }

    const objectUrl = URL.createObjectURL(file);
    const meta = await loadVideoMetadata(el.sourcePreviewVideo, objectUrl);
    if (!meta.durationSec) {
      throw new Error("Could not read video duration from this file.");
    }

    updateUploadProgress(32, "Preparing video preview & story keyframes…", `${meta.width}×${meta.height} • ${sizeText}`);

    // Extract 6 keyframes via hidden canvas
    const probeVideo = document.createElement("video");
    probeVideo.muted = true;
    probeVideo.playsInline = true;
    probeVideo.preload = "auto";
    await loadVideoMetadata(probeVideo, objectUrl);

    const offscreen = document.createElement("canvas");
    const offCtx = offscreen.getContext("2d");
    const ratios = [0.06, 0.22, 0.4, 0.58, 0.76, 0.9];
    const keyframes = [];

    for (let i = 0; i < ratios.length; i++) {
      const targetTime = Math.min(meta.durationSec - 0.1, meta.durationSec * ratios[i]);
      const frame = await seekAndCaptureFrame(probeVideo, offscreen, offCtx, targetTime);
      keyframes.push(frame);
      updateUploadProgress(
        35 + ((i + 1) / ratios.length) * 60,
        `Extracting story keyframe ${i + 1} of ${ratios.length}…`,
        `${formatTime(meta.durationSec)} • ${sizeText}`
      );
    }

    // Release probeVideo hardware decoder immediately (critical for Android phones with 1-2 decoder limits)
    probeVideo.pause();
    probeVideo.removeAttribute("src");
    probeVideo.load();

    updateUploadProgress(100, "Video ready for AI analysis", `${file.name} • ${sizeText}`);

    const format = getExtensionBadge(file);
    let fallbackImageEl = null;
    if (keyframes[0]?.dataUrl) {
      fallbackImageEl = new Image();
      fallbackImageEl.src = keyframes[0].dataUrl;
    }

    state.sourceVideo = {
      file,
      url: objectUrl,
      name: file.name,
      sizeBytes: file.size,
      durationSec: meta.durationSec,
      width: meta.width,
      height: meta.height,
      format,
      keyframes,
      fallbackImageEl,
    };

    // Show card UI
    el.selectedVideoCard.classList.remove("hidden");
    el.videoFormatBadge.textContent = format;
    el.videoDurationBadge.textContent = formatTime(meta.durationSec);
    el.selectedVideoName.textContent = file.name;
    el.selectedVideoSpecs.textContent = `${meta.width}×${meta.height} • ${sizeText}`;

    if (keyframes[0]?.dataUrl) {
      el.sourceThumbnailImg.src = keyframes[0].dataUrl;
      el.sourcePreviewVideo.setAttribute("poster", keyframes[0].dataUrl);
      el.sourcePreviewVideo.controls = true;
    }

    el.keyframeCount.textContent = String(keyframes.length);
    el.keyframesStrip.innerHTML = "";
    keyframes.forEach((kf) => {
      const img = document.createElement("img");
      img.src = kf.dataUrl;
      img.alt = `Keyframe at ${kf.timestampLabel}`;
      img.title = kf.timestampLabel;
      el.keyframesStrip.appendChild(img);
    });

    // Replace primary video asset in timeline and stage in DOM so Android Chrome keeps hardware decoder active
    state.timelineAssets.forEach((a) => {
      if (a.isPrimary && a.videoEl?.parentNode) {
        a.videoEl.pause();
        a.videoEl.parentNode.removeChild(a.videoEl);
      }
    });
    const otherAssets = state.timelineAssets.filter((a) => !a.isPrimary);
    const primaryVideoEl = await createStagedVideoElement(objectUrl);

    state.timelineAssets = [
      {
        id: "primary-source",
        type: "video",
        name: file.name,
        url: objectUrl,
        durationSec: meta.durationSec,
        isPrimary: true,
        licensedConfirmed: true,
        videoEl: primaryVideoEl,
      },
      ...otherAssets,
    ];
    renderTimelineAssets();
    if (state.activeStep === "export") {
      renderMonitorFrameAt(0);
    }

    el.analyzeVideoBtn.disabled = false;
    setTimeout(() => {
      el.uploadProgressBox.classList.add("hidden");
    }, 1200);
    showToast("Video loaded and ready for Hindi AI newsroom remaking.");
  } catch (err) {
    el.uploadProgressBox.classList.add("hidden");
    el.uploadErrorBox.textContent = err.message || "Failed to load selected video.";
    el.uploadErrorBox.classList.remove("hidden");
  }
}

function initUploadHandlers() {
  const onFilePick = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleSelectedSourceVideo(file);
    }
    e.target.value = "";
  };

  el.galleryVideoInput.addEventListener("change", onFilePick);
  el.filesVideoInput.addEventListener("change", onFilePick);

  document.querySelectorAll("#broadcastStyleChips .studio-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#broadcastStyleChips .studio-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      state.broadcastStyle = chip.dataset.style;
    });
  });

  el.userAngleInput.addEventListener("input", () => {
    state.userAngle = el.userAngleInput.value;
  });
}

// ---------------- FREE GEMINI PROXY AI ANALYSIS ----------------

async function runGeminiAnalysis(regenerateOnly = false) {
  el.aiErrorBox.classList.add("hidden");

  if (!state.sourceVideo) {
    showToast("Upload a video from your phone first.");
    return;
  }

  if (!state.workerUrl) {
    el.aiErrorBox.textContent =
      "Free Gemini Proxy URL is not set yet. Tap '⚙ AI Desk' in the top bar and paste your Cloudflare Worker URL.";
    el.aiErrorBox.classList.remove("hidden");
    el.proxyConfigBtn.click();
    return;
  }

  setLiveBadge(true, "ANALYZING");
  el.analyzeVideoBtn.disabled = true;
  el.regenerateScriptBtn.disabled = true;
  const origAnalyzeLabel = el.analyzeVideoBtn.textContent;
  el.analyzeVideoBtn.textContent = "⏳ Analyzing Video & Drafting Hindi Script…";

  try {
    const response = await fetch(state.workerUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        broadcastStyle: state.broadcastStyle,
        userAngle: state.userAngle.trim(),
        durationSec: state.sourceVideo.durationSec,
        videoName: state.sourceVideo.name,
        regenerateOnly,
        keyframes: state.sourceVideo.keyframes.map((k) => ({
          timestampLabel: k.timestampLabel,
          mimeType: "image/jpeg",
          dataBase64: k.base64,
        })),
      }),
    });

    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
      throw new Error(data?.error || `Proxy returned HTTP ${response.status}`);
    }

    state.analysis = data;
    state.categoryTag = (data.categoryTag || "GLOBAL DESK").toUpperCase();
    state.headlineHindi = data.headlineHindi || state.headlineHindi;
    state.tickerHindi = data.tickerHindi || state.tickerHindi;
    state.scriptHindi = data.scriptHindi || "";

    // Populate UI
    el.storyCategoryTag.textContent = state.categoryTag;
    el.storySummaryEn.textContent = data.storySummaryEnglish || "";
    el.storySummaryHi.textContent = data.storySummaryHindi || "";

    el.sceneBeatsList.innerHTML = "";
    (data.sceneBeats || []).forEach((beat) => {
      const row = document.createElement("div");
      row.className = "beat-row";
      row.innerHTML = `<span class="beat-time">${escapeHtml(beat.timeRange || "00:00")}</span><span>${escapeHtml(
        beat.descriptionHi || beat.descriptionEn || ""
      )}</span>`;
      el.sceneBeatsList.appendChild(row);
    });
    el.storyAnalysisCard.classList.remove("hidden");

    el.categoryTagInput.value = state.categoryTag;
    el.headlineHindiInput.value = state.headlineHindi;
    el.tickerHindiInput.value = state.tickerHindi;
    el.scriptHindiEditor.value = state.scriptHindi;
    updateScriptWordCount();

    // Populate subtitles
    if (Array.isArray(data.subtitleCues) && data.subtitleCues.length > 0) {
      state.subtitleCues = data.subtitleCues.map((c) => ({
        id: uid(),
        startSec: Number(c.startSec) || 0,
        endSec: Math.max((Number(c.startSec) || 0) + 1.5, Number(c.endSec) || 3),
        text: c.text || "",
      }));
    } else {
      syncSubtitlesFromScript();
    }
    renderSubtitleCues();
    showToast("Hindi broadcast script and subtitles generated!");
  } catch (err) {
    el.aiErrorBox.textContent = `AI analysis error: ${err.message}`;
    el.aiErrorBox.classList.remove("hidden");
  } finally {
    setLiveBadge(false, "STUDIO");
    el.analyzeVideoBtn.disabled = false;
    el.regenerateScriptBtn.disabled = false;
    el.analyzeVideoBtn.textContent = origAnalyzeLabel;
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ---------------- HINDI SCRIPT & WEB SPEECH VOICEOVER ----------------

function updateScriptWordCount() {
  const words = (el.scriptHindiEditor.value || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  el.scriptWordCount.textContent = `${words} words`;
}

function getBestHindiVoice() {
  if (!("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.toLowerCase() === "hi-in") ||
    voices.find((v) => v.lang.toLowerCase().startsWith("hi")) ||
    null
  );
}

function speakHindiScript(text) {
  if (!("speechSynthesis" in window)) {
    el.voiceStatusText.textContent = "Web Speech API is unavailable in this browser.";
    return;
  }
  const clean = (text || "").trim();
  if (!clean) {
    showToast("Enter or generate a Hindi script first.");
    return;
  }

  window.speechSynthesis.cancel();

  // Split by Devanagari/English sentence breaks to avoid Chrome mobile ~15s TTS cutoff
  const sentences = clean
    .split(/(?<=[।.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const preset = VOICE_PRESETS[state.voicePreset] || VOICE_PRESETS.PRIME;
  const hindiVoice = getBestHindiVoice();

  el.voiceStatusText.textContent = hindiVoice
    ? `Speaking in Hindi (${hindiVoice.name})…`
    : "Speaking with system Hindi voice (hi-IN)…";
  setLiveBadge(true, "VOICE LIVE");

  sentences.forEach((sentence, idx) => {
    const utter = new SpeechSynthesisUtterance(sentence);
    utter.lang = "hi-IN";
    if (hindiVoice) utter.voice = hindiVoice;
    utter.rate = preset.rate;
    utter.pitch = preset.pitch;
    if (idx === sentences.length - 1) {
      utter.onend = () => {
        el.voiceStatusText.textContent = "Hindi voiceover preview finished.";
        setLiveBadge(false, "STUDIO");
      };
      utter.onerror = () => {
        el.voiceStatusText.textContent = "Voiceover stopped or unavailable on this device.";
        setLiveBadge(false, "STUDIO");
      };
    }
    window.speechSynthesis.speak(utter);
  });
}

function initScriptAndVoiceHandlers() {
  el.analyzeVideoBtn.addEventListener("click", () => runGeminiAnalysis(false));
  el.regenerateScriptBtn.addEventListener("click", () => runGeminiAnalysis(true));

  el.categoryTagInput.addEventListener("input", () => {
    state.categoryTag = el.categoryTagInput.value;
  });
  el.headlineHindiInput.addEventListener("input", () => {
    state.headlineHindi = el.headlineHindiInput.value;
  });
  el.tickerHindiInput.addEventListener("input", () => {
    state.tickerHindi = el.tickerHindiInput.value;
  });
  el.scriptHindiEditor.addEventListener("input", () => {
    state.scriptHindi = el.scriptHindiEditor.value;
    updateScriptWordCount();
  });

  document.querySelectorAll("#voicePresetChips .studio-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#voicePresetChips .studio-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      state.voicePreset = chip.dataset.voice;
    });
  });

  if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = () => {
      const hv = getBestHindiVoice();
      if (hv) {
        el.voiceStatusText.textContent = `Hindi voice ready: ${hv.name} (${hv.lang})`;
      }
    };
  }

  el.previewVoiceBtn.addEventListener("click", () => {
    speakHindiScript(el.scriptHindiEditor.value);
  });
  el.stopVoiceBtn.addEventListener("click", () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    el.voiceStatusText.textContent = "Voiceover stopped.";
    setLiveBadge(false, "STUDIO");
  });
}

// ---------------- SUBTITLES & LICENSED FOOTAGE ----------------

function syncSubtitlesFromScript() {
  const script = (el.scriptHindiEditor.value || state.scriptHindi || "").trim();
  if (!script) {
    showToast("Write or generate a Hindi script first to sync subtitles.");
    return;
  }
  const chunks = script
    .split(/(?<=[।.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const totalSec = getTotalTimelineDuration();
  const slice = totalSec / Math.max(1, chunks.length);
  state.subtitleCues = chunks.map((text, idx) => ({
    id: uid(),
    startSec: Number((idx * slice).toFixed(1)),
    endSec: Number(((idx + 1) * slice).toFixed(1)),
    text,
  }));
  renderSubtitleCues();
  showToast(`Synced ${state.subtitleCues.length} Hindi subtitle lines.`);
}

function renderSubtitleCues() {
  el.subtitleCuesList.innerHTML = "";
  if (state.subtitleCues.length === 0) {
    el.subtitleCuesList.innerHTML = `<p class="muted small">No subtitle lines yet. Generate a Hindi script or tap "+ Add Line".</p>`;
    return;
  }

  state.subtitleCues.forEach((cue, index) => {
    const item = document.createElement("div");
    item.className = "cue-item";
    item.innerHTML = `
      <div class="btn-row" style="margin-bottom:8px;justify-content:space-between;">
        <span class="mono gold-text small">Cue #${index + 1}</span>
        <div class="btn-row">
          <input type="number" step="0.5" min="0" value="${cue.startSec}" aria-label="Start seconds" class="text-input mono" style="width:76px;padding:6px 8px;font-size:0.8rem;" data-field="start" />
          <span class="muted small">to</span>
          <input type="number" step="0.5" min="0.5" value="${cue.endSec}" aria-label="End seconds" class="text-input mono" style="width:76px;padding:6px 8px;font-size:0.8rem;" data-field="end" />
          <button type="button" class="btn-icon-pill" data-action="delete" aria-label="Delete subtitle cue">✕</button>
        </div>
      </div>
      <textarea class="text-input hindi-text" rows="2" data-field="text">${escapeHtml(cue.text)}</textarea>
    `;

    item.querySelector('[data-field="start"]').addEventListener("change", (e) => {
      cue.startSec = Math.max(0, Number(e.target.value) || 0);
    });
    item.querySelector('[data-field="end"]').addEventListener("change", (e) => {
      cue.endSec = Math.max(cue.startSec + 0.5, Number(e.target.value) || 1);
    });
    item.querySelector('[data-field="text"]').addEventListener("input", (e) => {
      cue.text = e.target.value;
    });
    item.querySelector('[data-action="delete"]').addEventListener("click", () => {
      state.subtitleCues = state.subtitleCues.filter((c) => c.id !== cue.id);
      renderSubtitleCues();
    });

    el.subtitleCuesList.appendChild(item);
  });
}

function renderTimelineAssets() {
  el.timelineAssetsList.innerHTML = "";
  if (state.timelineAssets.length === 0) {
    el.timelineAssetsList.innerHTML = `<p class="muted small">Upload your source video and add licensed photos or B-roll clips here.</p>`;
    return;
  }

  state.timelineAssets.forEach((asset, index) => {
    const card = document.createElement("div");
    card.className = "asset-item";
    const badge = asset.isPrimary ? "PRIMARY VIDEO" : asset.type === "image" ? "LICENSED PHOTO" : "LICENSED CLIP";

    card.innerHTML = `
      <div class="btn-row" style="justify-content:space-between;margin-bottom:6px;">
        <div>
          <span class="badge-gold">${badge}</span>
          <strong style="margin-left:8px;font-size:0.88rem;">${escapeHtml(asset.name)}</strong>
        </div>
        <div class="btn-row">
          <button type="button" class="btn-icon-pill" data-action="up" ${index === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="btn-icon-pill" data-action="down" ${index === state.timelineAssets.length - 1 ? "disabled" : ""}>↓</button>
          ${!asset.isPrimary ? `<button type="button" class="btn-icon-pill" data-action="remove">✕</button>` : ""}
        </div>
      </div>
      <div class="btn-row" style="justify-content:space-between;">
        <span class="mono muted small">Duration: ${formatTime(asset.durationSec)}</span>
        ${
          asset.type === "image"
            ? `<label class="small muted">Show for (sec): <input type="number" min="2" max="20" step="1" value="${asset.durationSec}" class="text-input mono" style="width:68px;padding:4px 8px;display:inline-block;" data-action="img-dur" /></label>`
            : ""
        }
      </div>
    `;

    card.querySelector('[data-action="up"]')?.addEventListener("click", () => {
      if (index === 0) return;
      const copy = [...state.timelineAssets];
      [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]];
      state.timelineAssets = copy;
      renderTimelineAssets();
    });
    card.querySelector('[data-action="down"]')?.addEventListener("click", () => {
      if (index >= state.timelineAssets.length - 1) return;
      const copy = [...state.timelineAssets];
      [copy[index], copy[index + 1]] = [copy[index + 1], copy[index]];
      state.timelineAssets = copy;
      renderTimelineAssets();
    });
    card.querySelector('[data-action="remove"]')?.addEventListener("click", () => {
      if (!asset.isPrimary && asset.videoEl?.parentNode) {
        asset.videoEl.pause();
        asset.videoEl.parentNode.removeChild(asset.videoEl);
      }
      if (!asset.isPrimary && asset.url) URL.revokeObjectURL(asset.url);
      state.timelineAssets = state.timelineAssets.filter((a) => a.id !== asset.id);
      renderTimelineAssets();
    });
    card.querySelector('[data-action="img-dur"]')?.addEventListener("change", (e) => {
      asset.durationSec = Math.max(2, Math.min(30, Number(e.target.value) || 4));
    });

    el.timelineAssetsList.appendChild(card);
  });
}

function initMediaAndSubtitleHandlers() {
  el.subtitlesEnabledToggle.addEventListener("change", () => {
    state.subtitlesEnabled = el.subtitlesEnabledToggle.checked;
  });

  document.querySelectorAll("#subtitleStyleChips .studio-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#subtitleStyleChips .studio-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      state.subtitleStyle = chip.dataset.substyle;
    });
  });

  el.syncSubtitlesBtn.addEventListener("click", syncSubtitlesFromScript);
  el.addSubtitleCueBtn.addEventListener("click", () => {
    const lastEnd = state.subtitleCues[state.subtitleCues.length - 1]?.endSec || 0;
    state.subtitleCues.push({
      id: uid(),
      startSec: lastEnd,
      endSec: lastEnd + 3.5,
      text: "यहाँ नया हिंदी सबटाइटल लिखें",
    });
    renderSubtitleCues();
  });

  el.licensedImagesInput.addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      const url = URL.createObjectURL(file);
      const imageEl = new Image();
      imageEl.src = url;
      await new Promise((res) => {
        imageEl.onload = res;
        imageEl.onerror = res;
      });
      state.timelineAssets.push({
        id: uid(),
        type: "image",
        name: file.name,
        url,
        durationSec: 4,
        isPrimary: false,
        licensedConfirmed: true,
        imageEl,
      });
    }
    e.target.value = "";
    renderTimelineAssets();
    if (files.length) showToast(`Added ${files.length} licensed image(s) to broadcast timeline.`);
  });

  el.licensedVideosInput.addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      if (!isSupportedVideoFile(file)) continue;
      const url = URL.createObjectURL(file);
      try {
        const videoEl = await createStagedVideoElement(url);
        const durationSec = Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : 5;
        state.timelineAssets.push({
          id: uid(),
          type: "video",
          name: file.name,
          url,
          durationSec: Math.max(1, durationSec),
          isPrimary: false,
          licensedConfirmed: true,
          videoEl,
        });
      } catch {
        URL.revokeObjectURL(url);
      }
    }
    e.target.value = "";
    renderTimelineAssets();
    if (files.length) showToast(`Added licensed B-roll clip(s) to timeline.`);
  });

  renderSubtitleCues();
  renderTimelineAssets();
}

// ---------------- NEWSROOM MUSIC SYNTHESIZER (WEB AUDIO API) ----------------

function startNewsroomMusicGraph(audioCtx, destinationNode, presetId, volume, customBuffer = null) {
  if (presetId === "NONE") {
    return () => {};
  }

  const masterGain = audioCtx.createGain();
  masterGain.gain.value = Math.max(0, Math.min(1, volume));
  masterGain.connect(destinationNode);

  if (presetId === "CUSTOM" && customBuffer) {
    const src = audioCtx.createBufferSource();
    src.buffer = customBuffer;
    src.loop = true;
    src.connect(masterGain);
    src.start(0);
    return () => {
      try {
        src.stop();
      } catch {}
      masterGain.disconnect();
    };
  }

  const bpm = MUSIC_PRESETS.find((p) => p.id === presetId)?.bpm || 110;
  const stepMs = (60 / bpm / 2) * 1000;

  // Ambient broadcast drone pad
  const padOsc1 = audioCtx.createOscillator();
  const padOsc2 = audioCtx.createOscillator();
  const padGain = audioCtx.createGain();
  padOsc1.type = presetId === "DIPLOMATIC_PIANO" ? "sine" : "sawtooth";
  padOsc2.type = "triangle";

  const rootFreq =
    presetId === "BREAKING_TENSION" ? 146.83 : presetId === "DIPLOMATIC_PIANO" ? 130.81 : 110.0;
  padOsc1.frequency.value = rootFreq;
  padOsc2.frequency.value = rootFreq * 1.498; // fifth

  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = presetId === "MIDNIGHT_DRONE" ? 420 : 880;

  padGain.gain.value = 0.25;
  padOsc1.connect(filter);
  padOsc2.connect(filter);
  filter.connect(padGain);
  padGain.connect(masterGain);
  padOsc1.start();
  padOsc2.start();

  // Rhythmic news pulse
  const pattern =
    presetId === "DIPLOMATIC_PIANO"
      ? [261.63, 329.63, 392.0, 329.63]
      : presetId === "MIDNIGHT_DRONE"
        ? [110, 0, 164.81, 0]
        : [220, 220, 329.63, 261.63, 220, 220, 392.0, 293.66];

  let step = 0;
  const intervalId = setInterval(() => {
    const freq = pattern[step % pattern.length];
    step++;
    if (!freq || audioCtx.state !== "running") return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();
    osc.type = presetId === "DIPLOMATIC_PIANO" ? "triangle" : "square";
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(env);
    env.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }, stepMs);

  return () => {
    clearInterval(intervalId);
    try {
      padOsc1.stop();
      padOsc2.stop();
    } catch {}
    masterGain.disconnect();
  };
}

function stopMusicPreview() {
  if (state.musicPreviewStopFn) {
    state.musicPreviewStopFn();
    state.musicPreviewStopFn = null;
  }
  if (state.musicPreviewCtx) {
    state.musicPreviewCtx.close().catch(() => {});
    state.musicPreviewCtx = null;
  }
  state.previewingMusicId = null;
}

async function toggleMusicPreview(presetId) {
  if (state.previewingMusicId === presetId) {
    stopMusicPreview();
    renderMusicPresets();
    return;
  }
  stopMusicPreview();
  if (presetId === "NONE") {
    renderMusicPresets();
    return;
  }

  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  await ctx.resume();
  let customBuffer = null;
  if (presetId === "CUSTOM" && state.customMusic?.file) {
    const arr = await state.customMusic.file.arrayBuffer();
    customBuffer = await ctx.decodeAudioData(arr);
  }
  state.musicPreviewCtx = ctx;
  state.previewingMusicId = presetId;
  state.musicPreviewStopFn = startNewsroomMusicGraph(
    ctx,
    ctx.destination,
    presetId,
    state.musicVolume,
    customBuffer
  );
  renderMusicPresets();
}

function renderMusicPresets() {
  el.musicPresetsList.innerHTML = "";
  const items = [...MUSIC_PRESETS];
  if (state.customMusic) {
    items.push({
      id: "CUSTOM",
      name: `Custom: ${state.customMusic.name}`,
      subtitle: "User-licensed uploaded audio track",
      bpm: 0,
    });
  }

  items.forEach((preset) => {
    const card = document.createElement("div");
    card.className = `music-item ${state.musicPreset === preset.id ? "active" : ""}`;
    const isPlaying = state.previewingMusicId === preset.id;
    card.innerHTML = `
      <div>
        <strong>${escapeHtml(preset.name)}</strong>
        <p class="muted small">${escapeHtml(preset.subtitle)}</p>
      </div>
      ${
        preset.id !== "NONE"
          ? `<button type="button" class="btn-icon-pill">${isPlaying ? "⏹ Stop" : "▶ Preview"}</button>`
          : `<span class="mono gold-text small">${state.musicPreset === "NONE" ? "Selected" : "Select"}</span>`
      }
    `;

    card.addEventListener("click", (e) => {
      state.musicPreset = preset.id;
      if (e.target.tagName === "BUTTON") {
        toggleMusicPreview(preset.id);
      } else {
        renderMusicPresets();
      }
    });

    el.musicPresetsList.appendChild(card);
  });
}

function initMusicHandlers() {
  el.customMusicInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (state.customMusic?.url) URL.revokeObjectURL(state.customMusic.url);
    state.customMusic = {
      name: file.name,
      url: URL.createObjectURL(file),
      file,
    };
    state.musicPreset = "CUSTOM";
    renderMusicPresets();
    showToast(`Imported custom audio: ${file.name}`);
    e.target.value = "";
  });

  el.muteOriginalToggle.addEventListener("change", () => {
    state.muteOriginalAudio = el.muteOriginalToggle.checked;
  });

  el.musicVolumeSlider.addEventListener("input", () => {
    const pct = Number(el.musicVolumeSlider.value) || 0;
    state.musicVolume = pct / 100;
    el.musicVolumePct.textContent = `${pct}%`;
  });

  renderMusicPresets();
}

// ---------------- BROADCAST CANVAS COMPOSITOR & EXPORT ----------------

function updateMonitorCanvasDimensions() {
  const isVertical = state.aspectRatio === "9:16";
  el.broadcastCanvas.width = isVertical ? 720 : 1280;
  el.broadcastCanvas.height = isVertical ? 1280 : 720;
  el.monitorFrame.classList.toggle("ratio-9-16", isVertical);
  el.monitorFrame.classList.toggle("ratio-16-9", !isVertical);
  el.monitorSubtext.textContent = isVertical
    ? "9:16 Vertical Reels/Shorts Broadcast (720×1280)"
    : "16:9 International Broadcast (1280×720)";
}

function findTimelineAssetAt(elapsedSec) {
  let cursor = 0;
  for (const asset of state.timelineAssets) {
    const dur = Math.max(1, Number(asset.durationSec) || 4);
    if (elapsedSec <= cursor + dur) {
      return { asset, localTimeSec: Math.max(0, elapsedSec - cursor) };
    }
    cursor += dur;
  }
  const last = state.timelineAssets[state.timelineAssets.length - 1];
  return last ? { asset: last, localTimeSec: 0 } : null;
}

function drawMediaFitOrFill(ctx, source, srcW, srcH, dstW, dstH, fill) {
  if (!srcW || !srcH) return;
  const srcRatio = srcW / srcH;
  const dstRatio = dstW / dstH;
  let drawW = dstW;
  let drawH = dstH;
  let drawX = 0;
  let drawY = 0;

  if (fill) {
    if (srcRatio > dstRatio) {
      drawH = dstH;
      drawW = dstH * srcRatio;
      drawX = (dstW - drawW) / 2;
    } else {
      drawW = dstW;
      drawH = dstW / srcRatio;
      drawY = (dstH - drawH) / 2;
    }
  } else {
    if (srcRatio > dstRatio) {
      drawW = dstW;
      drawH = dstW / srcRatio;
      drawY = (dstH - drawH) / 2;
    } else {
      drawH = dstH;
      drawW = dstH * srcRatio;
      drawX = (dstW - drawW) / 2;
    }
  }
  ctx.drawImage(source, drawX, drawY, drawW, drawH);
}

function wrapLines(ctx, text, maxWidth) {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawBroadcastFrame(ctx, w, h, elapsedSec) {
  // Deep newsroom navy-black backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#071122");
  grad.addColorStop(1, "#04070D");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Active video or image
  const slot = findTimelineAssetAt(elapsedSec);
  if (slot) {
    const { asset } = slot;
    if (asset.type === "video" && asset.videoEl && asset.videoEl.readyState >= 2) {
      drawMediaFitOrFill(
        ctx,
        asset.videoEl,
        asset.videoEl.videoWidth,
        asset.videoEl.videoHeight,
        w,
        h,
        state.cropFill
      );
    } else if (asset.type === "image" && asset.imageEl && asset.imageEl.complete) {
      drawMediaFitOrFill(
        ctx,
        asset.imageEl,
        asset.imageEl.naturalWidth,
        asset.imageEl.naturalHeight,
        w,
        h,
        state.cropFill
      );
    } else if (asset.isPrimary && state.sourceVideo?.fallbackImageEl?.complete) {
      drawMediaFitOrFill(
        ctx,
        state.sourceVideo.fallbackImageEl,
        state.sourceVideo.fallbackImageEl.naturalWidth,
        state.sourceVideo.fallbackImageEl.naturalHeight,
        w,
        h,
        state.cropFill
      );
    }
  } else {
    ctx.fillStyle = "rgba(212, 175, 55, 0.85)";
    ctx.font = `700 ${Math.round(w * 0.032)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("AL ZORIA STUDIO MONITOR — UPLOAD VIDEO TO PREVIEW", w / 2, h / 2);
  }

  // Top gradient scrim for broadcast bug
  const topScrim = ctx.createLinearGradient(0, 0, 0, h * 0.16);
  topScrim.addColorStop(0, "rgba(4, 7, 13, 0.85)");
  topScrim.addColorStop(1, "rgba(4, 7, 13, 0)");
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, w, h * 0.16);

  // Top-left AL ZORIA LIVE + Category Pill
  const pad = Math.round(w * 0.035);
  const bugH = Math.round(h * 0.055);
  ctx.fillStyle = "#E03131";
  ctx.fillRect(pad, pad, Math.round(w * 0.11), bugH);
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${Math.round(bugH * 0.45)}px "JetBrains Mono", monospace`;
  ctx.fillText("LIVE", pad + Math.round(w * 0.055), pad + bugH / 2);

  const brandX = pad + Math.round(w * 0.118);
  const brandW = Math.round(w * 0.23);
  ctx.fillStyle = "rgba(7, 17, 34, 0.92)";
  ctx.fillRect(brandX, pad, brandW, bugH);
  ctx.strokeStyle = "#D4AF37";
  ctx.lineWidth = 2;
  ctx.strokeRect(brandX, pad, brandW, bugH);
  ctx.fillStyle = "#F3D16B";
  ctx.fillText("AL ZORIA", brandX + brandW / 2, pad + bugH / 2);

  // Category tag top-right
  const tagText = (state.categoryTag || "GLOBAL DESK").slice(0, 22);
  ctx.font = `700 ${Math.round(bugH * 0.4)}px "JetBrains Mono", monospace`;
  const tagW = Math.max(120, ctx.measureText(tagText).width + 26);
  ctx.fillStyle = "#D4AF37";
  ctx.fillRect(w - pad - tagW, pad, tagW, bugH);
  ctx.fillStyle = "#04070D";
  ctx.fillText(tagText, w - pad - tagW / 2, pad + bugH / 2);

  // Lower-third Chyron (Headline + Ticker)
  const lowerH = Math.round(h * 0.145);
  const lowerY = h - lowerH - Math.round(h * 0.025);
  const boxW = w - pad * 2;

  ctx.fillStyle = "rgba(7, 17, 34, 0.92)";
  ctx.fillRect(pad, lowerY, boxW, lowerH);
  ctx.fillStyle = "#D4AF37";
  ctx.fillRect(pad, lowerY, 8, lowerH);

  // Headline Hindi
  ctx.textAlign = "left";
  ctx.fillStyle = "#F5F7FB";
  ctx.font = `700 ${Math.round(lowerH * 0.3)}px "Noto Sans Devanagari", sans-serif`;
  const headline = (state.headlineHindi || "ताज़ा अंतरराष्ट्रीय समाचार").trim();
  ctx.fillText(headline, pad + 22, lowerY + lowerH * 0.34, boxW - 36);

  // Ticker bar
  const tickerY = lowerY + lowerH * 0.62;
  ctx.fillStyle = "#D4AF37";
  ctx.fillRect(pad + 8, tickerY, boxW - 8, lowerH * 0.38);
  ctx.fillStyle = "#04070D";
  ctx.font = `700 ${Math.round(lowerH * 0.21)}px "Noto Sans Devanagari", sans-serif`;
  const ticker = (state.tickerHindi || "अल ज़ोरिया न्यूज़ डेस्क • ताज़ा अपडेट").trim();
  ctx.fillText(ticker, pad + 22, tickerY + lowerH * 0.19, boxW - 36);

  // Active Subtitle Cue
  if (state.subtitlesEnabled) {
    const activeCue = state.subtitleCues.find(
      (c) => elapsedSec >= c.startSec && elapsedSec <= c.endSec
    );
    if (activeCue && activeCue.text.trim()) {
      const subFontSize = Math.round(w * (state.aspectRatio === "9:16" ? 0.04 : 0.028));
      ctx.font = `600 ${subFontSize}px "Noto Sans Devanagari", sans-serif`;
      const lines = wrapLines(ctx, activeCue.text, w * 0.82).slice(0, 2);
      const lineH = Math.round(subFontSize * 1.45);
      const boxH = lines.length * lineH + 18;
      const subBottomY = lowerY - Math.round(h * 0.025);
      const subTopY = subBottomY - boxH;
      const subBoxW = Math.min(w * 0.88, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 36);
      const subBoxX = (w - subBoxW) / 2;

      if (state.subtitleStyle === "NEWSROOM_GOLD") {
        ctx.fillStyle = "rgba(7, 17, 34, 0.9)";
        ctx.fillRect(subBoxX, subTopY, subBoxW, boxH);
        ctx.strokeStyle = "#D4AF37";
        ctx.lineWidth = 2;
        ctx.strokeRect(subBoxX, subTopY, subBoxW, boxH);
        ctx.fillStyle = "#F3D16B";
      } else if (state.subtitleStyle === "CLASSIC") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.82)";
        ctx.fillRect(subBoxX, subTopY, subBoxW, boxH);
        ctx.fillStyle = "#FFFFFF";
      } else {
        ctx.fillStyle = "rgba(4, 7, 13, 0.5)";
        ctx.fillRect(subBoxX, subTopY, subBoxW, boxH);
        ctx.fillStyle = "#F5F7FB";
      }

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      lines.forEach((line, i) => {
        ctx.fillText(line, w / 2, subTopY + 12 + lineH * (i + 0.5));
      });
    }
  }
}

function renderMonitorFrameAt(elapsedSec) {
  const ctx = el.broadcastCanvas.getContext("2d");
  const total = getTotalTimelineDuration();
  el.monitorTimecode.textContent = `${formatTime(elapsedSec)} / ${formatTime(total)}`;
  drawBroadcastFrame(ctx, el.broadcastCanvas.width, el.broadcastCanvas.height, elapsedSec);
}

function createStagedVideoElement(objectUrl) {
  return new Promise((resolve, reject) => {
    const v = document.createElement("video");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    v.playsInline = true;
    v.muted = true;
    v.preload = "auto";
    if (el.videoStage) {
      el.videoStage.appendChild(v);
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      v.removeEventListener("loadeddata", onLoadedData);
      v.removeEventListener("canplay", onLoadedData);
      v.removeEventListener("error", onError);
      clearTimeout(timer);
      resolve(v);
    };
    const onLoadedData = () => {
      try {
        if (v.currentTime < 0.02) v.currentTime = 0.05;
      } catch {}
      setTimeout(finish, 120);
    };
    const onError = () => {
      if (settled) return;
      settled = true;
      v.removeEventListener("loadeddata", onLoadedData);
      v.removeEventListener("canplay", onLoadedData);
      v.removeEventListener("error", onError);
      clearTimeout(timer);
      if (v.parentNode) v.parentNode.removeChild(v);
      reject(new Error("Could not decode video for playback."));
    };
    const timer = setTimeout(finish, 3000);

    v.addEventListener("loadeddata", onLoadedData);
    v.addEventListener("canplay", onLoadedData);
    v.addEventListener("error", onError);
    v.src = objectUrl;
    v.load();
  });
}

function safePlayVideo(videoEl, wantMuted) {
  videoEl.muted = wantMuted;
  const p = videoEl.play();
  if (p && typeof p.catch === "function") {
    return p.catch(() => {
      // Android Chrome autoplay policy fallback: retry muted so video frames play cleanly
      videoEl.muted = true;
      return videoEl.play().catch(() => {});
    });
  }
  return Promise.resolve();
}

function stopMonitorPreview() {
  state.previewPlaying = false;
  if (state.previewRafId) {
    cancelAnimationFrame(state.previewRafId);
    state.previewRafId = null;
  }
  state.timelineAssets.forEach((a) => {
    if (a.type === "video" && a.videoEl) {
      a.videoEl.pause();
    }
  });
  stopMusicPreview();
  el.playMonitorBtn.textContent = "▶ Play / Pause Preview";
}

function toggleMonitorPreview() {
  if (state.previewPlaying) {
    stopMonitorPreview();
    return;
  }
  if (!state.timelineAssets.length) {
    showToast("Upload a video first to preview the broadcast.");
    return;
  }

  // Release competing decoder from Step 1 preview player before starting broadcast monitor
  if (el.sourcePreviewVideo && !el.sourcePreviewVideo.paused) {
    el.sourcePreviewVideo.pause();
  }

  state.previewPlaying = true;
  el.playMonitorBtn.textContent = "⏸ Pause Preview";
  const total = getTotalTimelineDuration();
  if (state.previewElapsedSec >= total - 0.05) state.previewElapsedSec = 0;
  state.previewStartTimeMs = performance.now() - state.previewElapsedSec * 1000;

  // Synchronously unlock & start current video clip inside user gesture (required by Android Chrome)
  let currentPlayingAssetId = null;
  let lastPlayKickMs = 0;
  const initialSlot = findTimelineAssetAt(state.previewElapsedSec);
  if (initialSlot && initialSlot.asset.type === "video" && initialSlot.asset.videoEl) {
    currentPlayingAssetId = initialSlot.asset.id;
    const v = initialSlot.asset.videoEl;
    try {
      v.currentTime = Math.min(initialSlot.localTimeSec, Math.max(0.05, initialSlot.asset.durationSec - 0.1));
    } catch {}
    safePlayVideo(v, state.muteOriginalAudio);
    lastPlayKickMs = performance.now();
  }

  // Start selected background music bed during preview
  if (state.musicPreset !== "NONE") {
    toggleMusicPreview(state.musicPreset).catch(() => {});
  }

  const tick = (now) => {
    if (!state.previewPlaying) return;
    const elapsed = (now - state.previewStartTimeMs) / 1000;
    if (elapsed >= total) {
      state.previewElapsedSec = 0;
      renderMonitorFrameAt(0);
      stopMonitorPreview();
      return;
    }
    state.previewElapsedSec = elapsed;

    const slot = findTimelineAssetAt(elapsed);
    if (slot && slot.asset.id !== currentPlayingAssetId) {
      state.timelineAssets.forEach((a) => {
        if (a.type === "video" && a.videoEl && a.id !== slot.asset.id) {
          a.videoEl.pause();
        }
      });
      currentPlayingAssetId = slot.asset.id;
      if (slot.asset.type === "video" && slot.asset.videoEl) {
        try {
          slot.asset.videoEl.currentTime = Math.min(slot.localTimeSec, Math.max(0.05, slot.asset.durationSec - 0.1));
        } catch {}
        safePlayVideo(slot.asset.videoEl, state.muteOriginalAudio);
        lastPlayKickMs = now;
      }
    } else if (
      slot &&
      slot.asset.type === "video" &&
      slot.asset.videoEl &&
      slot.asset.videoEl.paused &&
      !slot.asset.videoEl.ended &&
      now - lastPlayKickMs > 450
    ) {
      // Retry play if Android Chrome silently paused the off-canvas decoder
      safePlayVideo(slot.asset.videoEl, true);
      lastPlayKickMs = now;
    }

    renderMonitorFrameAt(elapsed);
    state.previewRafId = requestAnimationFrame(tick);
  };
  state.previewRafId = requestAnimationFrame(tick);
}

function getRecorderCandidates(preferWebmOnly = false) {
  const webmList = [
    { mime: "video/webm;codecs=vp8,opus", ext: "webm" },
    { mime: "video/webm;codecs=vp9,opus", ext: "webm" },
    { mime: "video/webm", ext: "webm" },
    { mime: "", ext: "webm" },
  ];
  const mp4List = [
    { mime: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", ext: "mp4" },
    { mime: "video/mp4", ext: "mp4" },
  ];
  if (preferWebmOnly) return webmList;
  return [...mp4List, ...webmList];
}

function startWorkingMediaRecorder(stream, preferWebmOnly = false) {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("MediaRecorder is not supported on this browser.");
  }

  const candidates = getRecorderCandidates(preferWebmOnly).filter(
    (c) => !c.mime || MediaRecorder.isTypeSupported(c.mime)
  );

  let lastError = null;
  for (const candidate of candidates) {
    // Try with target bitrate first, then minimal options for stricter Android Chrome encoders
    const attempts = candidate.mime
      ? [{ mimeType: candidate.mime, videoBitsPerSecond: 3_000_000 }, { mimeType: candidate.mime }]
      : [{ videoBitsPerSecond: 3_000_000 }, {}];
    for (const options of attempts) {
      try {
        const recorder = new MediaRecorder(stream, options);
        const chunks = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.start(250);
        return { recorder, chunks, chosen: candidate };
      } catch (err) {
        lastError = err;
      }
    }
  }
  throw lastError || new Error("No compatible video recorder codec available on this device.");
}

function resumeAudioWithTimeout(audioCtx, timeoutMs = 900) {
  return Promise.race([
    audioCtx.resume().catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

async function runSingleExportPass(preferWebmOnly = false, includeAudio = true) {
  let audioCtx = null;
  let stopMusicFn = null;
  let keepAliveOsc = null;
  let keepAliveGain = null;
  let heartbeatId = null;

  try {
    updateMonitorCanvasDimensions();
    const totalSec = getTotalTimelineDuration();
    const canvasStream = el.broadcastCanvas.captureStream(30);
    const canvasVideoTrack = canvasStream.getVideoTracks()[0];

    // Build mixed audio track via Web Audio API with timeout so suspended audio never hangs export at 0%
    let audioTracks = [];
    let origAudioSrc = null;
    if (includeAudio) {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        await resumeAudioWithTimeout(audioCtx, 900);
        const dest = audioCtx.createMediaStreamDestination();

        keepAliveOsc = audioCtx.createOscillator();
        keepAliveGain = audioCtx.createGain();
        keepAliveGain.gain.value = 0.00001;
        keepAliveOsc.connect(keepAliveGain);
        keepAliveGain.connect(dest);
        keepAliveOsc.start();

        let customBuffer = null;
        if (state.musicPreset === "CUSTOM" && state.customMusic?.file) {
          const arr = await state.customMusic.file.arrayBuffer();
          customBuffer = await audioCtx.decodeAudioData(arr);
        }
        stopMusicFn = startNewsroomMusicGraph(
          audioCtx,
          dest,
          state.musicPreset,
          state.musicVolume,
          customBuffer
        );

        // Optional original video audio mix when unmuted
        if (!state.muteOriginalAudio && state.sourceVideo?.file) {
          try {
            const videoBytes = await state.sourceVideo.file.arrayBuffer();
            const decodedAudio = await audioCtx.decodeAudioData(videoBytes.slice(0));
            origAudioSrc = audioCtx.createBufferSource();
            origAudioSrc.buffer = decodedAudio;
            const origGain = audioCtx.createGain();
            origGain.gain.value = 0.85;
            origAudioSrc.connect(origGain);
            origGain.connect(dest);
            origAudioSrc.start(0);
          } catch {
            // Ignore if file has no audio track or audio codec cannot be decoded via WebAudio
          }
        }
        audioTracks = dest.stream.getAudioTracks();
      } catch {
        audioTracks = [];
      }
    }

    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...audioTracks,
    ]);

    // Prime initial video frame before starting recorder
    const firstSlot = findTimelineAssetAt(0);
    if (firstSlot?.asset?.type === "video" && firstSlot.asset.videoEl) {
      try {
        firstSlot.asset.videoEl.currentTime = 0.05;
      } catch {}
    }
    renderMonitorFrameAt(0);

    const { recorder, chunks, chosen } = startWorkingMediaRecorder(combinedStream, preferWebmOnly);
    el.exportProgressLabel.textContent = `Recording ${chosen.ext.toUpperCase()} broadcast…`;

    const stoppedPromise = new Promise((resolve) => {
      recorder.onstop = resolve;
      recorder.onerror = () => resolve();
    });

    let activeAssetId = null;
    let lastExportPlayKickMs = 0;
    const startMs = performance.now();

    await new Promise((resolveRender) => {
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        if (heartbeatId) clearInterval(heartbeatId);
        resolveRender();
      };

      const renderTick = () => {
        if (finished) return;
        if (state.exportAbortRequested) {
          done();
          return;
        }
        const now = performance.now();
        const elapsed = (now - startMs) / 1000;
        const pct = Math.min(99, Math.round((elapsed / totalSec) * 100));
        el.exportProgressPct.textContent = `${pct}%`;
        el.exportProgressFill.style.width = `${pct}%`;

        const slot = findTimelineAssetAt(elapsed);
        if (slot && slot.asset.id !== activeAssetId) {
          state.timelineAssets.forEach((a) => {
            if (a.type === "video" && a.videoEl && a.id !== slot.asset.id) {
              a.videoEl.pause();
            }
          });
          activeAssetId = slot.asset.id;
          if (slot.asset.type === "video" && slot.asset.videoEl) {
            try {
              slot.asset.videoEl.currentTime = Math.min(slot.localTimeSec, Math.max(0.05, slot.asset.durationSec - 0.1));
            } catch {}
            safePlayVideo(slot.asset.videoEl, true);
            lastExportPlayKickMs = now;
          }
        } else if (
          slot &&
          slot.asset.type === "video" &&
          slot.asset.videoEl &&
          slot.asset.videoEl.paused &&
          !slot.asset.videoEl.ended &&
          now - lastExportPlayKickMs > 450
        ) {
          safePlayVideo(slot.asset.videoEl, true);
          lastExportPlayKickMs = now;
        }

        renderMonitorFrameAt(elapsed);
        if (canvasVideoTrack && typeof canvasVideoTrack.requestFrame === "function") {
          canvasVideoTrack.requestFrame();
        }

        if (elapsed >= totalSec) {
          done();
          return;
        }
        requestAnimationFrame(renderTick);
      };

      // Safety 30fps interval so mobile Chrome power throttling cannot pause frame pumping
      heartbeatId = setInterval(() => {
        if (finished || state.exportAbortRequested) return;
        const elapsed = (performance.now() - startMs) / 1000;
        renderMonitorFrameAt(elapsed);
        if (canvasVideoTrack && typeof canvasVideoTrack.requestFrame === "function") {
          canvasVideoTrack.requestFrame();
        }
        if (elapsed >= totalSec) {
          done();
        }
      }, 33);

      requestAnimationFrame(renderTick);
    });

    state.timelineAssets.forEach((a) => {
      if (a.type === "video" && a.videoEl) a.videoEl.pause();
    });

    if (recorder.state !== "inactive") {
      recorder.stop();
    }
    await stoppedPromise;

    if (origAudioSrc) {
      try {
        origAudioSrc.stop();
      } catch {}
    }

    const blob = new Blob(chunks, { type: chosen.mime || `video/${chosen.ext}` });
    return { blob, chosen };
  } finally {
    if (heartbeatId) clearInterval(heartbeatId);
    if (stopMusicFn) stopMusicFn();
    if (keepAliveOsc) {
      try {
        keepAliveOsc.stop();
      } catch {}
    }
    if (audioCtx) audioCtx.close().catch(() => {});
  }
}

async function exportBroadcastVideo() {
  if (state.exporting) return;
  el.exportErrorBox.classList.add("hidden");

  if (!state.timelineAssets.length) {
    el.exportErrorBox.textContent = "Please upload a video in Step 1 before exporting.";
    el.exportErrorBox.classList.remove("hidden");
    showToast("Upload a video before exporting.");
    return;
  }

  if (typeof MediaRecorder === "undefined") {
    el.exportErrorBox.textContent = "Video recording (MediaRecorder) is not supported in this browser. Please open in Chrome on Android.";
    el.exportErrorBox.classList.remove("hidden");
    return;
  }

  stopMonitorPreview();
  stopMusicPreview();
  if (el.sourcePreviewVideo && !el.sourcePreviewVideo.paused) {
    el.sourcePreviewVideo.pause();
  }

  state.exporting = true;
  state.exportAbortRequested = false;
  el.exportVideoBtn.disabled = true;
  el.exportProgressLabel.textContent = "Preparing video encoder…";
  el.exportProgressBox.classList.remove("hidden");
  el.exportResultBox.classList.add("hidden");
  el.exportProgressPct.textContent = "0%";
  el.exportProgressFill.style.width = "0%";
  el.exportProgressBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  setLiveBadge(true, "EXPORTING");

  // Synchronously unlock all timeline video decoders with a 650ms safety timeout so play() never hangs export
  const unlockPromises = [];
  for (const asset of state.timelineAssets) {
    if (asset.type === "video" && asset.videoEl) {
      asset.videoEl.muted = true;
      const p = asset.videoEl.play();
      if (p && typeof p.then === "function") {
        unlockPromises.push(
          Promise.race([
            p
              .then(() => {
                asset.videoEl.pause();
              })
              .catch(() => {}),
            new Promise((resolve) => setTimeout(resolve, 650)),
          ])
        );
      }
    }
  }
  await Promise.all(unlockPromises);

  try {
    let result = await runSingleExportPass(false, true);

    // Some Android phones report video/mp4 support but produce an empty file; auto-retry with WebM
    if (!state.exportAbortRequested && (!result.blob || result.blob.size < 4096) && result.chosen.ext === "mp4") {
      el.exportProgressLabel.textContent = "Retrying with Chrome WebM encoder…";
      el.exportProgressPct.textContent = "0%";
      el.exportProgressFill.style.width = "0%";
      result = await runSingleExportPass(true, true);
    }

    // Final fallback: video-only WebM if WebAudio track stalled MediaRecorder on this device
    if (!state.exportAbortRequested && (!result.blob || result.blob.size < 4096)) {
      el.exportProgressLabel.textContent = "Retrying in compatibility video mode…";
      el.exportProgressPct.textContent = "0%";
      el.exportProgressFill.style.width = "0%";
      result = await runSingleExportPass(true, false);
    }

    if (state.exportAbortRequested) {
      el.exportProgressBox.classList.add("hidden");
      showToast("Export cancelled.");
      return;
    }

    if (!result.blob || result.blob.size < 512) {
      throw new Error("Encoded video output was empty on this device. Try opening in standard Android Chrome.");
    }

    el.exportProgressPct.textContent = "100%";
    el.exportProgressFill.style.width = "100%";

    if (state.exportedUrl) URL.revokeObjectURL(state.exportedUrl);
    state.exportedBlob = result.blob;
    state.exportedUrl = URL.createObjectURL(result.blob);

    const filename = `AlZoria_Broadcast_${Date.now()}.${result.chosen.ext}`;
    el.exportedPreviewPlayer.src = state.exportedUrl;
    el.downloadVideoLink.href = state.exportedUrl;
    el.downloadVideoLink.download = filename;
    el.exportReadyLabel.textContent = `● Broadcast Video Ready (${result.chosen.ext.toUpperCase()} • ${formatBytes(result.blob.size)})`;
    el.exportResultBox.classList.remove("hidden");
    el.exportResultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    showToast(`Exported ${result.chosen.ext.toUpperCase()} ready! Tap Download Video.`);
  } catch (err) {
    el.exportProgressBox.classList.add("hidden");
    el.exportErrorBox.textContent = `Export failed: ${err.message}`;
    el.exportErrorBox.classList.remove("hidden");
    showToast(`Export error: ${err.message}`);
  } finally {
    state.exporting = false;
    el.exportVideoBtn.disabled = false;
    setLiveBadge(false, "STUDIO");
  }
}

function initExportHandlers() {
  document.querySelectorAll("#aspectRatioChips .studio-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#aspectRatioChips .studio-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      state.aspectRatio = chip.dataset.ratio;
      updateMonitorCanvasDimensions();
      renderMonitorFrameAt(state.previewElapsedSec);
    });
  });

  el.cropFillToggle.addEventListener("change", () => {
    state.cropFill = el.cropFillToggle.checked;
    renderMonitorFrameAt(state.previewElapsedSec);
  });

  el.playMonitorBtn.addEventListener("click", toggleMonitorPreview);
  el.exportVideoBtn.addEventListener("click", exportBroadcastVideo);
  el.cancelExportBtn.addEventListener("click", () => {
    state.exportAbortRequested = true;
  });

  el.downloadVideoLink.addEventListener("click", (e) => {
    if (!state.exportedUrl || !state.exportedBlob) {
      e.preventDefault();
      showToast("Export the broadcast video first.");
      return;
    }
    // Always trigger download cleanly via an attached anchor for Android Chrome / standalone PWA reliability
    e.preventDefault();
    const filename = el.downloadVideoLink.download || `AlZoria_Broadcast_${Date.now()}.webm`;
    try {
      const tempUrl = URL.createObjectURL(state.exportedBlob);
      const a = document.createElement("a");
      a.href = tempUrl;
      a.download = filename;
      a.rel = "noopener";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        if (a.parentNode) a.parentNode.removeChild(a);
        URL.revokeObjectURL(tempUrl);
      }, 45_000);
      showToast(`Download started: ${filename}`);
    } catch {
      showToast("Tap Share → Save to save the video on this device.");
    }
  });

  el.shareVideoBtn.addEventListener("click", async () => {
    if (!state.exportedBlob) {
      showToast("Export the broadcast video first.");
      return;
    }
    const ext = el.downloadVideoLink.download.endsWith(".mp4") ? "mp4" : "webm";
    const file = new File([state.exportedBlob], el.downloadVideoLink.download, {
      type: state.exportedBlob.type || `video/${ext}`,
    });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: "AL ZORIA Hindi Broadcast",
          text: state.headlineHindi || "Al Zoria AI Video Remake",
          files: [file],
        });
      } catch {}
    } else {
      showToast("Use the Download Video button to save and share from your phone.");
    }
  });
}

// ---------------- BOOT ----------------

initPwa();
initNavigationAndProxyModal();
initUploadHandlers();
initScriptAndVoiceHandlers();
initMediaAndSubtitleHandlers();
initMusicHandlers();
initExportHandlers();
updateMonitorCanvasDimensions();
renderMonitorFrameAt(0);
