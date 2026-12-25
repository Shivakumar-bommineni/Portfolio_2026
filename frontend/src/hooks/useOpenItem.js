import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Opens the item from ?open=<id> once its list is loaded, then takes it out of the address. */
export default function useOpenItem(items, onOpen) {
  const [params, setParams] = useSearchParams();
  const id = params.get('open');
  const open = useRef(onOpen);
  open.current = onOpen;

  useEffect(() => {
    const item = id && items.find((x) => String(x.id) === id);
    if (!item) return;
    open.current(item);
    setParams((old) => { const next = new URLSearchParams(old); next.delete('open'); return next; }, { replace: true });
  }, [id, items, setParams]);
}
