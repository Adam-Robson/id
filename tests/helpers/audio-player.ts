import { act, renderHook } from '@testing-library/react';
import { AudioProvider } from '@/context/audio-provider';
import { useAudio } from '@/lib/hooks/use-audio';
import type { Song } from '@/lib/types/song';
import { SONGS } from './songs';

/** The player's `<audio>` element; throws if it has not rendered yet. */
export const audioEl = () => {
  const el = document.querySelector('audio');
  if (!el) throw new Error('audio element not rendered');
  return el;
};

/** Dispatches a media event on the player's element, as the browser would. */
export const fire = (type: string) =>
  act(() => {
    audioEl().dispatchEvent(new Event(type));
  });

/** Renders the provider with no catalog loaded. */
export const renderPlayer = () =>
  renderHook(() => useAudio(), { wrapper: AudioProvider });

/** Renders the provider and loads the given catalog. */
export function setup(songs: Song[] = SONGS) {
  const hook = renderPlayer();
  act(() => hook.result.current.setSongs(songs));
  return hook;
}
