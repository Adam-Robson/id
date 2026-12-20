import type { NowPlayingProps } from '@/lib/types/now-playing.props';
import '@/components/styles/now-playing.css';

/** Announces the selected track to screen readers whenever it changes. */
export default function NowPlaying({ song }: NowPlayingProps) {
  return (
    <output aria-live='polite' className='now-playing'>
      {song ? `Now playing: ${song.title} from ${song.album}` : ''}
    </output>
  );
}
