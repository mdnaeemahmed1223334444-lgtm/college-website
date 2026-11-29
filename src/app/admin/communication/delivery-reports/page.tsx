import Link from "next/link";
import { getBroadcastLogsAction, getEmailSettingsAction } from "@/features/communication/email-actions";

export const metadata = {
  title: "Delivery Reports | Communication Center",
  description: "Monitor email delivery rates, Brevo transaction status, and bounce analytics",
};

export default async function DeliveryReportsPage() {
  const [logs, settings] = await Promise.all([
    getBroadcastLogsAction(),
    getEmailSettingsAction(),
  ]);

  const totalDispatches = logs.length;
  const totalSent = logs.reduce((sum, l) => sum + (l.recipient_count || 0), 0);
  const totalBlocked = logs.reduce((sum, l) => sum + (l.blocked_count || 0), 0);
  const deliveryRate = totalSent + totalBlocked > 0 
    ? Math.round((totalSent / (totalSent + totalBlocked)) * 100) 
    : 100;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Link href="/admin/communication" className="hover:underline">Communication Center</Link>
            <span>&rsaquo;</span>
            <span className="font-medium text-gray-900">Delivery Reports</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Delivery Reports & Deliverability</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Real-time delivery statistics, Brevo API gateway status, and transmission performance metrics.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/communication/history"
            className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-xs hover:bg-gray-50 transition"
          >
            Audit Log
          </Link>
          <Link
            href="/admin/communication/email"
            className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition"
          >
            Compose Broadcast &rarr;
          </Link>
        </div>
      </div>

      {/* Gateway & Health Strip */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Gateway Status</span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
              settings.enabled ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
            }`}>
              {settings.enabled ? "Online (Brevo API)" : "Paused"}
            </span>
          </div>
          <div className="mt-3 text-lg font-bold text-gray-900">{settings.sender_name}</div>
          <div className="text-xs text-gray-500 font-mono mt-0.5">{settings.sender_email}</div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Delivery Rate</div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-600">{deliveryRate}%</span>
            <span className="text-xs text-gray-500">successful</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5 mt-3">
            <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${deliveryRate}%` }}></div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Successful Delivers</div>
          <div className="mt-3 text-3xl font-extrabold text-blue-600">{totalSent}</div>
          <div className="text-xs text-gray-500 mt-1">Across {totalDispatches} broadcast batches</div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Suppressed / Excluded</div>
          <div className="mt-3 text-3xl font-extrabold text-red-600">{totalBlocked}</div>
          <div className="text-xs text-gray-500 mt-1">
            {settings.global_blocked_emails?.length || 0} addresses on blocklist
          </div>
        </div>
      </div>

      {/* Detailed Report Table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="border-b px-5 py-3.5 bg-gray-50/70 flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-900">Campaign Delivery Breakdown</h2>
          <span className="text-xs text-gray-500">Sorted by most recent dispatch</span>
        </div>

        {logs.length === 0 ? (
          <div className="p-12 text-center text-sm text-gray-500">
            <span className="text-3xl block mb-2">📊</span>
            No delivery data recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-700 uppercase font-semibold border-b">
                <tr>
                  <th className="px-4 py-3">Campaign Subject</th>
                  <th className="px-4 py-3">Audience Segment</th>
                  <th className="px-4 py-3 text-center">Delivered</th>
                  <th className="px-4 py-3 text-center">Suppressed</th>
                  <th className="px-4 py-3 text-center">Success Rate</th>
                  <th className="px-4 py-3 text-right">Dispatch Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 text-gray-800">
                {logs.map((log) => {
                  const itemTotal = (log.recipient_count || 0) + (log.blocked_count || 0);
                  const rate = itemTotal > 0 ? Math.round(((log.recipient_count || 0) / itemTotal) * 100) : 100;
                  return (
                    <tr key={log.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="px-4 py-3 font-semibold text-gray-900">{log.subject}</td>
                      <td className="px-4 py-3 text-gray-600">{log.target_summary}</td>
                      <td className="px-4 py-3 text-center font-bold text-blue-700">{log.recipient_count}</td>
                      <td className="px-4 py-3 text-center font-semibold text-red-600">{log.blocked_count}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-50 text-green-700 border border-green-200">
                          {rate}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-500 whitespace-nowrap">
                        {new Date(log.sent_at).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
