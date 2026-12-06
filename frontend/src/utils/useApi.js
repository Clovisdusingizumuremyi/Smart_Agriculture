import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api/client';

/** Loads GET data with loading/error state; call reload() after mutations. */
export function useApi(url, { initial = null, skip = false } = {}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(!skip);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!url || skip) { setLoading(false); return; }
    setLoading(true);
    setError('');
    try {
      const res = await api.get(url);
      setData(res.data);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [url, skip]);

  useEffect(() => { reload(); }, [reload]);

  return { data, setData, loading, error, reload };
}
