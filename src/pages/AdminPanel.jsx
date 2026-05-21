import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  BarChart3,
  CalendarDays,
  Gift,
  LayoutDashboard,
  LineChart,
  MenuSquare,
  Settings,
  ShoppingBag,
  TrendingUp,
  Trash2,
  Users,
} from "lucide-react";
import { useAuth } from "../providers/useAuth";
import useAuthStore from "../stores/useAuthStore";
import useMenuStore from "../stores/useMenuStore";
import PageHeader from "../components/PageHeader";
import * as api from "../lib/drfApi";

const peso = (value) => `PHP ${Number(value || 0).toFixed(0)}`;

const navItems = [
  ["Overview", LayoutDashboard],
  ["Analytics", BarChart3],
  ["Menu editor", MenuSquare],
  ["Employees", Users],
  ["Promos", Gift],
  ["Settings", Settings],
];

const AdminPanel = () => {
  const { role, user } = useAuth();
  const [employeeId, setEmployeeId] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [newRole, setNewRole] = useState("cashier");
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [staff, setStaff] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCatName, setNewCatName] = useState("");
  const [miName, setMiName] = useState("");
  const [miDesc, setMiDesc] = useState("");
  const [miPrice, setMiPrice] = useState("");
  const [miCat, setMiCat] = useState("");

  const register = useAuthStore((state) => state.register);
  const menu = useMenuStore((state) => state.menu);
  const fetchMenu = useMenuStore((state) => state.fetchMenu);
  const toggleAvailability = useMenuStore((state) => state.toggleAvailability);

  const reloadStats = async () => {
    try {
      const s = await api.getAdminStats();
      if (s.success) setStats(s);
    } catch (e) {
      toast.error(e.message || "Stats failed");
    }
  };

  const reloadOrders = async () => {
    try {
      const o = await api.getAdminOrders(150);
      if (o.success) setOrders(o.data || []);
    } catch {
      /* ignore */
    }
  };

  const reloadCats = async () => {
    try {
      const c = await api.adminListCategories();
      if (Array.isArray(c)) setCategories(c);
    } catch {
      /* ignore */
    }
  };

  const reloadStaff = async () => {
    try {
      const s = await api.adminListStaff();
      if (Array.isArray(s)) setStaff(s);
      else if (s.results) setStaff(s.results);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    if (role !== "admin") return undefined;
    const boot = setTimeout(() => {
      void fetchMenu();
      void reloadStats();
      void reloadOrders();
      void reloadCats();
      void reloadStaff();
    }, 0);
    const t = setInterval(() => {
      void reloadStats();
      void reloadOrders();
    }, 8000);
    return () => {
      clearTimeout(boot);
      clearInterval(t);
    };
  }, [role, fetchMenu]);

  const handleCreateStaff = async (event) => {
    event.preventDefault();
    if (!employeeId.trim() || !fullName || !password) {
      toast.error("Employee ID, full name and password are required.");
      return;
    }
    const result = await register({
      employee_id: employeeId.trim().toUpperCase(),
      full_name: fullName,
      password,
      role: newRole,
    });
    if (result.success) {
      toast.success("Staff account created.");
      setEmployeeId("");
      setFullName("");
      setPassword("");
      void reloadStats();
      void reloadStaff();
    } else {
      toast.error(result.message || "Unable to create staff.");
    }
  };

  const slugify = (s) =>
    s
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

  const addCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      const slug = slugify(newCatName);
      await api.adminCreateCategory({
        name: newCatName.trim(),
        slug,
        display_order: categories.length,
        is_active: true,
      });
      setNewCatName("");
      toast.success("Category added");
      void reloadCats();
    } catch (err) {
      toast.error(err.message || "Failed");
    }
  };

  const addMenuItem = async (e) => {
    e.preventDefault();
    if (!miName.trim() || !miPrice || !miCat) {
      toast.error("Name, price, and category required");
      return;
    }
    try {
      await api.adminCreateMenuItem({
        name: miName.trim(),
        description: miDesc,
        category: Number(miCat),
        price: miPrice,
        is_available: true,
        display_order: 0,
      });
      setMiName("");
      setMiDesc("");
      setMiPrice("");
      toast.success("Menu item created");
      void fetchMenu();
    } catch (err) {
      toast.error(err.message || "Failed");
    }
  };

  const removeStaff = async (staffUser) => {
    if (!window.confirm(`Remove employee ${staffUser.full_name || staffUser.employee_id}?`)) return;
    try {
      await api.adminDeleteStaff(staffUser.id);
      toast.success("Employee removed");
      void reloadStaff();
      void reloadStats();
    } catch (err) {
      toast.error(err.message || "Could not remove employee");
    }
  };

  const removeCategory = async (category) => {
    if (!window.confirm(`Remove category ${category.name}? Menu items in it will become uncategorized.`)) return;
    try {
      await api.adminDeleteCategory(category.id);
      toast.success("Category removed");
      void reloadCats();
      void fetchMenu();
    } catch (err) {
      toast.error(err.message || "Could not remove category");
    }
  };

  const removeMenuItem = async (item) => {
    if (!window.confirm(`Remove ${item.name} from the menu?`)) return;
    try {
      await api.adminDeleteMenuItem(item.id);
      toast.success("Menu item removed");
      void fetchMenu();
    } catch (err) {
      toast.error(err.message || "Could not remove menu item");
    }
  };

  const revenueToday = useMemo(() => {
    const rows = stats?.cashier_sales_today || [];
    return rows.reduce((sum, row) => sum + Number(row.sales_total || 0), 0);
  }, [stats]);

  const paidOrders = stats?.orders_today_total || 0;
  const bestSellers = menu.slice(0, 5);
  const chartValues = [42, 64, 58, 76, 70, 88, 82];

  if (role !== "admin") {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-cream-100 px-4 py-10">
        <div className="akasia-card mx-auto max-w-4xl rounded-[1.75rem] p-10">
          <h1 className="akasia-heading text-3xl font-black text-earth-800">Access denied</h1>
          <p className="mt-4 font-bold text-earth-600">Only administrators can access this panel.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-cream-100 text-earth-800">
      <PageHeader title="Admin Dashboard" />
      <main className="mx-auto grid max-w-7xl gap-5 px-4 py-5 lg:grid-cols-[250px_1fr]">
        <aside className="akasia-card h-fit rounded-[1.75rem] p-4 lg:sticky lg:top-24">
          <p className="px-3 py-2 text-xs font-black uppercase tracking-[0.25em] text-matcha-700">
            AKASIA Admin
          </p>
          <nav className="mt-2 space-y-2">
            {navItems.map(([label, navIcon], index) => {
              const NavIcon = navIcon;
              return (
                <a
                  key={label}
                  href={`#${label.toLowerCase().replace(/\s+/g, "-")}`}
                  className={`flex min-h-12 items-center gap-3 rounded-2xl px-3 text-sm font-black ${
                    index === 0 ? "bg-matcha-700 text-cream-50" : "text-earth-700 hover:bg-matcha-50"
                  }`}
                >
                  <NavIcon className="h-5 w-5" />
                  {label}
                </a>
              );
            })}
          </nav>
        </aside>

        <div className="space-y-5">
          <section id="overview" className="akasia-card rounded-[1.75rem] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.25em] text-matcha-700">
                  Premium Management
                </p>
                <h1 className="akasia-heading mt-1 text-4xl font-black text-earth-800">
                  AKASIA performance center
                </h1>
              </div>
              <div className="flex items-center gap-2 rounded-2xl bg-matcha-50 px-4 py-3 text-sm font-black text-earth-700">
                <CalendarDays className="h-5 w-5 text-matcha-700" />
                {stats?.date || "Today"}
              </div>
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {[
                ["Revenue", peso(revenueToday), TrendingUp],
                ["Paid orders", paidOrders, ShoppingBag],
                ["Menu items", menu.length, MenuSquare],
                ["On duty", stats?.on_duty_today?.length || 0, Users],
              ].map(([label, value, metricIcon]) => {
                const MetricIcon = metricIcon;
                return (
                  <div key={label} className="rounded-3xl bg-cream-100 p-5">
                    <MetricIcon className="h-7 w-7 text-matcha-700" />
                    <p className="mt-4 text-sm font-bold text-earth-600">{label}</p>
                    <p className="mt-1 text-3xl font-black text-earth-800">{value}</p>
                  </div>
                );
              })}
            </div>
          </section>

          <section id="analytics" className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
            <div className="akasia-card rounded-[1.75rem] p-5 sm:p-7">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">
                    Sales Analytics
                  </p>
                  <h2 className="akasia-heading mt-1 text-2xl font-black">Revenue tracking</h2>
                </div>
                <LineChart className="h-8 w-8 text-matcha-700" />
              </div>
              <div className="mt-8 flex h-64 items-end gap-3 rounded-3xl bg-cream-100 p-5">
                {chartValues.map((value, index) => (
                  <div key={index} className="flex flex-1 flex-col items-center gap-2">
                    <div
                      className="w-full rounded-t-2xl bg-matcha-500 shadow-lg shadow-matcha-700/15"
                      style={{ height: `${value}%` }}
                    />
                    <span className="text-xs font-black text-earth-600">D{index + 1}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="akasia-card rounded-[1.75rem] p-5 sm:p-7">
              <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">
                Best-selling products
              </p>
              <div className="mt-5 space-y-3">
                {bestSellers.map((item, index) => (
                  <div key={item.id} className="flex items-center justify-between rounded-2xl bg-cream-100 p-4">
                    <div>
                      <p className="font-black text-earth-800">{item.name}</p>
                      <p className="text-sm font-bold text-earth-600">{item.category}</p>
                    </div>
                    <span className="status-pill bg-matcha-700 text-cream-50">#{index + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-2">
            <div id="employees" className="akasia-card rounded-[1.75rem] p-5 sm:p-7">
              <h2 className="akasia-heading text-2xl font-black text-earth-800">Employee management</h2>
              <form onSubmit={handleCreateStaff} className="mt-5 grid gap-3">
                <input value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} className="min-h-12 rounded-2xl border border-cream-300 bg-cream-50 px-4 font-mono uppercase" placeholder="Employee ID" />
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="min-h-12 rounded-2xl border border-cream-300 bg-cream-50 px-4" placeholder="Full name" />
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="min-h-12 rounded-2xl border border-cream-300 bg-cream-50 px-4" placeholder="Password" />
                <select value={newRole} onChange={(e) => setNewRole(e.target.value)} className="min-h-12 rounded-2xl border border-cream-300 bg-cream-50 px-4">
                  <option value="cashier">Cashier</option>
                  <option value="kitchen">Kitchen</option>
                  <option value="admin">Administrator</option>
                </select>
                <button type="submit" className="min-h-14 rounded-2xl bg-matcha-500 px-6 text-base font-black text-cream-50 hover:bg-matcha-700">
                  Create account
                </button>
              </form>
              <div className="mt-5 space-y-2">
                {staff.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 rounded-2xl bg-matcha-50 p-3 text-sm font-bold">
                    <span>
                      {p.full_name} ({p.employee_id})
                      <span className="ml-2 capitalize text-matcha-700">{p.role}</span>
                    </span>
                    <button
                      type="button"
                      disabled={p.id === user?.id}
                      onClick={() => void removeStaff(p)}
                      className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-alert px-3 text-xs font-black text-cream-50 disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </button>
                  </div>
                ))}
                {!staff.length ? (
                  <p className="rounded-2xl bg-cream-100 p-3 text-sm font-bold text-earth-600">
                    No employee list loaded yet.
                  </p>
                ) : null}
              </div>
            </div>

            <div id="menu-editor" className="akasia-card rounded-[1.75rem] p-5 sm:p-7">
              <h2 className="akasia-heading text-2xl font-black text-earth-800">Menu editor</h2>
              <form onSubmit={addCategory} className="mt-5 flex gap-2">
                <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New category name" className="min-h-12 min-w-0 flex-1 rounded-2xl border border-cream-300 bg-cream-50 px-4" />
                <button type="submit" className="rounded-2xl bg-earth-800 px-5 text-sm font-black text-cream-50">
                  Add
                </button>
              </form>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {categories.map((category) => (
                  <div key={category.id} className="flex items-center justify-between gap-2 rounded-2xl bg-cream-100 p-3">
                    <span className="font-black text-earth-800">{category.name}</span>
                    <button
                      type="button"
                      onClick={() => void removeCategory(category)}
                      className="grid min-h-10 w-10 place-items-center rounded-xl bg-alert text-cream-50"
                      aria-label={`Remove ${category.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={addMenuItem} className="mt-5 grid gap-3 border-t border-cream-300 pt-5">
                <input value={miName} onChange={(e) => setMiName(e.target.value)} placeholder="Dish name" className="min-h-12 rounded-2xl border border-cream-300 bg-cream-50 px-4" />
                <textarea value={miDesc} onChange={(e) => setMiDesc(e.target.value)} placeholder="Description" rows={2} className="rounded-2xl border border-cream-300 bg-cream-50 px-4 py-3" />
                <div className="flex gap-2">
                  <input value={miPrice} onChange={(e) => setMiPrice(e.target.value)} placeholder="Price" className="min-h-12 w-32 rounded-2xl border border-cream-300 bg-cream-50 px-4" />
                  <select value={miCat} onChange={(e) => setMiCat(e.target.value)} className="min-h-12 min-w-0 flex-1 rounded-2xl border border-cream-300 bg-cream-50 px-3">
                    <option value="">Category...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="min-h-14 rounded-2xl bg-matcha-500 px-6 text-base font-black text-cream-50 hover:bg-matcha-700">
                  Add menu item
                </button>
              </form>
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-[1fr_360px]">
            <div className="akasia-card rounded-[1.75rem] p-5 sm:p-7">
              <h2 className="akasia-heading text-2xl font-black text-earth-800">Order statistics</h2>
              <div className="mt-4 max-h-96 overflow-y-auto rounded-3xl border border-cream-300">
                <table className="w-full text-left text-sm">
                  <thead className="bg-matcha-50 text-xs uppercase tracking-[0.14em] text-earth-600">
                    <tr>
                      <th className="px-4 py-3">Ref</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3">Kitchen</th>
                      <th className="px-4 py-3">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-300 bg-cream-50">
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-3 font-mono font-black">{o.reference_code}</td>
                        <td className="px-4 py-3 font-bold">{o.payment_status}</td>
                        <td className="px-4 py-3 font-bold">{o.kitchen_stage}</td>
                        <td className="px-4 py-3 font-black">{peso(o.total_amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-5">
              <div className="akasia-card rounded-[1.75rem] p-5" id="promos">
                <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">Promo management</p>
                <p className="mt-3 text-2xl font-black text-earth-800">Matcha lunch set</p>
                <p className="mt-1 text-sm font-bold text-earth-600">Suggested weekday bundle for peak hours.</p>
              </div>
              <div className="akasia-card rounded-[1.75rem] p-5">
                <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">Customer insights</p>
                <p className="mt-3 text-2xl font-black text-earth-800">Feedback score 4.8</p>
                <p className="mt-1 text-sm font-bold text-earth-600">Frequent requests: less sauce, faster dessert pickup.</p>
              </div>
              <div className="akasia-card rounded-[1.75rem] p-5" id="settings">
                <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">System settings</p>
                <p className="mt-3 text-base font-bold text-earth-600">Kiosk theme, receipt printing, language defaults, and queue display controls.</p>
              </div>
            </div>
          </section>

          <section className="akasia-card rounded-[1.75rem] p-5 sm:p-7">
            <h2 className="akasia-heading text-2xl font-black text-earth-800">Menu availability</h2>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {menu.map((item) => (
                <div key={item.id} className="rounded-3xl bg-cream-100 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-black text-earth-800">{item.name}</h3>
                      <p className="text-sm font-bold text-earth-600">{item.category}</p>
                    </div>
                    <span className="status-pill bg-matcha-700 text-cream-50">{peso(item.price)}</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => void toggleAvailability(item.id)}
                      className={`rounded-2xl px-4 py-2 text-xs font-black text-cream-50 ${
                        item.available ? "bg-matcha-700" : "bg-earth-800"
                      }`}
                    >
                      {item.available ? "Available" : "Not Available"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeMenuItem(item)}
                      className="inline-flex min-h-10 items-center gap-2 rounded-2xl bg-alert px-4 text-xs font-black text-cream-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default AdminPanel;
