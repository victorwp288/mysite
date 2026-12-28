(() => {
  const field = document.querySelector(".field");
  const canvas = field.querySelector("canvas");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let worker, frame, last, pendingSize;
  let visible = false, busy = false, failed = false, pointer = null;

  function dimensions() {
    return {
      width: field.clientWidth,
      height: field.clientHeight,
      dpr: Math.min(devicePixelRatio, 2, 2200 / Math.max(1, field.clientWidth))
    };
  }

  function fallback() {
    failed = true;
    cancelAnimationFrame(frame);
    worker?.terminate();
    field.classList.remove("live");
    field.classList.add("still");
  }

  function start() {
    try {
      worker = new Worker("wave-worker.js");
      worker.onerror = fallback;
      worker.onmessage = () => {
        busy = false;
        if (!failed) field.classList.add("live");
      };
      const surface = canvas.transferControlToOffscreen();
      busy = true;
      worker.postMessage({ canvas:surface, ...dimensions(), elapsed:0 }, [surface]);
      pendingSize = null;
    } catch {
      fallback();
    }
  }

  function tick(now) {
    const elapsed = now - last;
    if (!busy && elapsed >= 32) {
      busy = true;
      worker.postMessage({ ...pendingSize, pointer, elapsed:Math.min(100,elapsed) });
      pendingSize = null;
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (!visible || motion.matches || document.hidden || failed) return;
    if (!worker) start();
    if (failed) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  if (!window.IntersectionObserver || !window.ResizeObserver) return fallback();
  new ResizeObserver(() => {
    const size = dimensions();
    if (size.width && size.height) pendingSize = size;
  }).observe(field);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(field);
  canvas.addEventListener("pointermove", e => { pointer = e.offsetX / field.clientWidth });
  canvas.addEventListener("pointerleave", () => { pointer = null });
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
})();
