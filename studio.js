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

  // Preserve the published four-panel evaluation strips. CSS frames panels 2 and 4.
  const pixels = find(".pixels");
  const divider = find(".split input");
  function compare() {
    pixels.style.setProperty("--split", divider.value + "%");
    divider.setAttribute("aria-valuetext", divider.value + "% nearest neighbour, " + (100-divider.value) + "% model");
  }
  divider.oninput = compare;
  compare();
  divider.hidden = find(".divider").hidden = find(".drag-hint").hidden = false;
  find(".plain-hint").hidden = true;
  switcher(pixels, 4, index => {
    pixels.querySelectorAll("img").forEach(img => { img.src = "assets/lab/pixel-" + index + ".png" });
    divider.value = 50;
    compare();
  });

  function setupMap() {
    const view = find(".viewport");
    const img = new Image(1500, 1000);
    img.alt = "Copenhagen streets and landmarks from the Atlas package";
    img.draggable = false;
    img.src = "assets/lab/copenhagen.svg";
    view.append(img);
    const [plus, minus, reset] = document.querySelectorAll(".zoom button");
    let zoom = 1, x = 0, y = 0, drag;
    const clamp = (n, limit) => Math.min(limit, Math.max(-limit, n));
    function paint() {
      x = clamp(x, view.clientWidth * (zoom - 1) / 2);
      y = clamp(y, view.clientHeight * (zoom - 1) / 2);
      img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + zoom + ')';
      view.style.touchAction = zoom > 1 ? "none" : "pan-y";
      view.style.cursor = zoom > 1 ? "grab" : "zoom-in";
      plus.disabled = zoom >= 4;
      minus.disabled = reset.disabled = zoom <= 1;
    }
    function scale(factor, offsetX = 0, offsetY = 0) {
      const next = Math.max(1, Math.min(4, zoom * factor));
      x = offsetX + (x - offsetX) * next / zoom;
      y = offsetY + (y - offsetY) * next / zoom;
      zoom = next;
      paint();
    }
    const cities = document.querySelectorAll("[data-city]");
    cities.forEach(city => {
      city.onclick = () => {
        cities.forEach(b => b.setAttribute("aria-pressed", String(b === city)));
        img.src = "assets/lab/" + city.dataset.city + ".svg";
        img.alt = city.textContent + " map from the Atlas package";
        scale(0);
      };
    });
    plus.onclick = () => scale(2);
    minus.onclick = () => scale(.5);
    reset.onclick = () => scale(0);
    view.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      view.setPointerCapture(e.pointerId);
      drag = { startX:e.clientX, startY:e.clientY, x, y };
    };
    view.onpointermove = e => {
      if (!drag || !e.isPrimary) return;
      x = drag.x + e.clientX - drag.startX;
      y = drag.y + e.clientY - drag.startY;
      paint();
    };
    view.onpointerup = e => {
      if (!drag || !e.isPrimary) return;
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 5) {
        const rect = view.getBoundingClientRect();
        scale(zoom === 4 ? 0 : 2, e.clientX-rect.x-rect.width/2, e.clientY-rect.y-rect.height/2);
      }
      drag = null;
    };
    view.onlostpointercapture = () => { drag = null };
    view.tabIndex = 0;
    view.setAttribute("role", "group");
    view.setAttribute("aria-label", "Atlas map. Enter to zoom, arrow keys to pan and Escape to reset.");
    view.onkeydown = e => {
      const operations = {
        Enter: () => scale(zoom === 4 ? 0 : 2), Escape: () => scale(0),
        ArrowUp: () => y+=45, ArrowDown: () => y-=45, ArrowLeft: () => x+=45, ArrowRight: () => x-=45
      };
      if (Object.hasOwn(operations, e.key)) {
        e.preventDefault();
        operations[e.key]();
        paint();
      }
    };
    window.addEventListener("resize", paint);
    find(".cities").hidden = find(".zoom").hidden = false;
    paint();
  }
  // Native lazy loading may still fetch this vector map on the first screen.
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setupMap();
    }, { rootMargin: "720px" });
    observer.observe(find(".map"));
  } else {
    setupMap();
  }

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
