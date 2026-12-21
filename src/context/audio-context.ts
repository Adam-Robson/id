import { createContext } from 'react';
import type { AudioProviderType } from '@/lib/types/audio-provider';

/** Player state shared by `AudioProvider` and read through `useAudio`. */
export const AudioContext = createContext<AudioProviderType | null>(null);
