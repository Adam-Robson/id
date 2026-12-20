import { act, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { audioEl, fire, renderPlayer, setup } from '../helpers/audio-player';
import { fakeMediaElement } from '../helpers/media';
import { SONGS } from '../helpers/songs';

let media: ReturnType<typeof fakeMediaElement>;

beforeEach(() => {
  media = fakeMediaElement();
});

describe('togglePlay', () => {
  it('plays then pauses the loaded track', () => {
    const { result } = setup();

    act(() => result.current.togglePlay());
    expect(media.play).toHaveBeenCalledTimes(1);
    expect(result.current.isPlaying).toBe(true);

    act(() => result.current.togglePlay());
    expect(media.pause).toHaveBeenCalledTimes(1);
    expect(result.current.isPlaying).toBe(false);
  });

  it('does not reload a healthy, already-loaded source', () => {
    const { result } = setup();
    act(() => result.current.togglePlay());
    expect(media.load).not.toHaveBeenCalled();
  });

  it('reloads the source before playing when the element has errored', () => {
    const { result } = setup();
    media.state.error = { code: 2 } as MediaError;

    act(() => result.current.togglePlay());

    expect(media.load).toHaveBeenCalledTimes(1);
    expect(media.load.mock.invocationCallOrder[0]).toBeLessThan(
      media.play.mock.invocationCallOrder[0],
    );
    expect(audioEl().getAttribute('src')).toBe(SONGS[0].url);
  });

  it('reloads when the element has no data yet', () => {
    const { result } = setup();
    media.state.readyState = 0;
    act(() => result.current.togglePlay());
    expect(media.load).toHaveBeenCalledTimes(1);
  });

  it('swallows a rejected play() (e.g. autoplay blocked)', async () => {
    const { result } = setup();
    media.play.mockImplementationOnce(() =>
      Promise.reject(new DOMException('blocked', 'NotAllowedError')),
    );
    act(() => result.current.togglePlay());
    // Let the rejection settle; an unhandled one would fail the run.
    await act(async () => {});
    expect(result.current.isPlaying).toBe(false);
  });
});

describe('playAt', () => {
  it('switches to and plays a different track', () => {
    const { result } = setup();

    act(() => result.current.playAt(2));

    expect(result.current.current).toBe(2);
    expect(audioEl().getAttribute('src')).toBe(SONGS[2].url);
    expect(media.play).toHaveBeenCalledTimes(1);
    expect(result.current.isPlaying).toBe(true);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Now playing: Closing from Second',
    );
  });

  it('does not call load() when switching, so play() is not aborted', () => {
    const { result } = setup();
    act(() => result.current.playAt(1));
    expect(media.load).not.toHaveBeenCalled();
  });

  it('does not interrupt the newly started track when the effect re-runs', () => {
    const { result } = setup();
    act(() => result.current.playAt(1));
    // The sync effect ran for current=1; it must not have reset playback.
    expect(result.current.isPlaying).toBe(true);
    expect(media.pause).not.toHaveBeenCalled();
  });

  it('resets progress when switching tracks', () => {
    const { result } = setup();
    media.setCurrentTime(42);
    fire('timeupdate');
    expect(result.current.progress).toBe(42);

    act(() => result.current.playAt(1));
    expect(result.current.progress).toBe(0);
  });

  it('toggles pause/play when the current track is chosen again', () => {
    const { result } = setup();

    act(() => result.current.playAt(0));
    expect(result.current.isPlaying).toBe(true);

    act(() => result.current.playAt(0));
    expect(media.pause).toHaveBeenCalledTimes(1);
    expect(result.current.isPlaying).toBe(false);
    expect(result.current.current).toBe(0);
  });
});

describe('next / prev', () => {
  it('advances and wraps to the start', () => {
    const { result } = setup();
    act(() => result.current.next());
    expect(result.current.current).toBe(1);
    act(() => result.current.next());
    act(() => result.current.next());
    expect(result.current.current).toBe(0);
    expect(media.play).toHaveBeenCalledTimes(3);
  });

  it('goes back and wraps to the end', () => {
    const { result } = setup();
    act(() => result.current.prev());
    expect(result.current.current).toBe(SONGS.length - 1);
    expect(audioEl().getAttribute('src')).toBe(SONGS.at(-1)?.url);
  });

  it('does nothing with an empty catalog', () => {
    const { result } = renderPlayer();
    act(() => result.current.next());
    act(() => result.current.prev());
    expect(result.current.current).toBe(0);
    expect(media.play).not.toHaveBeenCalled();
  });
});
