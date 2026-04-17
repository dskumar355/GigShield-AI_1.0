import { useEffect, useState } from 'react';

import { adminApi } from '../../api/client';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    adminApi.users().then(({ data }) => setUsers(data.users));
  }, []);

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <h1 className="text-2xl font-semibold">User Management</h1>
        <p className="text-sm text-slate-300">Monitor worker profiles, plans, and suspicious patterns.</p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/5 p-4">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="text-left text-slate-400">
            <tr>
              <th className="pb-2">Name</th>
              <th className="pb-2">Email</th>
              <th className="pb-2">City</th>
              <th className="pb-2">Plan</th>
              <th className="pb-2">Income</th>
              <th className="pb-2">Claims</th>
              <th className="pb-2">Flagged</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t border-white/10">
                <td className="py-2">{user.name}</td>
                <td>{user.email}</td>
                <td>{user.city}</td>
                <td>{user.active_plan}</td>
                <td>Rs {user.monthly_income}</td>
                <td>{user.claims_count}</td>
                <td>{user.flagged_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
