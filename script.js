/* Shreesu Thapa — portfolio interactions (no dependencies) */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* ---------- Header: scrolled state ---------- */
const header = $("#siteHeader");
const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 12);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

/* ---------- Mobile menu ---------- */
const menuBtn = $("#menuBtn");
const nav = $("#nav");

function setMenu(open) {
  nav.classList.toggle("open", open);
  document.body.classList.toggle("menu-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
$$("a", nav).forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menuBtn.focus();
  }
});

/* ---------- Active section highlight in the nav ---------- */
const navLinks = $$('a[href^="#"]', nav);
const sections = navLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);

if ("IntersectionObserver" in window) {
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => {
          const active = a.getAttribute("href") === "#" + entry.target.id;
          a.classList.toggle("is-active", active);
          if (active) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((s) => spy.observe(s));
}

/* ---------- Reveal on scroll ---------- */
const revealItems = $$("[data-reveal]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (reduceMotion || !("IntersectionObserver" in window)) {
  revealItems.forEach((el) => el.classList.add("revealed"));
} else {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("revealed");
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -6% 0px" }
  );
  revealItems.forEach((el) => {
    // Stagger siblings that reveal together (cards in a grid, hero lines).
    const siblings = $$(":scope > [data-reveal]", el.parentElement);
    el.style.setProperty("--reveal-delay", Math.min(siblings.indexOf(el), 5) * 70 + "ms");
    io.observe(el);
  });
}

/* ---------- Theme toggle (light by default, choice is remembered) ---------- */
const themeToggle = $("#themeToggle");
const themeMeta = $('meta[name="theme-color"]');

function applyTheme(theme) {
  const dark = theme === "dark";
  if (dark) document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
  themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  if (themeMeta) themeMeta.setAttribute("content", dark ? "#171512" : "#f6f1e8");
}

applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
themeToggle.addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    localStorage.setItem("st-theme", next);
  } catch (e) {
    /* storage unavailable: theme just won't persist */
  }
});

/* ---------- Contact form ----------
   Validates, then posts to Web3Forms, which emails the message to the address
   the access key was created for. Get a key at https://web3forms.com (free,
   it is meant to be public) and paste it below. */
const WEB3FORMS_KEY = "c7326964-ca19-4f39-8075-3380897c1d5d";
const form = $("#contactForm");

if (form) {
  const status = $("#formStatus");
  const submitBtn = $("#formSubmit");
  const rules = {
    name: (v) => (v.length >= 2 ? "" : "Please enter your name."),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Please enter a valid email address."),
    subject: (v) => (v.length >= 3 ? "" : "Please add a short subject."),
    message: (v) => (v.length >= 10 ? "" : "Please write a message of at least 10 characters."),
  };

  function validateField(input) {
    const error = rules[input.name](input.value.trim());
    $("#" + input.id + "-err").textContent = error;
    input.setAttribute("aria-invalid", error ? "true" : "false");
    return !error;
  }

  function setStatus(text, kind) {
    status.textContent = text;
    status.className = "form-status" + (kind ? " is-" + kind : "");
  }

  const inputs = Object.keys(rules).map((name) => form.elements[name]);
  inputs.forEach((input) => {
    input.addEventListener("blur", () => validateField(input));
    input.addEventListener("input", () => {
      if (input.getAttribute("aria-invalid") === "true") validateField(input);
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setStatus("");

    const invalid = inputs.filter((input) => !validateField(input));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }
    // Honeypot: real visitors never fill this hidden field.
    if (form.elements.botcheck.value) return;

    const v = Object.fromEntries(inputs.map((i) => [i.name, i.value.trim()]));
    submitBtn.disabled = true;
    setStatus("Sending…");

    // Never leave the visitor waiting on a slow or unreachable service.
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 15000);

    try {
      if (!WEB3FORMS_KEY) throw new Error("Contact form access key is not set");
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        signal: abort.signal,
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          name: v.name,
          email: v.email,
          subject: "Portfolio: " + v.subject,
          message: v.message,
          from_name: "Portfolio contact form",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success !== true) throw new Error(data.message || "Send failed");

      form.reset();
      inputs.forEach((i) => i.removeAttribute("aria-invalid"));
      setStatus("Message sent. Thank you.", "ok");
    } catch (err) {
      setStatus("Couldn't send. Please email me directly.", "err");
    } finally {
      clearTimeout(timer);
      submitBtn.disabled = false;
    }
  });
}

/* ---------- Footer year ---------- */
const year = $("#year");
if (year) year.textContent = new Date().getFullYear();
