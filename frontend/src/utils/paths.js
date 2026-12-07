import { useAuth } from '../context/AuthContext';

/** Each role has its own area: /admin, /farmer, /buyer. */
export const homeFor = (role) => (role ? `/${role.toLowerCase()}/dashboard` : '/login');
export const baseFor = (role) => (role ? `/${role.toLowerCase()}` : '');

/** Returns a function that prefixes an app path ("/orders") with the current user's area ("/farmer/orders"). */
export function usePath() {
  const { user } = useAuth();
  const base = baseFor(user?.role);
  return (path = '') => (path.startsWith(base + '/') ? path : `${base}${path.startsWith('/') ? path : `/${path}`}`);
}
