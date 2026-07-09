/* =========================================================
   Kovacs Construction — Funnel scripts
   Lightweight vanilla JS: UTM handling, sticky CTA, FAQ accordion,
   internal-link UTM appending, hidden field population, footer year.
   ========================================================= */
(function () {
  "use strict";

  var UTM_KEYS = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
    "fbclid",
    "gclid",
    "ttclid",
    "msclkid"
  ];

  var STORE_KEY = "kovacs_utms";

  /* ---------- UTM capture & storage ---------- */
  function captureUtms() {
    var params = new URLSearchParams(window.location.search);
    var stored = getStoredUtms();
    var changed = false;

    UTM_KEYS.forEach(function (key) {
      var val = params.get(key);
      if (val) {
        stored[key] = val;
        changed = true;
      }
    });

    if (changed) {
      try {
        sessionStorage.setItem(STORE_KEY, JSON.stringify(stored));
      } catch (e) { /* sessionStorage may be unavailable */ }
    }
    return stored;
  }

  function getStoredUtms() {
    try {
      return JSON.parse(sessionStorage.getItem(STORE_KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  /* Build a query string from stored UTMs */
  function utmQueryString() {
    var stored = getStoredUtms();
    var parts = [];
    UTM_KEYS.forEach(function (key) {
      if (stored[key]) {
        parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(stored[key]));
      }
    });
    return parts.join("&");
  }

  /* Append stored UTMs to an internal URL (used for redirects / helpers) */
  function appendUtmToUrl(url) {
    var qs = utmQueryString();
    if (!qs) return url;
    return url + (url.indexOf("?") === -1 ? "?" : "&") + qs;
  }

  /* Add UTMs to internal navigation links (same-origin, .html pages) */
  function decorateInternalLinks() {
    var qs = utmQueryString();
    if (!qs) return;
    var links = document.querySelectorAll('a[href$=".html"]');
    links.forEach(function (a) {
      var href = a.getAttribute("href");
      // skip external / anchor links
      if (!href || href.indexOf("http") === 0 || href.charAt(0) === "#") return;
      a.setAttribute("href", appendUtmToUrl(href));
    });
  }

  /* Populate hidden UTM fields inside any embedded form that supports them */
  function populateHiddenFields() {
    var stored = getStoredUtms();
    UTM_KEYS.forEach(function (key) {
      if (!stored[key]) return;
      var fields = document.querySelectorAll('input[name="' + key + '"]');
      fields.forEach(function (input) { input.value = stored[key]; });
    });
  }

  /* ---------- Sticky CTA (mobile): show after hero scrolls out ---------- */
  function initStickyCta() {
    var sticky = document.getElementById("sticky-cta");
    var hero = document.querySelector(".hero");
    if (!sticky || !hero) return;

    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            sticky.classList.remove("is-visible");
            sticky.setAttribute("aria-hidden", "true");
          } else {
            sticky.classList.add("is-visible");
            sticky.setAttribute("aria-hidden", "false");
          }
        });
      }, { threshold: 0 });
      observer.observe(hero);
    } else {
      window.addEventListener("scroll", function () {
        var past = window.pageYOffset > hero.offsetHeight;
        sticky.classList.toggle("is-visible", past);
        sticky.setAttribute("aria-hidden", past ? "false" : "true");
      }, { passive: true });
    }
  }

  /* ---------- FAQ accordion ---------- */
  function initFaq() {
    var buttons = document.querySelectorAll(".js-faq");
    buttons.forEach(function (btn) {
      var panel = btn.nextElementSibling;
      btn.addEventListener("click", function () {
        var open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", open ? "false" : "true");
        if (panel) {
          panel.style.maxHeight = open ? null : panel.scrollHeight + "px";
        }
      });
    });
  }

  /* ---------- Footer year ---------- */
  function setYear() {
    var els = document.querySelectorAll(".js-year");
    if (!els.length) return;
    // Date is fine at runtime in the browser; used only for display.
    var year = new Date().getFullYear();
    els.forEach(function (el) { el.textContent = year; });
  }

  /* Expose the redirect helper so the form embed's success handler can use it.
     Example: window.location.href = KovacsFunnel.appendUtmToUrl("thank-you.html"); */
  window.KovacsFunnel = {
    appendUtmToUrl: appendUtmToUrl,
    getUtms: getStoredUtms
  };

  /* ---------- Init ---------- */
  function init() {
    captureUtms();
    decorateInternalLinks();
    populateHiddenFields();
    initStickyCta();
    initFaq();
    setYear();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
