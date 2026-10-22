import React, { useRef, useCallback } from 'react';
import gsap from 'gsap';

interface MagneticProps {
  children: React.ReactElement;
  strength?: number;
}

/**
 * Smooth magnetic cursor attraction wrapper.
 * Micro-interaction for luxury site-of-the-day caliber UI.
 */
export const Magnetic: React.FC<MagneticProps> = ({ children, strength = 0.35 }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!containerRef.current) return;
      const { left, top, width, height } = containerRef.current.getBoundingClientRect();
      const x = (e.clientX - (left + width / 2)) * strength;
      const y = (e.clientY - (top + height / 2)) * strength;

      gsap.to(containerRef.current, {
        x,
        y,
        duration: 0.35,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    },
    [strength]
  );

  const handleMouseLeave = useCallback(() => {
    if (!containerRef.current) return;
    gsap.to(containerRef.current, {
      x: 0,
      y: 0,
      duration: 0.65,
      ease: 'elastic.out(1, 0.3)',
      overwrite: 'auto',
    });
  }, []);

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ display: 'inline-block' }}
    >
      {children}
    </div>
  );
};