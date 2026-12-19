/* SL Cleaning Services, site script.
   Contact is click-to-call, mailto and Facebook only. There is deliberately NO contact form
   and NO backend on this site. If a form is wanted later, the plan is a small Cloudflare Worker
   that sends email through Resend, with the Resend key stored as a Worker secret, never in this repo. */

(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* Mobile nav toggle */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");

  if (toggle && nav) {
    var setOpen = function (open, returnFocus) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
      if (!open && returnFocus) toggle.focus();
    };

    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") !== "true";
      setOpen(open, false);
      if (open) {
        var first = nav.querySelector("a");
        if (first) first.focus();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false, true);
      }
    });

    document.addEventListener("click", function (e) {
      if (toggle.getAttribute("aria-expanded") !== "true") return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      setOpen(false, false);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 900 && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false, false);
      }
    });
  }

  /* Services dropdown: a button opens it (click, Enter or Space). On desktop it also opens on hover.
     Escape or a click elsewhere closes it. Any link in the menu closes the mobile menu. */
  var subToggles = Array.prototype.slice.call(document.querySelectorAll(".sub-toggle"));
  var closeSubs = function (except) {
    subToggles.forEach(function (b) { if (b !== except) b.setAttribute("aria-expanded", "false"); });
  };
  subToggles.forEach(function (b) {
    var li = b.parentNode;
    b.addEventListener("click", function () {
      var open = b.getAttribute("aria-expanded") !== "true";
      closeSubs(b);
      b.setAttribute("aria-expanded", open ? "true" : "false");
    });
    li.addEventListener("mouseleave", function () {
      if (window.innerWidth >= 900) b.setAttribute("aria-expanded", "false");
    });
    li.addEventListener("focusout", function (e) {
      if (window.innerWidth >= 900 && !li.contains(e.relatedTarget)) b.setAttribute("aria-expanded", "false");
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var open = subToggles.filter(function (b) { return b.getAttribute("aria-expanded") === "true"; })[0];
    if (open && window.innerWidth >= 900) { open.setAttribute("aria-expanded", "false"); open.focus(); }
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest(".has-sub")) closeSubs(null);
  });
  if (nav) {
    nav.addEventListener("click", function (e) {
      if (!e.target.closest || !e.target.closest("a") || !toggle) return;
      if (toggle.getAttribute("aria-expanded") === "true") {
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open menu");
        nav.classList.remove("is-open");
        closeSubs(null);
      }
    });
  }

  /* Smooth scroll for on-page anchors, off under reduced motion */
  document.addEventListener("click", function (e) {
    var link = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!link) return;
    var id = link.getAttribute("href").slice(1);
    if (!id) return;
    var target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    if (history.replaceState) history.replaceState(null, "", "#" + id);
  });

  /* Scroll reveal. Under reduced motion the CSS already shows everything and we skip the observer. */
  var reveals = document.querySelectorAll(".reveal");
  var showAll = function () {
    reveals.forEach(function (r) { r.classList.add("is-visible"); });
  };

  if (reduceMotion.matches || !("IntersectionObserver" in window)) {
    showAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

    reveals.forEach(function (r) { io.observe(r); });

    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener("change", function (e) {
        if (e.matches) { io.disconnect(); showAll(); }
      });
    }
  }

  /* Before and after slider.
     Markup: <div class="ba" data-ba> with .ba-layer.ba-before and .ba-layer.ba-after.
     A native range input sits over the photo: drag anywhere, or Tab to it and use the arrow keys. */
  var ARROWS = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9.5 6 3.5 12l6 6V6Zm5 0v12l6-6-6-6Z"/></svg>';

  document.querySelectorAll("[data-ba]").forEach(function (box) {
    if (!box.querySelector(".ba-before") || !box.querySelector(".ba-after")) return;

    var range = document.createElement("input");
    range.type = "range";
    range.min = "0";
    range.max = "100";
    range.step = "1";
    range.value = "50";
    range.className = "ba-range";
    range.setAttribute("aria-label", box.getAttribute("data-label") || "Compare before and after cleaning");

    var handle = document.createElement("span");
    handle.className = "ba-handle";
    handle.setAttribute("aria-hidden", "true");
    handle.innerHTML = '<span class="ba-knob">' + ARROWS + "</span>";

    var update = function () {
      box.style.setProperty("--ba", range.value + "%");
      range.setAttribute("aria-valuetext", range.value + "% before, " + (100 - range.value) + "% after");
    };
    range.addEventListener("input", update);
    box.appendChild(range);
    box.appendChild(handle);
    update();
  });

  /* Scrolling strip of job photos.
     Moves only when motion is allowed, pauses on hover, on keyboard focus and with the Pause button.
     Under reduced motion it stays still and can be scrolled sideways instead. */
  document.querySelectorAll(".marquee").forEach(function (reel) {
    var track = reel.querySelector(".marquee-track");
    var toggle = document.querySelector('[aria-controls="' + reel.id + '"]');
    if (!track) return;

    var start = function () {
      var speed = parseFloat(reel.getAttribute("data-speed")) || 40; /* pixels per second */
      reel.classList.add("is-running");
      var half = track.scrollWidth / 2;
      reel.style.setProperty("--dur", Math.max(20, Math.round(half / speed)) + "s");
      if (toggle) toggle.hidden = false;
    };
    var stop = function () {
      reel.classList.remove("is-running", "is-paused");
      if (toggle) toggle.hidden = true;
    };

    if (!reduceMotion.matches) start();
    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener("change", function (e) { if (e.matches) { stop(); } else { start(); } });
    }

    if (toggle) {
      toggle.addEventListener("click", function () {
        var paused = toggle.getAttribute("aria-pressed") !== "true";
        toggle.setAttribute("aria-pressed", paused ? "true" : "false");
        toggle.querySelector(".reel-toggle-label").textContent = paused ? "Play" : "Pause";
        reel.classList.toggle("is-paused", paused);
      });
    }
  });
})();
