"use client";

import { useActionState } from "react";
import { loginAction, quickTestLoginAction } from "@/features/auth/actions";
import type { LoginState } from "@/features/auth/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, {});
  const { pick } = useLanguage();

  return (
    <div className="space-y-6">
      {/* Test Mode 1-click Quick Login */}
      <div className="rounded-lg border-2 border-blue-200 bg-blue-50/50 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
            🧪 {pick("Testing Mode Active", "টেস্টিং মোড সক্রিয়")}
          </span>
          <span className="text-xs text-gray-500">
            {pick("No credentials required", "পাসওয়ার্ড ছাড়াই প্রবেশ")}
          </span>
        </div>
        <p className="mb-3 text-xs text-gray-600">
          {pick(
            "Click any role below to enter the portal immediately without entering a password:",
            "পাসওয়ার্ড ছাড়াই সরাসরি পোর্টালে প্রবেশ করতে নিচের যেকোনো ভূমিকা নির্বাচন করুন:"
          )}
        </p>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <form action={quickTestLoginAction}>
            {next && <input type="hidden" name="next" value={next} />}
            <input type="hidden" name="role" value="admin" />
            <button
              type="submit"
              className="flex w-full flex-col items-center justify-center rounded-md border border-purple-300 bg-white p-3 text-center shadow-sm transition hover:border-purple-600 hover:bg-purple-50 focus:outline-none cursor-pointer"
            >
              <span className="text-lg">🛡️</span>
              <span className="text-xs font-bold text-gray-800">
                {pick("Administrator", "অ্যাডমিনিস্ট্রেটর")}
              </span>
              <span className="text-[10px] text-gray-500">
                {pick("Full System Access", "সম্পূর্ণ সিস্টেম নিয়ন্ত্রণ")}
              </span>
            </button>
          </form>

          <form action={quickTestLoginAction}>
            {next && <input type="hidden" name="next" value={next} />}
            <input type="hidden" name="role" value="teacher" />
            <button
              type="submit"
              className="flex w-full flex-col items-center justify-center rounded-md border border-emerald-300 bg-white p-3 text-center shadow-sm transition hover:border-emerald-600 hover:bg-emerald-50 focus:outline-none cursor-pointer"
            >
              <span className="text-lg">👩‍🏫</span>
              <span className="text-xs font-bold text-gray-800">
                {pick("Teacher", "শিক্ষক")}
              </span>
              <span className="text-[10px] text-gray-500">
                {pick("Attendance & Marks", "উপস্থিতি ও নম্বর")}
              </span>
            </button>
          </form>

          <form action={quickTestLoginAction}>
            {next && <input type="hidden" name="next" value={next} />}
            <input type="hidden" name="role" value="student" />
            <button
              type="submit"
              className="flex w-full flex-col items-center justify-center rounded-md border border-amber-300 bg-white p-3 text-center shadow-sm transition hover:border-amber-600 hover:bg-amber-50 focus:outline-none cursor-pointer"
            >
              <span className="text-lg">🎓</span>
              <span className="text-xs font-bold text-gray-800">
                {pick("Student", "শিক্ষার্থী")}
              </span>
              <span className="text-[10px] text-gray-500">
                {pick("Results & Routine", "ফলাফল ও রুটিন")}
              </span>
            </button>
          </form>
        </div>
      </div>

      {/* Or Standard Form with Optional Credentials */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-200" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-white px-2 text-gray-400">
            {pick("Or sign in with credentials", "অথবা আইডি ও পাসওয়ার্ড দিয়ে লগইন করুন")}
          </span>
        </div>
      </div>

      <form action={formAction} className="space-y-3">
        {next && <input type="hidden" name="next" value={next} />}

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            {pick("Select Portal / Role", "পোর্টাল / ভূমিকা নির্বাচন করুন")}
          </label>
          <select
            name="role"
            defaultValue="admin"
            className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none"
          >
            <option value="admin">{pick("Administrator Portal", "অ্যাডমিনিস্ট্রেটর পোর্টাল")}</option>
            <option value="teacher">{pick("Teacher Portal", "শিক্ষক পোর্টাল")}</option>
            <option value="student">{pick("Student Portal", "শিক্ষার্থী পোর্টাল")}</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            {pick("Student ID / Teacher ID / Email", "শিক্ষার্থী আইডি / শিক্ষক আইডি / ইমেইল")}
          </label>
          <input
            name="email"
            type="text"
            placeholder="e.g. STU-2026-1003, T-100, or admin@college.edu"
            autoComplete="username"
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            {pick("Password (optional during testing)", "পাসওয়ার্ড")}
          </label>
          <input
            name="password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        {state.error && <p className="text-sm text-red-600">{state.error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow transition hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
        >
          {pending ? pick("Signing in...", "সাইন-ইন হচ্ছে...") : pick("Continue to Portal", "পোর্টালে প্রবেশ করুন")}
        </button>
      </form>
    </div>
  );
}
