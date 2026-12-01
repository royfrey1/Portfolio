import { useEffect, useState } from 'react';

// Ancho de un elemento, actualizado con ResizeObserver (0 hasta la primera medición)
export default function useElementWidth(ref) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => {
      setWidth(Math.round(entry.contentRect.width));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);

  return width;
}
