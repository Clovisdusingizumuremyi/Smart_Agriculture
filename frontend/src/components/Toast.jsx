import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { tText as t } from '../i18n';

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, type = 'success') => {
    const id = Math.random();
    setToasts((list) => [...list, { id, message: typeof message === 'string' ? t(message) : message, type }]);
    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 4000);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
        {toasts.map((tt) => (
          <div key={tt.id} role="status"
            className={`flex items-start gap-3 rounded-lg border bg-white p-3 shadow-lg ${tt.type === 'error' ? 'border-red-200' : 'border-brand-200'}`}>
            {tt.type === 'error' ? <AlertTriangle className="h-5 w-5 shrink-0 text-red-500" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-600" />}
            <p className="flex-1 text-sm text-slate-700">{tt.message}</p>
            <button onClick={() => setToasts((x) => x.filter((y) => y.id !== tt.id))} className="text-slate-400 hover:text-slate-600" aria-label={t('Dismiss')}><X className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
