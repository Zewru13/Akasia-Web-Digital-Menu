import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "./providers/useAuth";
import useAuthStore from "./stores/useAuthStore";

function Login() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const login = useAuthStore((state) => state.login);

  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  if (!loading && user) {
    return <Navigate to="/home" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!employeeId.trim() || !password) {
      setError("Enter employee ID and password.");
      return;
    }
    const result = await login(employeeId.trim(), password);
    if (!result.success) {
      setError(result.error || "Login failed.");
      return;
    }
    navigate("/home", { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-matcha-200 via-cream-100 to-earth-700 p-8">
      <div className="w-full max-w-md rounded-2xl border border-cream-300 bg-cream-50/95 p-10 shadow-2xl backdrop-blur-xl">
        <div className="mb-8 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-matcha-700">
            AKASIA RESTAURANT
          </p>
          <h2 className="mt-2 text-3xl font-bold text-earth-800">Staff login</h2>
          <p className="mt-2 text-sm text-earth-600">
            Admin, cashier, and kitchen use the same page. Sign in with your employee ID.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="employee_id" className="mb-2 block text-sm font-medium text-earth-700">
              Employee ID
            </label>
            <input
              id="employee_id"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full rounded-xl border border-cream-300 bg-cream-50 px-4 py-3 font-mono text-sm uppercase focus:border-matcha-500 focus:ring-2 focus:ring-matcha-200"
              placeholder="e.g. ADM001"
              autoComplete="username"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium text-earth-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-cream-300 bg-cream-50 px-4 py-3 focus:border-matcha-500 focus:ring-2 focus:ring-matcha-200"
              autoComplete="current-password"
            />
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <button
            type="submit"
            className="w-full rounded-xl bg-gradient-to-r from-matcha-500 to-matcha-700 py-4 text-sm font-bold text-cream-50 shadow-lg hover:from-matcha-600 hover:to-matcha-800"
          >
            Sign in
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-earth-600">
          Kiosk ordering starts at the restaurant front screen (home). API runs on Django REST Framework.
        </p>
      </div>
    </div>
  );
}

export default Login;
