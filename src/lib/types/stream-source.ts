/** Bookkeeping for the source loaded into the player's `<audio>` element. */
export interface StreamSource {
  /** Whether `url` is the source the element was last given. */
  isLoaded: (url: string) => boolean;
  /** Records `url` as loaded, as of now. */
  markLoaded: (url: string) => void;
  /** Forgets the loaded source so the next attempt loads from scratch. */
  forget: () => void;
  /** Whether the loaded source's signed URL is old enough to have expired. */
  isStale: () => boolean;
  /** Re-resolves `url` for a freshly signed URL, resuming where it was. */
  reload: (audio: HTMLAudioElement, url: string) => void;
}
