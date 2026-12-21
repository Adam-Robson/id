import { useCallback, useMemo, useRef } from 'react';
import { STREAM_URL_REFRESH_MS } from '@/lib/constants/stream-url';
import type { StreamSource } from '@/lib/types/stream-source';

/**
 * Tracks which source the player's `<audio>` element holds, and since when.
 *
 * Knowing the loaded URL lets the player skip reloading (and interrupting) a
 * track it just started inside a user gesture. Knowing when it was loaded
 * matters because the element keeps reusing the signed R2 URL that
 * /api/stream redirected it to, which eventually expires — after that it
 * plays whatever it buffered, then stalls without an error.
 */
export function useStreamSource(): StreamSource {
  const loadedSrcRef = useRef('');
  const loadedAtRef = useRef(0);

  const isLoaded = useCallback(
    (url: string) => loadedSrcRef.current === url,
    [],
  );

  const markLoaded = useCallback((url: string) => {
    loadedSrcRef.current = url;
    loadedAtRef.current = Date.now();
  }, []);

  const forget = useCallback(() => {
    loadedSrcRef.current = '';
  }, []);

  const isStale = useCallback(
    () => Date.now() - loadedAtRef.current > STREAM_URL_REFRESH_MS,
    [],
  );

  const reload = useCallback(
    (audio: HTMLAudioElement, url: string) => {
      const resumeAt = audio.currentTime;
      audio.src = url;
      markLoaded(url);
      if (resumeAt > 0) {
        audio.addEventListener(
          'loadedmetadata',
          () => {
            audio.currentTime = resumeAt;
          },
          { once: true },
        );
      }
    },
    [markLoaded],
  );

  return useMemo(
    () => ({ isLoaded, markLoaded, forget, isStale, reload }),
    [isLoaded, markLoaded, forget, isStale, reload],
  );
}
