import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { BRAND } from '../config';

interface PreloaderProps {
  progressPercent: number; // 0 to 100
  isPlayable: boolean;
  onEnter: () => void;
}

/**
 * Editorial Preloader with Giant 000-100 Counter and Line Drawing Animation.
 */
export const Preloader: React.FC<PreloaderProps> = ({
  progressPercent,
  isPlayable,
  onEnter,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (counterRef.current) {
      const formatted = Math.floor(progressPercent).toString().padStart(3, '0');
      counterRef.current.innerText = formatted;
    }
  }, [progressPercent]);

  const handleEnterClick = () => {
    if (!containerRef.current) return;
    gsap.to(containerRef.current, {
      opacity: 0,
      scale: 1.04,
      duration: 1.1,
      ease: 'expo.out',
      onComplete: onEnter,
    });
  };

  return (
    <div ref={containerRef} className="preloader-overlay">
      <div className="preloader-top">
        <span className="preloader-brand">{BRAND}</span>
        <span className="preloader-status">
          {progressPercent < 100 ? 'TUNING THE STRINGS…' : 'ACOUSTIC SYSTEM READY'}
        </span>
      </div>

      <div className="preloader-center">
        <span ref={counterRef} className="preloader-counter">
          000
        </span>
        <div className="preloader-bar-track">
          <div
            ref={lineRef}
            className="preloader-bar-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="preloader-bottom">
        <div className="preloader-metadata">
          <span>SALAMANDER GRAND C2–C7</span>
          <span>48 KHZ LOSSLESS DECODE</span>
        </div>

        {isPlayable && (
          <button
            type="button"
            className="preloader-enter-btn"
            onClick={handleEnterClick}
          >
            ENTER INSTRUMENT [ANY KEY]
          </button>
        )}
      </div>
    </div>
  );
};