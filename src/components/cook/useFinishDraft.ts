import { useCallback, useEffect, useState } from "react";

/** The photo, rating and note given so far. Kept above the finish screens, so going back to the steps doesn't lose them. */
export function useFinishDraft() {
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [rating, setRating] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    const url = photo?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [photo]);

  const takePhoto = useCallback((blob: Blob) => setPhoto({ blob, url: URL.createObjectURL(blob) }), []);
  return { photo, takePhoto, rating, setRating, note, setNote };
}

export type FinishDraft = ReturnType<typeof useFinishDraft>;
