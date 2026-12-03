import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { startLargo, type LibraryDebug } from './LibrarySequence';

const LibrarySequence = dynamic(() => import('./LibrarySequence'), { ssr: false });

export default function LibraryLauncher() {
  const [audio, setAudio] = useState<HTMLAudioElement | null | undefined>(undefined);
  const [debug, setDebug] = useState<LibraryDebug | undefined>(undefined);

  // ?library=<seconds>[&freeze] opens straight into the sequence, silently, for review.
  // &render hands the clock to window.__lib so a script can film it frame by frame;
  // &scale=<0.28..0.8> pins the scene resolution for that film instead of the default.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const at = q.get('library');
    if (at === null) return;
    setDebug({ t: Number(at) || 0, freeze: q.has('freeze'), render: q.has('render'), scale: Number(q.get('scale')) || undefined });
    setAudio(null);
  }, []);

  const open = useCallback(() => setAudio(startLargo()), []);
  const close = useCallback(() => { setAudio(undefined); setDebug(undefined); }, []);

  useEffect(() => {
    if (audio !== undefined) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /input|textarea|select/i.test(target.tagName)) return;
      if (e.key === 'l' || e.key === 'L') open();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [audio, open]);

  return (
    <>
      <button type="button" className="library-launch" onClick={open} aria-label="Play The Library, scenes from favorite books (L)">
        The Library <span aria-hidden>✦</span>
      </button>
      {audio !== undefined && <LibrarySequence audio={audio} onClose={close} debug={debug} />}
    </>
  );
}
