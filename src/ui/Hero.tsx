import React, { useRef } from 'react';
import gsap from 'gsap';
import { Magnetic } from './Magnetic';
import { BRAND } from '../config';

interface HeroProps {
  onBegin: () => void;
}

/**
 * Editorial Hero Gatekeeper.
 * Presents the 3 pillars, wordmark backdrop, and triggers the GSAP camera transition.
 */
export const Hero: React.FC<HeroProps> = ({ onBegin }) => {
  const heroRef = useRef<HTMLDivElement>(null);

  const handleStart = () => {
    if (!heroRef.current) return;
    gsap.to(heroRef.current, {
      opacity: 0,
      y: -28,
      duration: 1.2,
      ease: 'expo.out',
      onComplete: onBegin,
    });
  };

  return (
    <section ref={heroRef} className="hero-overlay">
      <div className="hero-top-lockup">
        <span className="hero-studio-tag">{BRAND} STUDIO</span>
        <span className="hero-arch-spec">ENGINEERED FOR MACBOOK AIR M4</span>
      </div>

      <div className="hero-content">
        <h1 className="hero-headline">
          A grand piano for the keyboard you already have.
        </h1>
        <p className="hero-description">
          One concert grand. Physical key-stagger mapping that a pianist can adapt to
          in minutes. 61 keys of uncompromised acoustic dynamics.
        </p>

        <div className="hero-cta-wrapper">
          <Magnetic strength={0.4}>
            <button
              type="button"
              className="hero-action-button"
              onClick={handleStart}
            >
              PRESS ANY KEY TO BEGIN
            </button>
          </Magnetic>
        </div>
      </div>

      <div className="hero-pillars-footer">
        <div className="pillar-item">
          <span className="pillar-num">01 / SOUND</span>
          <span className="pillar-val">Salamander Stereo Grand</span>
        </div>
        <div className="pillar-item">
          <span className="pillar-num">02 / PLAYABILITY</span>
          <span className="pillar-val">Two-Manual ANSI Stagger</span>
        </div>
        <div className="pillar-item">
          <span className="pillar-num">03 / REALISM</span>
          <span className="pillar-val">Sympathetic Resonance & Timbre</span>
        </div>
      </div>
    </section>
  );
};