(() => {
  const find = (selector, root = document) => root.querySelector(selector);
  const number = n => String(n).padStart(2, "0");

  function switcher(root, count, show) {
    const controls = find(".switcher", root);
    const [prev, next] = controls.querySelectorAll("button");
    let index = 0;
    function advance(direction) {
      index = (index + direction + count) % count;
      show(index);
      find("span", controls).textContent = number(index + 1) + " / " + number(count);
    }
    prev.onclick = () => advance(-1);
    next.onclick = () => advance(1);
    controls.hidden = false;
  }

  const slides = document.querySelectorAll(".slide");
  switcher(find(".slides"), slides.length, index => {
    slides.forEach((slide, i) => { slide.hidden = i !== index });
  });

  // Illustrative interactions. Neither demo contacts a device or a model.
  function setupRelay() {
    const root = find(".night");
    const steps = [
      ["Both phones are offline. Can A reach B?", "Send check-in"],
      ["B’s device stored the message. Nobody has replied yet.", "Cut power"],
      ["Both devices restarted. The question is still there.", "Reply from B"],
      ["A received the reply from B. A person pressed the button.", "Start over"]
    ];
    let i = 0;
    const action = find("button", root);
    action.hidden = false;
    action.addEventListener("click", () => {
      i = (i + 1) % steps.length;
      root.dataset.step = i;
      find(".meter", root).textContent = number(i + 1) + " / 04";
      find(".demo-copy", root).textContent = steps[i][0];
      action.textContent = steps[i][1];
    });
  }

  function setupWriting() {
    const root = find(".paper-demo");
    const examples = [
      {
        lang: "EN", original: "We tested a prototype with 12 readers.",
        before: ["We ", "launched", " a prototype with ", "120", " readers."],
        after: ["", "12 readers", " ", "tested", " our prototype."],
        issue: "The claim and the number changed.", fix: "Same facts. A different sentence."
      },
      {
        lang: "DA", original: "Vi ved endnu ikke, om det sparer tid.",
        before: ["Det ", "sparer", " os ", "tid", "."],
        after: ["Sparer vi tid? ", "Det ved vi", " ", "ikke endnu", "."],
        issue: "A question became a promise.", fix: "The uncertainty is back."
      },
      {
        lang: "EN", original: "I built the search feature for our app.",
        before: ["I ", "built", " the ", "entire app", "."],
        after: ["I ", "built", " the app’s ", "search feature", "."],
        issue: "A single feature became the whole app.", fix: "The credit matches the work."
      }
    ];
    const action = find("button", root);
    const sentence = find(".editor-sentence", root);
    const original = find(".editor-source", root);
    let i = 0, restored = false;
    action.hidden = false;
    action.addEventListener("click", () => {
      if (restored) i = (i + 1) % examples.length;
      restored = !restored;
      const ex = examples[i];
      root.dataset.review = restored ? "1" : "0";
      find(".meter", root).textContent = ex.lang + " / " + number(i+1);
      original.lang = sentence.lang = ex.lang.toLowerCase();
      original.textContent = ex.original;
      sentence.replaceChildren(...(restored ? ex.after : ex.before).map((part,k) => {
        if (k % 2 === 0) return document.createTextNode(part);
        const mark = document.createElement("span");
        mark.className = "ink-edit";
        mark.textContent = part;
        return mark;
      }));
      find(".demo-copy", root).textContent = restored ? ex.fix : ex.issue;
      action.textContent = restored ? "Next example" : "Restore facts";
    });
  }
  setupRelay();
  setupWriting();

  async function setupReplay() {
    const replay = find(".replay");
    const {actions, steps} = await fetch("assets/lab/match.json").then(res => res.json());
    const slider = find("input", replay);
    const play = find(".play", replay);
    const previous = find(".previous", replay);
    const next = find(".next", replay);
    const timeline = find(".timeline", replay);
    const actor = find(".actor", replay);
    const action = find(".decision", replay);
    const index = find(".index", replay);
    // Each mark represents one decision, with height indicating the acting seat.
    const marks = steps.map(([seat], i) => (i*100/steps.length).toFixed(2) + "% " + (seat ? "36%" : "0"));
    timeline.style.setProperty("--trace", "0 100%," + marks.join(",") + ",100% 0,100% 100%");
    let current = 0, timer;
    function pause() {
      clearInterval(timer);
      timer = null;
      play.classList.remove("running");
      play.setAttribute("aria-label", current === steps.length-1 ? "Restart decision replay" : "Play decision replay");
    }
    function render(i) {
      current = i;
      const [seat, id] = steps[i];
      replay.dataset.seat = seat;
      actor.textContent = seat ? "NoLeague baseline" : "My agent";
      action.textContent = actions[id];
      if (i === steps.length - 1) actor.textContent += " · My agent won";
      index.textContent = (i+1) + " / " + steps.length;
      slider.value = i+1;
      slider.setAttribute("aria-valuetext", [index.textContent,actor.textContent,action.textContent].join(", "));
      timeline.style.setProperty("--played", (100*i/(steps.length-1)) + "%");
      previous.disabled = i === 0;
      next.disabled = i === steps.length-1;
      if (next.disabled || !timer) pause();
    }
    play.onclick = () => {
      if (timer) return pause();
      if (next.disabled) render(0);
      play.setAttribute("aria-label", "Pause decision replay");
      play.classList.add("running");
      timer = setInterval(() => render(current+1), 650);
    };
    previous.onclick = () => { pause(); render(current-1) };
    next.onclick = () => { pause(); render(current+1) };
    slider.oninput = () => { pause(); render(slider.valueAsNumber-1) };
    document.addEventListener("visibilitychange", () => { if (document.hidden) pause() });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) pause() }).observe(replay);
    }
    render(0);
    find(".transport",replay).hidden = false;
    find(".fallback",replay).hidden = true;
  }
  setupReplay().catch(() => { /* Keep the summary and original replay link. */ });
})();
