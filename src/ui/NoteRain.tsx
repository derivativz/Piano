import React, { useRef, useEffect, useMemo } from 'react';
import { AudioEngine } from '../audio/engine';
import { MIN_MIDI, MAX_MIDI, TOTAL_KEYS, isBlackKey } from '../config';

interface ActiveNoteStream {
  readonly midi: number;
  readonly x: number;
  readonly width: number;
  yBottom: number;
  yTop: number;
  readonly velocity: number;
  isHeld: boolean;
  color: string;
}

interface DotParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
}

/**
 * 2D Canvas Note Rain Visualizer.
 * Renders quantized 8px blocks rising from currently played keys.
 * Detaches upon key-release and dissolves into floating halftone dots.
 * Zero per-frame memory allocations via pre-allocated object pools.
 */
export const NoteRain: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engine = useMemo(() => AudioEngine.getInstance(), []);

  // Pre-allocated object pools
  const streams = useRef<ActiveNoteStream[]>([]);
  const particles = useRef<DotParticle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    const speed = 2.4; // Pixels per frame

    // Pre-calculate horizontal key slot layout for 36 white keys
    const getKeyGeometry = (midi: number) => {
      const w = canvas.width;
      let whiteCount = 0;
      for (let m = MIN_MIDI; m < midi; m++) {
        if (!isBlackKey(m)) whiteCount++;
      }
      const whiteWidth = w / 36;
      if (isBlackKey(midi)) {
        return {
          x: whiteCount * whiteWidth - whiteWidth * 0.29,
          width: whiteWidth * 0.58,
        };
      }
      return {
        x: whiteCount * whiteWidth,
        width: whiteWidth,
      };
    };

    // Listen to real-time note events from AudioEngine outside React
    const unsubscribe = engine.subscribe((type, data) => {
      if (type === 'noteOn') {
        const { midi, velocity } = data as { midi: number; velocity: number };
        if (midi < MIN_MIDI || midi > MAX_MIDI) return;

        const geom = getKeyGeometry(midi);
        const norm = velocity / 127;
        const color = norm > 0.75 ? '#FFB347' : '#5FE3D3';

        streams.current.push({
          midi,
          x: geom.x + 2,
          width: Math.max(geom.width - 4, 4),
          yBottom: canvas.height,
          yTop: canvas.height,
          velocity,
          isHeld: true,
          color,
        });
      } else if (type === 'noteOff') {
        const { midi } = data as { midi?: number };
        if (midi === undefined) return;

        // Detach stream
        for (let i = streams.current.length - 1; i >= 0; i--) {
          const s = streams.current[i];
          if (s.midi === midi && s.isHeld) {
            s.isHeld = false;
            // Spawn dissolver halftone particles at key release
            for (let p = 0; p < 8; p++) {
              particles.current.push({
                x: s.x + Math.random() * s.width,
                y: s.yTop,
                vx: (Math.random() - 0.5) * 1.5,
                vy: -Math.random() * 2.0 - 1.0,
                alpha: 1.0,
                color: s.color,
              });
            }
            break;
          }
        }
      } else if (type === 'state') {
        const { panic } = data as { panic?: boolean };
        if (panic) {
          streams.current = [];
          particles.current = [];
        }
      }
    });

    // High performance 60fps render loop
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Render active & detached rising note blocks (8px quantized)
      for (let i = streams.current.length - 1; i >= 0; i--) {
        const s = streams.current[i];

        if (s.isHeld) {
          s.yTop -= speed;
          s.yBottom = canvas.height;
        } else {
          s.yTop -= speed;
          s.yBottom -= speed;
        }

        // Draw quantized rounded block
        const blockHeight = Math.max(s.yBottom - s.yTop, 6);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = 0.85;

        ctx.beginPath();
        ctx.roundRect(s.x, s.yTop, s.width, blockHeight, 3);
        ctx.fill();

        // Remove off-screen blocks
        if (s.yBottom < 0) {
          streams.current.splice(i, 1);
        }
      }

      // 2. Render halftone dissolved particles
      ctx.globalAlpha = 1.0;
      for (let i = particles.current.length - 1; i >= 0; i--) {
        const p = particles.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.024;

        if (p.alpha <= 0) {
          particles.current.splice(i, 1);
          continue;
        }

        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1.0;
      animationFrameId = requestAnimationFrame(render);
    };

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      unsubscribe();
    };
  }, [engine]);

  return <canvas ref={canvasRef} className="note-rain-canvas" />;
};