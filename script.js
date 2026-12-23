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

/* ---------- Project case-study dialog ---------- */
const caseDialog = $("#caseDialog");

if (caseDialog && typeof caseDialog.showModal === "function") {
  let opener = null;

  $$(".project").forEach((card) => {
    const btn = $(".project-open", card);
    btn.addEventListener("click", () => {
      opener = btn;
      $("#caseMeta").textContent = $(".project-meta", card).textContent;
      $("#caseTitle").textContent = $("h3", card).textContent;
      $("#caseDesc").textContent = $(".project-body > p:not(.project-meta)", card).textContent;
      $("#caseDetail").innerHTML = $(".project-detail", card).innerHTML;

      const visual = $("#caseVisual");
      visual.innerHTML = $(".project-visual", card).innerHTML;
      visual.dataset.tone = card.dataset.tone;

      caseDialog.showModal();
    });
  });

  $("#caseClose").addEventListener("click", () => caseDialog.close());
  // Click on the backdrop (the dialog element itself) closes it.
  caseDialog.addEventListener("click", (e) => {
    if (e.target === caseDialog) caseDialog.close();
  });
  caseDialog.addEventListener("close", () => opener && opener.focus());
} else {
  // Very old browsers: show the details inline instead of in a dialog.
  $$(".project").forEach((card) => {
    $(".project-detail", card).hidden = false;
    $(".project-open", card).hidden = true;
  });
}

/* ---------- Contact form ----------
   No backend is configured, so a valid submission opens the visitor's email
   app with the message pre-filled. Nothing is sent from this page itself. */
const CONTACT_EMAIL = "tshreesu@gmail.com";
const form = $("#contactForm");

if (form) {
  const status = $("#formStatus");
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

  const inputs = Object.keys(rules).map((name) => form.elements[name]);
  inputs.forEach((input) => {
    input.addEventListener("blur", () => validateField(input));
    input.addEventListener("input", () => {
      if (input.getAttribute("aria-invalid") === "true") validateField(input);
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    status.textContent = "";
    status.className = "form-status field-full";

    const invalid = inputs.filter((input) => !validateField(input));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }

    const v = Object.fromEntries(inputs.map((i) => [i.name, i.value.trim()]));
    const body = `${v.message}\n\n— ${v.name}\n${v.email}`;
    window.location.href =
      `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(v.subject)}&body=${encodeURIComponent(body)}`;

    status.classList.add("is-ok");
    status.innerHTML =
      `Your email app should now be open with the message ready — press send there to deliver it. ` +
      `If nothing opened, write to <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> directly.`;
  });
}

/* ---------- Footer year ---------- */
const year = $("#year");
if (year) year.textContent = new Date().getFullYear();
