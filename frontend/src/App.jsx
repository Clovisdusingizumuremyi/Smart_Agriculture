import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import BuyerLayout from './components/BuyerLayout';
import { Loading } from './components/ui';
import { homeFor } from './utils/paths';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import BuyerHome from './pages/BuyerHome';
import Farms from './pages/Farms';
import FarmDetail from './pages/FarmDetail';
import Fields from './pages/Fields';
import Crops from './pages/Crops';
import CropFinance from './pages/CropFinance';
import Irrigation from './pages/Irrigation';
import Soil from './pages/Soil';
import Weather from './pages/Weather';
import Inputs from './pages/Inputs';
import Diseases from './pages/Diseases';
import AiDetect from './pages/AiDetect';
import Advisory from './pages/Advisory';
import Harvests from './pages/Harvests';
import Marketplace from './pages/Marketplace';
import BuyerMarketplace from './pages/BuyerMarketplace';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import Orders from './pages/Orders';
import Sales from './pages/Sales';
import Finance from './pages/Finance';
import Reports from './pages/Reports';
import Subscription from './pages/Subscription';
import Users from './pages/Users';
import AdminProducts from './pages/AdminProducts';
import AdminRevenue from './pages/AdminRevenue';
import AdminSettings from './pages/AdminSettings';
import AuditLogs from './pages/AuditLogs';
import Profile from './pages/Profile';
import Notifications from './pages/Notifications';
import NotFound from './pages/NotFound';

/**
 * Route guard: not logged in -> /login (remembering where the user wanted to go);
 * logged in with another role -> that user's own dashboard. The backend enforces the same rules on every API call.
 */
function RequireRole({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading text="Starting..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading text="Starting..." />;
  return user ? <Navigate to={homeFor(user.role)} replace /> : children;
}

/** Old flat URLs (/farms, /orders...) and /dashboard redirect into the user's area. */
function ToMyArea() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading text="Starting..." />;
  if (!user) return <Navigate to="/login" replace />;
  const rest = location.pathname === '/dashboard' ? '/dashboard' : location.pathname;
  return <Navigate to={`/${user.role.toLowerCase()}${rest}`} replace />;
}

const shared = [
  ['notifications', <Notifications key="n" />],
  ['profile', <Profile key="p" />],
];

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
      <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
      <Route path="/forgot-password" element={<PublicOnly><ForgotPassword /></PublicOnly>} />

      {/* Administrator */}
      <Route path="/admin" element={<RequireRole role="ADMIN"><Layout /></RequireRole>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<Users />} />
        <Route path="farms" element={<Farms />} />
        <Route path="farms/:id" element={<FarmDetail />} />
        <Route path="diseases" element={<Diseases />} />
        <Route path="advisory" element={<Advisory />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="orders" element={<Orders />} />
        <Route path="revenue" element={<AdminRevenue />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="audit-logs" element={<AuditLogs />} />
        <Route path="reports" element={<Reports />} />
        {shared.map(([p, el]) => <Route key={p} path={p} element={el} />)}
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Farmer */}
      <Route path="/farmer" element={<RequireRole role="FARMER"><Layout /></RequireRole>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="farms" element={<Farms />} />
        <Route path="farms/:id" element={<FarmDetail />} />
        <Route path="fields" element={<Fields />} />
        <Route path="crops" element={<Crops />} />
        <Route path="crops/:id/finance" element={<CropFinance />} />
        <Route path="harvests" element={<Harvests />} />
        <Route path="irrigation" element={<Irrigation />} />
        <Route path="soil" element={<Soil />} />
        <Route path="weather" element={<Weather />} />
        <Route path="inputs" element={<Inputs />} />
        <Route path="diseases" element={<Diseases />} />
        <Route path="ai" element={<AiDetect />} />
        <Route path="advisory" element={<Advisory />} />
        <Route path="marketplace" element={<Marketplace />} />
        <Route path="marketplace/:id" element={<ProductDetails />} />
        <Route path="orders" element={<Orders />} />
        <Route path="sales" element={<Sales />} />
        <Route path="finance" element={<Finance />} />
        <Route path="reports" element={<Reports />} />
        <Route path="subscription" element={<Subscription />} />
        {shared.map(([p, el]) => <Route key={p} path={p} element={el} />)}
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Buyer */}
      <Route path="/buyer" element={<RequireRole role="BUYER"><BuyerLayout /></RequireRole>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<BuyerHome />} />
        <Route path="marketplace" element={<BuyerMarketplace />} />
        <Route path="products/:id" element={<ProductDetails />} />
        <Route path="cart" element={<Cart />} />
        <Route path="orders" element={<Orders />} />
        {shared.map(([p, el]) => <Route key={p} path={p} element={el} />)}
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="*" element={<ToMyArea />} />
    </Routes>
  );
}
