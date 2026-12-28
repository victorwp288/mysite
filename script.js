(() => {
  const printButton = document.querySelector("[data-print]");
  if (printButton) {
    printButton.hidden = false;
    printButton.addEventListener("click", () => window.print());
    return;
  }

  const clock = document.querySelector("time");
  const denmark = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Copenhagen", timeStyle: "medium" });
  const updateClock = () => { clock.textContent = denmark.format(new Date()) };
  updateClock();
  setInterval(updateClock, 1000);
  document.querySelector("[data-year]").textContent = new Date().getFullYear();

  const menu = document.querySelector(".menu");
  const header = menu.closest("header");
  menu.hidden = false;
  function setMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    menu.textContent = open ? "Close" : "Menu";
  }
  menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("click", e => {
    if (!menu.contains(e.target)) setMenu(false);
  });
  header.addEventListener("focusout", e => {
    if (!header.contains(e.relatedTarget)) setMenu(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menu.focus();
    }
  });

  const copy = document.querySelector(".copy");
  const status = document.querySelector('[role="status"]');
  const email = document.querySelector(".contact-links a");
  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    let timer;
    copy.addEventListener("click", async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(email.textContent.trim());
        status.textContent = "Email copied";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(email);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        status.textContent = "Email selected. Use your device’s copy command.";
      }
      timer = setTimeout(() => { status.textContent = "" }, 3500);
    });
  }

  // Scroll-linked accents affect only the backgrounds. Text stays visible.
  const experience = document.querySelector("#experience");
  const contact = document.querySelector("#contact");
  // Reuse the image that the browser already selected for the About section.
  const dive = document.querySelector(".dive");
  function tintTitle() {
    if (dive.naturalWidth) contact.style.setProperty("--scene", 'url("' + dive.currentSrc + '")');
  }
  dive.addEventListener("load", tintTitle);
  tintTitle();
  const motion = matchMedia("(prefers-reduced-motion: no-preference) and (min-width: 761px)");
  function accents() {
    const height = innerHeight;
    const top = experience.getBoundingClientRect().top;
    const position = contact.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (height - top) / (.8 * height)));
    experience.style.setProperty("--line", (1 - progress)*100 + "%");
    contact.style.setProperty("--pass", (height - position.top) / (height + position.height)*100 + "%");
  }
  function motionChanged() {
    if (motion.matches) {
      accents();
      window.addEventListener("scroll", accents, { passive: true });
    } else {
      window.removeEventListener("scroll", accents);
      experience.style.removeProperty("--line");
      contact.style.removeProperty("--pass");
    }
  }
  motion.addEventListener("change", motionChanged);
  motionChanged();
})();
