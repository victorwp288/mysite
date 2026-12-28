// Draw off the main thread. The page schedules at most one frame at a time.
const { cos, sin, exp } = Math;
let canvas, ctx, pixels, width;
let phase = 0, pointer = .5, strength = 0;

// Every shape holds for 8 seconds, then eases into the next over 4 seconds.
// Use active time so a hidden tab or reduced motion never skips ahead.
let activeMs = 0, ribbon = 0, ripples = 0;
function blend(ms) {
  const slot = Math.floor(ms / 12000);
  const x = Math.max(0, (ms % 12000 - 8000) / 4000);
  const t = x * x * x * (10 + x * (-15 + x * 6));
  ribbon = slot === 0 ? t : slot === 1 ? 1 - t : 0;
  ripples = slot === 1 ? t : slot === 2 ? 1 - t : 0;
}
self.onmessage = ({ data }) => {
  if (data.canvas) {
    canvas = data.canvas;
    ctx = canvas.getContext("2d");
  }
  if (data.width) {
    width = data.width;
    canvas.width = Math.round(width * data.dpr);
    canvas.height = Math.round(data.height * data.dpr);
    pixels = ctx.createImageData(canvas.width, canvas.height);
  }
  activeMs = (activeMs + data.elapsed) % 36000;
  blend(activeMs);
  phase += data.elapsed * .00024;
  pointer = data.pointer ?? pointer;
  strength += ((data.pointer == null ? 0 : .09) - strength) * .09;
  if (strength < .0001) strength = 0;
  draw();
  self.postMessage("ready");
};

function draw() {
  // Blend points directly into one buffer instead of issuing 80,000 draw calls.
  const data = pixels.data;
  const stride = pixels.width;
  const density = stride / width;
  data.fill(0);
  const rows = 145;
  const steps = Math.min(780, Math.ceil(width / 2.6));
  const scale = width / steps;
  for (let j = 0; j < rows; j++) {
    const z = j / rows;
    const shift = sin(5*z + phase) * .06;
    const size = (1.28 + z*.87) * scale * density / 2.6;
    const opacity = .72 + .27*z;
    const red = 21-14*z, green = 47-32*z;
    const crest = .285 * sin(3.8*z+1);
    const trough = .18 * sin(5*z-.6);
    const ripple = strength * sin(z*7 + phase*5);
    for (let i = -10; i < steps + 10; i++) {
      const x = i / steps;
      const u = x*width + 19*cos(z*5 + x*8 + phase);
      let y = .33 + .46*z + .103*sin(12*x - 5*z + phase) + .075*cos(7*x + 3*z + phase);
      y -= crest * exp(-((x-.78-shift)**2)*42);
      y -= trough * exp(-((x-.22+shift)**2)*38);
      if (ribbon || ripples) {
        y *= 1 - ribbon - ripples;
        if (ribbon) {
          const angle = 11*x + phase*2 + z*1.35;
          y += ribbon * (.5 + .215*sin(angle) + .52*(z-.5)*cos(16*x + phase));
        }
        if (ripples) {
          const radius = Math.hypot((x-.5)*1.8,z-.5);
          y += ripples * (.16 + .68*z + .2*cos(27*radius-phase*6)/(1+radius));
        }
      }
      if (strength) y += ripple * exp(-((x-pointer)**2)*62);
      // Ease the far crests into the margins without flattening the central folds.
      const v = .09 + .8*y;
      const safeY = v > .84 ? .84 + .14 * Math.tanh((v-.84)/.14)
                  : v < .15 ? .15 + .14 * Math.tanh((v-.15)/.14) : v;
      const left = u * density;
      const top = safeY * pixels.height;
      const right = Math.min(stride, left + size);
      const bottom = Math.min(pixels.height, top + size);
      for (let py = Math.floor(top); py < bottom; py++) {
        const alpha = opacity * (Math.min(py+1, bottom) - Math.max(py, top));
        for (let px = Math.max(0, Math.floor(left)); px < right; px++) {
          const index = (py * stride + px) * 4;
          const coverage = alpha * (Math.min(px+1, right) - Math.max(px, left));
          data[index] = red;
          data[index+1] = green;
          data[index+2] = 243;
          data[index+3] += (255 - data[index+3]) * coverage;
        }
      }
    }
  }
  ctx.putImageData(pixels, 0, 0);
}


