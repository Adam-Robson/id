'use client';

import { useCallback, useRef, useState } from 'react';
import NowPlaying from '@/components/now-playing';
import { AudioContext } from '@/context/audio-context';
import { useAudioEvents } from '@/lib/hooks/use-audio-events';
import { useStreamSource } from '@/lib/hooks/use-stream-source';
import type { Song } from '@/lib/types/song';
import { formatTime } from '@/lib/utils/format-time';

export const AudioProvider = ({ children }: { children: React.ReactNode }) => {
  const songRef = useRef<HTMLAudioElement | null>(null);
  const source = useStreamSource();
  const { isLoaded, markLoaded, isStale, reload } = source;
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [songs, setSongsState] = useState<Song[]>([]);
  const [current, setCurrent] = useState(0);
  const songsLoaded = songs.length > 0;

  // Only set songs if not already loaded (prevents resetting on re-mount of home page)
  const setSongs = useCallback((incoming: Song[]) => {
    setSongsState((prev) => {
      if (prev.length > 0) return prev;
      return incoming;
    });
  }, []);

  // Switch to a track and start playback. Must be called from within a user
  // gesture (click) so the play() is allowed by browser autoplay policies —
  // Safari in particular blocks any play() not tied to a live gesture.
  const switchTo = useCallback(
    (idx: number) => {
      const audio = songRef.current;
      const url = songs[idx]?.url;
      if (audio && url) {
        // Assigning src already starts the load — calling load() too would
        // reset it and abort the play() below. Only force load() to recover
        // from an error on the same source.
        if (!isLoaded(url)) {
          audio.src = url;
          markLoaded(url);
        } else if (isStale()) {
          // Re-resolve for a freshly signed URL (assigning src reloads).
          audio.src = url;
          markLoaded(url);
        } else if (audio.error) {
          audio.load();
        }
        setProgress(0);
        audio.play().catch(() => {});
      }
      setCurrent(idx);
    },
    [songs, isLoaded, markLoaded, isStale],
  );

  const prev = useCallback(() => {
    if (!songs.length) return;
    switchTo((current - 1 + songs.length) % songs.length);
  }, [current, songs.length, switchTo]);

  const next = useCallback(() => {
    if (!songs.length) return;
    switchTo((current + 1) % songs.length);
  }, [current, songs.length, switchTo]);

  const togglePlay = useCallback(() => {
    const audio = songRef.current;
    if (!audio) return;
    if (audio.paused) {
      const url = songs[current]?.url;
      // Recover if the element errored or lost its source — calling play() on
      // an errored element just rejects, so reset the source and reload first.
      // Also refresh a source that's been sitting long enough for its signed
      // URL to be near expiry, or playback would stop after the buffered bit.
      if (
        url &&
        (audio.error || !isLoaded(url) || audio.readyState === 0 || isStale())
      ) {
        reload(audio, url);
        audio.load();
      }
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [current, songs, isLoaded, isStale, reload]);

  const playAt = useCallback(
    (idx: number) => {
      if (idx === current) {
        // Same track already selected — toggle pause/play.
        togglePlay();
        return;
      }
      switchTo(idx);
    },
    [current, switchTo, togglePlay],
  );

  const seek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!songRef.current) return;
    songRef.current.currentTime = Number(e.target.value);
    setProgress(Number(e.target.value));
  }, []);

  useAudioEvents({
    audioRef: songRef,
    source,
    songs,
    current,
    setCurrent,
    setProgress,
    setDuration,
    setIsPlaying,
  });

  return (
    <AudioContext.Provider
      value={{
        isPlaying,
        togglePlay,
        seek,
        progress,
        duration,
        fmt: formatTime,
        songs,
        setSongs,
        current,
        playAt,
        songsLoaded,
        prev,
        next,
      }}
    >
      <NowPlaying song={songs[current]} />

      {songsLoaded && (
        <audio ref={songRef} preload='metadata'>
          <track kind='captions' />
        </audio>
      )}
      {children}
    </AudioContext.Provider>
  );
};
