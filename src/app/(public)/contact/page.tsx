import Link from "next/link";
import { getFooterSettings, getBrandingSettings } from "@/features/website/queries";
import { getServerLocale } from "@/lib/i18n/server";
import { localizeCollegeName, pick } from "@/lib/i18n/translations";

export const metadata = {
  title: "Contact Us",
  description: "Get in touch with college campus location, telephone, email, and admissions office.",
};

export default async function ContactPage() {
  const [footer, branding, locale] = await Promise.all([
    getFooterSettings(),
    getBrandingSettings(),
    getServerLocale(),
  ]);

  const collegeName = localizeCollegeName(locale, branding.collegeName);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-10">
      {/* Header */}
      <div className="bg-[#101f32] p-8 sm:p-12 text-white relative overflow-hidden border border-[#c5a46d]/30 shadow-xl reveal">
        <div className="relative z-10">
          <nav className="flex items-center gap-2 text-xs text-gray-400 mb-4">
            <Link href="/" className="hover:text-white transition">
              {pick(locale, "Home", "হোম")}
            </Link>
            <span>/</span>
            <span className="text-[#dfc89f] font-semibold">
              {pick(locale, "Contact Us", "যোগাযোগ")}
            </span>
          </nav>

          <span className="eyebrow text-[#dfc89f]">
            {pick(locale, "Get In Touch", "আমাদের সাথে যোগাযোগ করুন")}
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-normal leading-tight text-white mb-3">
            {pick(locale, `Contact ${collegeName}`, `${collegeName}-এ যোগাযোগ`)}
          </h1>
          <p className="text-[#aeb8c4] text-sm sm:text-base max-w-2xl leading-relaxed">
            {pick(
              locale,
              "Our administration and admissions team are ready to answer your inquiries, schedule a campus visit, or assist with student services.",
              "ভর্তি সংক্রান্ত তথ্য, ক্যাম্পাস পরিদর্শন কিংবা শিক্ষার্থী সেবার জন্য আমাদের প্রশাসন ও ভর্তি অফিস সর্বদা প্রস্তুত।"
            )}
          </p>
          <div className="gold-line" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* Contact Info (Address, phone, and email details stay in English) */}
        <div className="space-y-6 reveal">
          <div className="bg-white border border-[#e9e5dc] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#101f32] font-medium">
              {pick(locale, "Campus Information", "ক্যাম্পাস তথ্য")}
            </h2>

            <div className="space-y-4 text-sm text-[#283444]">
              <div>
                <strong className="block text-xs uppercase tracking-wider text-[#c5a46d]">
                  {pick(locale, "Campus Location", "ক্যাম্পাসের ঠিকানা")}
                </strong>
                <p className="mt-1 text-[#7b8490]">{footer.address || "Mirpur-12, Dhaka-1216, Bangladesh"}</p>
              </div>

              <div>
                <strong className="block text-xs uppercase tracking-wider text-[#c5a46d]">
                  {pick(locale, "Telephone & Mobile", "টেলিফোন ও মোবাইল")}
                </strong>
                <p className="mt-1 text-[#7b8490]">{footer.phone || "+880 2-9012345, +880 1712-345678"}</p>
              </div>

              <div>
                <strong className="block text-xs uppercase tracking-wider text-[#c5a46d]">
                  {pick(locale, "Email Inquiries", "ইমেইল যোগাযোগ")}
                </strong>
                <p className="mt-1 text-[#7b8490]">{footer.email || "hrmemorialcollege@gmail.com"}</p>
              </div>

              {footer.emergencyHelpline && (
                <div>
                  <strong className="block text-xs uppercase tracking-wider text-[#c5a46d]">
                    {pick(locale, "Emergency Helpline", "জরুরি হেল্পলাইন")}
                  </strong>
                  <p className="mt-1 font-semibold text-[#101f32]">{footer.emergencyHelpline}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Message Form */}
        <div className="bg-white border border-[#e9e5dc] p-6 sm:p-8 space-y-4 reveal reveal-delay-1">
          <h2 className="font-serif text-2xl text-[#101f32] font-medium">
            {pick(locale, "Send a Message", "বার্তা পাঠান")}
          </h2>
          <p className="text-xs text-[#7b8490]">
            {pick(
              locale,
              "Fill out the form below and our office will get back to you shortly.",
              "নিচের ফর্মটি পূরণ করুন, আমাদের অফিস থেকে শীঘ্রই আপনার সাথে যোগাযোগ করা হবে।"
            )}
          </p>

          <form className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-[#101f32] uppercase mb-1">
                {pick(locale, "Your Full Name", "আপনার পূর্ণ নাম")}
              </label>
              <input
                type="text"
                placeholder={pick(locale, "e.g. Mohammad Rahman", "যেমন: Mohammad Rahman")}
                className="w-full border border-[#e9e5dc] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101f32] uppercase mb-1">
                {pick(locale, "Email Address", "ইমেইল ঠিকানা")}
              </label>
              <input
                type="email"
                placeholder="name@example.com"
                className="w-full border border-[#e9e5dc] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101f32] uppercase mb-1">
                {pick(locale, "Message", "বার্তা")}
              </label>
              <textarea
                rows={4}
                placeholder={pick(locale, "How can we assist you?", "আমরা কীভাবে আপনাকে সহায়তা করতে পারি?")}
                className="w-full border border-[#e9e5dc] px-3.5 py-2.5 text-sm"
              />
            </div>

            <button type="button" className="btn btn-primary w-full">
              {pick(locale, "SEND MESSAGE ↗", "বার্তা পাঠান ↗")}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
