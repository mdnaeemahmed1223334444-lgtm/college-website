"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { saveStudentAction } from "@/features/students/actions";
import type { StudentRecord, BatchRecord, StudentFeedback } from "@/features/students/types";
import ImageUploadInput from "@/components/shared/ImageUploadInput";
import { SubmitButton } from "@/components/admin/website/FormControls";

interface StudentFormProps {
  initialData?: StudentRecord | null;
  batches: BatchRecord[];
  onSuccess?: () => void;
  isModal?: boolean;
}

export default function StudentForm({
  initialData,
  batches,
  onSuccess,
  isModal = false,
}: StudentFormProps) {
  const [state, formAction] = useActionState<StudentFeedback, FormData>(
    async (prev, formData) => {
      const res = await saveStudentAction(prev, formData);
      if (res.success && onSuccess) {
        onSuccess();
      }
      return res;
    },
    {}
  );

  const [fatherUnavailable, setFatherUnavailable] = useState(
    initialData ? !initialData.father_name && !!initialData.guardian_name : false
  );
  const [motherUnavailable, setMotherUnavailable] = useState(
    initialData ? !initialData.mother_name && !!initialData.guardian_name : false
  );
  const [showRfidCode, setShowRfidCode] = useState(false);

  const [formValues, setFormValues] = useState({
    id: initialData?.id || "",
    student_code: initialData?.student_code || "",
    full_name: initialData?.full_name || "",
    bangla_name: initialData?.bangla_name || "",
    batch_id: initialData?.batch_id || (batches[0]?.id ?? ""),
    study_group: initialData?.study_group || "science",
    roll: initialData?.roll != null ? String(initialData.roll) : "",
    section: initialData?.section || "",
    academic_session: initialData?.academic_session || "2025-2026",
    admission_date: initialData?.admission_date ? initialData.admission_date.slice(0, 10) : "",
    registration_number: initialData?.registration_number || "",
    previous_institution: initialData?.previous_institution || "",
    ssc_gpa: initialData?.ssc_gpa || "",
    ssc_roll: initialData?.ssc_roll || "",
    ssc_registration: initialData?.ssc_registration || "",
    main_subject: initialData?.main_subject || "",
    optional_subject: initialData?.optional_subject || "",
    status: initialData?.status || "active",
    gender: initialData?.gender || "male",
    religion: initialData?.religion || "Islam",
    date_of_birth: initialData?.date_of_birth || "",
    blood_group: initialData?.blood_group || "A+",
    phone: initialData?.phone || "",
    email: initialData?.email || "",
    notification_whatsapp: initialData?.notification_whatsapp || "",
    notification_email: initialData?.notification_email || "",
    address: initialData?.address || "",
    permanent_address: initialData?.permanent_address || "",
    father_name: initialData?.father_name || "",
    father_phone: initialData?.father_phone || "",
    mother_name: initialData?.mother_name || "",
    mother_phone: initialData?.mother_phone || "",
    guardian_name: initialData?.guardian_name || "",
    guardian_phone: initialData?.guardian_phone || "",
    guardian_relation: initialData?.guardian_relation || "Father",
    photo_url: initialData?.photo_url || "",
    rfid_card_id: initialData?.rfid_card_id || "",
    rfid_card_data: initialData?.rfid_card_data || "",
    document_url: initialData?.document_url || "",
    document_name: initialData?.document_name || "",
    password: "",
    notes: initialData?.notes || "",
  });

  const [clientError, setClientError] = useState("");

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };

  const copyFatherToGuardian = () => {
    setFormValues((prev) => ({
      ...prev,
      guardian_name: prev.father_name,
      guardian_phone: prev.father_phone || prev.phone,
      guardian_relation: "Father",
    }));
  };

  const copyMotherToGuardian = () => {
    setFormValues((prev) => ({
      ...prev,
      guardian_name: prev.mother_name,
      guardian_phone: prev.mother_phone || prev.phone,
      guardian_relation: "Mother",
    }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    setClientError("");
    if (!formValues.full_name.trim() || formValues.full_name.trim().length < 2) {
      e.preventDefault();
      setClientError("Full name must be at least 2 characters.");
      return;
    }
    if (!formValues.batch_id) {
      e.preventDefault();
      setClientError("Please select a batch.");
      return;
    }
    if (String(formValues.roll).trim() !== "" && Number(formValues.roll) < 1) {
      e.preventDefault();
      setClientError("Roll number must be at least 1 (or leave blank to assign later).");
      return;
    }
  };

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      className="space-y-6 bg-white p-6 rounded-xl border border-gray-200 shadow-xs"
    >
      {/* Notifications */}
      {state.error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700 flex items-start gap-2">
          <span className="font-bold">✕</span>
          <span>{state.error}</span>
        </div>
      )}

      {clientError && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700 flex items-start gap-2">
          <span className="font-bold">✕</span>
          <span>{clientError}</span>
        </div>
      )}

      {state.success && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-start gap-2">
          <span className="font-bold">✓</span>
          <span>{state.message}</span>
        </div>
      )}

      {/* Hidden ID */}
      {formValues.id && <input type="hidden" name="id" value={formValues.id} />}

      {/* Section 1: Academic Enrollment */}
      <div className="space-y-4">
        <div className="border-b pb-2">
          <h3 className="text-base font-bold text-gray-900">1. Academic Enrollment</h3>
          <p className="text-xs text-gray-500">
            Batch, study group, roll number, and student enrollment status.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-bold text-gray-800">
              HSC Batch <span className="text-red-500">*</span>
            </label>
            <select
              name="batch_id"
              value={formValues.batch_id}
              onChange={handleChange}
              required
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.exam_year}) — {b.current_year === "second_year" ? "2nd Year" : "1st Year"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">
              Study Group / Stream <span className="text-red-500">*</span>
            </label>
            <select
              name="study_group"
              value={formValues.study_group}
              onChange={handleChange}
              required
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="science">Science</option>
              <option value="business_studies">Business Studies</option>
              <option value="humanities">Humanities</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">
              Roll Number <span className="text-[10px] font-normal text-gray-400">(Optional)</span>
            </label>
            <input
              type="number"
              name="roll"
              value={formValues.roll}
              onChange={handleChange}
              min={1}
              placeholder="Leave blank if unassigned"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">Student Status</label>
            <select
              name="status"
              value={formValues.status}
              onChange={handleChange}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="active">Active (Enrolled)</option>
              <option value="suspended">Suspended</option>
              <option value="dropped">Dropped / Inactive</option>
              <option value="passed_out">Passed Out (Alumni)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">Section / Shift</label>
            <input
              name="section"
              value={formValues.section}
              onChange={handleChange}
              placeholder="e.g. A, B, or Morning"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">Academic Session</label>
            <input
              name="academic_session"
              value={formValues.academic_session}
              onChange={handleChange}
              placeholder="e.g. 2025-2026"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none font-mono text-xs"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-800">
              Student ID Code
            </label>
            <input
              name="student_code"
              value={formValues.student_code}
              onChange={handleChange}
              placeholder="Auto-generated if left blank (e.g. STU-2026-1042)"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none font-mono text-xs"
            />
            <p className="text-[10px] text-gray-400 mt-0.5">Public student identifier. Leave blank to auto-generate.</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">Admission Date</label>
            <input
              type="date"
              name="admission_date"
              value={formValues.admission_date}
              onChange={handleChange}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-bold text-gray-800">Previous School / Institution</label>
            <input
              name="previous_institution"
              value={formValues.previous_institution}
              onChange={handleChange}
              placeholder="e.g. Motijheel Govt. Boys' High School"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* HSC Subject Allocation & SSC Academic Record */}
        <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-blue-950">
                📚 HSC Subject Choice &amp; Previous SSC Record
              </h4>
              <p className="text-[11px] text-blue-800">
                Specify the student&apos;s Main vs Optional (4th) subject and previous SSC GPA, Roll &amp; Registration.
              </p>
            </div>
            {formValues.study_group === "science" && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setFormValues((p) => ({
                      ...p,
                      main_subject: "Higher Mathematics",
                      optional_subject: "Biology",
                    }))
                  }
                  className="rounded-md border border-blue-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-100 transition cursor-pointer"
                >
                  Main: Higher Math / Opt: Biology
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFormValues((p) => ({
                      ...p,
                      main_subject: "Biology",
                      optional_subject: "Higher Mathematics",
                    }))
                  }
                  className="rounded-md border border-blue-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-100 transition cursor-pointer"
                >
                  Main: Biology / Opt: Higher Math
                </button>
              </div>
            )}
          </div>

          <datalist id="hsc-subject-suggestions">
            <option value="Higher Mathematics" />
            <option value="Biology" />
            <option value="Statistics" />
            <option value="Agriculture Studies" />
            <option value="Computer Science / ICT" />
            <option value="Accounting" />
            <option value="Business Organization & Management" />
            <option value="Finance, Banking & Insurance" />
            <option value="Production Management & Marketing" />
            <option value="Economics" />
            <option value="History" />
            <option value="Islamic History & Culture" />
            <option value="Civics & Good Governance" />
            <option value="Logic" />
            <option value="Sociology" />
            <option value="Social Work" />
            <option value="Geography" />
            <option value="Psychology" />
          </datalist>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-1">
              <label className="block text-xs font-bold text-gray-800">Main Subject</label>
              <input
                name="main_subject"
                list="hsc-subject-suggestions"
                value={formValues.main_subject}
                onChange={handleChange}
                placeholder="e.g. Higher Mathematics"
                className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-1">
              <label className="block text-xs font-bold text-gray-800">Optional (4th) Subject</label>
              <input
                name="optional_subject"
                list="hsc-subject-suggestions"
                value={formValues.optional_subject}
                onChange={handleChange}
                placeholder="e.g. Biology"
                className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800">Previous GPA (SSC)</label>
              <input
                name="ssc_gpa"
                value={formValues.ssc_gpa}
                onChange={handleChange}
                placeholder="e.g. 5.00"
                className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800">SSC Roll Number</label>
              <input
                name="ssc_roll"
                value={formValues.ssc_roll}
                onChange={handleChange}
                placeholder="e.g. 104582"
                className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800">SSC Registration No.</label>
              <input
                name="ssc_registration"
                value={formValues.ssc_registration}
                onChange={handleChange}
                placeholder="e.g. 1715489210"
                className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none font-mono"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Personal Information */}
      <div className="space-y-4">
        <div className="border-b pb-2">
          <h3 className="text-base font-bold text-gray-900">2. Personal & Contact Details</h3>
          <p className="text-xs text-gray-500">Student full name, gender, contact, and address.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-gray-800">
              Full Name (English) <span className="text-red-500">*</span>
            </label>
            <input
              name="full_name"
              value={formValues.full_name}
              onChange={handleChange}
              required
              placeholder="e.g. Tanvir Ahmed"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">Full Name (বাংলা)</label>
            <input
              name="bangla_name"
              value={formValues.bangla_name}
              onChange={handleChange}
              placeholder="যেমন: তানভীর আহমেদ"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">Gender</label>
            <select
              name="gender"
              value={formValues.gender}
              onChange={handleChange}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">Blood Group</label>
            <select
              name="blood_group"
              value={formValues.blood_group}
              onChange={handleChange}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
              <option value="O+">O+</option>
              <option value="O-">O-</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">Religion</label>
            <select
              name="religion"
              value={formValues.religion}
              onChange={handleChange}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="Islam">Islam (ইসলাম)</option>
              <option value="Hinduism">Hinduism (সনাতন / হিন্দু)</option>
              <option value="Buddhism">Buddhism (বৌদ্ধ)</option>
              <option value="Christianity">Christianity (খ্রিস্টান)</option>
              <option value="Other">Other (অন্যান্য)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">Date of Birth</label>
            <input
              type="date"
              name="date_of_birth"
              value={formValues.date_of_birth}
              onChange={handleChange}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">Phone Number</label>
            <input
              type="tel"
              name="phone"
              value={formValues.phone}
              onChange={handleChange}
              placeholder="e.g. 01712345678"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-800">Email Address</label>
            <input
              type="email"
              name="email"
              value={formValues.email}
              onChange={handleChange}
              placeholder="e.g. student@college.edu"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Dedicated Notification Contacts (for automated WhatsApp & Email notifications) */}
          <div className="sm:col-span-2 rounded-xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-50/80 via-teal-50/50 to-blue-50/50 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-white text-sm shadow-xs">✉️</span>
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-950 flex items-center gap-1.5">
                  Notification Contacts
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[9px] font-bold text-blue-800">Email Active</span>
                </h4>
                <p className="text-[11px] text-emerald-800">
                  Attendance alerts are currently sent via Email to Notification Email (falling back to Student Email if blank). WhatsApp is paused for now.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
              {/* Notification WhatsApp */}
              <div>
                <label className="text-xs font-bold text-gray-800 flex items-center justify-between mb-1">
                  <span>📱 Notification WhatsApp Number</span>
                  <span className="text-[10px] text-gray-500 font-semibold">Paused for now</span>
                </label>
                <input
                  type="tel"
                  name="notification_whatsapp"
                  value={formValues.notification_whatsapp}
                  onChange={handleChange}
                  placeholder="e.g. 01712345678 or 8801712345678"
                  className="w-full rounded-md border border-emerald-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
                />
                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  <span className="text-[10px] text-gray-500">Quick copy:</span>
                  {formValues.phone && (
                    <button
                      type="button"
                      onClick={() => setFormValues((p) => ({ ...p, notification_whatsapp: p.phone }))}
                      className="rounded bg-white hover:bg-emerald-100 text-[10px] font-semibold text-gray-700 px-1.5 py-0.5 border border-gray-300 transition"
                    >
                      Student Phone
                    </button>
                  )}
                  {formValues.guardian_phone && (
                    <button
                      type="button"
                      onClick={() => setFormValues((p) => ({ ...p, notification_whatsapp: p.guardian_phone }))}
                      className="rounded bg-white hover:bg-emerald-100 text-[10px] font-semibold text-gray-700 px-1.5 py-0.5 border border-gray-300 transition"
                    >
                      Guardian Phone
                    </button>
                  )}
                  {formValues.father_phone && (
                    <button
                      type="button"
                      onClick={() => setFormValues((p) => ({ ...p, notification_whatsapp: p.father_phone }))}
                      className="rounded bg-white hover:bg-emerald-100 text-[10px] font-semibold text-gray-700 px-1.5 py-0.5 border border-gray-300 transition"
                    >
                      Father Phone
                    </button>
                  )}
                </div>
              </div>

              {/* Notification Email */}
              <div>
                <label className="text-xs font-bold text-gray-800 flex items-center justify-between mb-1">
                  <span>✉️ Notification Email Address</span>
                  <span className="text-[10px] text-blue-700 font-semibold">Attendance alerts &amp; circulars</span>
                </label>
                <input
                  type="email"
                  name="notification_email"
                  value={formValues.notification_email}
                  onChange={handleChange}
                  placeholder="e.g. guardian@gmail.com or student@college.edu"
                  className="w-full rounded-md border border-blue-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  <span className="text-[10px] text-gray-500">Quick copy:</span>
                  {formValues.email && (
                    <button
                      type="button"
                      onClick={() => setFormValues((p) => ({ ...p, notification_email: p.email }))}
                      className="rounded bg-white hover:bg-blue-100 text-[10px] font-semibold text-gray-700 px-1.5 py-0.5 border border-gray-300 transition"
                    >
                      Student Email
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-800">Present Address</label>
            <input
              name="address"
              value={formValues.address}
              onChange={handleChange}
              placeholder="House/Road, Area, City"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-800">Permanent Address</label>
            <input
              name="permanent_address"
              value={formValues.permanent_address}
              onChange={handleChange}
              placeholder="Village, Post Office, Upazila, District"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Section 3: Profile Picture (Simple Direct Upload) */}
      <div className="space-y-4">
        <div className="border-b pb-2">
          <h3 className="text-base font-bold text-gray-900">3. Student Photo</h3>
          <p className="text-xs text-gray-500">
            Upload student portrait directly from your device (JPG, PNG, WebP up to 10MB).
          </p>
        </div>

        <div className="max-w-md">
          <ImageUploadInput
            name="photo_url"
            value={formValues.photo_url}
            onChange={(url) => setFormValues((prev) => ({ ...prev, photo_url: url }))}
            folder="students"
            label="Student Portrait Photo"
            helperText="Direct image upload with automatic Cloudflare storage hosting."
          />
        </div>
      </div>

      {/* Section 4: Parents & Guardian Details */}
      <div className="space-y-5">
        <div className="border-b pb-2">
          <h3 className="text-base font-bold text-gray-900">4. Parents & Guardian Information</h3>
          <p className="text-xs text-gray-500">
            Family information. If a student has no father or mother, an alternative legal guardian can be designated.
          </p>
        </div>

        {/* Father Information */}
        <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-gray-700">Father&apos;s Information</span>
            <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                checked={fatherUnavailable}
                onChange={(e) => {
                  setFatherUnavailable(e.target.checked);
                  if (e.target.checked) {
                    setFormValues((p) => ({ ...p, father_name: "", father_phone: "" }));
                  }
                }}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="font-medium text-amber-800">Father is deceased / not available</span>
            </label>
          </div>

          {!fatherUnavailable ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
              <div>
                <label className="block text-xs font-bold text-gray-800">Father&apos;s Full Name</label>
                <input
                  name="father_name"
                  value={formValues.father_name}
                  onChange={handleChange}
                  placeholder="Father's full name"
                  className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800">Father&apos;s Contact Phone</label>
                <input
                  type="tel"
                  name="father_phone"
                  value={formValues.father_phone}
                  onChange={handleChange}
                  placeholder="e.g. 01819223344"
                  className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-800 flex items-center gap-2">
              <span>⚠️</span>
              <span>Father marked as deceased/unavailable. Please ensure a legal guardian is designated below.</span>
            </div>
          )}
        </div>

        {/* Mother Information */}
        <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-gray-700">Mother&apos;s Information</span>
            <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                checked={motherUnavailable}
                onChange={(e) => {
                  setMotherUnavailable(e.target.checked);
                  if (e.target.checked) {
                    setFormValues((p) => ({ ...p, mother_name: "", mother_phone: "" }));
                  }
                }}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="font-medium text-amber-800">Mother is deceased / not available</span>
            </label>
          </div>

          {!motherUnavailable ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
              <div>
                <label className="block text-xs font-bold text-gray-800">Mother&apos;s Full Name</label>
                <input
                  name="mother_name"
                  value={formValues.mother_name}
                  onChange={handleChange}
                  placeholder="Mother's full name"
                  className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800">Mother&apos;s Contact Phone</label>
                <input
                  type="tel"
                  name="mother_phone"
                  value={formValues.mother_phone}
                  onChange={handleChange}
                  placeholder="e.g. 01911556677"
                  className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-800 flex items-center gap-2">
              <span>⚠️</span>
              <span>Mother marked as deceased/unavailable. Please ensure a legal guardian is designated below.</span>
            </div>
          )}
        </div>

        {/* Primary / Legal Guardian Card */}
        <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wide text-blue-900">
                👨‍👧 Primary / Legal Guardian <span className="text-[10px] font-normal text-blue-700">(Recommended)</span>
              </span>
              <p className="text-[11px] text-blue-700 mt-0.5">
                The person responsible for institutional correspondence and emergency decisions.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {!fatherUnavailable && formValues.father_name && (
                <button
                  type="button"
                  onClick={copyFatherToGuardian}
                  className="rounded bg-white border border-blue-300 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 shadow-2xs"
                >
                  Use Father as Guardian
                </button>
              )}
              {!motherUnavailable && formValues.mother_name && (
                <button
                  type="button"
                  onClick={copyMotherToGuardian}
                  className="rounded bg-white border border-blue-300 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 shadow-2xs"
                >
                  Use Mother as Guardian
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-gray-800">
                Guardian Full Name
              </label>
              <input
                name="guardian_name"
                value={formValues.guardian_name}
                onChange={handleChange}
                placeholder="Full name of guardian"
                className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800">
                Guardian Phone Number
              </label>
              <input
                type="tel"
                name="guardian_phone"
                value={formValues.guardian_phone}
                onChange={handleChange}
                placeholder="Emergency contact number"
                className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800">
                Relationship to Student
              </label>
              <select
                name="guardian_relation"
                value={formValues.guardian_relation}
                onChange={handleChange}
                className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Father">Father</option>
                <option value="Mother">Mother</option>
                <option value="Grandfather">Grandfather (Dada / Nana)</option>
                <option value="Grandmother">Grandmother (Dadi / Nani)</option>
                <option value="Uncle">Uncle (Chacha / Mama)</option>
                <option value="Aunt">Aunt (Fupu / Khala)</option>
                <option value="Elder Brother">Elder Brother</option>
                <option value="Elder Sister">Elder Sister</option>
                <option value="Legal Guardian">Legal Guardian / Custodian</option>
                <option value="Orphanage / Welfare">Orphanage / Welfare Organization</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Section 5: Private Card Code & Notes */}
      <div className="space-y-4">
        <div className="border-b pb-2">
          <h3 className="text-base font-bold text-gray-900">
            5. Private Card Code &amp; Notes
          </h3>
          <p className="text-xs text-gray-500">
            Admin-only attendance card code (strictly hidden from students, teachers, and public).
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-bold text-gray-900">
                RFID Code <span className="ml-1 rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-900 uppercase">Admin Only • Private</span>
              </label>
              <button
                type="button"
                onClick={() => setShowRfidCode((v) => !v)}
                className="text-[11px] font-bold text-amber-900 hover:underline cursor-pointer"
              >
                {showRfidCode ? "Hide Code" : "Show Code"}
              </button>
            </div>
            <input
              type={showRfidCode ? "text" : "password"}
              name="rfid_card_id"
              value={formValues.rfid_card_id}
              onChange={handleChange}
              autoComplete="off"
              placeholder="Private code written onto this student's attendance card"
              className="mt-1.5 w-full rounded-md border border-amber-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none font-mono text-xs"
            />
            <p className="text-[11px] text-amber-900/80 mt-1">
              Use this code when writing the physical attendance card. It is never displayed anywhere outside this Admin edit form.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">
              Student Document Name (Optional)
            </label>
            <input
              name="document_name"
              value={formValues.document_name}
              onChange={handleChange}
              placeholder="e.g. HSC Registration Slip / Transcript"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">
              Student Document File URL (Optional)
            </label>
            <input
              name="document_url"
              value={formValues.document_url}
              onChange={handleChange}
              placeholder="e.g. /uploads/documents/std-transcript.pdf or URL"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none font-mono text-xs"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-800">
              Administrative Notes
            </label>
            <textarea
              name="notes"
              rows={2}
              value={formValues.notes}
              onChange={handleChange}
              placeholder="e.g. Scholarship recipient, Olympiad winner, etc."
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Section 6: Student Portal Credentials */}
      <div className="space-y-4">
        <div className="border-b pb-2">
          <h3 className="text-base font-bold text-gray-900">
            6. Student Portal Authentication
          </h3>
          <p className="text-xs text-gray-500">
            Set or reset password for the student to sign in at <code>/student/login</code>.
          </p>
        </div>

        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 space-y-3">
          {initialData?.id && (
            <div className="max-w-md rounded-lg border border-amber-200 bg-amber-50 p-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 block">
                Current Student Password:
              </span>
              <span className="font-mono text-sm font-bold text-amber-950 mt-1 block">
                {initialData.current_password || (initialData.has_password ? "Custom (Encrypted)" : "student123 (Default)")}
              </span>
            </div>
          )}

          <div className="max-w-md">
            <label className="block text-xs font-bold text-gray-800">
              {formValues.id ? "Set New Password (Leave blank to keep current)" : "Initial Password (Optional)"}
            </label>
            <input
              type="password"
              name="password"
              value={formValues.password}
              onChange={handleChange}
              autoComplete="new-password"
              placeholder={formValues.id ? "Enter new password (min 6 characters)" : "Defaults to student123 or Student ID"}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
            <p className="text-[11px] text-gray-500 mt-1.5">
              Passwords are cryptographically hashed using bcrypt (10 rounds). Plaintext passwords are never stored.
            </p>
          </div>
        </div>
      </div>

      {/* Form Action Controls */}
      <div className="flex items-center justify-between pt-4 border-t">
        {!isModal && (
          <Link
            href="/admin/students/list"
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 shadow-xs"
          >
            ← Back to Student Directory
          </Link>
        )}
        <div className="ml-auto flex items-center gap-3">
          <SubmitButton label={initialData?.id ? "Update Student Profile" : "Save Student Profile"} />
        </div>
      </div>
    </form>
  );
}
