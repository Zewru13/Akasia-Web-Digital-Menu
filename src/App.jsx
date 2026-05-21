import { Routes, Route, Navigate, Outlet, Link } from "react-router-dom";

import Login from "./Login";
import Splash from "./components/Splash";
import Home from "./pages/Home";
import Profile from "./pages/Profile";
import AdminPanel from "./pages/AdminPanel";
import CashierDesk from "./pages/CashierDesk";
import KitchenBoard from "./pages/KitchenBoard";
import KioskMenu from "./pages/kiosk/KioskMenu";
import KioskCart from "./pages/kiosk/KioskCart";
import KioskReceipt from "./pages/kiosk/KioskReceipt";
import KioskFeedback from "./pages/kiosk/KioskFeedback";
import { useAuth } from "./providers/useAuth";

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-100 text-earth-700">
        Loading session…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/home" replace />;
  }

  return children;
};

const StaffShell = () => {
  const { logout, user } = useAuth();

  return (
    <>
      <div className="flex items-center justify-between border-b border-cream-300 bg-cream-50 px-4 py-2">
        {user ? (
          <Link
            to="/profile"
            className="text-sm font-semibold text-matcha-700 hover:text-matcha-800 hover:underline"
          >
            {user.full_name}
          </Link>
        ) : null}
        <button
          type="button"
          onClick={() => void logout()}
          className="text-sm font-semibold text-clay-500 hover:underline"
        >
          Logout
        </button>
      </div>
      <main className="min-h-0">
        <Outlet />
      </main>
      <footer className="bg-earth-800 p-4 text-center text-xs text-cream-100">
        © 2026 AKASIA RESTAURANT
      </footer>
    </>
  );
};

const AppContent = () => {
  return (
    <Routes>
      <Route path="/" element={<Splash />} />
      <Route path="/login" element={<Login />} />

      <Route path="/kiosk/menu" element={<KioskMenu />} />
      <Route path="/kiosk/cart" element={<KioskCart />} />
      <Route path="/kiosk/receipt/:ref" element={<KioskReceipt />} />
      <Route path="/kiosk/feedback/:ref" element={<KioskFeedback />} />

      <Route element={<StaffShell />}>
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cashier"
          element={
            <ProtectedRoute allowedRoles={["admin", "cashier"]}>
              <CashierDesk />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kitchen"
          element={
            <ProtectedRoute allowedRoles={["admin", "kitchen"]}>
              <KitchenBoard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminPanel />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

const App = () => <AppContent />;

export default App;
