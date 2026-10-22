import React, { useRef, useState, useCallback } from 'react';

interface KnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue: number;
  unit?: string;
  onChange: (val: number) => void;
}

/**
 * Precision SVG Rotary Knob.
 * Drag vertically (Shift = fine adjustment). Double click = reset to default.
 * Keyboard focus accessible with ArrowUp / ArrowDown navigation.
 */
export const Knob: React.FC<KnobProps> = ({
  label,
  value,
  min,
  max,
  step = 0.01,
  defaultValue,
  unit = '',
  onChange,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const startY = useRef(0);
  const startVal = useRef(0);

  const norm = Math.min(Math.max((value - min) / (max - min), 0), 1);
  // Rotary arc from -135deg to +135deg (total 270 degrees)
  const angle = -135 + norm * 270;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
    startY.current = e.clientY;
    startVal.current = value;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const deltaY = startY.current - e.clientY;
    const speed = e.shiftKey ? 0.001 : 0.005;
    const range = max - min;
    let nextVal = startVal.current + deltaY * speed * range;

    // Quantize by step
    nextVal = Math.round(nextVal / step) * step;
    nextVal = Math.min(Math.max(nextVal, min), max);
    onChange(nextVal);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(false);
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignored
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(Math.min(value + step, max));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(Math.max(value - step, min));
    }
  };

  const formatDisplay = (val: number): string => {
    if (step >= 1) return val.toFixed(0);
    if (step >= 0.1) return val.toFixed(1);
    return val.toFixed(2);
  };

  return (
    <div
      className={`knob-widget ${isDragging ? 'dragging' : ''}`}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onDoubleClick={() => onChange(defaultValue)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      title="Drag vertically (Hold Shift for fine adjust). Double-click to reset."
    >
      <div className="knob-dial-container">
        <svg className="knob-svg" viewBox="0 0 44 44">
          {/* Background Track */}
          <circle
            cx="22"
            cy="22"
            r="16"
            className="knob-track"
            strokeDasharray="75.4"
            strokeDashoffset="18.8"
          />
          {/* Active Value Arc */}
          <circle
            cx="22"
            cy="22"
            r="16"
            className="knob-fill"
            strokeDasharray="75.4"
            strokeDashoffset={75.4 - norm * 56.5}
          />
        </svg>

        {/* Rotary Needle */}
        <div
          className="knob-needle-indicator"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <span className="knob-dot" />
        </div>
      </div>

      <div className="knob-labels">
        <span className="knob-title">{label}</span>
        <span className="knob-readout">
          {formatDisplay(value)}
          {unit}
        </span>
      </div>
    </div>
  );
};