import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SoundSettingsState } from '../audio/engine';

export interface AppSettingsState extends SoundSettingsState {
  activePresetId: string;
  labelMode: 'keys' | 'notes' | 'none';
  // Actions
  setMasterVolume: (val: number) => void;
  setReverbPreset: (val: SoundSettingsState['reverbPreset']) => void;
  setRoomMix: (val: number) => void;
  setBrightnessDb: (val: number) => void;
  setWarmthDb: (val: number) => void;
  setStereoWidth: (val: number) => void;
  setDynamicsExponent: (val: number) => void;
  setReleaseMultiplier: (val: number) => void;
  setSympatheticResonance: (val: number) => void;
  setPedalDepth: (val: number) => void;
  setHumanise: (val: boolean) => void;
  setMechanics: (val: boolean) => void;
  setTuningA4: (val: number) => void;
  setTranspose: (val: number) => void;
  setOctave: (val: number) => void;
  setActivePresetId: (id: string) => void;
  setLabelMode: (mode: 'keys' | 'notes' | 'none') => void;
  resetSoundDefaults: () => void;
}

const defaultSoundSettings: SoundSettingsState = {
  masterVolume: 0.8,
  reverbPreset: 'Hall',
  roomMix: 0.18,
  brightnessDb: 0,
  warmthDb: 0,
  stereoWidth: 1.1,
  dynamicsExponent: 1.7,
  releaseMultiplier: 1.0,
  sympatheticResonance: 0.3,
  pedalDepth: 1.0,
  humanise: true,
  mechanics: true,
  tuningA4: 440,
  transpose: 0,
  octave: 0,
};

export const useSettingsStore = create<AppSettingsState>()(
  persist(
    (set) => ({
      ...defaultSoundSettings,
      activePresetId: 'preset-two-manual',
      labelMode: 'keys',

      setMasterVolume: (val) => set({ masterVolume: val }),
      setReverbPreset: (val) => set({ reverbPreset: val }),
      setRoomMix: (val) => set({ roomMix: val }),
      setBrightnessDb: (val) => set({ brightnessDb: val }),
      setWarmthDb: (val) => set({ warmthDb: val }),
      setStereoWidth: (val) => set({ stereoWidth: val }),
      setDynamicsExponent: (val) => set({ dynamicsExponent: val }),
      setReleaseMultiplier: (val) => set({ releaseMultiplier: val }),
      setSympatheticResonance: (val) => set({ sympatheticResonance: val }),
      setPedalDepth: (val) => set({ pedalDepth: val }),
      setHumanise: (val) => set({ humanise: val }),
      setMechanics: (val) => set({ mechanics: val }),
      setTuningA4: (val) => set({ tuningA4: val }),
      setTranspose: (val) => set({ transpose: val }),
      setOctave: (val) => set({ octave: val }),
      setActivePresetId: (id) => set({ activePresetId: id }),
      setLabelMode: (mode) => set({ labelMode: mode }),
      resetSoundDefaults: () => set({ ...defaultSoundSettings }),
    }),
    {
      name: 'ivory.settings.v1',
      version: 1,
      migrate: (persistedState) => persistedState as AppSettingsState,
    }
  )
);