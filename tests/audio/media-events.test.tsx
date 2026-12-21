import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STREAM_URL_REFRESH_MS } from '@/lib/constants/stream-url';
import { audioEl, fire, setup } from '../helpers/audio-player';
import { fakeMediaElement } from '../helpers/media';
import { SONGS } from '../helpers/songs';

let media: ReturnType<typeof fakeMediaElement>;

beforeEach(() => {
  media = fakeMediaElement();
});

describe('media events', () => {
  it('tracks progress and duration', () => {
    const { result } = setup();
    media.state.duration = 185;
    fire('loadedmetadata');
    media.setCurrentTime(61.7);
    fire('timeupdate');

    expect(result.current.duration).toBe(185);
    expect(result.current.progress).toBe(61.7);
  });

  it('auto-advances to the next track when one ends', () => {
    const { result } = setup();
    act(() => result.current.playAt(1));

    fire('ended');

    expect(result.current.current).toBe(2);
    expect(audioEl().getAttribute('src')).toBe(SONGS[2].url);
    expect(media.play).toHaveBeenCalledTimes(2);
  });

  it('wraps to the first track after the last one ends', () => {
    const { result } = setup();
    act(() => result.current.playAt(2));
    fire('ended');
    expect(result.current.current).toBe(0);
  });

  it('loops a single-track catalog from the start', () => {
    const { result } = setup(SONGS.slice(0, 1));
    act(() => result.current.togglePlay());
    media.setCurrentTime(200);

    fire('ended');

    expect(result.current.current).toBe(0);
    expect(audioEl().currentTime).toBe(0);
    expect(media.play).toHaveBeenCalledTimes(2);
  });

  it('stops playing on error and reloads on the next attempt', () => {
    const { result } = setup();
    act(() => result.current.togglePlay());
    expect(result.current.isPlaying).toBe(true);

    media.state.paused = true;
    fire('error');
    expect(result.current.isPlaying).toBe(false);

    // Error cleared the loaded-source marker, so play must reload.
    act(() => result.current.togglePlay());
    expect(media.load).toHaveBeenCalledTimes(1);
    expect(result.current.isPlaying).toBe(true);
  });
});

describe('expiring stream URLs', () => {
  // The element reuses the signed URL it was redirected to, so once that
  // expires it plays its buffer and then stalls with no error.
  const later = () =>
    vi
      .spyOn(Date, 'now')
      .mockReturnValue(Date.now() + STREAM_URL_REFRESH_MS + 1);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('re-resolves a stale source before playing, keeping its position', () => {
    const { result } = setup();
    media.setCurrentTime(42);
    later();

    act(() => result.current.togglePlay());

    expect(media.load).toHaveBeenCalledTimes(1);
    expect(media.play).toHaveBeenCalledTimes(1);
    media.setCurrentTime(0);
    fire('loadedmetadata');
    expect(audioEl().currentTime).toBe(42);
  });

  it('recovers from a stall on a stale source while playing', () => {
    const { result } = setup();
    act(() => result.current.togglePlay());
    const srcSet = vi.spyOn(HTMLMediaElement.prototype, 'src', 'set');
    later();

    fire('stalled');

    expect(srcSet).toHaveBeenCalledWith(SONGS[0].url);
    expect(media.play).toHaveBeenCalledTimes(2);
  });

  it('leaves an ordinary network stall alone', () => {
    const { result } = setup();
    act(() => result.current.togglePlay());
    const srcSet = vi.spyOn(HTMLMediaElement.prototype, 'src', 'set');

    fire('stalled');

    expect(srcSet).not.toHaveBeenCalled();
    expect(media.play).toHaveBeenCalledTimes(1);
  });
});
