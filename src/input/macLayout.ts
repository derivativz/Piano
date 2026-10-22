/**
 * Pixel-accurate MacBook Air M4 (US ANSI & ISO) keyboard keycap matrix.
 * Real key widths in 'u' units: Backspace 1.5u, Tab 1.5u, Backslash 1.0u/1.5u,
 * Caps 1.75u, Enter 1.75u, LShift 2.25u, RShift 2.75u, Space 5.0u, arrows half-height.
 */

export interface PhysicalKeyDef {
  readonly code: string;
  readonly label: string;
  readonly shiftLabel?: string;
  readonly width: number; // in 'u' units
  readonly isLocked?: boolean; // Locked out from mapping (Caps, Cmd, Fn)
  readonly isFnRow?: boolean; // F1-F12 media keys (unavailable)
  readonly isIsoOnly?: boolean; // International Backslash
}

export const MAC_KEYBOARD_ROWS: readonly PhysicalKeyDef[][] = [
  // ROW 0: Function row (Apple Silicon media keys, locked out)
  [
    { code: 'Escape', label: 'esc', width: 1.5, isFnRow: true },
    { code: 'F1', label: 'F1', width: 1.0, isFnRow: true },
    { code: 'F2', label: 'F2', width: 1.0, isFnRow: true },
    { code: 'F3', label: 'F3', width: 1.0, isFnRow: true },
    { code: 'F4', label: 'F4', width: 1.0, isFnRow: true },
    { code: 'F5', label: 'F5', width: 1.0, isFnRow: true },
    { code: 'F6', label: 'F6', width: 1.0, isFnRow: true },
    { code: 'F7', label: 'F7', width: 1.0, isFnRow: true },
    { code: 'F8', label: 'F8', width: 1.0, isFnRow: true },
    { code: 'F9', label: 'F9', width: 1.0, isFnRow: true },
    { code: 'F10', label: 'F10', width: 1.0, isFnRow: true },
    { code: 'F11', label: 'F11', width: 1.0, isFnRow: true },
    { code: 'F12', label: 'F12', width: 1.0, isFnRow: true },
    { code: 'TouchID', label: 'touch ID', width: 1.0, isLocked: true },
  ],
  // ROW 1: Numbers & Symbols
  [
    { code: 'Backquote', label: '`', shiftLabel: '~', width: 1.0 },
    { code: 'Digit1', label: '1', shiftLabel: '!', width: 1.0 },
    { code: 'Digit2', label: '2', shiftLabel: '@', width: 1.0 },
    { code: 'Digit3', label: '3', shiftLabel: '#', width: 1.0 },
    { code: 'Digit4', label: '4', shiftLabel: '$', width: 1.0 },
    { code: 'Digit5', label: '5', shiftLabel: '%', width: 1.0 },
    { code: 'Digit6', label: '6', shiftLabel: '^', width: 1.0 },
    { code: 'Digit7', label: '7', shiftLabel: '&', width: 1.0 },
    { code: 'Digit8', label: '8', shiftLabel: '*', width: 1.0 },
    { code: 'Digit9', label: '9', shiftLabel: '(', width: 1.0 },
    { code: 'Digit0', label: '0', shiftLabel: ')', width: 1.0 },
    { code: 'Minus', label: '-', shiftLabel: '_', width: 1.0 },
    { code: 'Equal', label: '=', shiftLabel: '+', width: 1.0 },
    { code: 'Backspace', label: 'delete', width: 1.5 },
  ],
  // ROW 2: Top letter row
  [
    { code: 'Tab', label: 'tab', width: 1.5 },
    { code: 'KeyQ', label: 'Q', width: 1.0 },
    { code: 'KeyW', label: 'W', width: 1.0 },
    { code: 'KeyE', label: 'E', width: 1.0 },
    { code: 'KeyR', label: 'R', width: 1.0 },
    { code: 'KeyT', label: 'T', width: 1.0 },
    { code: 'KeyY', label: 'Y', width: 1.0 },
    { code: 'KeyU', label: 'U', width: 1.0 },
    { code: 'KeyI', label: 'I', width: 1.0 },
    { code: 'KeyO', label: 'O', width: 1.0 },
    { code: 'KeyP', label: 'P', width: 1.0 },
    { code: 'BracketLeft', label: '[', shiftLabel: '{', width: 1.0 },
    { code: 'BracketRight', label: ']', shiftLabel: '}', width: 1.0 },
    { code: 'Backslash', label: '\\', shiftLabel: '|', width: 1.0 },
  ],
  // ROW 3: Home row
  [
    { code: 'CapsLock', label: 'caps lock', width: 1.75, isLocked: true },
    { code: 'KeyA', label: 'A', width: 1.0 },
    { code: 'KeyS', label: 'S', width: 1.0 },
    { code: 'KeyD', label: 'D', width: 1.0 },
    { code: 'KeyF', label: 'F', width: 1.0 },
    { code: 'KeyG', label: 'G', width: 1.0 },
    { code: 'KeyH', label: 'H', width: 1.0 },
    { code: 'KeyJ', label: 'J', width: 1.0 },
    { code: 'KeyK', label: 'K', width: 1.0 },
    { code: 'KeyL', label: 'L', width: 1.0 },
    { code: 'Semicolon', label: ';', shiftLabel: ':', width: 1.0 },
    { code: 'Quote', label: "'", shiftLabel: '"', width: 1.0 },
    { code: 'Enter', label: 'return', width: 1.75 },
  ],
  // ROW 4: Bottom letter row
  [
    { code: 'ShiftLeft', label: 'shift', width: 2.25 },
    { code: 'IntlBackslash', label: '§', width: 1.0, isIsoOnly: true },
    { code: 'KeyZ', label: 'Z', width: 1.0 },
    { code: 'KeyX', label: 'X', width: 1.0 },
    { code: 'KeyC', label: 'C', width: 1.0 },
    { code: 'KeyV', label: 'V', width: 1.0 },
    { code: 'KeyB', label: 'B', width: 1.0 },
    { code: 'KeyN', label: 'N', width: 1.0 },
    { code: 'KeyM', label: 'M', width: 1.0 },
    { code: 'Comma', label: ',', shiftLabel: '<', width: 1.0 },
    { code: 'Period', label: '.', shiftLabel: '>', width: 1.0 },
    { code: 'Slash', label: '/', shiftLabel: '?', width: 1.0 },
    { code: 'ShiftRight', label: 'shift', width: 2.5 },
  ],
  // ROW 5: Modifier & Navigation row
  [
    { code: 'Fn', label: 'fn', width: 1.0, isLocked: true },
    { code: 'ControlLeft', label: 'control', width: 1.0 },
    { code: 'AltLeft', label: 'option', width: 1.25 },
    { code: 'MetaLeft', label: 'command', width: 1.25, isLocked: true },
    { code: 'Space', label: 'space', width: 5.0 },
    { code: 'MetaRight', label: 'command', width: 1.25, isLocked: true },
    { code: 'AltRight', label: 'option', width: 1.25 },
    { code: 'ArrowLeft', label: '◀', width: 0.8 },
    { code: 'ArrowUp', label: '▲', width: 0.8 },
    { code: 'ArrowDown', label: '▼', width: 0.8 },
    { code: 'ArrowRight', label: '▶', width: 0.8 },
  ],
];

/**
 * Returns true if a key code physically resides on the left side of the keyboard.
 */
export function isLeftSideKey(code: string): boolean {
  const leftKeys = new Set([
    'Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5',
    'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT',
    'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG',
    'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB',
    'IntlBackslash', 'Tab', 'ShiftLeft', 'AltLeft', 'ControlLeft',
  ]);
  return leftKeys.has(code);
}