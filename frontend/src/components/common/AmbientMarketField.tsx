import { useEffect, useRef } from "react";

/**
 * Lightweight HTML5 Canvas 2D-projected 3D geometric wave lattice + horizon equity glow line
 * for the Overview Hero. Theme-aware, guards against missing 2D context / jsdom, and pauses
 * automatically when prefers-reduced-motion is enabled.
 */
export function AmbientMarketField({ className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ua = typeof window !== "undefined" ? window.navigator?.userAgent || "" : "";
    if (/jsdom/i.test(ua) || typeof canvas.getContext !== "function") {
      return undefined;
    }

    let ctx = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return undefined;

    const reducedMotionQuery =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    let isDark = document.documentElement.classList.contains("dark");
    let rafId = null;
    let width = 0;
    let height = 0;
    let time = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width || 600;
      height = rect.height || 180;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (t) => {
      ctx.clearRect(0, 0, width, height);

      const cols = 24;
      const rows = 9;
      const fov = 320;
      const cameraY = 46;
      const cameraZ = 150;

      const lineColor = isDark ? "rgba(56, 189, 248, 0.15)" : "rgba(37, 99, 235, 0.10)";
      const dotColor = isDark ? "rgba(34, 211, 238, 0.36)" : "rgba(37, 99, 235, 0.24)";
      const equityLineColor = isDark ? "rgba(34, 211, 238, 0.42)" : "rgba(37, 99, 235, 0.28)";
      const equityGlowColor = isDark ? "rgba(56, 189, 248, 0.14)" : "rgba(37, 99, 235, 0.08)";

      const points = [];
      for (let r = 0; r < rows; r++) {
        const rowPts = [];
        for (let c = 0; c < cols; c++) {
          const nx = c / (cols - 1) - 0.5;
          const nz = r / (rows - 1);

          const x3d = nx * width * 1.18;
          const z3d = nz * 210 + 30;
          const wave =
            Math.sin(nx * 6.5 + t * 0.9) * 14 +
            Math.cos(nz * 5.0 - t * 0.7) * 10;
          const y3d = wave + cameraY;

          const scale = fov / (fov + z3d + cameraZ);
          const x2d = width * 0.5 + x3d * scale;
          const y2d = height * 0.6 + y3d * scale;

          rowPts.push({ x: x2d, y: y2d, scale });
        }
        points.push(rowPts);
      }

      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1;

      for (let r = 0; r < rows; r++) {
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const p = points[r][c];
          if (c === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      for (let c = 0; c < cols; c++) {
        ctx.beginPath();
        for (let r = 0; r < rows; r++) {
          const p = points[r][c];
          if (r === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      // Subtle horizon equity glow line across the mid-lattice plane
      const horizonRow = points[Math.floor(rows / 2)];
      if (horizonRow && horizonRow.length > 1) {
        ctx.save();
        ctx.strokeStyle = equityGlowColor;
        ctx.lineWidth = 5;
        ctx.beginPath();
        for (let c = 0; c < horizonRow.length; c++) {
          const p = horizonRow[c];
          if (c === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();

        ctx.strokeStyle = equityLineColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let c = 0; c < horizonRow.length; c++) {
          const p = horizonRow[c];
          if (c === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = dotColor;
      for (let r = 0; r < rows; r += 2) {
        for (let c = 0; c < cols; c += 2) {
          const p = points[r][c];
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1, p.scale * 2.1), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    resize();

    const renderLoop = () => {
      time += 0.016;
      drawFrame(time);
      if (!reducedMotionQuery?.matches) {
        rafId = window.requestAnimationFrame(renderLoop);
      }
    };

    drawFrame(0);
    if (!reducedMotionQuery?.matches) {
      rafId = window.requestAnimationFrame(renderLoop);
    }

    const handleMotionChange = (e) => {
      if (e.matches) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        drawFrame(time);
      } else if (rafId === null) {
        rafId = window.requestAnimationFrame(renderLoop);
      }
    };
    reducedMotionQuery?.addEventListener?.("change", handleMotionChange);

    const themeObserver =
      typeof window.MutationObserver !== "undefined"
        ? new window.MutationObserver(() => {
            isDark = document.documentElement.classList.contains("dark");
            if (reducedMotionQuery?.matches) {
              drawFrame(time);
            }
          })
        : null;
    themeObserver?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const resizeObserver =
      typeof window.ResizeObserver !== "undefined" ? new window.ResizeObserver(resize) : null;
    resizeObserver?.observe(canvas);
    window.addEventListener("resize", resize);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      reducedMotionQuery?.removeEventListener?.("change", handleMotionChange);
      themeObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}

export default AmbientMarketField;
