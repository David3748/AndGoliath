// Virtual clock for frame-by-frame film renders: the page reads time only as the driver advances it.
(() => {
  let v = 0;
  performance.now = () => v;
  const rafo = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => rafo(() => cb(v));
  window.__advance = (ms) => { v += ms; return v; };
  try { localStorage.setItem('andgoliath:music', 'off'); } catch (e) {}
})();
HTMLMediaElement.prototype.play = function () { this.muted = true; return Promise.resolve(); };
