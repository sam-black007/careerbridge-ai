import { useEffect, useRef, useState } from 'react';

/**
 * Hairline-inspired isometric line figure representing the three-stage
 * CareerBridge pipeline: Resume -> Deterministic Eligibility Gate -> Role Match.
 * Responds to pointer position with damped interpolation and respects
 * prefers-reduced-motion.
 */
export default function HairlineBridgeFigure({ className = '' }) {
  const containerRef = useRef(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    let rafId = 0;
    const tick = () => {
      const dx = targetRef.current.x - currentRef.current.x;
      const dy = targetRef.current.y - currentRef.current.y;
      if (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) {
        currentRef.current.x += dx * 0.12;
        currentRef.current.y += dy * 0.12;
        setOffset({
          x: Number(currentRef.current.x.toFixed(2)),
          y: Number(currentRef.current.y.toFixed(2)),
        });
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  function handlePointerMove(e) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    targetRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    };
  }

  function handlePointerLeave() {
    targetRef.current = { x: 0, y: 0 };
  }

  const baseShiftX = offset.x * 4;
  const baseShiftY = offset.y * 3;
  const midShiftX = offset.x * 8;
  const midShiftY = offset.y * 6;
  const topShiftX = offset.x * 13;
  const topShiftY = offset.y * 9;

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`select-none rounded-lg border border-cb-border bg-cb-surface/60 p-4 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 320 176"
        className="h-auto w-full"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Subtle isometric ground grid */}
        <g stroke="#262636" strokeWidth="1">
          <path d="M40 132 L160 72 L280 132 L160 168 Z" />
          <path d="M80 112 L200 152" />
          <path d="M240 112 L120 152" />
        </g>

        {/* Layer 1: Grounded Resume plane */}
        <g transform={`translate(${baseShiftX}, ${baseShiftY})`}>
          <path
            d="M72 114 L160 72 L248 114 L160 156 Z"
            fill="#14141D"
            stroke="#36364C"
            strokeWidth="1.5"
          />
          <path
            d="M126 112 L156 97 M138 120 L182 98 M152 127 L190 108"
            stroke="#9FA3B8"
            strokeWidth="1.5"
          />
        </g>

        {/* Layer 2: Deterministic Eligibility Gate */}
        <g transform={`translate(${midShiftX}, ${midShiftY})`}>
          <path
            d="M84 84 L160 46 L236 84 L160 122 Z"
            fill="#14141D"
            stroke="#8275FF"
            strokeWidth="1.5"
          />
          {/* Gate verification notch */}
          <path
            d="M142 84 L154 91 L178 75"
            stroke="#8275FF"
            strokeWidth="1.75"
          />
        </g>

        {/* Layer 3: Role Match Signal */}
        <g transform={`translate(${topShiftX}, ${topShiftY})`}>
          <path
            d="M104 52 L160 24 L216 52 L160 80 Z"
            fill="#1B1B26"
            stroke="#D4D6E0"
            strokeWidth="1.5"
          />
          <circle
            cx="160"
            cy="52"
            r="5"
            fill="#14141D"
            stroke="#FF792F"
            strokeWidth="1.75"
          />
        </g>
      </svg>
    </div>
  );
}
