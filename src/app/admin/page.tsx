import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import AdminPortalClient from '@/components/admin/AdminPortalClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  return <AdminPortalClient adminName={user.name} adminEmail={user.email} />;
}
