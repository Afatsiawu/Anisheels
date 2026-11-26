import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import AdminLayout from '../pages/admin/AdminLayout';

export default function ProtectedRoute() {
  const { session, isAdmin, loading, signOut } = useAdmin();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <Loader2 size={28} className="animate-spin text-mint-dark" />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="grid min-h-screen place-items-center bg-cream px-6">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-luxe">
          <h1 className="font-heading text-2xl font-bold text-ink">Admin access required</h1>
          <p className="mt-3 font-body text-sm leading-relaxed text-ink/60">
            This account is signed in but is not authorized to manage the store.
            Ask the project owner to add its user ID to the admin allowlist.
          </p>
          <button
            type="button"
            onClick={() => void signOut()}
            className="btn-outline mt-6"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
}
