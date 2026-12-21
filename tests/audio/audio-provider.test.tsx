import { act, render, renderHook, screen } from '@testing-library/react';
import type { ChangeEvent } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import SongCatalog from '@/components/song-catalog';
import { AudioProvider } from '@/context/audio-provider';
import { useAudio } from '@/lib/hooks/use-audio';
import { audioEl, renderPlayer, setup } from '../helpers/audio-player';
import { fakeMediaElement } from '../helpers/media';
import { SONGS } from '../helpers/songs';

let media: ReturnType<typeof fakeMediaElement>;

beforeEach(() => {
  media = fakeMediaElement();
});

describe('useAudio', () => {
  it('throws outside an AudioProvider', () => {
    expect(() => renderHook(() => useAudio())).toThrow(
      'useAudio must be used within an AudioProvider',
    );
  });
});

describe('AudioProvider', () => {
  it('renders no audio element until songs are loaded', () => {
    const { result } = renderPlayer();
    expect(document.querySelector('audio')).toBeNull();
    expect(result.current.songsLoaded).toBe(false);
  });

  it('loads the first track without autoplaying', () => {
    const { result } = setup();
    expect(result.current.songsLoaded).toBe(true);
    expect(result.current.current).toBe(0);
    expect(result.current.isPlaying).toBe(false);
    expect(audioEl().getAttribute('src')).toBe(SONGS[0].url);
    expect(media.play).not.toHaveBeenCalled();
  });

  it('keeps the first catalog it is given', () => {
    const { result } = setup();
    act(() => result.current.setSongs(SONGS.slice(1)));
    expect(result.current.songs).toEqual(SONGS);
  });

  it('announces the current track to screen readers', () => {
    setup();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Now playing: Opening from First',
    );
  });

  it('seeks the element and progress', () => {
    const { result } = setup();
    act(() =>
      result.current.seek({
        target: { value: '90' },
      } as ChangeEvent<HTMLInputElement>),
    );
    expect(audioEl().currentTime).toBe(90);
    expect(result.current.progress).toBe(90);
  });

  // Components format times through the context, so it must hand out the
  // same formatter the rest of the app uses.
  it('formats times for its consumers', () => {
    const { result } = setup();
    expect(result.current.fmt(61)).toBe('1:01');
  });

  it('removes its listeners on unmount', () => {
    const { unmount } = render(
      <AudioProvider>
        <SongCatalog songs={SONGS} />
      </AudioProvider>,
    );
    const el = audioEl();
    unmount();
    el.dispatchEvent(new Event('ended'));
    expect(media.play).not.toHaveBeenCalled();
  });
});
