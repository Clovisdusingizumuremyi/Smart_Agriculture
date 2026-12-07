import { useEffect, useRef, useState } from 'react';
import { Check, Globe, Languages, X } from 'lucide-react';
import { LANGUAGES, detectBrowserLanguage, useI18n } from './index';

/** Globe button with a menu: English / Kinyarwanda / Français. tone="light" for dark backgrounds. */
export function LanguageSwitcher({ tone = 'dark', compact = false }) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const active = LANGUAGES.find((l) => l.code === lang);
  const btn = tone === 'light' ? 'text-white/90 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100';
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(!open)} className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium ${btn}`}
        aria-haspopup="listbox" aria-expanded={open} aria-label={t('Language')} title={t('Language')}>
        <Globe className="h-4 w-4" />{compact ? active.short : active.label}
      </button>
      {open && (
        <ul role="listbox" className="absolute right-0 z-50 mt-1 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          {LANGUAGES.map((l) => (
            <li key={l.code}>
              <button type="button" role="option" aria-selected={l.code === lang} onClick={() => { setLang(l.code); setOpen(false); }}
                className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50 ${l.code === lang ? 'font-semibold text-brand-700' : 'text-slate-700'}`}>
                <span><span className="mr-2 inline-block w-6 text-xs text-slate-400">{l.short}</span>{l.label}</span>
                {l.code === lang && <Check className="h-4 w-4" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const SUGGEST = {
  rw: { text: 'Turabona ko ukoresha Ikinyarwanda. Urashaka guhindura ururimi?', yes: 'Koresha Ikinyarwanda', no: 'Keep English' },
  fr: { text: 'Il semble que vous parlez français. Voulez-vous changer de langue ?', yes: 'Passer au français', no: 'Keep English' },
};

/**
 * One-time suggestion based on the detected device language. English stays the default:
 * nothing changes unless the user accepts.
 */
export function LanguageSuggestion() {
  const { lang, setLang, chosen } = useI18n();
  const [dismissed, setDismissed] = useState(() => { try { return !!sessionStorage.getItem('smartagri_lang_hint'); } catch { return false; } });
  const detected = detectBrowserLanguage();
  if (chosen || dismissed || !detected || detected === lang) return null;
  const s = SUGGEST[detected];
  const dismiss = (keep) => {
    try { sessionStorage.setItem('smartagri_lang_hint', '1'); } catch { /* ignore */ }
    setDismissed(true);
    if (keep) setLang('en'); // remember the explicit choice
  };
  return (
    <div className="fixed bottom-4 left-4 z-[55] w-[calc(100%-2rem)] max-w-sm rounded-xl border border-brand-200 bg-white p-4 shadow-lg" role="dialog" aria-label="Language suggestion">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-brand-50 p-2 text-brand-700"><Languages className="h-5 w-5" /></div>
        <p className="flex-1 text-sm text-slate-700">{s.text}</p>
        <button onClick={() => dismiss(false)} className="text-slate-400 hover:text-slate-600" aria-label="Close"><X className="h-4 w-4" /></button>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button className="btn-secondary btn-sm" onClick={() => dismiss(true)}>{s.no}</button>
        <button className="btn-primary btn-sm" onClick={() => { dismiss(false); setLang(detected); }}>{s.yes}</button>
      </div>
    </div>
  );
}
