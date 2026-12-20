import type { RefObject } from 'react';
import type { Song } from '@/lib/types/song';
import type { StreamSource } from '@/lib/types/stream-source';

/** What `useAudioEvents` needs to keep the player in step with its element. */
export interface AudioEventsOptions {
  audioRef: RefObject<HTMLAudioElement | null>;
  source: StreamSource;
  songs: Song[];
  current: number;
  setCurrent: (idx: number) => void;
  setProgress: (seconds: number) => void;
  setDuration: (seconds: number) => void;
  setIsPlaying: (playing: boolean) => void;
}
