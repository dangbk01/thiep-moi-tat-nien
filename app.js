/**
 * Interactive logic for Year End Party Digital Invitation
 * Features: Config hydration, URL personalization (?to=), Canvas starlight & confetti,
 * Web Audio welcome chime, Live countdown, RSVP modal (localStorage + optional webhook),
 * Native Calendar (.ics) export, Web Share / Clipboard, and PWA install support.
 */

(() => {
  "use strict";

  const CFG = window.INVITATION_CONFIG;
  if (!CFG) {
    console.error("INVITATION_CONFIG is missing.");
    return;
  }

  const STORAGE_KEY_RSVP = "yep_invitation_rsvp_v1";
  const STORAGE_KEY_SOUND = "yep_invitation_sound_v1";

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  // State
  let soundEnabled = true;
  let deferredInstallPrompt = null;
  let toastTimer = null;
  let countdownInterval = null;
  let lastSavedRsvp = null;

  try {
    const savedSound = localStorage.getItem(STORAGE_KEY_SOUND);
    if (savedSound !== null) {
      soundEnabled = savedSound === "true";
    } else {
      soundEnabled = Boolean(CFG.effects?.enableWelcomeChime);
    }
  } catch {
    soundEnabled = Boolean(CFG.effects?.enableWelcomeChime);
  }

  // --------------------------------------------------------------------------
  // 1. SANITIZATION & PERSONALIZATION (?to=GuestName)
  // --------------------------------------------------------------------------
  function getPersonalizedGuest() {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get("to");
      if (!raw) return null;
      const cleaned = raw.replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 60);
      return cleaned || null;
    } catch {
      return null;
    }
  }

  /**
   * Safely builds paragraph content replacing {group} (bold) and {guest} (bold if personalized)
   * without using raw innerHTML on untrusted input.
   */
  function renderTemplatedText(el, template, replacements) {
    el.textContent = "";
    const parts = template.split(/(\{group\}|\{guest\}|\{guestShort\})/g);
    for (const part of parts) {
      if (part === "{group}") {
        const strong = document.createElement("strong");
        strong.textContent = replacements.group;
        el.appendChild(strong);
      } else if (part === "{guest}") {
        if (replacements.isPersonalized) {
          const strong = document.createElement("strong");
          strong.textContent = replacements.guest;
          el.appendChild(strong);
        } else {
          el.appendChild(document.createTextNode(replacements.guest));
        }
      } else if (part === "{guestShort}") {
        el.appendChild(document.createTextNode(replacements.guestShort));
      } else if (part) {
        el.appendChild(document.createTextNode(part));
      }
    }
  }

  // --------------------------------------------------------------------------
  // 2. HYDRATE UI FROM CONFIG.JS
  // --------------------------------------------------------------------------
  function hydrateContent() {
    const personalizedGuest = getPersonalizedGuest();
    const guestDisplay = personalizedGuest || CFG.main.defaultGuest;
    const guestShortDisplay = personalizedGuest || CFG.main.defaultGuestShort;

    document.title = `${CFG.cover.scriptTitle} — ${CFG.cover.eventTitle}`;

    // Cover screen
    $("cover-org").textContent = CFG.organization;
    $("cover-group").textContent = CFG.groupName;
    $("cover-script-title").textContent = CFG.cover.scriptTitle;
    $("cover-event-title").textContent = CFG.cover.eventTitle;
    $("cover-btn-text").textContent = CFG.cover.buttonText;
    $("cover-hint").textContent = CFG.cover.hintText;

    // Main screen header
    $("main-badge-text").textContent = CFG.main.badgeText;
    $("main-org").textContent = CFG.organization;
    $("main-group").textContent = CFG.groupName;
    $("main-script-heading").textContent = CFG.main.scriptHeading;
    $("main-event-heading").textContent = CFG.main.eventHeading;

    renderTemplatedText($("main-invitation-body"), CFG.main.invitationBody, {
      group: CFG.groupDisplay,
      guest: guestDisplay,
      guestShort: guestShortDisplay,
      isPersonalized: Boolean(personalizedGuest),
    });

    // Event details
    $("event-time-display").textContent = CFG.eventTime.timeDisplay;
    $("event-date-display").textContent = CFG.eventTime.dateDisplay;
    $("venue-name").textContent = CFG.venue.name;
    $("venue-address").textContent = CFG.venue.address;
    $("countdown-label").textContent = CFG.eventTime.countdownLabel;
    $("countdown-started").textContent = CFG.eventTime.startedMessage;

    // Buttons
    $("btn-rsvp-text").textContent = CFG.buttons.rsvp;
    $("btn-maps-text").textContent = CFG.buttons.maps;
    $("btn-open-maps").href = CFG.venue.mapsUrl;
    $("btn-calendar-text").textContent = CFG.buttons.calendar;
    $("btn-share-text").textContent = CFG.buttons.share;

    // Footer
    renderTemplatedText($("closing-quote"), CFG.main.closingQuote, {
      group: CFG.groupDisplay,
      guest: guestDisplay,
      guestShort: guestShortDisplay,
      isPersonalized: false,
    });
    $("footer-text").textContent = CFG.main.footerText;

    // RSVP Modal labels
    $("rsvp-modal-title").textContent = CFG.rsvp.title;
    $("rsvp-modal-subtitle").textContent = CFG.rsvp.subtitle.replace(
      /\{group\}/g,
      CFG.groupDisplay
    );
    $("label-name").textContent = CFG.rsvp.nameLabel;
    $("rsvp-name").placeholder = CFG.rsvp.namePlaceholder;
    $("label-status").textContent = CFG.rsvp.statusLabel;
    $("label-guests").textContent = CFG.rsvp.guestsLabel;
    $("label-note").textContent = CFG.rsvp.noteLabel;
    $("rsvp-note").placeholder = CFG.rsvp.notePlaceholder.replace(
      /\{group\}/g,
      CFG.groupDisplay
    );
    $("btn-submit-text").textContent = CFG.rsvp.submitText;
    $("rsvp-success-title").textContent = CFG.rsvp.successTitle;
    $("rsvp-success-message").textContent = CFG.rsvp.successMessage;

    // Populate status options
    const select = $("rsvp-status");
    select.textContent = "";
    for (const opt of CFG.rsvp.statusOptions) {
      const optionEl = document.createElement("option");
      optionEl.value = opt.value;
      optionEl.textContent = opt.label;
      select.appendChild(optionEl);
    }

    // Pre-fill guest name from URL if no saved RSVP exists yet
    if (personalizedGuest) {
      $("rsvp-name").value = personalizedGuest;
    }

    updateSoundIcon();
  }

  // --------------------------------------------------------------------------
  // 3. TOAST NOTIFICATIONS
  // --------------------------------------------------------------------------
  function showToast(message, durationMs = 3000) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
    }, durationMs);
  }

  // --------------------------------------------------------------------------
  // 4. WEB AUDIO API GENTLE CELEBRATORY CHIME (ZERO EXTERNAL FILES)
  // --------------------------------------------------------------------------
  function playWelcomeChime() {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      // Warm festive D-major9 arpeggio notes (Hz)
      const notes = [587.33, 739.99, 880.0, 1108.73, 1174.66];

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.085);

        const start = now + i * 0.085;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.075, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.15);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.2);
      });

      setTimeout(() => {
        ctx.close().catch(() => {});
      }, 2200);
    } catch {
      // Audio playback blocked or unavailable — silently ignore
    }
  }

  function updateSoundIcon() {
    const btn = $("btn-toggle-sound");
    $("icon-sound-on").classList.toggle("hidden", !soundEnabled);
    $("icon-sound-off").classList.toggle("hidden", soundEnabled);
    btn.setAttribute("aria-pressed", String(soundEnabled));
  }

  // --------------------------------------------------------------------------
  // 5. CANVAS STARLIGHT & CELEBRATION CONFETTI ENGINE
  // --------------------------------------------------------------------------
  const canvas = $("effects-canvas");
  const ctx2d = canvas.getContext("2d");
  const stars = [];
  const bursts = [];
  let width = 0;
  let height = 0;
  let animFrameId = null;

  const CONFETTI_COLORS = ["#f6e08f", "#deb247", "#fff4cc", "#c9385b", "#e8c067", "#ffffff"];

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initStars() {
    stars.length = 0;
    if (!CFG.effects?.enableParticles) return;
    const count = Math.min(Math.max(Math.floor((width * height) / 17000), 36), 95);
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.65 + 0.45,
        vy: -(Math.random() * 0.16 + 0.04),
        vx: (Math.random() - 0.5) * 0.08,
        alpha: Math.random() * 0.55 + 0.2,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.02 + 0.008,
        isGold: Math.random() > 0.32,
      });
    }
  }

  function triggerCelebration(originX = width / 2, originY = height * 0.42, count = 75) {
    if (!CFG.effects?.enableWelcomeConfetti) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6.5 + 2.2;
      bursts.push({
        x: originX + (Math.random() - 0.5) * 40,
        y: originY + (Math.random() - 0.5) * 24,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.4,
        gravity: 0.11 + Math.random() * 0.04,
        drag: 0.985,
        size: Math.random() * 5.5 + 2.5,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.22,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        alpha: 1,
        decay: 0.009 + Math.random() * 0.007,
        shape: Math.random() > 0.45 ? "rect" : "circle",
      });
    }
  }

  function renderCanvas() {
    ctx2d.clearRect(0, 0, width, height);

    // Draw twinkling starlight
    for (const s of stars) {
      s.x += s.vx;
      s.y += s.vy;
      s.phase += s.speed;

      if (s.y < -8) {
        s.y = height + 8;
        s.x = Math.random() * width;
      }
      if (s.x < -8) s.x = width + 8;
      if (s.x > width + 8) s.x = -8;

      const twinkle = 0.45 + 0.55 * Math.sin(s.phase);
      const a = s.alpha * twinkle;
      ctx2d.beginPath();
      ctx2d.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx2d.fillStyle = s.isGold
        ? `rgba(246, 224, 143, ${a.toFixed(3)})`
        : `rgba(218, 228, 250, ${(a * 0.78).toFixed(3)})`;
      ctx2d.fill();
    }

    // Draw confetti / celebration sparks
    for (let i = bursts.length - 1; i >= 0; i--) {
      const p = bursts[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotSpeed;
      p.alpha -= p.decay;

      if (p.alpha <= 0.01) {
        bursts.splice(i, 1);
        continue;
      }

      ctx2d.save();
      ctx2d.globalAlpha = Math.max(0, p.alpha);
      ctx2d.translate(p.x, p.y);
      ctx2d.rotate(p.rotation);
      ctx2d.fillStyle = p.color;

      if (p.shape === "rect") {
        ctx2d.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
      } else {
        ctx2d.beginPath();
        ctx2d.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        ctx2d.fill();
      }
      ctx2d.restore();
    }

    animFrameId = requestAnimationFrame(renderCanvas);
  }

  function startCanvas() {
    resizeCanvas();
    initStars();
    if (!animFrameId) {
      animFrameId = requestAnimationFrame(renderCanvas);
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (animFrameId) {
        cancelAnimationFrame(animFrameId);
        animFrameId = null;
      }
    } else if (!animFrameId) {
      animFrameId = requestAnimationFrame(renderCanvas);
    }
  });

  window.addEventListener("resize", () => {
    resizeCanvas();
    initStars();
  });

  // --------------------------------------------------------------------------
  // 6. COUNTDOWN TIMER
  // --------------------------------------------------------------------------
  function pad2(n) {
    return String(Math.max(0, n)).padStart(2, "0");
  }

  function startCountdown() {
    const targetMs = new Date(CFG.eventTime.startIso).getTime();
    if (Number.isNaN(targetMs)) return;

    const update = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        $("countdown-grid").classList.add("hidden");
        $("countdown-started").classList.remove("hidden");
        clearInterval(countdownInterval);
        return;
      }

      const totalSec = Math.floor(diff / 1000);
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const minutes = Math.floor((totalSec % 3600) / 60);
      const seconds = totalSec % 60;

      $("cd-days").textContent = pad2(days);
      $("cd-hours").textContent = pad2(hours);
      $("cd-minutes").textContent = pad2(minutes);
      $("cd-seconds").textContent = pad2(seconds);
    };

    update();
    countdownInterval = setInterval(update, 1000);
  }

  // --------------------------------------------------------------------------
  // 7. OPEN INVITATION FLOW
  // --------------------------------------------------------------------------
  function openInvitation() {
    const cover = $("cover-screen");
    const main = $("invitation-screen");

    document.body.classList.add("is-opened");
    cover.classList.add("is-leaving");
    main.classList.add("is-active");
    main.setAttribute("aria-hidden", "false");

    playWelcomeChime();
    triggerCelebration(width * 0.5, height * 0.35, 85);
    setTimeout(() => triggerCelebration(width * 0.28, height * 0.28, 35), 240);
    setTimeout(() => triggerCelebration(width * 0.72, height * 0.28, 35), 420);

    setTimeout(() => {
      cover.classList.add("hidden");
      cover.setAttribute("aria-hidden", "true");
    }, 620);
  }

  // --------------------------------------------------------------------------
  // 8. ADD TO CALENDAR (.ICS DOWNLOAD — iOS, ANDROID, MACOS, WINDOWS)
  // --------------------------------------------------------------------------
  function formatIcsUtc(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return (
      date.getUTCFullYear() +
      pad(date.getUTCMonth() + 1) +
      pad(date.getUTCDate()) +
      "T" +
      pad(date.getUTCHours()) +
      pad(date.getUTCMinutes()) +
      pad(date.getUTCSeconds()) +
      "Z"
    );
  }

  function escapeIcsText(str) {
    return String(str || "")
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  }

  function downloadCalendarEvent() {
    const start = new Date(CFG.eventTime.startIso);
    if (Number.isNaN(start.getTime())) {
      showToast("Ngày giờ sự kiện chưa hợp lệ.");
      return;
    }

    const durationMs = (CFG.eventTime.durationHours || 4) * 3600 * 1000;
    const end = new Date(start.getTime() + durationMs);
    const now = new Date();
    const uid = `yep-${start.getTime()}@thiepmoi`;
    const summary = `${CFG.cover.eventTitle} — ${CFG.groupDisplay}`;
    const location = `${CFG.venue.name}, ${CFG.venue.address}`;
    const description =
      `${CFG.organization} (${CFG.groupDisplay})\n` +
      `Địa điểm: ${location}\n` +
      `Bản đồ: ${CFG.venue.mapsUrl}\n` +
      `Thiệp mời: ${window.location.href}`;

    const icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ThiepMoi//YearEndParty//VI",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${formatIcsUtc(now)}`,
      `DTSTART:${formatIcsUtc(start)}`,
      `DTEND:${formatIcsUtc(end)}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `LOCATION:${escapeIcsText(location)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT1H",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText("Nhắc lịch: " + summary)}`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([icsLines], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tiec-gap-mat-cuoi-nam.ics";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    showToast("Đã tải tệp lịch (.ics) — mở tệp để lưu vào Lịch!");
  }

  // --------------------------------------------------------------------------
  // 9. SHARE / COPY INVITATION
  // --------------------------------------------------------------------------
  async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  }

  async function handleShareInvitation() {
    const shareUrl = window.location.href;
    const fullText = `${CFG.share.text}\n${shareUrl}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: CFG.share.title,
          text: CFG.share.text,
          url: shareUrl,
        });
        return;
      } catch (err) {
        // User canceled native share dialog — no error toast needed
        if (err && err.name === "AbortError") return;
      }
    }

    try {
      await copyToClipboard(fullText);
      showToast("Đã sao chép lời mời & đường dẫn!");
    } catch {
      showToast("Không thể tự sao chép, vui lòng copy link trên thanh địa chỉ.");
    }
  }

  // --------------------------------------------------------------------------
  // 10. RSVP MODAL & SUBMISSION
  // --------------------------------------------------------------------------
  function loadSavedRsvp() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_RSVP);
      if (!raw) return;
      lastSavedRsvp = JSON.parse(raw);
      if (lastSavedRsvp && lastSavedRsvp.name) {
        renderSavedRsvpBanner(lastSavedRsvp);
      }
    } catch {
      lastSavedRsvp = null;
    }
  }

  function renderSavedRsvpBanner(data) {
    const banner = $("rsvp-saved-banner");
    const summary = $("rsvp-saved-summary");
    const guestsPart = data.status === "declined" ? "" : ` · ${data.guests} người`;
    summary.textContent = `Đã xác nhận: ${data.name} (${data.statusLabel}${guestsPart})`;
    banner.classList.remove("hidden");
  }

  function syncGuestInputWithStatus() {
    const status = $("rsvp-status").value;
    const guestsInput = $("rsvp-guests");
    if (status === "declined") {
      guestsInput.value = "0";
      guestsInput.min = "0";
      guestsInput.disabled = true;
    } else {
      guestsInput.disabled = false;
      guestsInput.min = "1";
      if (!guestsInput.value || Number(guestsInput.value) < 1) {
        guestsInput.value = "1";
      }
    }
  }

  function openRsvpModal(showReceiptIfSaved = false) {
    const modal = $("rsvp-modal");
    $("rsvp-name-error").classList.add("hidden");

    if (lastSavedRsvp) {
      $("rsvp-name").value = lastSavedRsvp.name || "";
      $("rsvp-status").value = lastSavedRsvp.status || "attending";
      $("rsvp-guests").value = String(lastSavedRsvp.guests ?? 1);
      $("rsvp-note").value = lastSavedRsvp.note || "";
      syncGuestInputWithStatus();
    }

    if (showReceiptIfSaved && lastSavedRsvp) {
      renderReceipt(lastSavedRsvp);
      $("rsvp-form-view").classList.add("hidden");
      $("rsvp-success-view").classList.remove("hidden");
    } else {
      $("rsvp-form-view").classList.remove("hidden");
      $("rsvp-success-view").classList.add("hidden");
    }

    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";

    if (!showReceiptIfSaved) {
      setTimeout(() => $("rsvp-name").focus(), 120);
    }
  }

  function closeRsvpModal() {
    $("rsvp-modal").classList.add("hidden");
    document.body.style.overflow = "";
  }

  function renderReceipt(data) {
    const box = $("rsvp-receipt");
    box.textContent = "";

    const rows = [
      ["Họ và tên", data.name],
      ["Trạng thái", data.statusLabel],
      ["Số người", data.status === "declined" ? "0" : `${data.guests} người`],
    ];
    if (data.note) {
      rows.push(["Lời chúc / Ghi chú", data.note]);
    }

    for (const [label, value] of rows) {
      const line = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = `${label}: `;
      line.appendChild(strong);
      line.appendChild(document.createTextNode(value));
      box.appendChild(line);
    }
  }

  async function handleRsvpSubmit(event) {
    event.preventDefault();

    const nameInput = $("rsvp-name");
    const statusSelect = $("rsvp-status");
    const guestsInput = $("rsvp-guests");
    const noteInput = $("rsvp-note");
    const submitBtn = $("btn-submit-rsvp");
    const submitText = $("btn-submit-text");

    const name = nameInput.value.trim();
    if (!name) {
      $("rsvp-name-error").classList.remove("hidden");
      nameInput.focus();
      return;
    }
    $("rsvp-name-error").classList.add("hidden");

    const status = statusSelect.value;
    const statusObj = CFG.rsvp.statusOptions.find((o) => o.value === status);
    const statusLabel = statusObj ? statusObj.label : status;
    const guests = status === "declined" ? 0 : Math.min(20, Math.max(1, parseInt(guestsInput.value, 10) || 1));
    const note = noteInput.value.trim();

    const payload = {
      name,
      status,
      statusLabel,
      guests,
      note,
      event: CFG.cover.eventTitle,
      group: CFG.groupDisplay,
      submittedAt: new Date().toISOString(),
    };

    submitBtn.disabled = true;
    submitText.textContent = "ĐANG GỬI...";

    // Optional external webhook / Google Apps Script endpoint
    if (CFG.rsvp.endpointUrl) {
      try {
        const res = await fetch(CFG.rsvp.endpointUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          throw new Error("Server returned non-OK status");
        }
      } catch {
        // Still save locally so guest doesn't lose data, notify gently
        showToast("Đã lưu trên máy (chưa kết nối được máy chủ nhận RSVP).");
      }
    }

    try {
      localStorage.setItem(STORAGE_KEY_RSVP, JSON.stringify(payload));
    } catch {
      // Storage unavailable
    }

    lastSavedRsvp = payload;
    renderSavedRsvpBanner(payload);
    renderReceipt(payload);

    submitBtn.disabled = false;
    submitText.textContent = CFG.rsvp.submitText;

    $("rsvp-form-view").classList.add("hidden");
    $("rsvp-success-view").classList.remove("hidden");

    triggerCelebration(width / 2, height * 0.45, 55);
  }

  async function handleCopyRsvpMessage() {
    if (!lastSavedRsvp) return;
    const lines = [
      `[XÁC NHẬN THAM DỰ — ${CFG.cover.eventTitle.toUpperCase()}]`,
      `• Họ và tên: ${lastSavedRsvp.name}`,
      `• Trạng thái: ${lastSavedRsvp.statusLabel}`,
      `• Số người tham dự: ${lastSavedRsvp.status === "declined" ? 0 : lastSavedRsvp.guests}`,
    ];
    if (lastSavedRsvp.note) {
      lines.push(`• Lời chúc / Ghi chú: ${lastSavedRsvp.note}`);
    }

    try {
      await copyToClipboard(lines.join("\n"));
      showToast("Đã sao chép xác nhận — bạn có thể dán gửi vào nhóm Zalo!");
    } catch {
      showToast("Không thể sao chép tự động.");
    }
  }

  // --------------------------------------------------------------------------
  // 11. PWA SERVICE WORKER & INSTALL PROMPT
  // --------------------------------------------------------------------------
  function initPwa() {
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      });
    }

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      $("btn-install-app").classList.remove("hidden");
    });

    $("btn-install-app").addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try {
        const { outcome } = await deferredInstallPrompt.userChoice;
        if (outcome === "accepted") {
          showToast("Đang cài đặt ứng dụng Thiệp Mời...");
        }
      } catch {
        // Ignore prompt cancellation errors
      }
      deferredInstallPrompt = null;
      $("btn-install-app").classList.add("hidden");
    });

    window.addEventListener("appinstalled", () => {
      $("btn-install-app").classList.add("hidden");
      showToast("Đã cài ứng dụng thành công!");
    });
  }

  // --------------------------------------------------------------------------
  // 12. EVENT BINDINGS & INIT
  // --------------------------------------------------------------------------
  function bindEvents() {
    $("btn-open-invitation").addEventListener("click", openInvitation);

    $("btn-toggle-sound").addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      try {
        localStorage.setItem(STORAGE_KEY_SOUND, String(soundEnabled));
      } catch {
        // Ignore
      }
      updateSoundIcon();
      if (soundEnabled) {
        playWelcomeChime();
        showToast("Đã bật hiệu ứng âm thanh");
      } else {
        showToast("Đã tắt âm thanh");
      }
    });

    $("btn-add-calendar").addEventListener("click", downloadCalendarEvent);
    $("btn-share").addEventListener("click", handleShareInvitation);

    // RSVP Modal triggers
    $("btn-open-rsvp").addEventListener("click", () => openRsvpModal(false));
    $("btn-edit-rsvp-inline").addEventListener("click", () => openRsvpModal(true));
    $("btn-close-modal").addEventListener("click", closeRsvpModal);
    $("btn-rsvp-done").addEventListener("click", closeRsvpModal);
    $("btn-rsvp-edit-again").addEventListener("click", () => {
      $("rsvp-success-view").classList.add("hidden");
      $("rsvp-form-view").classList.remove("hidden");
      $("rsvp-name").focus();
    });
    $("btn-copy-rsvp").addEventListener("click", handleCopyRsvpMessage);

    $("rsvp-status").addEventListener("change", syncGuestInputWithStatus);
    $("rsvp-form").addEventListener("submit", handleRsvpSubmit);
    $("rsvp-name").addEventListener("input", () => {
      if ($("rsvp-name").value.trim()) {
        $("rsvp-name-error").classList.add("hidden");
      }
    });

    // Close modal on backdrop click or Escape key
    $("rsvp-modal").addEventListener("click", (e) => {
      if (e.target === $("rsvp-modal")) {
        closeRsvpModal();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !$("rsvp-modal").classList.contains("hidden")) {
        closeRsvpModal();
      }
    });
  }

  function init() {
    hydrateContent();
    loadSavedRsvp();
    syncGuestInputWithStatus();
    startCanvas();
    startCountdown();
    bindEvents();
    initPwa();
  }

  init();
})();
