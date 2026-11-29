(() => {
  const audio = window.AshbourneAudio;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STORAGE_KEY = `ashbourne_404_state::${window.location.pathname}`;

  /* -------------------------------------------------------------
     Shared Story Progression State
  ------------------------------------------------------------- */
  const defaultState = () => ({
    boarded: false,
    investigatedPhotos: [],
    openedSuitcases: [],
    collectedTags: [],
    placedSlots: [],
    manifestCompleted: false,
    manifestAnswers: { arjun: "", ananya: "", rohan: "" },
    youInspected: false,
    recoveredFragments: [],
    ticketIssued: false,
    ticketFlipped: false
  });

  function loadState() {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return { ...defaultState(), ...JSON.parse(raw) };
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(storyState));
    } catch {
      // Ignore storage quota / privacy-mode errors
    }
  }

  function clearState() {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }

  const storyState = loadState();

  // Clear session progression when intentionally returning to the travel guide
  document.querySelectorAll('a[href="/"]').forEach((link) => {
    link.addEventListener("click", clearState);
  });

  /* -------------------------------------------------------------
     0. Broken URL & Sound Control
  ------------------------------------------------------------- */
  const brokenUrlEl = document.getElementById("broken-url-display");
  if (brokenUrlEl) {
    const rawPath = window.location.pathname + window.location.search;
    brokenUrlEl.textContent = `REQUESTED ROUTE: ${rawPath || "/unknown"}`;
  }

  const soundBtn = document.getElementById("sound-toggle");
  const soundLabel = document.getElementById("sound-label");
  soundBtn?.addEventListener("click", () => {
    const next = !audio.isEnabled();
    const active = audio.setEnabled(next);
    soundBtn.setAttribute("aria-pressed", String(active));
    if (soundLabel) {
      soundLabel.textContent = active ? "SOUND ON" : "SOUND OFF";
    }
  });

  if (!reducedMotion) {
    window.addEventListener("pointermove", (event) => {
      const nx = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      document.documentElement.style.setProperty("--cam-x", nx.toFixed(3));
      document.documentElement.style.setProperty("--cam-y", ny.toFixed(3));
    }, { passive: true });
  }

  /* -------------------------------------------------------------
     1. Subtle Rain Canvas Atmosphere
  ------------------------------------------------------------- */
  const rainCanvas = document.getElementById("rain-canvas");
  if (rainCanvas && !reducedMotion) {
    const ctx = rainCanvas.getContext("2d");
    let drops = [];
    let w = 0;
    let h = 0;

    function resizeRain() {
      w = rainCanvas.width = window.innerWidth;
      h = rainCanvas.height = window.innerHeight;
      const count = Math.min(110, Math.max(40, Math.floor(w / 14)));
      drops = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        len: 12 + Math.random() * 18,
        speed: 4.5 + Math.random() * 5.5,
        alpha: 0.1 + Math.random() * 0.24
      }));
    }

    function drawRain() {
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      for (const d of drops) {
        ctx.strokeStyle = `rgba(241, 230, 214, ${d.alpha})`;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 1.5, d.y + d.len);
        ctx.stroke();
        d.y += d.speed;
        d.x -= 0.4;
        if (d.y > h) {
          d.y = -d.len;
          d.x = Math.random() * w;
        }
      }
      window.requestAnimationFrame(drawRain);
    }

    resizeRain();
    window.addEventListener("resize", resizeRain);
    window.requestAnimationFrame(drawRain);
  }

  /* -------------------------------------------------------------
     Helper: Progress Tracker, Scroll & Safe Reveal
  ------------------------------------------------------------- */
  const stepTargets = {
    photos: () => document.getElementById("stage-photos"),
    luggage: () => document.getElementById("stage-luggage"),
    manifest: () => document.getElementById("stage-manifest"),
    you: () => document.getElementById("you-photo-wrap"),
    radio: () => document.getElementById("stage-radio"),
    ticket: () => document.getElementById("stage-conductor")
  };

  function markStep(stepName, state) {
    const item = document.querySelector(`.progress-item[data-step="${stepName}"]`);
    if (!item) return;
    item.classList.remove("is-active", "is-done");
    if (state === "active") {
      item.classList.add("is-active", "is-reachable");
    }
    if (state === "done") {
      item.classList.add("is-done", "is-reachable");
    }
  }

  function revealPanel(panelEl) {
    if (!panelEl || !panelEl.hidden) return false;
    panelEl.hidden = false;
    panelEl.classList.remove("is-locked-panel");
    return true;
  }

  function scrollIntoStage(el, block = "start", focusEl = null) {
    if (!el) return;
    el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block });
    if (focusEl) {
      window.setTimeout(() => {
        focusEl.focus({ preventScroll: true });
      }, reducedMotion ? 20 : 420);
    }
  }

  document.querySelectorAll(".progress-item[data-step]").forEach((item) => {
    item.addEventListener("click", () => {
      if (!item.classList.contains("is-reachable")) return;
      const target = stepTargets[item.dataset.step]?.();
      if (target && !target.hidden) {
        scrollIntoStage(target, item.dataset.step === "you" ? "center" : "start");
      }
    });
  });

  /* -------------------------------------------------------------
     2. Stage 1 & 2: Approaching Train & Boarding
  ------------------------------------------------------------- */
  const trainEl = document.getElementById("train-approach");
  const doorsEl = document.getElementById("train-doors");
  const trainStatusEl = document.getElementById("train-status-line");
  const boardBtn = document.getElementById("board-train-btn");
  const stationEnv = document.querySelector(".station-environment");
  const stationSection = document.getElementById("stage-station");
  const carriageSection = document.getElementById("carriage-experience");

  if (trainEl) {
    if (reducedMotion || storyState.boarded) {
      trainEl.classList.add("is-arrived");
      doorsEl?.classList.add("doors-open");
      if (trainStatusEl) trainStatusEl.textContent = "Train stopped at Platform 00. Doors open.";
    } else {
      setTimeout(() => trainEl.classList.add("is-approaching"), 250);
      setTimeout(() => {
        trainEl.classList.remove("is-approaching");
        trainEl.classList.add("is-arrived");
        audio.playBrakeHiss?.();
        if (trainStatusEl) trainStatusEl.textContent = "Train slowing alongside Platform 00…";
      }, 1500);
      setTimeout(() => {
        doorsEl?.classList.add("doors-open");
        audio.playDoorSlide();
        if (trainStatusEl) trainStatusEl.textContent = "Doors open. Service to HOME awaiting departure.";
      }, 2800);
    }
  }

  function enterCarriage(instant = false) {
    storyState.boarded = true;
    saveState();
    if (stationSection) stationSection.hidden = true;
    if (carriageSection) {
      carriageSection.hidden = false;
      if (!instant) {
        carriageSection.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      }
    }
    if (!instant) {
      document.getElementById("photos-heading")?.setAttribute("tabindex", "-1");
      document.getElementById("photos-heading")?.focus({ preventScroll: true });
    }
  }

  boardBtn?.addEventListener("click", () => {
    boardBtn.disabled = true;
    doorsEl?.classList.add("doors-open");
    stationEnv?.classList.add("is-boarding");
    audio.playDoorSlide();
    if (trainStatusEl) trainStatusEl.textContent = "Boarding carriage… doors closing behind you.";

    const delay = reducedMotion ? 80 : 720;
    setTimeout(() => {
      doorsEl?.classList.remove("doors-open");
      enterCarriage(false);
    }, delay);
  });

  /* -------------------------------------------------------------
     3. Stage 3 & 6: Missing-Person Photographs
  ------------------------------------------------------------- */
  const investigatedPhotos = new Set(storyState.investigatedPhotos);
  const photoCounter = document.getElementById("photo-counter");
  const luggagePanel = document.getElementById("stage-luggage");
  const youPhotoWrap = document.getElementById("you-photo-wrap");
  const youPhotoBtn = document.getElementById("photo-you-btn");
  const radioPanel = document.getElementById("stage-radio");

  function unlockYouStage(shouldScroll = false) {
    markStep("manifest", "done");
    markStep("you", storyState.youInspected ? "done" : "active");

    if (youPhotoBtn) {
      youPhotoBtn.disabled = false;
      youPhotoBtn.classList.remove("is-locked");
      youPhotoBtn.setAttribute("aria-label", "Inspect photograph of YOU — Passenger 404");
      const lockOverlay = document.getElementById("you-lock-overlay");
      const youWarn = document.getElementById("you-warning");
      if (lockOverlay) lockOverlay.hidden = true;
      if (youWarn) youWarn.hidden = false;
    }

    if (youPhotoWrap && !storyState.youInspected) {
      youPhotoWrap.classList.add("is-unlocked-spotlight");
    }

    const nextStageBox = document.getElementById("manifest-next-stage");
    if (nextStageBox) nextStageBox.hidden = false;

    if (shouldScroll) {
      const delay = reducedMotion ? 40 : 650;
      window.setTimeout(() => {
        scrollIntoStage(youPhotoWrap || document.getElementById("stage-photos"), "center", youPhotoBtn);
      }, delay);
    }
  }

  function updatePhotoCounterUI() {
    if (!photoCounter) return;
    photoCounter.textContent = `PASSENGER RECORDS: ${investigatedPhotos.size}/3`;
    if (investigatedPhotos.size === 3) {
      photoCounter.classList.add("is-complete");
    }
  }

  const photosGrid = document.querySelector(".photos-grid");
  document.querySelectorAll(".photo-card[data-photo]").forEach((card) => {
    card.addEventListener("click", () => {
      const id = card.dataset.photo;
      if (id === "you" && card.disabled) return;

      const flipped = card.classList.toggle("is-flipped");
      card.setAttribute("aria-pressed", String(flipped));
      audio.playPaperFlip();

      const wrap = card.closest(".photo-card-wrap");
      if (wrap && photosGrid) {
        document.querySelectorAll(".photo-card-wrap.is-inspecting").forEach((el) => {
          if (el !== wrap) el.classList.remove("is-inspecting");
        });
        wrap.classList.toggle("is-inspecting", flipped);
        photosGrid.classList.toggle("has-inspecting", Boolean(photosGrid.querySelector(".photo-card-wrap.is-inspecting")));
        if (flipped) audio.playCameraFocus?.();
      }

      if (id === "you") {
        storyState.youInspected = true;
        saveState();
        youPhotoWrap?.classList.remove("is-unlocked-spotlight");
        markStep("you", "done");
        markStep("radio", storyState.recoveredFragments.length === 3 ? "done" : "active");
        const newlyRevealed = revealPanel(radioPanel);
        if (newlyRevealed) {
          window.setTimeout(() => {
            scrollIntoStage(radioPanel, "start");
          }, reducedMotion ? 40 : 520);
        }
        return;
      }

      if (!investigatedPhotos.has(id)) {
        investigatedPhotos.add(id);
        storyState.investigatedPhotos = Array.from(investigatedPhotos);
        saveState();
        card.classList.add("is-investigated");
        updatePhotoCounterUI();

        if (investigatedPhotos.size === 3) {
          markStep("photos", "done");
          markStep("luggage", "active");
          const newlyRevealed = revealPanel(luggagePanel);
          if (newlyRevealed) {
            window.setTimeout(() => {
              scrollIntoStage(luggagePanel, "start");
            }, reducedMotion ? 40 : 520);
          }
        }
      }
    });
  });

  /* -------------------------------------------------------------
     4. Stage 4: Abandoned Luggage & Baggage Tags
  ------------------------------------------------------------- */
  const openedSuitcases = new Set(storyState.openedSuitcases);
  const collectedTags = new Set(storyState.collectedTags);
  const luggageCounter = document.getElementById("luggage-counter");
  const tagsCounter = document.getElementById("tags-counter");
  const manifestPanel = document.getElementById("stage-manifest");

  function updateLuggageCountersUI() {
    if (luggageCounter) {
      luggageCounter.textContent = `LUGGAGE INVESTIGATED: ${openedSuitcases.size}/3`;
      if (openedSuitcases.size === 3) luggageCounter.classList.add("is-complete");
    }
    if (tagsCounter) {
      tagsCounter.textContent = `BAGGAGE TAGS: ${collectedTags.size}/3`;
      if (collectedTags.size === 3) tagsCounter.classList.add("is-complete");
    }
  }

  function checkLuggageComplete(shouldScroll = true) {
    if (openedSuitcases.size === 3 && collectedTags.size === 3) {
      markStep("luggage", "done");
      if (!storyState.manifestCompleted) {
        markStep("manifest", "active");
      }
      const newlyRevealed = revealPanel(manifestPanel);
      if (newlyRevealed && shouldScroll) {
        window.setTimeout(() => {
          scrollIntoStage(manifestPanel, "start");
        }, reducedMotion ? 40 : 480);
      }
    }
  }

  const luggageRack = document.querySelector(".luggage-rack");
  document.querySelectorAll(".suitcase-lid-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const unit = btn.closest(".suitcase-unit");
      const id = unit?.dataset.suitcase;
      const body = unit?.querySelector(".suitcase-interior");
      const isExpanded = btn.getAttribute("aria-expanded") === "true";

      btn.setAttribute("aria-expanded", String(!isExpanded));
      if (body) body.hidden = isExpanded;
      const clasp = btn.querySelector(".suitcase-clasp");
      if (clasp) clasp.textContent = isExpanded ? "OPEN SUITCASE" : "CLOSE SUITCASE";
      audio.playLatchClick();

      if (unit && luggageRack) {
        unit.classList.toggle("is-inspecting", !isExpanded);
        luggageRack.classList.toggle("has-inspecting", Boolean(luggageRack.querySelector(".suitcase-unit.is-inspecting")));
        if (!isExpanded) audio.playCameraFocus?.();
      }

      if (!isExpanded && id && !openedSuitcases.has(id)) {
        openedSuitcases.add(id);
        storyState.openedSuitcases = Array.from(openedSuitcases);
        saveState();
        updateLuggageCountersUI();
        checkLuggageComplete(true);
      }
    });
  });

  document.querySelectorAll("[data-collect-tag]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tag = btn.dataset.collectTag;
      if (!tag || collectedTags.has(tag)) return;
      collectedTags.add(tag);
      storyState.collectedTags = Array.from(collectedTags);
      saveState();

      btn.classList.add("is-collected");
      btn.textContent = `TAG COLLECTED: ${tag.toUpperCase()} ✓`;
      audio.playLatchClick();

      updateLuggageCountersUI();
      checkLuggageComplete(true);
    });
  });

  /* -------------------------------------------------------------
     5. Stage 5: Destination Board & Missing Passenger Manifest
  ------------------------------------------------------------- */
  let activeSelectedTag = null;
  const placedSlots = new Set(storyState.placedSlots);
  const slotFeedback = document.getElementById("slot-feedback");
  const lockStatusEl = document.getElementById("manifest-lock-status");
  const matchingWrap = document.getElementById("manifest-matching");
  const tagPuzzleWrap = document.getElementById("tag-puzzle");

  function applySlotPlacedUI(slotName) {
    const slotBtn = document.querySelector(`.symbol-slot[data-slot="${slotName}"]`);
    if (slotBtn) {
      slotBtn.classList.add("is-filled");
      slotBtn.disabled = true;
      const stateSpan = slotBtn.querySelector(".slot-state");
      if (stateSpan) stateSpan.textContent = "INSERTED ✓";
    }
    const trayBtn = document.querySelector(`.tray-tag-btn[data-tag="${slotName}"]`);
    if (trayBtn) {
      trayBtn.disabled = true;
      trayBtn.classList.remove("is-selected");
    }
    if (lockStatusEl) {
      lockStatusEl.textContent =
        placedSlots.size === 3
          ? "UNSEALED — MATCH PASSENGER RECORDS"
          : `LOCKED — ${placedSlots.size}/3 TAGS INSERTED`;
      if (placedSlots.size === 3) lockStatusEl.classList.add("is-open");
    }
    if (placedSlots.size === 3) {
      if (tagPuzzleWrap) tagPuzzleWrap.hidden = true;
      if (matchingWrap) matchingWrap.hidden = false;
    }
  }

  function placeTagInSlot(tag, slotName) {
    if (!tag || !slotName) return;
    if (tag !== slotName) {
      audio.playErrorBuzz();
      if (slotFeedback) {
        slotFeedback.classList.remove("is-ok");
        slotFeedback.textContent = `The ${tag.toUpperCase()} tag does not fit the ${slotName.toUpperCase()} slot.`;
      }
      return;
    }
    if (placedSlots.has(slotName)) return;

    placedSlots.add(slotName);
    storyState.placedSlots = Array.from(placedSlots);
    saveState();

    audio.playLatchClick();
    activeSelectedTag = null;
    applySlotPlacedUI(slotName);

    if (slotFeedback) {
      slotFeedback.classList.add("is-ok");
      slotFeedback.textContent = `${slotName.toUpperCase()} tag locked into place.`;
    }
  }

  document.querySelectorAll(".tray-tag-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tray-tag-btn").forEach((b) => b.classList.remove("is-selected"));
      activeSelectedTag = btn.dataset.tag;
      btn.classList.add("is-selected");
      if (slotFeedback) {
        slotFeedback.classList.remove("is-ok");
        slotFeedback.textContent = `Selected ${activeSelectedTag.toUpperCase()} tag. Now select the matching slot.`;
      }
    });
    btn.addEventListener("dragstart", (event) => {
      event.dataTransfer?.setData("text/plain", btn.dataset.tag || "");
    });
  });

  document.querySelectorAll(".symbol-slot").forEach((slot) => {
    slot.addEventListener("click", () => {
      const slotName = slot.dataset.slot;
      if (!activeSelectedTag) {
        if (slotFeedback) {
          slotFeedback.classList.remove("is-ok");
          slotFeedback.textContent = "Select one of your collected baggage tags first.";
        }
        return;
      }
      placeTagInSlot(activeSelectedTag, slotName);
    });

    slot.addEventListener("dragover", (event) => {
      event.preventDefault();
    });
    slot.addEventListener("drop", (event) => {
      event.preventDefault();
      const droppedTag = event.dataTransfer?.getData("text/plain");
      placeTagInSlot(droppedTag, slot.dataset.slot);
    });
  });

  const matchArjun = document.getElementById("match-arjun");
  const matchAnanya = document.getElementById("match-ananya");
  const matchRohan = document.getElementById("match-rohan");
  const verifyManifestBtn = document.getElementById("verify-manifest-btn");
  const manifestFeedback = document.getElementById("manifest-feedback");
  const boardInitialRows = document.getElementById("board-initial-rows");
  const boardVerifiedRows = document.getElementById("board-verified-rows");
  const carriageRouteVal = document.getElementById("carriage-route-val");
  const goToYouBtn = document.getElementById("go-to-you-btn");

  function applyManifestVerifiedUI(shouldScroll = false) {
    if (manifestFeedback) {
      manifestFeedback.classList.add("is-ok");
      manifestFeedback.textContent = "MANIFEST VERIFIED. ROUTE RECORD RESTORED.";
    }
    if (verifyManifestBtn) verifyManifestBtn.disabled = true;
    [matchArjun, matchAnanya, matchRohan].forEach((sel) => {
      if (sel) sel.disabled = true;
    });
    if (boardInitialRows) boardInitialRows.hidden = true;
    if (boardVerifiedRows) boardVerifiedRows.hidden = false;
    if (carriageRouteVal) {
      carriageRouteVal.textContent = "17 → 04 → 01";
      carriageRouteVal.classList.add("is-green");
    }
    unlockYouStage(shouldScroll);
  }

  verifyManifestBtn?.addEventListener("click", () => {
    const arjunVal = matchArjun?.value || "";
    const ananyaVal = matchAnanya?.value || "";
    const rohanVal = matchRohan?.value || "";

    if (!arjunVal || !ananyaVal || !rohanVal) {
      audio.playErrorBuzz();
      if (manifestFeedback) {
        manifestFeedback.classList.remove("is-ok");
        manifestFeedback.textContent = "ASSIGN A PLATFORM TO ALL THREE PASSENGERS BEFORE VERIFYING.";
      }
      return;
    }

    if (arjunVal === "17" && ananyaVal === "04" && rohanVal === "01") {
      storyState.manifestCompleted = true;
      storyState.manifestAnswers = { arjun: arjunVal, ananya: ananyaVal, rohan: rohanVal };
      saveState();

      audio.playSignalLock();
      applyManifestVerifiedUI(true);
    } else {
      audio.playErrorBuzz();
      if (manifestFeedback) {
        manifestFeedback.classList.remove("is-ok");
        manifestFeedback.textContent = "MANIFEST MISMATCH — CHECK THE PASSENGER BELONGINGS AND TRY AGAIN.";
      }
    }
  });

  goToYouBtn?.addEventListener("click", () => {
    scrollIntoStage(youPhotoWrap || document.getElementById("stage-photos"), "center", youPhotoBtn);
  });

  /* -------------------------------------------------------------
     6. Stage 7: Interactive Vintage Radio Receiver
  ------------------------------------------------------------- */
  const TARGET_FREQUENCIES = [
    { freq: 17.0, key: "17", cardId: "frag-17", text: "“THE TRAIN NEVER LEFT THE STATION.”" },
    { freq: 4.0, key: "04", cardId: "frag-04", text: "“WE WERE TRAVELLING AWAY FROM THE PLACE WE CALLED HOME.”" },
    { freq: 1.0, key: "01", cardId: "frag-01", text: "“THE WAY BACK WAS RECORDED IN REVERSE.”" }
  ];

  const recoveredFragments = new Set(storyState.recoveredFragments);
  let currentFreq = 10.0;
  let hasTunedYet = false;

  const radioFreqEl = document.getElementById("radio-freq-display");
  const radioSignalEl = document.getElementById("radio-signal-status");
  const radioCounterEl = document.getElementById("radio-counter");
  const needleEl = document.getElementById("tuning-needle");
  const dialEl = document.getElementById("rotary-dial");
  const dialPointerEl = document.getElementById("dial-pointer");
  const sliderEl = document.getElementById("radio-slider");
  const signalBars = document.querySelectorAll("#signal-bars span");
  const staticFillEl = document.getElementById("static-fill");
  const liveHintEl = document.getElementById("radio-live-hint");
  const finalTransmissionBox = document.getElementById("final-transmission-box");
  const conductorPanel = document.getElementById("stage-conductor");

  function applyFragmentUI(target, shouldScroll = false) {
    const card = document.getElementById(target.cardId);
    if (card) {
      card.classList.add("is-found");
      const p = card.querySelector(".frag-text");
      if (p) p.textContent = target.text;
    }
    const markerBtn = document.querySelector(`.band-marker[data-jump-freq="${target.freq.toFixed(1)}"]`);
    markerBtn?.classList.add("is-recovered");

    if (radioCounterEl) {
      radioCounterEl.textContent = `SIGNAL FRAGMENTS: ${recoveredFragments.size}/3`;
      if (recoveredFragments.size === 3) radioCounterEl.classList.add("is-complete");
    }

    if (recoveredFragments.size === 3) {
      audio.setRadioStatic(0);
      if (finalTransmissionBox) finalTransmissionBox.hidden = false;
      markStep("radio", "done");
      markStep("ticket", storyState.ticketIssued ? "done" : "active");
      const newlyRevealed = revealPanel(conductorPanel);
      if (newlyRevealed && shouldScroll) {
        window.setTimeout(() => {
          scrollIntoStage(conductorPanel, "start");
        }, reducedMotion ? 40 : 650);
      }
    }
  }

  function setFrequency(nextFreq) {
    hasTunedYet = true;
    currentFreq = Math.max(0, Math.min(20, Math.round(nextFreq * 10) / 10));

    const pct = (currentFreq / 20) * 100;
    if (needleEl) needleEl.style.left = `${pct}%`;
    if (dialPointerEl) dialPointerEl.style.transform = `translateX(-50%) rotate(${(currentFreq - 10) * 14}deg)`;
    if (sliderEl) sliderEl.value = currentFreq.toFixed(1);
    if (dialEl) dialEl.setAttribute("aria-valuenow", currentFreq.toFixed(1));
    if (radioFreqEl) radioFreqEl.textContent = `${currentFreq.toFixed(1).padStart(4, "0")} MHz`;

    let minDist = Infinity;
    let closestTarget = null;
    for (const target of TARGET_FREQUENCIES) {
      const d = Math.abs(currentFreq - target.freq);
      if (d < minDist) {
        minDist = d;
        closestTarget = target;
      }
    }

    const strength = Math.max(0, Math.min(1, 1 - minDist / 2.2));
    const litCount = Math.round(strength * signalBars.length);
    signalBars.forEach((bar, idx) => bar.classList.toggle("is-lit", idx < litCount));
    if (staticFillEl) staticFillEl.style.width = `${Math.round((1 - strength) * 100)}%`;
    audio.setRadioStatic(1 - strength);

    if (closestTarget && minDist <= 0.25) {
      if (radioSignalEl) radioSignalEl.textContent = "LOCKED";
      if (!recoveredFragments.has(closestTarget.key)) {
        recoveredFragments.add(closestTarget.key);
        storyState.recoveredFragments = Array.from(recoveredFragments);
        saveState();
        audio.playSignalLock();
        if (liveHintEl) {
          liveHintEl.textContent = `Fragment recovered on ${closestTarget.freq.toFixed(1)} MHz.`;
        }
        applyFragmentUI(closestTarget, true);
      }
    } else if (hasTunedYet) {
      if (radioSignalEl) radioSignalEl.textContent = strength > 0.35 ? "CARRIER NEAR" : "STATIC";
      if (liveHintEl && recoveredFragments.size < 3) {
        liveHintEl.textContent =
          strength > 0.45 ? "Carrier detected nearby—fine-tune slowly." : "Static only. Sweep toward 01.0, 04.0, or 17.0 MHz.";
      }
    }
  }

  sliderEl?.addEventListener("input", () => setFrequency(parseFloat(sliderEl.value)));
  document.getElementById("tune-down")?.addEventListener("click", () => setFrequency(currentFreq - 0.5));
  document.getElementById("tune-up")?.addEventListener("click", () => setFrequency(currentFreq + 0.5));
  document.querySelectorAll("[data-jump-freq]").forEach((btn) => {
    btn.addEventListener("click", () => setFrequency(parseFloat(btn.dataset.jumpFreq)));
  });

  if (dialEl) {
    let dragging = false;
    let lastX = 0;

    dialEl.addEventListener("pointerdown", (event) => {
      dragging = true;
      lastX = event.clientX;
      dialEl.setPointerCapture(event.pointerId);
    });
    dialEl.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const dx = event.clientX - lastX;
      lastX = event.clientX;
      setFrequency(currentFreq + dx * 0.08);
    });
    dialEl.addEventListener("pointerup", () => { dragging = false; });
    dialEl.addEventListener("pointercancel", () => { dragging = false; });
    dialEl.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight" || event.key === "ArrowUp") {
        event.preventDefault();
        setFrequency(currentFreq + 0.2);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
        event.preventDefault();
        setFrequency(currentFreq - 0.2);
      }
    });
  }

  /* -------------------------------------------------------------
     7. Stage 8, 9 & 10: Six-Slot Ticket Machine & Return Ticket
  ------------------------------------------------------------- */
  let enteredCode = storyState.ticketIssued ? "170401" : "";
  let ticketIssued = storyState.ticketIssued;

  const digitSlots = document.querySelectorAll(".digit-slot");
  const machineFeedback = document.getElementById("machine-feedback");
  const machineLamp = document.getElementById("machine-lamp");
  const machineLampText = document.getElementById("machine-lamp-text");
  const machineDestText = document.getElementById("machine-dest-text");
  const carriageDestVal = document.getElementById("carriage-dest-val");
  const issueBtn = document.getElementById("issue-ticket-btn");
  const printerMouth = document.getElementById("printer-mouth");
  const printerLabel = document.getElementById("printer-label");
  const ticketStage = document.getElementById("stage-ticket");
  const returnTicketBtn = document.getElementById("return-ticket-btn");
  const finalHomeCta = document.getElementById("final-home-cta");

  function renderSlots() {
    digitSlots.forEach((slot, idx) => {
      const ch = enteredCode[idx] || "";
      slot.textContent = ch;
      slot.classList.toggle("is-filled", ch !== "");
      if (ticketIssued) slot.classList.add("is-verified");
    });
  }

  function appendDigit(d) {
    if (ticketIssued || enteredCode.length >= 6) return;
    enteredCode += String(d);
    audio.playKeyClick();
    renderSlots();
    if (machineFeedback) {
      machineFeedback.classList.remove("is-ok");
      machineFeedback.textContent = "";
    }
  }

  function clearCode() {
    if (ticketIssued) return;
    enteredCode = "";
    audio.playKeyClick();
    renderSlots();
    if (machineFeedback) machineFeedback.textContent = "";
  }

  function backspaceCode() {
    if (ticketIssued || enteredCode.length === 0) return;
    enteredCode = enteredCode.slice(0, -1);
    audio.playKeyClick();
    renderSlots();
  }

  function applyTicketIssuedUI(instant = false) {
    renderSlots();
    if (machineFeedback) {
      machineFeedback.classList.add("is-ok");
      machineFeedback.textContent = "ROUTE VERIFIED";
    }
    machineLamp?.classList.add("is-verified");
    if (machineLampText) machineLampText.textContent = "ROUTE VERIFIED";
    if (machineDestText) machineDestText.textContent = "HOME";
    if (carriageDestVal) {
      carriageDestVal.textContent = "HOME";
      carriageDestVal.classList.add("is-green");
    }

    issueBtn?.classList.add("is-pulled");
    if (issueBtn) issueBtn.disabled = true;
    document.querySelectorAll(".key-btn").forEach((b) => { b.disabled = true; });
    printerMouth?.classList.add("is-printing");

    if (instant) {
      if (printerLabel) printerLabel.textContent = "TICKET ISSUED — COLLECT BELOW";
      markStep("ticket", "done");
      revealPanel(ticketStage);
      return;
    }

    if (printerLabel) printerLabel.textContent = "PRINTING RETURN TICKET…";
    audio.playPrinter();

    const printDelay = reducedMotion ? 80 : 900;
    setTimeout(() => {
      if (printerLabel) printerLabel.textContent = "TICKET ISSUED — COLLECT BELOW";
      markStep("ticket", "done");
      revealPanel(ticketStage);
      ticketStage?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    }, printDelay);
  }

  function submitTicketCode() {
    if (ticketIssued) return;
    if (enteredCode.length < 6) {
      audio.playErrorBuzz();
      if (machineFeedback) {
        machineFeedback.classList.remove("is-ok");
        machineFeedback.textContent = "INCOMPLETE ROUTE. SIX DIGITS REQUIRED.";
      }
      return;
    }

    if (enteredCode !== "170401") {
      audio.playErrorBuzz();
      if (machineFeedback) {
        machineFeedback.classList.remove("is-ok");
        machineFeedback.textContent = "ROUTE NOT RECOGNISED. THE TRAIN CANNOT RETURN.";
      }
      return;
    }

    ticketIssued = true;
    storyState.ticketIssued = true;
    saveState();
    audio.playLeverPull();
    applyTicketIssuedUI(false);
  }

  document.querySelectorAll(".key-btn[data-digit]").forEach((btn) => {
    btn.addEventListener("click", () => appendDigit(btn.dataset.digit));
  });
  document.getElementById("key-clear")?.addEventListener("click", clearCode);
  document.getElementById("key-backspace")?.addEventListener("click", backspaceCode);
  issueBtn?.addEventListener("click", submitTicketCode);

  returnTicketBtn?.addEventListener("click", () => {
    const flipped = returnTicketBtn.classList.toggle("is-flipped");
    returnTicketBtn.setAttribute("aria-pressed", String(flipped));
    audio.playPaperFlip();
    if (flipped) {
      storyState.ticketFlipped = true;
      saveState();
      if (finalHomeCta) finalHomeCta.hidden = false;
    }
  });

  /* -------------------------------------------------------------
     8. Hydrate Saved Progression Consistently on Reload
  ------------------------------------------------------------- */
  function hydrateState() {
    markStep("photos", "active");

    if (storyState.boarded) {
      enterCarriage(true);
    }

    if (investigatedPhotos.size > 0) {
      investigatedPhotos.forEach((id) => {
        const card = document.querySelector(`.photo-card[data-photo="${id}"]`);
        card?.classList.add("is-investigated");
      });
      updatePhotoCounterUI();
      if (investigatedPhotos.size === 3) {
        markStep("photos", "done");
        markStep("luggage", "active");
        revealPanel(luggagePanel);
      }
    }

    if (openedSuitcases.size > 0 || collectedTags.size > 0) {
      openedSuitcases.forEach((id) => {
        const unit = document.querySelector(`.suitcase-unit[data-suitcase="${id}"]`);
        const btn = unit?.querySelector(".suitcase-lid-btn");
        const body = unit?.querySelector(".suitcase-interior");
        const clasp = btn?.querySelector(".suitcase-clasp");
        btn?.setAttribute("aria-expanded", "true");
        if (body) body.hidden = false;
        if (clasp) clasp.textContent = "CLOSE SUITCASE";
      });

      collectedTags.forEach((tag) => {
        const btn = document.querySelector(`[data-collect-tag="${tag}"]`);
        if (btn) {
          btn.classList.add("is-collected");
          btn.textContent = `TAG COLLECTED: ${tag.toUpperCase()} ✓`;
        }
      });

      updateLuggageCountersUI();
      checkLuggageComplete(false);
    }

    if (placedSlots.size > 0) {
      placedSlots.forEach((slotName) => applySlotPlacedUI(slotName));
    }

    if (storyState.manifestCompleted) {
      if (matchArjun) matchArjun.value = storyState.manifestAnswers.arjun || "17";
      if (matchAnanya) matchAnanya.value = storyState.manifestAnswers.ananya || "04";
      if (matchRohan) matchRohan.value = storyState.manifestAnswers.rohan || "01";
      applyManifestVerifiedUI(false);
    }

    if (storyState.youInspected) {
      youPhotoBtn?.classList.add("is-flipped");
      youPhotoBtn?.setAttribute("aria-pressed", "true");
      markStep("you", "done");
      markStep("radio", "active");
      revealPanel(radioPanel);
    }

    if (recoveredFragments.size > 0) {
      TARGET_FREQUENCIES.forEach((target) => {
        if (recoveredFragments.has(target.key)) {
          applyFragmentUI(target, false);
        }
      });
    }

    if (storyState.ticketIssued) {
      applyTicketIssuedUI(true);
    }

    if (storyState.ticketFlipped && returnTicketBtn) {
      returnTicketBtn.classList.add("is-flipped");
      returnTicketBtn.setAttribute("aria-pressed", "true");
      if (finalHomeCta) finalHomeCta.hidden = false;
    }
  }

  hydrateState();
})();
