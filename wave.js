(() => {
  const field = document.querySelector(".field");
  const canvas = field.querySelector("canvas");
  const button = document.querySelector(".playback");
  const cycle = document.querySelector(".cycle");
  const caption = document.querySelector(".fig");
  const studies = ["Wave field", "Ribbon", "Ripples"];
  let study = 0;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let worker, frame, last = 0, pointer = null;
  let visible = false, paused = motion.matches, busy = false;

  function fallback() {
    worker?.terminate();
    worker = null;
    cancelAnimationFrame(frame);
    cycle.hidden = button.hidden = true;
    caption.textContent = studies[0];
    field.classList.add("still");
  }

  try {
    if (!window.IntersectionObserver || !window.ResizeObserver) return fallback();
    worker = new Worker("wave-worker.js");
    worker.onerror = fallback;
    worker.onmessage = () => {
      busy = false;
      if (!button.hidden) return;
      field.classList.add("live");
      cycle.hidden = button.hidden = false;
    };
    const surface = canvas.transferControlToOffscreen();
    worker.postMessage({ canvas: surface, ...dimensions() }, [surface]);
  } catch {
    return fallback();
  }

  function dimensions() {
    return {
      width: field.clientWidth,
      height: field.clientHeight,
      dpr: Math.min(devicePixelRatio, 2, 2200 / field.clientWidth),
      elapsed: 0
    };
  }

  function tick(now) {
    const elapsed = now - last;
    if (!busy && elapsed >= 32) {
      busy = true;
      worker.postMessage({ pointer, elapsed: Math.min(65, elapsed) });
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    button.classList.toggle("stopped", paused);
    button.setAttribute("aria-label", paused ? "Play wave" : "Pause wave");
    if (worker && visible && !paused && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  let previous = dimensions();
  new ResizeObserver(() => {
    const size = dimensions();
    if (size.width && size.height && (size.width !== previous.width ||
        size.height !== previous.height || size.dpr !== previous.dpr)) {
      worker?.postMessage(size);
      previous = size;
    }
  }).observe(field);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(field);

  canvas.addEventListener("pointermove", e => { pointer = e.offsetX / previous.width });
  canvas.addEventListener("pointerleave", () => { pointer = null });
  document.addEventListener("visibilitychange", sync);
  cycle.addEventListener("click", () => {
    study = (study + 1) % studies.length;
    caption.innerHTML = "<span>Fig. 0" + (study + 1) + " &nbsp; / &nbsp;</span>" + studies[study];
    worker?.postMessage({ study, instant: paused, elapsed: 0 });
  });
  button.addEventListener("click", () => { paused = !paused; sync() });
  motion.addEventListener("change", () => { paused = motion.matches; sync() });
  sync();
})();
