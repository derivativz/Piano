import React, { useEffect, useRef } from 'react';

/**
 * Custom Outlined-Arrow Cursor with Lagging Ghost Trail.
 * Automatically disabled on touch screens and outside the active window.
 */
export const Cursor: React.FC = () => {
  const cursorRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Only engage on pointer: fine (desktops/laptops)
    if (!window.matchMedia('(pointer: fine)').matches) return;

    let mouseX = -100;
    let mouseY = -100;
    let ghostX = -100;
    let ghostY = -100;
    let rAFId = 0;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }
    };

    const render = () => {
      // Lerp ghost trail with 0.16 smoothing factor
      ghostX += (mouseX - ghostX) * 0.16;
      ghostY += (mouseY - ghostY) * 0.16;

      if (ghostRef.current) {
        ghostRef.current.style.transform = `translate3d(${ghostX}px, ${ghostY}px, 0)`;
      }
      rAFId = requestAnimationFrame(render);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    rAFId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      cancelAnimationFrame(rAFId);
    };
  }, []);

  return (
    <div className="custom-cursor-container" aria-hidden="true">
      {/* Primary Sharp Arrow */}
      <div ref={cursorRef} className="cursor-main">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path
            d="M2 2L7.5 16L9.8 9.8L16 7.5L2 2Z"
            stroke="#5FE3D3"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Lagging Ghost Echo */}
      <div ref={ghostRef} className="cursor-ghost">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path
            d="M2 2L7.5 16L9.8 9.8L16 7.5L2 2Z"
            stroke="rgba(95, 227, 211, 0.35)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
};