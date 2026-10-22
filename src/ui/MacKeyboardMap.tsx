import React, { useMemo } from 'react';
import { MAC_KEYBOARD_ROWS, PhysicalKeyDef } from '../input/macLayout';
import { KeyBinding } from '../input/bindings';
import { midiToNoteName } from '../config';

interface MacKeyboardMapProps {
  bindings: Record<string, KeyBinding>;
  selectedCode: string | null;
  onSelectKey: (code: string) => void;
  isLearnActive?: boolean;
}

/**
 * Pixel-Accurate MacBook Air M4 Interactive ANSI Keyboard Map.
 * Real proportional key widths, locked-key indicators, and live badge markings.
 */
export const MacKeyboardMap: React.FC<MacKeyboardMapProps> = ({
  bindings,
  selectedCode,
  onSelectKey,
  isLearnActive,
}) => {
  const getBadgeForBinding = (binding?: KeyBinding): { text: string; type: string } | null => {
    if (!binding) return null;
    if (binding.type === 'note') {
      return { text: midiToNoteName(binding.midi), type: 'note' };
    }
    if (binding.type === 'chord') {
      return { text: binding.quality, type: 'chord' };
    }
    if (binding.type === 'action') {
      const actionIcons: Record<string, string> = {
        sustain: 'SUS',
        soft: 'UNA',
        sostenuto: 'SOS',
        panic: 'ESC',
        accent: 'ACC',
        sharp: '#',
        octMomentaryDown: '8vb',
        octMomentaryUp: '8va',
        zoneLDown: 'L-',
        zoneLUp: 'L+',
        zoneUDown: 'U-',
        zoneUUp: 'U+',
      };
      return { text: actionIcons[binding.action] || 'ACT', type: 'action' };
    }
    return null;
  };

  return (
    <div className={`mac-keyboard-matrix ${isLearnActive ? 'learn-active' : ''}`}>
      {MAC_KEYBOARD_ROWS.map((row, rIdx) => (
        <div key={rIdx} className="mac-key-row">
          {row.map((keyDef: PhysicalKeyDef) => {
            const binding = bindings[keyDef.code];
            const badge = getBadgeForBinding(binding);
            const isSelected = selectedCode === keyDef.code;

            return (
              <button
                type="button"
                key={keyDef.code}
                className={`mac-keycap ${keyDef.isLocked ? 'locked' : ''} ${
                  keyDef.isFnRow ? 'fn-row' : ''
                } ${isSelected ? 'selected' : ''}`}
                style={{ flexGrow: keyDef.width }}
                onClick={() => {
                  if (!keyDef.isLocked && !keyDef.isFnRow) {
                    onSelectKey(keyDef.code);
                  }
                }}
                disabled={keyDef.isLocked || keyDef.isFnRow}
                title={`${keyDef.label} (${keyDef.code})`}
              >
                <span className="keycap-label">{keyDef.label}</span>
                {badge && (
                  <span className={`keycap-badge badge-${badge.type}`}>
                    {badge.text}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
};