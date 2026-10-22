# IVORY — Grand Piano Instrument

> A concert grand piano engineered specifically for the MacBook Air M4 (US ANSI) keyboard.
> Built with custom Web Audio DSP, zero React re-render audio hot-paths, procedural impulse response reverberation, and an Awwwards Site-of-the-Day WebGL visual architecture.

---

## 1. Architectural Highlights

- **Custom Web Audio DSP Engine**: Zero external audio libraries (no Tone.js, Howler, or soundfonts). Hand-crafted multi-stage signal chain:
  - 28 Hz HighPass subsonic rumble filter
  - 110 Hz LowShelf warmth stage
  - 280 Hz mud-reduction notch
  - 3.2 kHz presence boost
  - 9 kHz high-shelf air control
  - Glue dynamics compression
  - Mid/Side stereo widening stage
  - Procedural IR dual-convolver crossfading reverb
  - Master brickwall limiter & Analyser
- **Zero-Latency Keyboard Pipeline**: Keystroke handlers reside outside React. Keydown executes `source.start()` synchronously on the Web Audio timeline. Zero promises, zero GC allocations in the performance path.
- **Mac Keyboard Realities**:
  - Exact stored MIDI state at `keydown` released at `keyup` (immune to octave and modifier switches mid-hold).
  - Native Meta (Command) key release guard (prevents keyup swallowing on macOS).
  - Safe lockout of CapsLock, Fn, and F1–F12 hardware media controls.
  - Automatic panic on window blur, visibility change, and Escape.
- **Procedural Acoustic Reverb**: 100% mathematical generation of stereo impulse responses with pre-delay, discrete early reflection taps, exponential energy decay, and recursive high-frequency air damping.

---

## 2. Presets & Playability

### Preset A: "Pianist (Two-Manual)" (Default)
Exploits the physical stagger of MacBook keycaps where number and upper letter rows sit between home keys just like black keys on a piano:
- **Lower Manual (C3–E4)**: White keys `Z X C V B N M , . /` | Black keys `S D G H J L ;`
- **Upper Manual (C4–A5)**: White keys `Q W E R T Y U I O P [ ] \` | Black keys `2 3 5 6 7 9 0 = delete`
- **Octave Controls**: `AltLeft` held (momentary 8vb), `AltRight` held (momentary 8va). `ArrowLeft` / `ArrowRight` (Lower manual latch), `ArrowDown` / `ArrowUp` (Upper manual latch).
- **Pedals & Dynamics**: `Space` (Sustain), `Tab` (Soft Pedal / Una Corda), `Backquote` (Sostenuto), `Shift` (Accent +24 velocity).

### Preset B: "Full-Span 61 (Virtual-Piano Compatible)"
All 61 keys directly reachable across 4 sequential keyboard rows (Middle C on `T`). Hand-aware Shift pairing allows independent pinky control of chromatic sharps.

### Preset C: "Chord Pads (Songwriter)"
- `Q–U`: Diatonic triads (I–VII) with bass root at -12.
- `A–J`: Diatonic 7th chords with pianist voicing and bass root at -24.
- `Z–M`: Single bass roots.
- `1–7`: Melody leads in octave 5.

---

## 3. Self-Hosting Samples

IVORY attempts to load samples from `./samples/` first, falling back to Tone.js Salamander CDN.
To run 100% offline or self-host:
1. Download the 23 Salamander Grand mp3 files (`A1.mp3`, `C2.mp3`, ..., `Ds7.mp3`) from the Tone.js audio repository.
2. Place all 23 files into `public/samples/`.
3. Run `npm run build`.

---

## 4. Renaming the Brand

To rename the instrument, edit a single constant in `src/config.ts`:
```typescript
export const BRAND = 'IVORY'; // Derives display typography, 8-bit glyphs, and audio tags