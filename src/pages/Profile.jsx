import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { User, Save, Eye, EyeOff } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { useAuth } from "../providers/useAuth";
import { updateStaffProfile } from "../lib/drfApi";

export default function Profile() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || "");
    }
  }, [user]);

  const handleUpdate = async () => {
    if (!fullName.trim()) {
      toast.error("Full name is required");
      return;
    }

    if (password && password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const payload = { full_name: fullName };
      if (password) {
        payload.password = password;
      }

      const res = await updateStaffProfile(payload);
      if (res.success) {
        toast.success("Profile updated successfully");
        setPassword("");
        setConfirmPassword("");
      } else {
        toast.error(res.message || "Failed to update profile");
      }
    } catch (e) {
      toast.error(e.message || "Could not update profile");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return null;
  }

  const roleLabel =
    {
      admin: "System Administrator",
      cashier: "Cashier",
      kitchen: "Kitchen Staff",
    }[user.role] || user.role;

  return (
    <div className="min-h-screen bg-cream-100">
      <PageHeader title="User Profile" onBack={() => navigate(-1)} />
      <main className="mx-auto grid max-w-3xl gap-5 px-4 py-6">
        <section className="akasia-card rounded-[2rem] p-6 sm:p-8">
          <div className="flex items-center gap-4 border-b border-cream-300 pb-6">
            <div className="grid h-16 w-16 place-items-center rounded-full bg-matcha-100">
              <User className="h-8 w-8 text-matcha-700" />
            </div>
            <div>
              <p className="text-sm font-black uppercase tracking-[0.25em] text-matcha-700">
                Staff Account
              </p>
              <h1 className="akasia-heading text-3xl font-black text-earth-800">
                {user.full_name}
              </h1>
            </div>
          </div>

          <div className="mt-6 space-y-6">
            {/* View-only fields */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-black uppercase tracking-[0.16em] text-earth-600">
                  Employee ID
                </label>
                <input
                  type="text"
                  value={user.employee_id}
                  disabled
                  className="mt-2 w-full rounded-2xl border border-cream-300 bg-cream-100 px-4 py-3 text-base font-semibold text-earth-600"
                />
              </div>
              <div>
                <label className="block text-sm font-black uppercase tracking-[0.16em] text-earth-600">
                  Role
                </label>
                <input
                  type="text"
                  value={roleLabel}
                  disabled
                  className="mt-2 w-full rounded-2xl border border-cream-300 bg-cream-100 px-4 py-3 text-base font-semibold text-earth-600"
                />
              </div>
            </div>

            {/* Editable fields */}
            <div>
              <label className="block text-sm font-black uppercase tracking-[0.16em] text-earth-600">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-cream-300 bg-cream-50 px-4 py-3 text-base font-semibold text-earth-800"
              />
            </div>

            {/* Password section */}
            <div className="space-y-4 border-t border-cream-300 pt-6">
              <h2 className="text-lg font-black text-earth-800">
                Change Password
              </h2>
              <p className="text-sm font-semibold text-earth-600">
                Leave blank if you don't want to change your password
              </p>

              <div className="relative">
                <label className="block text-sm font-black uppercase tracking-[0.16em] text-earth-600">
                  New Password
                </label>
                <div className="relative mt-2">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full rounded-2xl border border-cream-300 bg-cream-50 px-4 py-3 pr-12 text-base font-semibold text-earth-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-earth-600"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-black uppercase tracking-[0.16em] text-earth-600">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="mt-2 w-full rounded-2xl border border-cream-300 bg-cream-50 px-4 py-3 text-base font-semibold text-earth-800"
                />
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-3 border-t border-cream-300 pt-6">
              <button
                type="button"
                onClick={handleUpdate}
                disabled={loading}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-matcha-500 py-3 text-base font-black text-cream-50 hover:bg-matcha-700 disabled:opacity-60"
              >
                <Save className="h-5 w-5" />
                {loading ? "Saving..." : "Save Changes"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Are you sure you want to logout?")) {
                    logout();
                    navigate("/login");
                  }
                }}
                className="flex-1 rounded-2xl border border-cream-300 bg-cream-50 py-3 text-base font-black text-earth-800 hover:bg-cream-100"
              >
                Logout
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
