(() => {
  const DISPATCHES = {
    hallstatt: {
      meta: "AUSTRIA · 47.5622° N, 13.6493° E",
      title: "Hallstatt, Austria",
      lead:
        "Tucked into a narrow shelf along Hallstätter See, this salt-mining village feels hushed at dawn. Walk past wooden boathouses before the valley sun clears the Dachstein ridge.",
      specs: [
        { label: "Best Season", value: "Late Autumn or Early May" },
        { label: "Arrival", value: "Steamer across Hallstätter See" },
        { label: "Quiet Hour", value: "06:15 — Morning mist" },
        { label: "Terrain", value: "Alpine lake & limestone ridge" }
      ]
    },
    socotra: {
      meta: "YEMEN · 12.4634° N, 53.8237° E",
      title: "Socotra Island, Yemen",
      lead:
        "More than a third of Socotra's plant life exists nowhere else. On the Diksam plateau, ancient Dragon's Blood trees cast saucer-shaped shadows across pale karst stone.",
      specs: [
        { label: "Best Season", value: "February to April" },
        { label: "Signature Flora", value: "Dracaena cinnabari" },
        { label: "Quiet Hour", value: "17:40 — Plateau dusk" },
        { label: "Terrain", value: "Limestone highland & dunes" }
      ]
    },
    huacachina: {
      meta: "PERU · 14.0875° S, 75.7626° W",
      title: "Huacachina, Peru",
      lead:
        "Surrounded by 300-foot dunes near Ica, Huacachina's mineral lagoon glows deep green against golden sand. Climb the western crest before twilight turns the valley violet.",
      specs: [
        { label: "Best Season", value: "May to September" },
        { label: "Elevation", value: "406 m above sea level" },
        { label: "Quiet Hour", value: "05:45 — Ridge sunrise" },
        { label: "Terrain", value: "Coastal desert oasis" }
      ]
    },
    setenil: {
      meta: "SPAIN · 36.8639° N, 5.1773° W",
      title: "Setenil de las Bodegas, Spain",
      lead:
        "Along the Río Trejo gorge, whitewashed facades tuck beneath massive overhangs of bedrock—forming cool stone-roofed streets where cliffside olive groves meet village life.",
      specs: [
        { label: "Best Season", value: "Spring or October" },
        { label: "Landmark Street", value: "Calle Cuevas del Sol" },
        { label: "Quiet Hour", value: "20:15 — Lantern dusk" },
        { label: "Terrain", value: "Cantilevered river canyon" }
      ]
    }
  };

  const navToggle = document.querySelector(".nav-toggle");
  const primaryNav = document.getElementById("primary-nav");
  if (navToggle && primaryNav) {
    navToggle.addEventListener("click", () => {
      const expanded = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!expanded));
      primaryNav.classList.toggle("is-open", !expanded);
    });
    primaryNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navToggle.setAttribute("aria-expanded", "false");
        primaryNav.classList.remove("is-open");
      });
    });
  }

  const filterButtons = document.querySelectorAll("[data-filter]");
  const cards = document.querySelectorAll(".dest-card");
  const countLabel = document.getElementById("destination-count");

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      filterButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });

      let visible = 0;
      cards.forEach((card) => {
        const match = filter === "all" || card.dataset.category === filter;
        card.hidden = !match;
        if (match) visible += 1;
      });
      if (countLabel) {
        countLabel.textContent = `Showing ${visible} of ${cards.length} dispatches`;
      }
    });
  });

  const modal = document.getElementById("dispatch-modal");
  const modalMeta = document.getElementById("modal-meta");
  const modalTitle = document.getElementById("modal-title");
  const modalLead = document.getElementById("modal-lead");
  const modalSpecs = document.getElementById("modal-specs");
  const modalClose = document.getElementById("modal-close");
  let lastFocused = null;

  function openModal(id) {
    const entry = DISPATCHES[id];
    if (!entry || !modal) return;
    lastFocused = document.activeElement;
    modalMeta.textContent = entry.meta;
    modalTitle.textContent = entry.title;
    modalLead.textContent = entry.lead;
    modalSpecs.replaceChildren();
    entry.specs.forEach((spec) => {
      const wrap = document.createElement("div");
      const dt = document.createElement("dt");
      dt.textContent = spec.label;
      const dd = document.createElement("dd");
      dd.textContent = spec.value;
      wrap.append(dt, dd);
      modalSpecs.append(wrap);
    });
    modal.hidden = false;
    modalClose?.focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (lastFocused instanceof HTMLElement) {
      lastFocused.focus();
    }
  }

  document.querySelectorAll("[data-open-modal]").forEach((btn) => {
    btn.addEventListener("click", () => openModal(btn.dataset.openModal));
  });

  modalClose?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
  });

  /* -------------------------------------------------------------
     URL / Route Search Bar
  ------------------------------------------------------------- */
  const searchForm = document.getElementById("url-search-form");
  const searchInput = document.getElementById("url-search-input");
  const searchBtn = document.getElementById("url-search-submit");
  const searchBtnLabel = searchBtn?.querySelector(".search-btn-label");
  const searchStatus = document.getElementById("url-search-status");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setSearchStatus(message, mode = "default") {
    if (!searchStatus) return;
    searchStatus.textContent = message;
    searchStatus.classList.remove("is-error", "is-loading");
    if (mode === "error") searchStatus.classList.add("is-error");
    if (mode === "loading") searchStatus.classList.add("is-loading");
  }

  function validateAndNormalizeDestination(rawInput) {
    const trimmed = String(rawInput || "").trim();
    if (!trimmed) {
      return { error: "Please enter a destination path (such as /destinations/hallstatt) or an https:// URL." };
    }
    if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
      return { error: "The entered address contains unsupported control characters." };
    }

    const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
    if (schemeMatch) {
      const scheme = schemeMatch[1].toLowerCase();
      if (scheme !== "http" && scheme !== "https") {
        return { error: `Unsupported scheme "${scheme}:". Enter a site path starting with / or an http(s) URL.` };
      }
      try {
        const parsed = new URL(trimmed);
        if (parsed.origin === window.location.origin) {
          return {
            type: "internal",
            target: parsed.pathname + parsed.search + parsed.hash
          };
        }
        return {
          error: "External URLs are not permitted here. Enter an internal path such as /destinations/hallstatt or /deep/missing/route."
        };
      } catch {
        return { error: "That URL could not be parsed. Check the address and try again." };
      }
    }

    if (trimmed.startsWith("#")) {
      return { type: "hash", target: trimmed };
    }

    const safePath = "/" + trimmed.replace(/^\/+/, "");
    try {
      const resolved = new URL(safePath, window.location.origin);
      if (resolved.origin !== window.location.origin) {
        return { error: "Unable to resolve destination safely on this site." };
      }
      return {
        type: "internal",
        target: resolved.pathname + resolved.search + resolved.hash
      };
    } catch {
      return { error: "Invalid destination path. Try a path like /destinations/hallstatt." };
    }
  }

  function navigateToDestination(rawValue) {
    const result = validateAndNormalizeDestination(rawValue);
    if (result.error) {
      setSearchStatus(result.error, "error");
      searchInput?.focus();
      return;
    }

    if (result.type === "hash") {
      window.location.hash = result.target;
      setSearchStatus(`Jumped to section ${result.target}.`);
      return;
    }

    if (searchBtn) {
      searchBtn.disabled = true;
      searchBtn.classList.add("is-loading");
    }
    if (searchBtnLabel) searchBtnLabel.textContent = "LOCATING…";
    setSearchStatus(
      result.type === "external"
        ? `Opening external destination ${result.target}…`
        : `Navigating to ${result.target}…`,
      "loading"
    );

    const delay = reducedMotion ? 20 : 220;
    window.setTimeout(() => {
      window.location.assign(result.target);
    }, delay);
  }

  searchForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    navigateToDestination(searchInput?.value || "");
  });

  document.querySelectorAll("[data-fill-path]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (searchInput) {
        searchInput.value = btn.dataset.fillPath || "";
        searchInput.focus();
      }
      navigateToDestination(btn.dataset.fillPath || "");
    });
  });
})();
