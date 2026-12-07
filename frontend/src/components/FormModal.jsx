import { useEffect, useState } from 'react';
import api, { errorMessage, fieldErrors } from '../api/client';
import { ErrorAlert, Modal, Spinner } from './ui';
import { useToast } from './Toast';
import { t, tText } from '../i18n';
const tx = (v) => (typeof v === 'string' ? tText(v) : v);

/**
 * Config-driven create/edit form.
 * fields: [{ name, label, type: text|email|password|number|date|datetime-local|select|textarea|checkbox,
 *            required, options:[{value,label}], min, max, step, placeholder, help, full, show?(values) }]
 * Submits to `url` with `method`; `transform(values)` converts form values to the request body.
 */
export default function FormModal({ open, title, fields, initial = {}, url, method = 'post', transform, onClose, onSaved, submitText = 'Save', size = 'md', children }) {
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (open) {
      const v = {};
      fields.forEach((f) => { v[f.name] = initial[f.name] ?? (f.type === 'checkbox' ? false : ''); });
      setValues(v);
      setErrors({});
      setServerError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const validate = () => {
    const e = {};
    fields.forEach((f) => {
      if (f.show && !f.show(values)) return;
      const v = values[f.name];
      if (f.required && (v === '' || v == null)) e[f.name] = t('This field is required');
      else if (f.type === 'number' && v !== '' && v != null) {
        if (isNaN(Number(v))) e[f.name] = t('Must be a number');
        else if (f.min != null && Number(v) < f.min) e[f.name] = t('Must be at least {n}', { n: f.min });
        else if (f.max != null && Number(v) > f.max) e[f.name] = t('Must be at most {n}', { n: f.max });
      } else if (f.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) e[f.name] = t('Enter a valid email');
      else if (f.minLength && v && String(v).length < f.minLength) e[f.name] = t('At least {n} characters', { n: f.minLength });
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setServerError('');
    try {
      const clean = {};
      fields.forEach((f) => {
        const v = values[f.name];
        clean[f.name] = v === '' ? null : f.type === 'number' && v != null ? Number(v) : v;
      });
      const body = transform ? transform(clean) : clean;
      const res = await api[method](url, body);
      toast(t('Saved successfully'));
      onSaved?.(res.data);
      onClose();
    } catch (err) {
      setServerError(errorMessage(err));
      setErrors(fieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title={tx(title)} onClose={onClose} size={size}>
      <form onSubmit={submit} noValidate>
        <ErrorAlert message={serverError} />
        {children}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields.filter((f) => !f.show || f.show(values)).map((f) => (
            <div key={f.name} className={f.full || f.type === 'textarea' ? 'sm:col-span-2' : ''}>
              {f.type === 'checkbox' ? (
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" checked={!!values[f.name]} onChange={(e) => set(f.name, e.target.checked)} />
                  {tx(f.label)}
                </label>
              ) : (
                <>
                  <label className="label" htmlFor={`f-${f.name}`}>{tx(f.label)}{f.required && <span className="text-red-500"> *</span>}</label>
                  {f.type === 'select' ? (
                    <select id={`f-${f.name}`} className={`input ${errors[f.name] ? 'input-error' : ''}`} value={values[f.name] ?? ''}
                      onChange={(e) => { set(f.name, e.target.value); f.onChange?.(e.target.value, set); }} disabled={f.disabled}>
                      <option value="">{tx(f.placeholder || 'Select...')}</option>
                      {(typeof f.options === 'function' ? f.options(values) : f.options || []).map((o) => <option key={o.value} value={o.value}>{tx(o.label)}</option>)}
                    </select>
                  ) : f.type === 'textarea' ? (
                    <textarea id={`f-${f.name}`} rows={3} className={`input ${errors[f.name] ? 'input-error' : ''}`} value={values[f.name] ?? ''} placeholder={tx(f.placeholder)} onChange={(e) => set(f.name, e.target.value)} />
                  ) : (
                    <input id={`f-${f.name}`} type={f.type || 'text'} className={`input ${errors[f.name] ? 'input-error' : ''}`} value={values[f.name] ?? ''}
                      min={f.min} max={f.max} step={f.step || (f.type === 'number' ? 'any' : undefined)} placeholder={tx(f.placeholder)} disabled={f.disabled}
                      onChange={(e) => set(f.name, e.target.value)} />
                  )}
                </>
              )}
              {errors[f.name] ? <p className="mt-1 text-xs text-red-600">{tx(errors[f.name])}</p> : f.help && <p className="mt-1 text-xs text-slate-500">{tx(f.help)}</p>}
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>{t('Cancel')}</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />}{tx(submitText)}</button>
        </div>
      </form>
    </Modal>
  );
}
