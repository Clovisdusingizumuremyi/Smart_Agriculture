import { useState } from 'react';
import api, { errorMessage } from '../api/client';
import { useToast } from './Toast';

/** Shared state for "create / edit / delete" flows on list pages. */
export function useCrud(reload) {
  const [form, setForm] = useState(null);       // { mode:'create'|'edit', row }
  const [confirm, setConfirm] = useState(null); // { url, message }
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(confirm.url);
      toast('Deleted');
      setConfirm(null);
      reload?.();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return { form, setForm, confirm, setConfirm, busy, remove };
}
