import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from '../utils/toast';
import { errorText } from '../utils/apiError';

/**
 * Loads data for a page and keeps track of loading / error.
 *   const { loading, error, reload } = useLoader(() => api.getAll(), (res) => setItems(res.data.items));
 * A failed first load gives `error` and tries again when the server is back. If data is already
 * on screen it stays there and a short message is shown instead.
 */
export default function useLoader(fetcher, apply, deps = [], { enabled = true } = {}) {
  const [state, setState] = useState({ loading: enabled, error: null });
  const run = useRef(0);
  const hasData = useRef(false);
  const fns = useRef({});
  fns.current = { fetcher, apply };

  const reload = useCallback(async () => {
    const id = ++run.current;
    setState({ loading: true, error: null });
    try {
      const res = await fns.current.fetcher();
      if (id !== run.current) return;
      fns.current.apply(res);
      hasData.current = true;
      setState({ loading: false, error: null });
    } catch (err) {
      if (id !== run.current) return;
      if (hasData.current) {
        toast(errorText(err, "Couldn't refresh the list. Showing what was loaded before."));
        setState({ loading: false, error: null });
      } else setState({ loading: false, error: err });
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    reload();
    return () => { run.current += 1; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, reload, ...deps]);

  useEffect(() => {
    if (!state.error) return undefined;
    window.addEventListener('app:backend-up', reload);
    return () => window.removeEventListener('app:backend-up', reload);
  }, [state.error, reload]);

  return { ...state, reload };
}
