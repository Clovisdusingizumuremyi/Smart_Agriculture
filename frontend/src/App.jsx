import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { Loading } from './components/ui';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import Farms from './pages/Farms';
import FarmDetail from './pages/FarmDetail';
import Fields from './pages/Fields';
import Crops from './pages/Crops';
import Irrigation from './pages/Irrigation';
import Soil from './pages/Soil';
import Weather from './pages/Weather';
import Inputs from './pages/Inputs';
import Diseases from './pages/Diseases';
import AiDetect from './pages/AiDetect';
import Harvests from './pages/Harvests';
import Marketplace from './pages/Marketplace';
import Orders from './pages/Orders';
import Sales from './pages/Sales';
import Finance from './pages/Finance';
import Reports from './pages/Reports';
import Tasks from './pages/Tasks';
import Users from './pages/Users';
import AuditLogs from './pages/AuditLogs';
import Profile from './pages/Profile';
import Notifications from './pages/Notifications';
import NotFound from './pages/NotFound';

const FARM = ['ADMIN', 'FARMER', 'FARM_MANAGER', 'FARM_WORKER', 'AGRI_OFFICER'];

function Protected({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading text="Starting..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading text="Starting..." />;
  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  const r = (path, el, roles) => <Route path={path} element={<Protected roles={roles}>{el}</Protected>} />;
  return (
    <Routes>
      <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
      <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
      <Route path="/forgot-password" element={<PublicOnly><ForgotPassword /></PublicOnly>} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        {r('/farms', <Farms />, FARM)}
        {r('/farms/:id', <FarmDetail />, FARM)}
        {r('/fields', <Fields />, FARM)}
        {r('/crops', <Crops />, FARM)}
        {r('/tasks', <Tasks />, ['ADMIN', 'FARMER', 'FARM_MANAGER', 'FARM_WORKER'])}
        {r('/harvests', <Harvests />, FARM)}
        {r('/irrigation', <Irrigation />, FARM)}
        {r('/soil', <Soil />, FARM)}
        {r('/weather', <Weather />, FARM)}
        {r('/inputs', <Inputs />, ['ADMIN', 'FARMER', 'FARM_MANAGER', 'FARM_WORKER'])}
        {r('/diseases', <Diseases />, FARM)}
        {r('/ai', <AiDetect />, FARM)}
        {r('/marketplace', <Marketplace />, ['ADMIN', 'FARMER', 'BUYER'])}
        {r('/orders', <Orders />, ['ADMIN', 'FARMER', 'BUYER'])}
        {r('/sales', <Sales />, ['ADMIN', 'FARMER'])}
        {r('/finance', <Finance />, ['ADMIN', 'FARMER'])}
        {r('/reports', <Reports />, ['ADMIN', 'FARMER', 'FARM_MANAGER', 'AGRI_OFFICER'])}
        {r('/users', <Users />, ['ADMIN'])}
        {r('/audit-logs', <AuditLogs />, ['ADMIN'])}
        <Route path="/profile" element={<Profile />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
