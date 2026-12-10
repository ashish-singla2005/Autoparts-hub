import { useEffect, useRef, useState } from 'react';

// Adds .is-visible once the element scrolls into view (styles live in style.css [data-reveal]).
export function useReveal(dep) {
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    document.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [dep]);
}

// Counts up from 0 to `to` when scrolled into view.
export function useCountUp(to, duration = 1400) {
  const ref = useRef(null);
  const [val, setVal] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min((now - t0) / duration, 1);
        setVal(Math.round((1 - Math.pow(1 - p, 3)) * to));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [to, duration]);
  return [ref, val];
}

export function useTheme() {
  const [light, setLight] = useState(() => { try { return localStorage.getItem('light') === '1'; } catch { return false; } });
  useEffect(() => {
    document.body.classList.toggle('light-mode', light);
    try { localStorage.setItem('light', light ? '1' : '0'); } catch { /* ignore */ }
  }, [light]);
  return [light, () => setLight((v) => !v)];
}
