import { useContext } from 'react';
import { AudioContext } from '@/context/audio-context';

/** The shared player. Throws outside `AudioProvider` so a missing wrapper fails loudly. */
export const useAudio = () => {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return ctx;
};
