import Link from "next/link";
import { getBroadcastLogsAction } from "@/features/communication/email-actions";

export const metadata = {
  title: "Communication History | Communication Center",
  description: "Review past email broadcasts, circular announcements, and delivery logs",
};

export default async function CommunicationHistoryPage() {
  const logs = await getBroadcastLogsAction();

  const totalRecipients = logs.reduce((sum, l) => sum + (l.recipient_count || 0), 0);
  const totalBlocked = logs.reduce((sum, l) => sum + (l.blocked_count || 0), 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Link href="/admin/communication" className="hover:underline">Communication Center</Link>
            <span>&rsaquo;</span>
            <span className="font-medium text-gray-900">Communication History</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Communication History</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Audit logs and historical records of all emails and announcements dispatched across the college.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/communication/delivery-reports"
            className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-xs hover:bg-gray-50 transition"
          >
            Delivery Reports
          </Link>
          <Link
            href="/admin/communication/email"
            className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition"
          >
            New Broadcast &rarr;
          </Link>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-gray-500">Total Dispatches</div>
          <div className="mt-1 text-2xl font-bold text-gray-900">{logs.length}</div>
          <div className="text-[11px] text-gray-400 mt-0.5">Recorded campaigns</div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-gray-500">Total Recipients</div>
          <div className="mt-1 text-2xl font-bold text-blue-600">{totalRecipients}</div>
          <div className="text-[11px] text-gray-400 mt-0.5">Students, staff & guardians</div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-gray-500">Blocked / Excluded</div>
          <div className="mt-1 text-2xl font-bold text-amber-600">{totalBlocked}</div>
          <div className="text-[11px] text-gray-400 mt-0.5">Unsubscribed / invalid</div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-gray-500">Latest Broadcast</div>
          <div className="mt-1 text-sm font-bold text-emerald-600 truncate">
            {logs.length > 0 ? new Date(logs[0].sent_at).toLocaleDateString() : "No broadcasts"}
          </div>
          <div className="text-[11px] text-gray-400 mt-0.5">
            {logs.length > 0 ? new Date(logs[0].sent_at).toLocaleTimeString() : "System ready"}
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="border-b px-5 py-3.5 bg-gray-50/70 flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-900">Broadcast Audit Log ({logs.length})</h2>
          <span className="text-xs text-gray-500">Showing all recorded transmissions</span>
        </div>

        {logs.length === 0 ? (
          <div className="p-12 text-center text-sm text-gray-500">
            <span className="text-3xl block mb-2">📬</span>
            No email or broadcast transmissions have been recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-700 uppercase font-semibold border-b">
                <tr>
                  <th className="px-4 py-3">Subject / Title</th>
                  <th className="px-4 py-3">Target Audience</th>
                  <th className="px-4 py-3 text-center">Recipients</th>
                  <th className="px-4 py-3 text-center">Excluded</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Sent Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 text-gray-800">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="px-4 py-3 font-semibold text-gray-900 max-w-xs truncate">
                      {log.subject}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{log.target_summary}</td>
                    <td className="px-4 py-3 text-center font-bold text-blue-700">
                      {log.recipient_count}
                    </td>
                    <td className="px-4 py-3 text-center text-red-600 font-medium">
                      {log.blocked_count}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        ● {log.status || "sent"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-500 whitespace-nowrap">
                      {new Date(log.sent_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
