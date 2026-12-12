"use client";

import { useActionState, useState } from "react";
import { studentLoginAction } from "@/features/students/auth-actions";
import type { StudentAuthFeedback } from "@/features/students/auth-actions";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const initialState: StudentAuthFeedback = {};

export default function StudentLoginForm() {
  const [state, formAction, isPending] = useActionState(studentLoginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const { pick } = useLanguage();

  return (
    <form action={formAction} className="space-y-4 sm:space-y-5">
      {/* Error Alert */}
      {state.error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs sm:text-sm text-rose-700 flex items-start gap-2.5"
        >
          <span className="text-base leading-none mt-0.5">⚠️</span>
          <p className="font-medium leading-snug">{state.error}</p>
        </div>
      )}

      {/* Student ID */}
      <div>
        <label
          htmlFor="student_id"
          className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
        >
          {pick("Student ID", "শিক্ষার্থী আইডি (Student ID)")}
        </label>
        <input
          id="student_id"
          name="student_id"
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="username"
          required
          placeholder="e.g. STU-2026-1003"
          className="w-full h-12 rounded-xl border border-slate-300 bg-white px-4 text-base sm:text-sm font-mono text-slate-900 placeholder-slate-400 focus:border-[#101f32] focus:outline-none focus:ring-2 focus:ring-blue-200 transition"
        />
      </div>

      {/* Password */}
      <div>
        <label
          htmlFor="password"
          className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
        >
          {pick("Password", "পাসওয়ার্ড")}
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder={pick("Enter your password", "আপনার পাসওয়ার্ড লিখুন")}
            className="w-full h-12 rounded-xl border border-slate-300 bg-white pl-4 pr-12 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-[#101f32] focus:outline-none focus:ring-2 focus:ring-blue-200 transition"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
          >
            {showPassword ? (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isPending}
        className="w-full h-12 rounded-xl bg-gradient-to-r from-[#101f32] via-[#1b365d] to-blue-800 px-4 text-sm font-bold text-white shadow-md hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99] transition-all cursor-pointer"
      >
        {isPending ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            {pick("Signing In…", "সাইন-ইন হচ্ছে…")}
          </span>
        ) : (
          pick("Sign In to Student Portal", "শিক্ষার্থী পোর্টালে সাইন-ইন করুন")
        )}
      </button>

      <p className="text-center text-xs text-slate-400 pt-1">
        {pick(
          "No self-registration. Accounts are issued by College Administration.",
          "স্ব-নিবন্ধন প্রযোজ্য নয়। কলেজ প্রশাসন কর্তৃক অ্যাকাউন্ট প্রদান করা হয়।"
        )}
      </p>
    </form>
  );
}
