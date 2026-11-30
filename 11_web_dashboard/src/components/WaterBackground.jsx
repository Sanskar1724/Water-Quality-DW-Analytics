import { useEffect, useRef } from 'react';

/** Full-page water: layered sine waves near the surface and bubbles rising through the depth.
 *  The page colour deepens as you scroll ("diving into the data"). Respects prefers-reduced-motion. */
export default function WaterBackground() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current; const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, raf = 0, t = 0;
    const bubbles = [];
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bubbles.length = 0;
      const n = Math.round((w * h) / 26000);
      for (let i = 0; i < n; i++) bubbles.push(newBubble(true));
    };
    const newBubble = (anywhere) => ({ x: Math.random() * w, y: anywhere ? Math.random() * h : h + 10, r: 1 + Math.random() * 3.5, s: 0.25 + Math.random() * 0.8, p: Math.random() * Math.PI * 2 });
    const draw = () => {
      const depth = Math.min(1, window.scrollY / Math.max(1, document.body.scrollHeight - h));
      ctx.clearRect(0, 0, w, h);
      // light rays from the surface, fading with depth
      ctx.save(); ctx.globalAlpha = 0.07 * (1 - depth);
      for (let i = 0; i < 5; i++) {
        const x = (w / 5) * i + Math.sin(t / 900 + i) * 60;
        const g = ctx.createLinearGradient(x, 0, x + 120, h);
        g.addColorStop(0, '#bff3ff'); g.addColorStop(1, 'transparent');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x + 240, h); ctx.lineTo(x + 90, h); ctx.fill();
      }
      ctx.restore();
      // waves at the top of the viewport, visible only near the surface
      const surface = Math.max(0, 1 - window.scrollY / (h * 0.8));
      if (surface > 0) {
        [[0.18, 14, 0.010, '#3ec6e0'], [0.12, 22, 0.007, '#2a8fb8'], [0.08, 30, 0.005, '#1d5f8a']].forEach(([a, amp, k, c], i) => {
          ctx.globalAlpha = a * surface; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 0);
          for (let x = 0; x <= w; x += 8) ctx.lineTo(x, 70 + i * 26 + Math.sin(x * k + t / (600 + i * 250)) * amp);
          ctx.lineTo(w, 0); ctx.closePath(); ctx.fill();
        });
        ctx.globalAlpha = 1;
      }
      // bubbles
      for (const b of bubbles) {
        if (!reduce) { b.y -= b.s; b.x += Math.sin(t / 700 + b.p) * 0.25; }
        if (b.y < -10) Object.assign(b, newBubble(false));
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(190, 240, 255, ${0.25 + b.r / 14})`; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = 'rgba(190, 240, 255, 0.06)'; ctx.fill();
      }
      document.documentElement.style.setProperty('--depth', depth.toFixed(3));
      t += 16;
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    resize(); draw();
    window.addEventListener('resize', resize);
    const onScroll = () => { if (reduce) draw(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.removeEventListener('scroll', onScroll); };
  }, []);
  return <canvas ref={ref} className="water-canvas" aria-hidden="true" />;
}
