(() => {
  const measurementId = document.currentScript.dataset.measurementId;
  const onReadyPage = location.hostname === "www.alma-innovations.com"
    && ["/ready", "/ready.html"].includes(location.pathname);

  if (!/^G-[A-Z0-9]+$/.test(measurementId) || !onReadyPage) {
    return;
  }

  const panel = document.getElementById("analytics-choices");
  const choicesLink = document.getElementById("open-analytics-choices");
  const allowButton = document.getElementById("allow-analytics");
  const declineButton = document.getElementById("decline-analytics");
  const preferenceKey = "ready-website-analytics";
  const cookiePrefix = "ready_site";
  const disabledKey = "ga-disable-" + measurementId;
  const noTracking = navigator.globalPrivacyControl || navigator.doNotTrack === "1";
  let preference;
  let tagLoaded = false;

  const downloadLinks = document.querySelectorAll("a[data-app-store]");
  const campaignSources = new Map([
    ["ready_reddit_watchapps_dec26", "reddit"],
    ["ready_fb_runners50plus_dec26", "facebook"],
    ["ready_fb_applewatchapps_dec26", "facebook"],
  ]);
  const incomingTags = new URLSearchParams(location.search);
  const campaign = incomingTags.get("utm_campaign");
  const source = campaignSources.get(campaign);
  const campaignTags = new URLSearchParams({
    utm_source: source,
    utm_medium: "organic_social",
    utm_campaign: campaign,
  });
  const pageUrl = new URL("https://www.alma-innovations.com/ready");

  if (source && [...campaignTags].every(([name, value]) => {
    const matches = incomingTags.getAll(name);
    return matches.length === 1 && matches[0] === value;
  })) {
    pageUrl.search = campaignTags.toString();

    for (const link of downloadLinks) {
      const destination = new URL(link.href);
      destination.searchParams.set("ct", campaign);
      link.href = destination.href;
    }
  }

  const pageData = {
    page_location: pageUrl.href,
    page_referrer: "",
  };

  function send() {
    window.dataLayer ||= [];
    window.dataLayer.push(arguments);
  }

  function startMeasurement() {
    window[disabledKey] = false;
    if (tagLoaded) {
      send("consent", "update", { analytics_storage: "granted" });
      return;
    }

    tagLoaded = true;
    send("consent", "default", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    send("consent", "update", { analytics_storage: "granted" });
    send("js", new Date());
    send("config", measurementId, {
      ...pageData,
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_prefix: cookiePrefix,
      cookie_domain: location.hostname,
    });
    send("event", "page_view", { ...pageData, send_to: measurementId });

    const tag = document.createElement("script");
    tag.async = true;
    tag.referrerPolicy = "no-referrer";
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId;
    document.head.append(tag);
  }

  function closeChoices() {
    panel.hidden = true;
    choicesLink.focus({ preventScroll: true });
  }

  function savePreference(value) {
    preference = value;
    try {
      localStorage.setItem(preferenceKey, value);
    } catch {
      // The current-page choice still applies when storage is unavailable.
    }

    if (value === "allow") {
      startMeasurement();
    } else {
      window[disabledKey] = true;
      if (tagLoaded) {
        send("consent", "update", { analytics_storage: "denied" });
      }

      for (const cookie of document.cookie.split(";")) {
        const name = cookie.trim().split("=")[0];
        if (name.startsWith(cookiePrefix + "_")) {
          document.cookie = name + "=; Max-Age=0; Path=/; Domain=" + location.hostname + "; Secure; SameSite=Lax";
        }
      }
    }
    closeChoices();
  }

  if (noTracking) {
    return;
  }

  try {
    preference = localStorage.getItem(preferenceKey);
  } catch {
    preference = null;
  }

  choicesLink.hidden = false;
  choicesLink.addEventListener("click", () => {
    panel.hidden = false;
    allowButton.focus();
  });
  allowButton.addEventListener("click", () => savePreference("allow"));
  declineButton.addEventListener("click", () => savePreference("decline"));

  for (const link of downloadLinks) {
    function recordClick() {
      if (preference === "allow") {
        send("event", "app_store_click", {
          ...pageData,
          send_to: measurementId,
          cta_position: link.dataset.appStore,
          transport_type: "beacon",
        });
      }
    }

    link.addEventListener("click", recordClick);
    link.addEventListener("auxclick", (event) => {
      if (event.button === 1) {
        recordClick();
      }
    });
  }

  if (preference === "allow") {
    startMeasurement();
  } else if (preference !== "decline") {
    panel.hidden = false;
  }
})();
