import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import api from '../api/client';

/** Loads an uploaded image through the authenticated API (uploads are never served publicly). */
export default function ProtectedImage({ name, className = '', alt = 'Uploaded crop image' }) {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!name) return undefined;
    let url;
    api.get(`/files/${name}`, { responseType: 'blob' })
      .then((r) => { url = URL.createObjectURL(r.data); setSrc(url); })
      .catch(() => setFailed(true));
    return () => url && URL.revokeObjectURL(url);
  }, [name]);
  if (!name) return null;
  if (failed) return <div className={`flex items-center justify-center bg-slate-100 text-slate-400 ${className}`}><ImageOff className="h-6 w-6" /></div>;
  return src ? <img src={src} alt={alt} className={`object-cover ${className}`} /> : <div className={`animate-pulse bg-slate-100 ${className}`} />;
}
