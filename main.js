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

  /* Before and after slider. Only builds where real photos exist:
     <div class="ba" data-ba><img class="ba-before" ...><img class="ba-after" ...></div> */
  document.querySelectorAll("[data-ba]").forEach(function (box) {
    var imgs = box.querySelectorAll("img");
    if (imgs.length < 2) return;

    var range = document.createElement("input");
    range.type = "range";
    range.min = "0";
    range.max = "100";
    range.value = "50";
    range.className = "ba-range";
    range.setAttribute("aria-label", "Drag or use the arrow keys to compare before and after");

    var handle = document.createElement("span");
    handle.className = "ba-handle";
    handle.setAttribute("aria-hidden", "true");

    var update = function () {
      box.style.setProperty("--ba", range.value + "%");
      range.setAttribute("aria-valuetext", "Divider at " + range.value + " percent");
    };
    range.addEventListener("input", update);
    box.appendChild(range);
    box.appendChild(handle);
    update();
  });
})();
