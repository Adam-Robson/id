import type { Song } from '@/lib/types/song';

export interface NowPlayingProps {
  /** The selected track, or undefined before any songs are loaded. */
  song?: Song;
}
