const inquiryTierLabel = (v) => {
  const s = String(v || "");
  if (/^Yes - 5,000\+/.test(s)) return " [A: sells 5,000+ sets/yr]";
  if (/^Yes - under/.test(s)) return " [B: sells <5,000 sets/yr]";
  if (/^Not yet/.test(s)) return " [C: not selling yet]";
  return "";
};
// Visit trail for inquiries: kept only in this tab (sessionStorage), sent only if the visitor submits the inquiry form.
const visitTrailKey = "dudubao_visit_trail_v1";
const readVisitTrail = () => {
  try {
    const t = JSON.parse(window.sessionStorage.getItem(visitTrailKey) || "null");
    return t && Array.isArray(t.pages) ? t : null;
  } catch { return null; }
};
try {
  let t = readVisitTrail();
  if (!t) {
    let source = "direct";
    try {
      const r = document.referrer ? new URL(document.referrer) : null;
      if (r && r.hostname !== window.location.hostname) source = r.hostname;
    } catch {}
    const utm = new URLSearchParams(window.location.search).get("utm_source");
    if (utm) source = `${source} (utm: ${utm.slice(0, 40)})`;
    t = { source, pages: [] };
  }
  const path = window.location.pathname || "/";
  if (t.pages[t.pages.length - 1] !== path) t.pages = [...t.pages, path].slice(-20);
  window.sessionStorage.setItem(visitTrailKey, JSON.stringify(t));
} catch {}

const form = document.querySelector("[data-placeholder-form]");
const statusMessage = document.querySelector("[data-form-status]");
const formSubmitEndpoint = "https://formsubmit.co/ajax/ryan@dudubao.net";
const requestTimeoutMs = 15000;
const header = document.querySelector(".site-header");
const mobileMenuToggle = document.querySelector(".mobile-menu-toggle");
const mobileMenu = document.querySelector("#mobile-menu");
const contactLayout = document.querySelector("[data-contact-layout]");
const contactSuccess = document.querySelector("[data-contact-success]");
const returnHomeLink = document.querySelector("[data-return-home]");
const mobilePriorityImages = document.querySelectorAll("img[data-mobile-image-priority]");
const preheatImages = document.querySelectorAll("img[data-image-preheat]");
const productInterestSelect = document.querySelector('select[name="product-interest"]');
const floatingContact = document.querySelector(".floating-contact");

if (window.matchMedia("(max-width: 768px)").matches) {
  mobilePriorityImages.forEach((image) => {
    image.loading = "eager";
    image.removeAttribute("data-mobile-image-priority");
  });
}

if ("IntersectionObserver" in window && preheatImages.length) {
  const imagePreheatObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.loading = "eager";
        entry.target.removeAttribute("data-image-preheat");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px 1100px 0px" }
  );

  preheatImages.forEach((image) => imagePreheatObserver.observe(image));
}

const analyticsConsentStorageKey = "dudubao_analytics_consent_v1";
// A readable store can still reject writes (for example, a full quota).
// Use only a writable preference store; otherwise keep explicit choices in this page.
let analyticsConsentStorage = null;
try {
  const preferenceStorage = window.localStorage;
  const probeKey = `${analyticsConsentStorageKey}_probe`;
  preferenceStorage.setItem(probeKey, "1");
  preferenceStorage.removeItem(probeKey);
  analyticsConsentStorage = preferenceStorage;
} catch (error) {
  console.warn("DUDUBAO analytics preference uses this page only", error);
}
const googleAnalyticsId = "G-R1SKJ6HSXM";
const clarityProjectId = "ygnxvami74";
// Only the verified canonical production origin may use the production trackers.
const analyticsProductionHosts = new Set(["www.dudubaotoys.com"]);
const isProductionAnalytics =
  window.location.protocol === "https:" &&
  analyticsProductionHosts.has(window.location.hostname) &&
  (window.location.port === "" || window.location.port === "443");
const analyticsEventNames = new Set([
  "form_submit_success",
  "whatsapp_click",
  "email_click",
  "phone_click",
  "catalog_download",
  "file_download",
  "product_detail_click",
  "product_inquiry_click",
]);
const analyticsProductFamilies = new Set(["music_magnetic_systems", "magnetic_tiles"]);
const analyticsSourceSections = new Set(["featured_innovations", "product_system"]);
const analyticsInquiryTypes = new Set([
  "stock", "custom", "samples", "packaging", "documentation", "other",
]);
const analyticsSpecSheetSkus = new Set([
  "D01-C", "D10-C", "A01-T", "A03-T", "C01-C",
  "D15-C", "M01-C", "M02-C", "A01-C", "C02-C", "B07-C",
]);
const analyticsState = {
  googleInitialized: false,
  clarityInitialized: false,
  consent: null,
  revoking: false,
};

const readAnalyticsConsent = () => {
  if (!analyticsConsentStorage) return analyticsState.consent;
  try {
    const value = analyticsConsentStorage.getItem(analyticsConsentStorageKey);
    analyticsState.consent = value === "granted" || value === "denied" ? value : null;
    return analyticsState.consent;
  } catch (error) {
    analyticsConsentStorage = null;
    console.warn("DUDUBAO analytics preference could not be read", error);
    return analyticsState.consent;
  }
};

const writeAnalyticsConsent = (value) => {
  analyticsState.consent = value;
  if (!analyticsConsentStorage) return;
  try {
    analyticsConsentStorage.setItem(analyticsConsentStorageKey, value);
  } catch (error) {
    analyticsConsentStorage = null;
    console.warn("DUDUBAO analytics preference could not be saved", error);
  }
};

const initializeGoogleAnalytics = () => {
  if (!isProductionAnalytics || analyticsState.revoking ||
      analyticsState.googleInitialized || window.dudubaoGoogleAnalyticsInitialized) {
    return;
  }

  analyticsState.googleInitialized = true;
  window.dudubaoGoogleAnalyticsInitialized = true;
  window[`ga-disable-${googleAnalyticsId}`] = false;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() {
    window.dataLayer.push(arguments);
  };

  window.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });
  window.gtag("consent", "update", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
  });
  window.gtag("js", new Date());
  window.gtag("config", googleAnalyticsId);

  if (!document.getElementById("dudubao-ga4-script")) {
    const googleScript = document.createElement("script");
    googleScript.id = "dudubao-ga4-script";
    googleScript.async = true;
    googleScript.src = `https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`;
    document.head.append(googleScript);
  }
};

// Local diagnostics contain status only; no visitor or inquiry values.
const clarityLoadState = { status: "not_requested", reason: null };
window.dudubaoClarityStatus = clarityLoadState;
document.addEventListener("securitypolicyviolation", (event) => {
  if (/^https:\/\/([a-z0-9-]+\.)?clarity\.ms(?:\/|$)/i.test(event.blockedURI || "")) {
    clarityLoadState.status = "blocked";
    clarityLoadState.reason = "content_security_policy";
    console.warn("DUDUBAO Clarity blocked by Content Security Policy");
  }
});

const initializeClarity = () => {
  if (!isProductionAnalytics || analyticsState.revoking ||
      analyticsState.clarityInitialized || window.dudubaoClarityInitialized) {
    return;
  }

  analyticsState.clarityInitialized = true;
  window.dudubaoClarityInitialized = true;
  window.clarity = window.clarity || function clarity() {
    (window.clarity.q = window.clarity.q || []).push(arguments);
  };
  window.clarity("consentv2", {
    ad_Storage: "denied",
    analytics_Storage: "granted",
  });

  if (!document.getElementById("dudubao-clarity-script")) {
    const clarityScript = document.createElement("script");
    clarityScript.id = "dudubao-clarity-script";
    clarityScript.async = true;
    clarityLoadState.status = "loading";
    clarityLoadState.reason = null;
    clarityScript.addEventListener("load", () => {
      // Re-send the current choice after SDK loading; never grant on a revoked page.
      clarityLoadState.status = "loaded";
      if (!analyticsState.revoking && readAnalyticsConsent() === "granted") {
        window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
      }
    });
    clarityScript.addEventListener("error", () => {
      clarityLoadState.status = "error";
      clarityLoadState.reason = clarityLoadState.reason || "network_or_blocker";
      analyticsState.clarityInitialized = false;
      window.dudubaoClarityInitialized = false;
      clarityScript.remove();
      console.warn("DUDUBAO Clarity could not load; retry through Cookie Settings");
    });
    clarityScript.src = `https://www.clarity.ms/tag/${clarityProjectId}`;
    document.head.append(clarityScript);
  }
};

const initializeAnalytics = () => {
  if (!isProductionAnalytics || analyticsState.revoking || readAnalyticsConsent() !== "granted") {
    return;
  }

  initializeGoogleAnalytics();
  initializeClarity();
};

const clearAnalyticsCookies = () => {
  const cookieNames = document.cookie
    .split(";")
    .map((cookie) => cookie.split("=")[0].trim())
    .filter((name) => /^_ga(?:_|$)|^_gid$|^_gat(?:_|$)|^_clck$|^_clsk$/.test(name));
  const hostname = window.location.hostname;
  const hostnameParts = hostname.split(".");
  const parentDomain =
    hostnameParts.length > 1 ? `.${hostnameParts.slice(-2).join(".")}` : "";
  const domains = [...new Set(["", hostname, hostname ? `.${hostname}` : "", parentDomain])];

  cookieNames.forEach((name) => {
    domains.forEach((domain) => {
      const domainAttribute = domain ? `; Domain=${domain}` : "";
      document.cookie = `${name}=; Max-Age=0; Path=/${domainAttribute}; SameSite=Lax`;
    });
  });
};

// One-use, per-tab bridge for the immediate consent-withdrawal reload only.
const inquiryReloadDraftKey = "dudubao_inquiry_reload_draft_v1";
const inquiryDraftFields = [
  "name", "company", "email", "phone", "country", "business-type",
  "product-interest", "requested-sku", "sourcing-preference", "estimated-quantity", "message",
  "target-market", "packaging-private-label", "customization", "inquiry_type",
];
const inquiryDraftLifetimeMs = 60000;
const inquiryDraftMaxLength = 65536;

const saveInquiryForConsentReload = () => {
  try {
    window.sessionStorage.removeItem(inquiryReloadDraftKey);
    if (!form) return;
    const values = {};
    inquiryDraftFields.forEach((name) => {
      const field = form.elements.namedItem(name);
      if (field && typeof field.value === "string") values[name] = field.value;
    });
    if (!Object.values(values).some((value) => value !== "")) return;
    const draft = JSON.stringify({
      savedAt: Date.now(), path: window.location.pathname, values,
    });
    if (draft.length <= inquiryDraftMaxLength) {
      window.sessionStorage.setItem(inquiryReloadDraftKey, draft);
      // If a reload is interrupted, expire the bridge in the surviving document.
      window.setTimeout(() => {
        try { window.sessionStorage.removeItem(inquiryReloadDraftKey); } catch {}
      }, inquiryDraftLifetimeMs);
    }
  } catch {
    // Storage failure must never delay withdrawal or log customer information.
  }
};

const restoreInquiryAfterConsentReload = () => {
  try {
    const raw = window.sessionStorage.getItem(inquiryReloadDraftKey);
    // Consume before parsing/restoring, including invalid or expired entries.
    window.sessionStorage.removeItem(inquiryReloadDraftKey);
    if (!raw || !form || raw.length > inquiryDraftMaxLength ||
        window.performance.getEntriesByType("navigation")[0]?.type !== "reload") return;
    const draft = JSON.parse(raw);
    const age = Date.now() - draft.savedAt;
    if (!Number.isFinite(draft.savedAt) || age < 0 || age > inquiryDraftLifetimeMs ||
        draft.path !== window.location.pathname || !draft.values ||
        typeof draft.values !== "object") return;
    inquiryDraftFields.forEach((name) => {
      const field = form.elements.namedItem(name);
      const value = draft.values[name];
      if (!field || typeof value !== "string") return;
      if (field.tagName === "SELECT" &&
          !Array.from(field.options).some((option) => option.value === value)) return;
      field.value = value;
    });
  } catch {
    // Invalid/unavailable storage leaves the normal form usable; no payload logs.
  }
};

const revokeAnalytics = () => {
  // Block new business events before updating either SDK or flushing old data.
  if (analyticsState.revoking) return;
  const trackersWereInitialized =
    analyticsState.googleInitialized || analyticsState.clarityInitialized;
  analyticsState.revoking = Boolean(trackersWereInitialized);
  window[`ga-disable-${googleAnalyticsId}`] = true;

  if (isProductionAnalytics && analyticsState.googleInitialized && typeof window.gtag === "function") {
    window.gtag("consent", "update", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
    });
  }

  if (isProductionAnalytics && analyticsState.clarityInitialized && typeof window.clarity === "function") {
    window.clarity("consentv2", {
      ad_Storage: "denied",
      analytics_Storage: "denied",
    });
    window.clarity("consent", false);
    window.clarity("stop");
  }
  clearAnalyticsCookies();

  if (trackersWereInitialized) {
    // Trackers are already disabled; preserve only this tab's immediate draft.
    saveInquiryForConsentReload();
    window.location.reload();
  }
};

const sanitizeAnalyticsParameters = (eventName, parameters) => {
  if (eventName === "product_detail_click") {
    const { product_family: productFamily, source_section: sourceSection } = parameters;
    return analyticsProductFamilies.has(productFamily) && analyticsSourceSections.has(sourceSection)
      ? { product_family: productFamily, source_section: sourceSection }
      : null;
  }

  if (eventName === "product_inquiry_click") {
    const { product_family: productFamily } = parameters;
    return analyticsProductFamilies.has(productFamily)
      ? { product_family: productFamily }
      : null;
  }

  if (eventName === "form_submit_success") {
    return {
      inquiry_type: analyticsInquiryTypes.has(parameters.inquiry_type)
        ? parameters.inquiry_type : "unspecified",
    };
  }

  if (eventName === "file_download") {
    return analyticsSpecSheetSkus.has(parameters.sku)
      ? { sku: parameters.sku, file_name: `${parameters.sku}-buyer-sheet.pdf`, file_extension: "pdf" }
      : null;
  }

  return {};
};

const trackAnalyticsEvent = (eventName, parameters = {}) => {
  if (!isProductionAnalytics || analyticsState.revoking ||
      readAnalyticsConsent() !== "granted" || !analyticsEventNames.has(eventName)) {
    return;
  }

  const safeParameters = sanitizeAnalyticsParameters(eventName, parameters);
  if (!safeParameters) {
    return;
  }

  if (analyticsState.googleInitialized && typeof window.gtag === "function") {
    window.gtag("event", eventName, {
      ...safeParameters,
      send_to: googleAnalyticsId,
      transport_type: "beacon",
    });
  }

  if (analyticsState.clarityInitialized && typeof window.clarity === "function") {
    window.clarity("event", eventName);
  }
};

const setupAnalyticsConsent = () => {
  let lastSyncedConsent = readAnalyticsConsent();
  const consentBanner = document.createElement("section");
  consentBanner.className = "analytics-consent";
  consentBanner.hidden = true;
  consentBanner.setAttribute("role", "region");
  consentBanner.setAttribute("aria-labelledby", "analytics-consent-title");
  consentBanner.innerHTML = `
    <div class="analytics-consent-copy">
      <p id="analytics-consent-title">We use optional analytics cookies to improve this site.</p>
    </div>
    <div class="analytics-consent-actions">
      <button type="button" class="analytics-consent-choice" data-consent-accept>Accept Analytics</button>
      <button type="button" class="analytics-consent-choice" data-consent-reject>Reject</button>
      <a href="privacy.html">Privacy Policy</a>
    </div>
  `;
  if (!document.getElementById("analytics-consent-slim")) {
    const slim = document.createElement("style");
    slim.id = "analytics-consent-slim";
    slim.textContent = ".analytics-consent{left:50%!important;right:auto!important;bottom:16px!important;top:auto!important;transform:translateX(-50%)!important;width:auto!important;max-width:calc(100% - 600px)!important;margin:0!important;border-radius:12px!important;padding:10px 18px!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:14px!important;flex-wrap:wrap!important;box-shadow:0 4px 18px rgba(0,0,0,.12)!important}.analytics-consent[hidden]{display:none!important}.analytics-consent p{margin:0!important;font-size:13px!important;line-height:1.4!important}.analytics-consent-actions{display:flex!important;align-items:center!important;gap:10px!important;margin:0!important;flex-wrap:nowrap!important}.analytics-consent-choice{padding:6px 14px!important;font-size:13px!important;min-height:0!important}.analytics-consent-actions a{font-size:12px!important}@media (max-width:1100px){.analytics-consent{max-width:calc(100% - 40px)!important;bottom:88px!important}}@media (max-width:760px){.analytics-consent{bottom:76px!important;left:10px!important;right:10px!important;transform:none!important;max-width:none!important;padding:8px 12px!important;gap:8px!important}}";
    document.head.append(slim);
  }
  document.body.append(consentBanner);

  const acceptButton = consentBanner.querySelector("[data-consent-accept]");
  const rejectButton = consentBanner.querySelector("[data-consent-reject]");
  const consentTitle = consentBanner.querySelector("#analytics-consent-title");

  const openConsentBanner = (moveFocus = false) => {
    consentBanner.hidden = false;
    if (moveFocus && consentTitle) {
      consentTitle.setAttribute("tabindex", "-1");
      consentTitle.focus({ preventScroll: true });
    }
  };

  const closeConsentBanner = () => {
    consentBanner.hidden = true;
  };

  acceptButton.addEventListener("click", () => {
    writeAnalyticsConsent("granted");
    lastSyncedConsent = "granted";
    closeConsentBanner();
    initializeAnalytics();
  });

  rejectButton.addEventListener("click", () => {
    writeAnalyticsConsent("denied");
    lastSyncedConsent = "denied";
    closeConsentBanner();
    revokeAnalytics();
  });

  document.querySelectorAll("[data-cookie-settings]").forEach((button) => {
    button.addEventListener("click", () => openConsentBanner(true));
  });

  const syncAnalyticsConsent = () => {
    const consent = readAnalyticsConsent();
    // Focus/visibility alone must not dismiss explicitly opened settings.
    if (consent === lastSyncedConsent) return;
    lastSyncedConsent = consent;
    if (consent === "granted") {
      closeConsentBanner();
      initializeAnalytics();
    } else {
      revokeAnalytics();
      if (consent === "denied") closeConsentBanner();
      else openConsentBanner();
    }
  };
  window.addEventListener("storage", (event) => {
    if (analyticsConsentStorage && event.storageArea === analyticsConsentStorage &&
        (event.key === analyticsConsentStorageKey || event.key === null)) {
      syncAnalyticsConsent();
    }
  });
  // Recheck when a suspended/background or back-forward cached page resumes.
  window.addEventListener("pageshow", syncAnalyticsConsent);
  window.addEventListener("focus", syncAnalyticsConsent);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") syncAnalyticsConsent();
  });

  const storedConsent = lastSyncedConsent;
  if (storedConsent === "granted") {
    initializeAnalytics();
  } else {
    revokeAnalytics();
    if (storedConsent === null) openConsentBanner();
  }
};

// Only a listed purpose can override the native, optional page default.
const inquiryTypeSelect = form?.querySelector('select[name="inquiry_type"]');
const preselectInquiryType = (params = new URLSearchParams(window.location.search)) => {
  const value = params.get("inquiry_type");
  if (!value || !inquiryTypeSelect ||
      !Array.from(inquiryTypeSelect.options).some((option) => option.value === value)) {
    return false;
  }
  inquiryTypeSelect.value = value;
  return true;
};

const preselectProductInterest = () => {
  if (!productInterestSelect) {
    return;
  }

  const selectedProduct = new URLSearchParams(window.location.search).get("product");
  if (!selectedProduct) {
    return;
  }

  const matchingOption = Array.from(productInterestSelect.options).find(
    (option) => option.value === selectedProduct || option.textContent.trim() === selectedProduct
  );

  if (matchingOption) {
    productInterestSelect.value = matchingOption.value;
  }
};

// Accept only model values listed in the product selection cards.
const requestedSkuSelect = form?.querySelector('select[name="requested-sku"]');
const requestedSkuField = form?.querySelector('[data-requested-sku-field]');
const knownProductSkus = new Map([
  [
    "D01-C",
    {
      "value": "D01-C | 102 pieces | Rainbow",
      "family": "Magnetic Tiles"
    }
  ],
  [
    "D10-C",
    {
      "value": "D10-C | 219 pieces | Rainbow",
      "family": "Magnetic Tiles"
    }
  ],
  [
    "D01-M",
    {
      "value": "D01-M | 102 pieces | Pastel",
      "family": "Magnetic Tiles"
    }
  ],
  [
    "D15-C",
    {
      "value": "D15-C | 113 pieces | Christmas Tree",
      "family": "Themed Magnetic Tile Sets"
    }
  ],
  [
    "B07-C",
    {
      "value": "B07-C | 101 pieces | Construction Vehicle",
      "family": "Construction Vehicle Sets"
    }
  ],
  [
    "A01-C",
    {
      "value": "A01-C | 119 pieces | Color Tubes",
      "family": "Ball Runs & Motion"
    }
  ],
  [
    "A01-T",
    {
      "value": "A01-T | 119 pieces | Clear Tubes",
      "family": "Ball Runs & Motion"
    }
  ],
  [
    "A03-T",
    {
      "value": "A03-T | 73 pieces | Bell Ball Run",
      "family": "Music Magnetic Systems"
    }
  ],
  [
    "A05-C",
    {
      "value": "A05-C | 10 pieces | Bell Expansion Pack",
      "family": "Music Magnetic Systems"
    }
  ],
  [
    "M01-C",
    {
      "value": "M01-C | 28 pieces | Glitter",
      "family": "Mini Magnetic Tiles"
    }
  ],
  [
    "M02-C",
    {
      "value": "M02-C | 70 pieces | Rainbow",
      "family": "Mini Magnetic Tiles"
    }
  ],
  [
    "M02-M",
    {
      "value": "M02-M | 72 pieces | Pastel",
      "family": "Mini Magnetic Tiles"
    }
  ],
  ["D10-M", {"value": "D10-M | 226 pieces | Pastel", "family": "Magnetic Tiles"}],
  ["C01-C", {"value": "C01-C | 99 pieces | Rainbow Car Track", "family": "Car Track Sets"}],
  ["C02-C", {"value": "C02-C | 188 pieces | Rainbow Car Track", "family": "Car Track Sets"}]
]);
// Full-range models added 2026-11-19 so every catalogue "Ask about" link can prefill its model.
const extraProductSkus = [["D03-H",{"value": "D03-H","family": "Magnetic Tiles"}],["D05-C",{"value": "D05-C","family": "Magnetic Tiles"}],["D05-M",{"value": "D05-M","family": "Magnetic Tiles"}],["D08-C",{"value": "D08-C","family": "Magnetic Tiles"}],["D08-M",{"value": "D08-M","family": "Magnetic Tiles"}],["D08-T",{"value": "D08-T","family": "Magnetic Tiles"}],["D09-T",{"value": "D09-T","family": "Magnetic Tiles"}],["D11-C",{"value": "D11-C","family": "Magnetic Tiles"}],["D12-C",{"value": "D12-C","family": "Magnetic Tiles"}],["D12-M",{"value": "D12-M","family": "Magnetic Tiles"}],["D13-C",{"value": "D13-C | 21 pieces | Rainbow Linked Tiles","family": "Magnetic Tiles"}],["D13-M",{"value": "D13-M | 24 pieces | Pastel Linked Tiles","family": "Magnetic Tiles"}],["B05-C",{"value": "B05-C","family": "Studded Tiles & Figures"}],["B05-M",{"value": "B05-M","family": "Studded Tiles & Figures"}],["B06-C",{"value": "B06-C","family": "Studded Tiles & Figures"}],["B02-C",{"value": "B02-C","family": "Studded Tiles & Figures"}],["B03-C",{"value": "B03-C","family": "Studded Tiles & Figures"}],["C06-H",{"value": "C06-H","family": "Car Track Sets"}],["D06-T",{"value": "D06-T","family": "Accessories & Add-ons"}],["D06-J",{"value": "D06-J","family": "Accessories & Add-ons"}],["D06-H",{"value": "D06-H","family": "Accessories & Add-ons"}],["D06-F",{"value": "D06-F","family": "Accessories & Add-ons"}],["P01-C",{"value": "P01-C","family": "Accessories & Add-ons"}],["P02-C",{"value": "P02-C","family": "Accessories & Add-ons"}],["P03-C",{"value": "P03-C","family": "Accessories & Add-ons"}],["P05-C",{"value": "P05-C","family": "Accessories & Add-ons"}],["P06-C",{"value": "P06-C","family": "Accessories & Add-ons"}],["P06-T",{"value": "P06-T","family": "Accessories & Add-ons"}],["P07-T",{"value": "P07-T","family": "Accessories & Add-ons"}],["P08-C",{"value": "P08-C","family": "Accessories & Add-ons"}],["P09-C",{"value": "P09-C","family": "Accessories & Add-ons"}],["P10-C",{"value": "P10-C","family": "Accessories & Add-ons"}],["P11-C",{"value": "P11-C","family": "Accessories & Add-ons"}],["P12-C",{"value": "P12-C","family": "Accessories & Add-ons"}]];
for (const [code, model] of extraProductSkus) knownProductSkus.set(code, model);
const ensureOption = (select, value, label, family, beforeText) => {
  if (!select || Array.from(select.options).some((option) => option.value === value)) return;
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  if (family) option.dataset.family = family;
  const before = beforeText ? Array.from(select.options).find((o) => o.textContent.trim() === beforeText) : null;
  select.insertBefore(option, before || null);
};
for (const name of ["Studded Tiles & Figures", "Accessories & Add-ons"]) {
  ensureOption(productInterestSelect, name, name, null, "STEM Systems");
}
for (const [code, model] of extraProductSkus) {
  ensureOption(requestedSkuSelect, model.value, model.value.split(" | ").join(" · "), model.family);
}
const syncRequestedSku = () => {
  if (!requestedSkuSelect || !requestedSkuField) return;
  // The short inquiry starts with a model choice, before optional project details.
  const shortInquiry = form.hasAttribute("data-short-inquiry");
  const family = productInterestSelect?.value;
  const hasModels = shortInquiry || Array.from(knownProductSkus.values()).some((model) => model.family === family);
  requestedSkuField.hidden = !hasModels;
  requestedSkuSelect.disabled = !hasModels;
  for (const option of requestedSkuSelect.options) {
    const matches = shortInquiry || !option.value || option.dataset.family === family;
    option.hidden = !matches;
    option.disabled = !matches;
  }
  const selected = Array.from(requestedSkuSelect.options).find((option) => option.value === requestedSkuSelect.value);
  if (!hasModels || !selected || selected.disabled) requestedSkuSelect.value = "";
};
const preselectRequestedSku = () => {
  if (!requestedSkuSelect) return;
  const params = new URLSearchParams(window.location.search);
  const model = knownProductSkus.get(params.get("sku"));
  if (model && productInterestSelect && (!params.get("product") || params.get("product") === model.family)) {
    productInterestSelect.value = model.family;
  }
  const sourcingSelect = form?.querySelector('select[name="sourcing-preference"]');
  if (params.get("sourcing") === "oem" && sourcingSelect && !sourcingSelect.value) {
    sourcingSelect.value = "OEM / Private Label";
  }
  if (model && productInterestSelect?.value === model.family) {
    requestedSkuSelect.value = model.value;
  }
};

preselectProductInterest();
preselectRequestedSku();
preselectInquiryType();
// Restore after URL preselection, before any analytics library can initialize.
restoreInquiryAfterConsentReload();
syncRequestedSku();
productInterestSelect?.addEventListener("change", syncRequestedSku);
requestedSkuSelect?.addEventListener("change", () => {
  if (!form.hasAttribute("data-short-inquiry") || !productInterestSelect) return;
  const family = requestedSkuSelect.selectedOptions[0]?.dataset.family;
  if (family) productInterestSelect.value = family;
});
form?.addEventListener("reset", () => window.setTimeout(syncRequestedSku, 0));
setupAnalyticsConsent();

document.addEventListener("click", (event) => {
  const contactLink = event.target.closest("a[href]");

  if (!contactLink) {
    return;
  }

  if (contactLink.matches("[data-product-detail-click]")) {
    trackAnalyticsEvent("product_detail_click", {
      product_family: contactLink.dataset.productFamily,
      source_section: contactLink.dataset.sourceSection,
    });
  }

  if (contactLink.matches("[data-product-inquiry-click]")) {
    trackAnalyticsEvent("product_inquiry_click", {
      product_family: contactLink.dataset.productFamily,
    });
  }

  // Keep the current draft when a same-page CTA supplies a purpose or model.
  const inquiryUrl = new URL(contactLink.href);
  if (!event.defaultPrevented && event.button === 0 &&
      !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey &&
      !contactLink.hasAttribute("download") &&
      (!contactLink.target || contactLink.target === "_self") &&
      inquiryUrl.origin === window.location.origin &&
      inquiryUrl.pathname === window.location.pathname &&
      ["#inquiry", "#contact", "#project-brief", "#contact-form"].includes(inquiryUrl.hash)) {
    const hasInquiryType = preselectInquiryType(inquiryUrl.searchParams);
    const model = knownProductSkus.get(inquiryUrl.searchParams.get("sku"));
    const hasModel = model && productInterestSelect && requestedSkuSelect && requestedSkuField;
    if (hasModel) {
      productInterestSelect.value = model.family;
      syncRequestedSku();
      requestedSkuSelect.value = model.value;
    }
    if (hasInquiryType || hasModel) {
      event.preventDefault();
      window.history.replaceState(null, "", inquiryUrl.href);
      document.getElementById(inquiryUrl.hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
    }
  }

  // Match only this site's specification PDFs; derive identifiers without visitor data.
  const specSheetMatch = inquiryUrl.origin === window.location.origin &&
    /^\/assets\/sheets\/([A-Z]\d{2}-[A-Z])-buyer-sheet\.pdf$/.exec(inquiryUrl.pathname);
  if (specSheetMatch) {
    trackAnalyticsEvent("file_download", { sku: specSheetMatch[1] });
  }

  const href = (contactLink.getAttribute("href") || "").trim();
  if (/^https:\/\/(wa\.me\/|api\.whatsapp\.com\/send(?:[?\/]|$))/i.test(href)) {
    trackAnalyticsEvent("whatsapp_click");
  } else if (/^mailto:/i.test(href)) {
    trackAnalyticsEvent("email_click");
  } else if (/^tel:/i.test(href)) {
    trackAnalyticsEvent("phone_click");
  } else if (contactLink.matches("[data-catalog-download]") ||
      (/\.(?:pdf|zip)(?:[?#]|$)/i.test(href) &&
       /catalog(?:ue)?/i.test(`${href} ${contactLink.textContent} ${contactLink.getAttribute("aria-label") || ""}`))) {
    trackAnalyticsEvent("catalog_download");
  }
});

const setupMobileFormCtaYield = () => {
  if (!form || !floatingContact) {
    return;
  }

  const mobileViewport = window.matchMedia("(max-width: 768px)");
  const setFormZoneState = (isInFormZone) => {
    floatingContact.classList.toggle("is-form-zone", mobileViewport.matches && isInFormZone);
  };

  if ("IntersectionObserver" in window) {
    const formZoneObserver = new IntersectionObserver(
      ([entry]) => setFormZoneState(entry.isIntersecting),
      { threshold: 0 }
    );
    formZoneObserver.observe(form);
    mobileViewport.addEventListener("change", () => {
      const formBounds = form.getBoundingClientRect();
      setFormZoneState(formBounds.top < window.innerHeight && formBounds.bottom > 0);
    });
    return;
  }

  const updateFormZoneState = () => {
    const formBounds = form.getBoundingClientRect();
    setFormZoneState(formBounds.top < window.innerHeight && formBounds.bottom > 0);
  };
  window.addEventListener("scroll", updateFormZoneState, { passive: true });
  window.addEventListener("resize", updateFormZoneState);
  updateFormZoneState();
};

setupMobileFormCtaYield();

if (header && mobileMenuToggle && mobileMenu) {
  const closeMobileMenu = () => {
    header.classList.remove("menu-open");
    mobileMenu.hidden = true;
    mobileMenuToggle.setAttribute("aria-expanded", "false");
    mobileMenuToggle.setAttribute("aria-label", "Open navigation menu");
  };

  mobileMenuToggle.addEventListener("click", () => {
    const isOpen = mobileMenuToggle.getAttribute("aria-expanded") === "true";

    if (isOpen) {
      closeMobileMenu();
      return;
    }

    header.classList.add("menu-open");
    mobileMenu.hidden = false;
    mobileMenuToggle.setAttribute("aria-expanded", "true");
    mobileMenuToggle.setAttribute("aria-label", "Close navigation menu");
  });

  mobileMenu.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      closeMobileMenu();
    }
  });

  window.addEventListener("resize", () => {
    if (window.matchMedia("(min-width: 769px)").matches) {
      closeMobileMenu();
    }
  });
}

const showContactSuccess = () => {
  if (!contactLayout || !contactSuccess || !form) {
    return;
  }

  form.hidden = true;
  contactSuccess.hidden = false;
  contactLayout.classList.add("is-success");
  contactSuccess.setAttribute("tabindex", "-1");
  contactSuccess.focus({ preventScroll: true });

  window.requestAnimationFrame(() => {
    const headerHeight = header ? header.getBoundingClientRect().height : 0;
    const targetTop = contactSuccess.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
    window.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
  });
};

if (returnHomeLink) {
  returnHomeLink.addEventListener("click", () => {
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 0);
  });
}

// Operational diagnostics stay in this tab. Never include form values or provider payloads.
const inquiryLogKey = "dudubao_inquiry_log_v1";
const recordInquiryOutcome = (entry) => {
  const record = { ...entry, time: new Date().toISOString() };
  console.info("DUDUBAO inquiry outcome", record);
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(inquiryLogKey) || "[]");
    const records = Array.isArray(stored) ? stored : [];
    window.sessionStorage.setItem(inquiryLogKey, JSON.stringify([...records, record].slice(-20)));
  } catch {
    // Restricted or full storage must not interrupt submission or its confirmation.
  }
};

if (form && statusMessage) {
  let inquiryInFlight = false;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (inquiryInFlight) {
      return;
    }

    const formData = new FormData(form);
    const inquiryTypeAtSubmit = formData.get("inquiry_type");
    const submitButton = form.querySelector('button[type="submit"]');
    const submitButtonMarkup = submitButton?.innerHTML;
    const controller = new AbortController();
    const reference = `DDB-${window.crypto && typeof window.crypto.randomUUID === "function"
      ? window.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`}`;
    const startedAt = Date.now();
    let httpStatus = null;
    let failureReason = "network";
    let serviceAccepted = false;

    formData.set("inquiry-reference", reference);
    const inquirySubject = /\beducation\b/i.test(String(formData.get("_subject") || ""))
      ? "New DUDUBAO education inquiry"
      : "New DUDUBAO inquiry";
    formData.set("_subject", `${inquirySubject} [${reference}]${inquiryTierLabel(formData.get("magnetic-tile-sales"))}`);
    formData.set("_url", `${window.location.origin}${window.location.pathname}`);
    const visitTrail = readVisitTrail();
    if (visitTrail) {
      formData.set("came-from", visitTrail.source);
      formData.set("pages-viewed", visitTrail.pages.join(" > "));
    }

    inquiryInFlight = true;
    const timeoutId = window.setTimeout(() => controller.abort(), requestTimeoutMs);
    recordInquiryOutcome({ reference, page: "home", outcome: "attempt" });
    statusMessage.setAttribute("role", "status");
    statusMessage.textContent = "Sending your project details...";

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Sending...";
    }

    try {
      if (window.location.protocol === "file:") {
        failureReason = "local_file";
        throw new Error("A web server is required.");
      }

      const response = await fetch(formSubmitEndpoint, {
        method: "POST",
        referrerPolicy: "origin",
        headers: {
          Accept: "application/json",
        },
        body: formData,
        signal: controller.signal,
      });

      httpStatus = response.status;
      failureReason = response.ok ? "invalid_response" : "http";
      const result = await response.json();
      if (!result || typeof result !== "object" || Array.isArray(result)) {
        throw new Error("Unexpected provider response.");
      }
      const providerMessage = String(result.message || result.error || "");
      const providerSuccess = result.success === true || result.success === "true";
      const needsActivation = /activat|confirm|verify/i.test(providerMessage);
      const needsWebServer = /web server|html files/i.test(providerMessage);

      if (!response.ok || !providerSuccess || needsActivation || needsWebServer) {
        if (needsActivation) {
          failureReason = "activation";
        } else if (needsWebServer) {
          failureReason = "web_server";
        } else if (response.ok) {
          failureReason = "provider_rejected";
        }
        throw new Error("Provider acceptance was not confirmed.");
      }

      serviceAccepted = true;
      recordInquiryOutcome({
        reference, page: "home", outcome: "provider_accepted",
        httpStatus, durationMs: Date.now() - startedAt,
      });
    } catch (error) {
      recordInquiryOutcome({
        reference, page: "home", outcome: "unconfirmed",
        reason: error.name === "AbortError" ? "timeout" : failureReason,
        httpStatus, durationMs: Date.now() - startedAt,
      });
      // Fixed markup only. The reference is inserted separately as plain text.
      statusMessage.innerHTML = `
        <span style="display:block;padding:18px;border:1px solid #dce5e7;border-radius:10px;background:#f5f9f9;color:#263e43;font-size:15px;line-height:1.55;text-align:left;overflow-wrap:anywhere">
          <strong style="display:block;margin-bottom:8px;font-size:18px;line-height:1.3">We couldn't confirm your submission</strong>
          <span style="display:block;margin-bottom:10px">We couldn't confirm whether your inquiry was sent. Your details are still in the form.</span>
          <span style="display:block">Please include your reference and project details when contacting us directly. You will need to send the message yourself.</span>
          <span style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0">
            <a href="mailto:ryan@dudubao.net" aria-label="Email DUDUBAO at ryan@dudubao.net" style="display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 16px;border:1px solid #263e43;border-radius:7px;background:#263e43;color:#fff;text-decoration:none;font-weight:700;box-sizing:border-box">ryan@dudubao.net</a>
            <a href="https://wa.me/8619357221813" target="_blank" rel="noopener" aria-label="Contact DUDUBAO on WhatsApp at +86 193 5722 1813" style="display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 16px;border:1px solid #8ca2a6;border-radius:7px;background:#fff;color:#263e43;text-decoration:none;font-weight:700;box-sizing:border-box">WhatsApp +86 193 5722 1813</a>
          </span>
          <span style="display:block;font-size:14px;color:#52686d">Submitting again or using another channel may create a duplicate inquiry.</span>
        </span>
      `;
      const referenceNote = document.createElement("span");
      referenceNote.style.cssText = "display:block;margin-top:10px;overflow-wrap:anywhere";
      referenceNote.textContent = `Reference: ${reference}`;
      statusMessage.appendChild(referenceNote);
    } finally {
      window.clearTimeout(timeoutId);
      inquiryInFlight = false;
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = submitButtonMarkup;
      }
    }

    if (serviceAccepted) {
      // Optional analytics and UI errors must not reclassify a confirmed acceptance.
      try {
        trackAnalyticsEvent("form_submit_success", { inquiry_type: inquiryTypeAtSubmit });
      } catch {
        console.warn("DUDUBAO optional analytics unavailable");
      }
      const receipt = document.createElement("p");
      receipt.style.overflowWrap = "anywhere";
      receipt.textContent = `Reference: ${reference}. Please save this reference for follow-up.`;
      if (contactSuccess) {
        contactSuccess.appendChild(receipt);
      }
      form.reset();
      showContactSuccess();
    }
  });
}
