import { useEffect } from 'react';
import type { AudioEventsOptions } from '@/lib/types/audio-events-options';

/**
 * Loads the current track's source (without autoplaying) and wires the
 * `<audio>` element's events back into player state. Skips loading when the
 * track was already started imperatively, so a play() begun inside a user
 * gesture is not interrupted.
 */
export function useAudioEvents({
  audioRef,
  source,
  songs,
  current,
  setCurrent,
  setProgress,
  setDuration,
  setIsPlaying,
}: AudioEventsOptions): void {
  const { isLoaded, markLoaded, forget, isStale, reload } = source;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const url = songs[current]?.url;
    if (!url) return;

    if (!isLoaded(url)) {
      setProgress(0);
      setIsPlaying(false);
      audio.src = url; // assigning src starts the load on its own
      markLoaded(url);
    }

    const onTimeUpdate = () => setProgress(audio.currentTime);
    const onLoadedMetadata = () => setDuration(audio.duration);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    // A stall on an expired URL never recovers by itself, so fetch a fresh
    // one and carry on from the same spot.
    const onStalled = () => {
      if (audio.paused || !isStale()) return;
      reload(audio, url);
      audio.play().catch(() => {});
    };
    const onError = () => {
      setIsPlaying(false);
      forget(); // allow the next attempt to reload from scratch
    };
    const onEnded = () => {
      if (songs.length <= 1) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
        return;
      }
      // Auto-advance. play() is allowed here because the element already had
      // user-initiated playback, so this counts as continuation.
      const nextIdx = (current + 1) % songs.length;
      const nextUrl = songs[nextIdx]?.url;
      if (nextUrl) {
        audio.src = nextUrl;
        markLoaded(nextUrl);
        audio.play().catch(() => {});
      }
      setCurrent(nextIdx);
    };

    const listeners: [string, () => void][] = [
      ['timeupdate', onTimeUpdate],
      ['loadedmetadata', onLoadedMetadata],
      ['play', onPlay],
      ['pause', onPause],
      ['stalled', onStalled],
      ['error', onError],
      ['ended', onEnded],
    ];
    for (const [type, fn] of listeners) audio.addEventListener(type, fn);

    return () => {
      for (const [type, fn] of listeners) audio.removeEventListener(type, fn);
    };
  }, [
    audioRef,
    songs,
    current,
    isLoaded,
    markLoaded,
    forget,
    isStale,
    reload,
    setCurrent,
    setProgress,
    setDuration,
    setIsPlaying,
  ]);
}
