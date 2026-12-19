document.querySelectorAll("[data-current-year]").forEach((element) => {
  element.textContent = new Date().getFullYear();
});

// Also update a page that was left open across the reopening deadline.
const closureNotice = document.querySelector("#program-temporar");
if (closureNotice) {
  const closureEnd = Date.parse("2026-12-03T00:00:00+02:00");
  const updateClosure = () => {
    if (!closureNotice.isConnected) return;
    const remaining = closureEnd - Date.now();
    if (remaining > 0) {
      window.setTimeout(updateClosure, Math.min(remaining, 60_000));
      return;
    }
    closureNotice.remove();
    document.querySelector(".closure-form-note")?.remove();
    const callbackCopy = document.querySelector(".callback-copy > p:not(.eyebrow)");
    if (callbackCopy) callbackCopy.textContent = "Trimite o cerere scurtă și te contactăm telefonic în timpul programului. Nu solicităm aici diagnostice, fotografii sau alte informații medicale.";
    const urgentNote = document.querySelector(".callback-notice");
    if (urgentNote) urgentNote.innerHTML = '<strong>Pentru situații urgente</strong><span>În timpul programului, sună la <a href="tel:+40723603355">0723 603 355</a>. Formularul nu este monitorizat permanent. Pentru urgențe veterinare în afara programului de lucru, vă rugăm să vă adresați unei unități veterinare cu program permanent.</span>';
    const scheduleLabel = document.querySelector(".header-meta .meta-label");
    if (scheduleLabel) {
      scheduleLabel.textContent = "Program";
      if (!document.querySelector(".notice")) {
        const strip = document.createElement("div");
        strip.className = "notice";
        strip.setAttribute("role", "note");
        strip.innerHTML = '<span>Pentru situații urgente în timpul programului</span><a href="tel:+40723603355">Sună înainte de deplasare: 0723 603 355</a>';
        document.querySelector(".site-header")?.before(strip);
      }
    }
  };
  updateClosure();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) updateClosure();
  });
}

const ANALYTICS_MEASUREMENT_ID = "G-TVPVJ9WL2C";
const ANALYTICS_CONSENT_KEY = "suncrisvet_analytics_consent";
const ANALYTICS_HOSTS = new Set(["suncrisvet.ro", "www.suncrisvet.ro", "veterinar-nonstop.ro", "www.veterinar-nonstop.ro"]);
let analyticsConsentState = null;
let analyticsLoaded = false;

const readAnalyticsConsent = () => {
  if (analyticsConsentState) return analyticsConsentState;
  try {
    analyticsConsentState = window.localStorage.getItem(ANALYTICS_CONSENT_KEY);
  } catch {
    analyticsConsentState = null;
  }
  return analyticsConsentState;
};

const saveAnalyticsConsent = (value) => {
  analyticsConsentState = value;
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, value);
  } catch {
    // Preferința rămâne valabilă pentru pagina curentă dacă stocarea este blocată.
  }
};

const analyticsIsAllowed = () => readAnalyticsConsent() === "accepted";

const loadAnalytics = () => {
  if (analyticsLoaded || !ANALYTICS_HOSTS.has(window.location.hostname) || !analyticsIsAllowed()) {
    return;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() {
    window.dataLayer.push(arguments);
  };

  window.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.gtag("js", new Date());
  window.gtag("config", ANALYTICS_MEASUREMENT_ID, {
    anonymize_ip: true,
    send_page_view: true,
  });

  const analyticsScript = document.createElement("script");
  analyticsScript.async = true;
  analyticsScript.src = `https://www.googletagmanager.com/gtag/js?id=${ANALYTICS_MEASUREMENT_ID}`;
  document.head.appendChild(analyticsScript);
  analyticsLoaded = true;
};

const clearAnalyticsCookies = () => {
  document.cookie.split(";").forEach((cookie) => {
    const cookieName = cookie.split("=")[0].trim();
    if (!cookieName.startsWith("_ga")) return;

    document.cookie = `${cookieName}=; Max-Age=0; Path=/; SameSite=Lax`;
    document.cookie = `${cookieName}=; Max-Age=0; Path=/; Domain=.${window.location.hostname.replace(/^www\./, "")}; SameSite=Lax`;
  });
};

const setAnalyticsConsent = (value) => {
  saveAnalyticsConsent(value);

  if (value === "accepted") {
    loadAnalytics();
    window.gtag?.("consent", "update", { analytics_storage: "granted" });
    return;
  }

  window.gtag?.("consent", "update", { analytics_storage: "denied" });
  clearAnalyticsCookies();
};

const initializeAnalyticsConsent = () => {
  if (!ANALYTICS_HOSTS.has(window.location.hostname)) return;

  const banner = document.querySelector(".analytics-consent") || document.createElement("section");
  banner.className = "analytics-consent";
  banner.setAttribute("role", "region");
  banner.setAttribute("aria-labelledby", "analytics-consent-title");
  banner.innerHTML = `
    <div>
      <h2 id="analytics-consent-title">Statistici de vizitare</h2>
      <p>Google Analytics este opțional. <a href="/confidentialitate/">Detalii despre confidențialitate</a>.</p>
    </div>
    <div class="analytics-consent-actions">
      <button class="button button-secondary" type="button" data-analytics-reject>Doar necesare</button>
      <button class="button button-primary" type="button" data-analytics-accept>Acceptă măsurarea</button>
    </div>`;
  if (!banner.isConnected) document.body.appendChild(banner);

  const showBanner = (focus = false) => {
    document.documentElement.dataset.analyticsConsent = "pending";
    banner.hidden = false;
    // Do not steal focus (or scroll the document) on the initial visit.
    if (focus) banner.querySelector("[data-analytics-accept]")?.focus();
  };
  const hideBanner = () => {
    banner.hidden = true;
    document.documentElement.dataset.analyticsConsent = "chosen";
  };

  banner.querySelector("[data-analytics-accept]")?.addEventListener("click", () => {
    setAnalyticsConsent("accepted");
    hideBanner();
  });
  banner.querySelector("[data-analytics-reject]")?.addEventListener("click", () => {
    setAnalyticsConsent("rejected");
    hideBanner();
  });

  const footerLinks = document.querySelector(".footer-links");
  if (footerLinks) {
    const settingsButton = document.createElement("button");
    settingsButton.className = "footer-consent-button";
    settingsButton.type = "button";
    settingsButton.textContent = "Setări statistici";
    settingsButton.addEventListener("click", () => showBanner(true));
    footerLinks.appendChild(settingsButton);
  }

  const consent = readAnalyticsConsent();
  if (consent === "accepted") {
    loadAnalytics();
    hideBanner();
  } else if (consent === "rejected") {
    hideBanner();
  } else {
    showBanner();
  }
};

initializeAnalyticsConsent();

// Manual review carousel: three cards on desktop, one on smaller screens.
document.querySelectorAll("[data-review-carousel]").forEach((carousel) => {
  const grid = carousel.querySelector(".review-grid");
  const cards = Array.from(grid.querySelectorAll("figure"));
  const controls = carousel.querySelector("[data-review-controls]");
  const previous = carousel.querySelector("[data-review-prev]");
  const next = carousel.querySelector("[data-review-next]");
  const status = carousel.querySelector("[data-review-status]");
  if (cards.length < 2 || !controls || !previous || !next || !status) return;

  const mobile = window.matchMedia("(max-width: 980px)");
  let pageSize = mobile.matches ? 1 : 3;
  let page = 0;
  let touchStart = null;
  carousel.classList.add("is-enhanced");
  carousel.setAttribute("role", "region");
  carousel.setAttribute("aria-roledescription", "carusel");
  carousel.setAttribute("aria-label", "Recenzii Google, navigare manuală");
  carousel.tabIndex = 0;

  const render = () => {
    const pageCount = Math.ceil(cards.length / pageSize);
    const first = page * pageSize;
    const last = Math.min(first + pageSize, cards.length);
    cards.forEach((card, index) => {
      card.hidden = index < first || index >= last;
    });
    controls.hidden = pageCount < 2;
    status.textContent = pageSize === 1
      ? `Recenzia ${first + 1} din ${cards.length}`
      : `Recenziile ${first + 1}–${last} din ${cards.length}`;
  };
  const move = (direction) => {
    const pageCount = Math.ceil(cards.length / pageSize);
    page = (page + direction + pageCount) % pageCount;
    render();
  };

  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  carousel.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowRight" ? 1 : -1);
  });
  grid.addEventListener("touchstart", (event) => {
    touchStart = event.touches.length === 1
      ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
      : null;
  }, { passive: true });
  grid.addEventListener("touchend", (event) => {
    if (!touchStart || event.touches.length || !event.changedTouches.length) {
      touchStart = null;
      return;
    }
    const dx = event.changedTouches[0].clientX - touchStart.x;
    const dy = event.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    if (mobile.matches && Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      move(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
  grid.addEventListener("touchcancel", () => { touchStart = null; });
  mobile.addEventListener("change", () => {
    const firstVisible = page * pageSize;
    pageSize = mobile.matches ? 1 : 3;
    page = Math.floor(firstVisible / pageSize);
    render();
  });
  render();
});

const analyticsEvents = window.sunCrisVetAnalyticsEvents || [];
window.sunCrisVetAnalyticsEvents = analyticsEvents;

const trackConversion = (eventName, parameters = {}) => {
  const payload = {
    event: eventName,
    page_path: window.location.pathname,
    ...parameters,
  };

  analyticsEvents.push(payload);

  if (!analyticsIsAllowed()) return;

  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, parameters);
  }
};

const getLinkLocation = (link) => {
  if (link.closest(".mobile-actions")) return "mobile_actions";
  if (link.closest(".site-header")) return "header";
  if (link.closest(".hero")) return "hero";
  if (link.closest("#recenzii")) return "reviews";
  if (link.closest("#contact")) return "contact";
  if (link.closest(".site-footer")) return "footer";
  return "content";
};

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const link = event.target.closest("a");
  if (!link) return;

  const href = link.getAttribute("href") || "";
  const linkLocation = getLinkLocation(link);

  if (href.startsWith("tel:")) {
    trackConversion("phone_click", { link_location: linkLocation });
    return;
  }

  if (link.closest("#recenzii") && href.includes("share.google/")) {
    trackConversion("google_profile_click", { link_location: linkLocation });
    return;
  }

  if (href.includes("share.google/") || href.includes("google.com/maps")) {
    trackConversion("map_click", { link_location: linkLocation });
    return;
  }

  const destination = new URL(href, window.location.href);
  const serviceMatch = destination.pathname.match(/^\/servicii\/([^/]+)\/?/);
  if (serviceMatch) {
    trackConversion("service_click", {
      link_location: linkLocation,
      service: serviceMatch[1],
    });
  }
});

const navToggle = document.querySelector(".nav-toggle");
const mainNav = document.querySelector("#main-nav");

if (navToggle && mainNav) {
  const navToggleLabel = navToggle.querySelector(".sr-only");

  const setMenuState = (isOpen) => {
    navToggle.setAttribute("aria-expanded", String(isOpen));
    mainNav.dataset.open = String(isOpen);
    if (navToggleLabel) {
      navToggleLabel.textContent = isOpen ? "Închide meniul" : "Deschide meniul";
    }
  };

  navToggle.addEventListener("click", () => {
    const isOpen = navToggle.getAttribute("aria-expanded") === "true";
    setMenuState(!isOpen);
  });

  mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      setMenuState(false);
    });
  });

  document.addEventListener("click", (event) => {
    const isOpen = navToggle.getAttribute("aria-expanded") === "true";
    if (isOpen && !navToggle.contains(event.target) && !mainNav.contains(event.target)) {
      setMenuState(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
      setMenuState(false);
      navToggle.focus();
    }
  });
}

const lightboxItems = [...document.querySelectorAll("[data-lightbox-item]")];
const photoLightbox = document.querySelector("[data-photo-lightbox]");

if (lightboxItems.length && photoLightbox) {
  const lightboxImage = photoLightbox.querySelector("[data-lightbox-image]");
  const lightboxCaption = photoLightbox.querySelector("[data-lightbox-caption]");
  const closeButton = photoLightbox.querySelector("[data-lightbox-close]");
  const previousButton = photoLightbox.querySelector("[data-lightbox-prev]");
  const nextButton = photoLightbox.querySelector("[data-lightbox-next]");
  const lightboxControls = [closeButton, previousButton, nextButton].filter(Boolean);
  let currentPhotoIndex = 0;
  let lastFocusedElement = null;

  const photoData = lightboxItems.map((item) => {
    const image = item.querySelector("img");
    const caption = item.closest("figure")?.querySelector("figcaption");
    return {
      src: item.getAttribute("href"),
      alt: image?.alt || "Fotografie din cabinetul Sun Cris Vet",
      caption: caption?.innerText.replace(/\s+/g, " ").trim() || image?.alt || "",
    };
  });

  const showPhoto = (index) => {
    currentPhotoIndex = (index + photoData.length) % photoData.length;
    const photo = photoData[currentPhotoIndex];
    lightboxImage.src = photo.src;
    lightboxImage.alt = photo.alt;
    lightboxCaption.textContent = `${currentPhotoIndex + 1} din ${photoData.length} · ${photo.caption}`;
  };

  const openLightbox = (index, trigger) => {
    lastFocusedElement = trigger;
    showPhoto(index);
    photoLightbox.hidden = false;
    document.body.classList.add("lightbox-open");
    closeButton?.focus();
  };

  const closeLightbox = () => {
    photoLightbox.hidden = true;
    document.body.classList.remove("lightbox-open");
    lightboxImage.removeAttribute("src");
    lastFocusedElement?.focus();
  };

  lightboxItems.forEach((item, index) => {
    item.addEventListener("click", (event) => {
      event.preventDefault();
      openLightbox(index, item);
    });
  });

  closeButton?.addEventListener("click", closeLightbox);
  previousButton?.addEventListener("click", () => showPhoto(currentPhotoIndex - 1));
  nextButton?.addEventListener("click", () => showPhoto(currentPhotoIndex + 1));

  photoLightbox.addEventListener("click", (event) => {
    if (event.target === photoLightbox) closeLightbox();
  });

  document.addEventListener("keydown", (event) => {
    if (photoLightbox.hidden) return;

    if (event.key === "Escape") {
      closeLightbox();
      return;
    }

    if (event.key === "ArrowLeft") {
      showPhoto(currentPhotoIndex - 1);
      return;
    }

    if (event.key === "ArrowRight") {
      showPhoto(currentPhotoIndex + 1);
      return;
    }

    if (event.key === "Tab" && lightboxControls.length) {
      const firstControl = lightboxControls[0];
      const lastControl = lightboxControls[lightboxControls.length - 1];

      if (event.shiftKey && document.activeElement === firstControl) {
        event.preventDefault();
        lastControl.focus();
      } else if (!event.shiftKey && document.activeElement === lastControl) {
        event.preventDefault();
        firstControl.focus();
      }
    }
  });
}

const mapContainer = document.querySelector("[data-map-container]");
const mapButton = document.querySelector("[data-load-map]");
const mapConsent = document.querySelector("[data-map-consent]");
const mapFrame = mapContainer?.querySelector("iframe[data-src]");

if (mapButton && mapConsent && mapFrame) {
  mapButton.addEventListener("click", () => {
    mapFrame.src = mapFrame.dataset.src;
    mapFrame.hidden = false;
    mapConsent.hidden = true;
    trackConversion("map_click", {
      link_location: "embedded_map",
      action: "load",
    });
  }, { once: true });
}

const callbackForm = document.querySelector("#callback-form");
const callbackStatus = document.querySelector("#callback-status");

if (callbackForm && callbackStatus) {
  // Keep the anti-spam check, but download it when the visitor approaches the
  // form instead of competing with the first screen. The API still requires a
  // valid, server-verified token for every request.
  let protectionRequested = false;
  let pendingSubmission = false;
  let submitting = false;
  const protectionMessage = (message) => {
    if (callbackStatus.dataset.state === "success" && !pendingSubmission) return;
    pendingSubmission = false;
    callbackStatus.dataset.state = "error";
    callbackStatus.textContent = message;
  };
  window.appointmentVerified = () => {
    if (callbackStatus.dataset.state === "success" && !pendingSubmission) return;
    callbackStatus.dataset.state = "";
    callbackStatus.textContent = "Verificare reușită. Poți trimite cererea.";
    if (pendingSubmission && !submitting) {
      pendingSubmission = false;
      callbackForm.requestSubmit();
    }
  };
  window.appointmentExpired = () => protectionMessage("Verificarea de securitate a expirat. Bifează din nou verificarea, apoi trimite cererea. Datele completate au fost păstrate.");
  window.appointmentProtectionError = () => protectionMessage("Verificarea de securitate nu s-a putut finaliza. Reîncearcă verificarea de mai jos. Dacă nu se încarcă, reîncarcă pagina sau sună la 0723 603 355.");
  window.appointmentProtectionTimeout = () => protectionMessage("Verificarea de securitate nu a fost finalizată la timp. Reîncearcă verificarea de mai jos, apoi trimite cererea.");
  const loadFormProtection = () => {
    if (protectionRequested) return;
    protectionRequested = true;
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      protectionRequested = false;
      script.remove();
      protectionMessage("Verificarea de securitate nu s-a încărcat. Verifică legătura la internet și apasă din nou pe Solicită un apel.");
    };
    document.head.appendChild(script);
  };
  if ("IntersectionObserver" in window) {
    const protectionObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        loadFormProtection();
        protectionObserver.disconnect();
      }
    }, { rootMargin: "1200px" });
    protectionObserver.observe(callbackForm);
  } else {
    loadFormProtection();
  }
  callbackForm.addEventListener("focusin", loadFormProtection, { once: true });

  const mobileFormMedia = window.matchMedia("(max-width: 640px)");
  const desktopOnlyControls = callbackForm.querySelectorAll("[data-desktop-form-control]");
  const mobileOnlyControls = callbackForm.querySelectorAll("[data-mobile-form-control]");

  const syncResponsiveFormControls = () => {
    const isMobile = mobileFormMedia.matches;

    desktopOnlyControls.forEach((control) => {
      control.disabled = isMobile;
      control.required = !isMobile;
    });
    mobileOnlyControls.forEach((control) => {
      control.disabled = !isMobile;
    });
  };

  syncResponsiveFormControls();
  mobileFormMedia.addEventListener("change", syncResponsiveFormControls);

  callbackForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitting) return;

    if (!callbackForm.reportValidity()) {
      return;
    }

    loadFormProtection();
    if (!new FormData(callbackForm).get("cf-turnstile-response")) {
      pendingSubmission = true;
      callbackStatus.dataset.state = "";
      callbackStatus.textContent = "Finalizează verificarea de securitate de mai jos. Cererea se va trimite automat după verificarea reușită.";
      return;
    }

    pendingSubmission = false;
    submitting = true;
    const submitButton = callbackForm.querySelector('button[type="submit"]');
    const originalLabel = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = "Se trimite…";
    callbackStatus.dataset.state = "";
    callbackStatus.textContent = "";

    try {
      const response = await fetch(callbackForm.action, {
        method: "POST",
        body: new FormData(callbackForm),
        headers: { Accept: "application/json" },
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.message || "Cererea nu a putut fi trimisă.");
      }

      callbackForm.reset();
      trackConversion("appointment_request_success", { form_name: "callback_request" });
      callbackStatus.dataset.state = "success";
      callbackStatus.textContent = "Cererea a fost trimisă. Te vom contacta în timpul programului.";
    } catch (error) {
      callbackStatus.dataset.state = "error";
      callbackStatus.textContent = `${error.message} Te rugăm să suni la 0723 603 355.`;
    } finally {
      submitting = false;
      if (window.turnstile) window.turnstile.reset();
      submitButton.disabled = false;
      submitButton.textContent = originalLabel;
    }
  });
}
