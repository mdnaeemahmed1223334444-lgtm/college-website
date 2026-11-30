import type { NavNode } from "@/types/navigation";

// Menu + route tree for the admin area, organized strictly in 16 categories.
export const adminNav: NavNode[] = [
  {
    title: "Dashboard",
    href: "/admin",
    icon: "dashboard",
    sections: [
      "Total Students",
      "Total Teachers & Staff",
      "Attendance Statistics",
      "Examination Statistics",
      "Admission Statistics",
      "Financial Overview",
      "Recent Activities",
      "Pending Tasks",
    ],
  },
  {
    title: "Website Management",
    href: "/admin/website",
    icon: "website",
    children: [
      {
        title: "Homepage & Banner Management",
        href: "/admin/website/homepage",
      },
      {
        title: "ScrollExpand Opening Hero",
        href: "/admin/website/scroll-expand-hero",
      },
      {
        title: "Menu Links",
        href: "/admin/website/navigation",
      },
      {
        title: "Website Pages & Sections",
        href: "/admin/website/pages",
      },
      {
        title: "College Name & Logo",
        href: "/admin/website/branding",
      },
      {
        title: "Colors & Appearance",
        href: "/admin/website/appearance",
      },
      {
        title: "SEO Settings",
        href: "/admin/website/seo",
      },
      {
        title: "Footer, Address & Contact",
        href: "/admin/website/footer",
      },
      {
        title: "Social Media Links",
        href: "/admin/website/social-links",
      },
      {
        title: "Feature Switches",
        href: "/admin/website/features",
      },
    ],
  },
  {
    title: "Student Management",
    href: "/admin/students",
    icon: "students",
    children: [
      {
        title: "Add Student",
        href: "/admin/students/add",
        sections: [
          "Select batch (running)",
          "Select group: Science / Business Studies / Humanities",
          "Personal, guardian & contact details",
          "Photo upload (R2, private)",
          "Create login account (optional)",
        ],
      },
      {
        title: "All Students (Edit / Delete)",
        href: "/admin/students/list",
        sections: [
          "Filter: Batch, Year, Group, Status",
          "Open a student to edit EVERYTHING (incl. group)",
        ],
      },
      {
        title: "Batches & Sessions",
        href: "/admin/students/batches",
        sections: [
          "Create batch (e.g. HSC Batch 26)",
          "Batch status: Running / Passed",
          "Running batch year: 1st Year / 2nd Year (promote 1st to 2nd)",
          "Students of each batch, split by Science / Business Studies / Humanities",
        ],
      },
      {
        title: "Transfer & Group Change",
        href: "/admin/students/transfer",
        sections: [
          "Select student",
          "Move to another RUNNING batch (e.g. did not pass HSC)",
          "Change group (Science / Business Studies / Humanities)",
          "New roll (optional)",
          "Reason",
          "Transfer history log",
        ],
      },
      {
        title: "Admission Records",
        href: "/admin/students/admission-records",
      },
      {
        title: "Student ID Generation",
        href: "/admin/students/id-generation",
      },
      {
        title: "Student Status Management",
        href: "/admin/students/status",
      },
      {
        title: "Bulk Import / Export",
        href: "/admin/students/import-export",
      },
      {
        title: "Student Documents",
        href: "/admin/students/documents",
      },
      {
        title: "Student Accounts",
        href: "/admin/students/accounts",
      },
    ],
  },
  {
    title: "Teacher & Staff Management",
    href: "/admin/staff",
    icon: "staff",
    children: [
      {
        title: "Add / Edit / Remove Staff",
        href: "/admin/staff/list",
      },
      {
        title: "Teacher Profiles",
        href: "/admin/staff/profiles",
      },
      {
        title: "Department & Subject Assignment",
        href: "/admin/staff/departments",
      },
      {
        title: "Class & Section Assignment",
        href: "/admin/staff/class-section",
      },
      {
        title: "Teacher Workload",
        href: "/admin/staff/workload",
      },
      {
        title: "Staff Attendance",
        href: "/admin/staff/attendance",
      },
      {
        title: "Employment Records",
        href: "/admin/staff/employment",
      },
      {
        title: "Teacher Accounts",
        href: "/admin/staff/accounts",
      },
    ],
  },
  {
    title: "Academic Management",
    href: "/admin/academic",
    icon: "academic",
    children: [
      {
        title: "Departments",
        href: "/admin/academic/departments",
      },
      {
        title: "Classes & Sections",
        href: "/admin/academic/classes",
      },
      {
        title: "Subjects",
        href: "/admin/academic/subjects",
      },
      {
        title: "Academic Sessions",
        href: "/admin/academic/sessions",
      },
      {
        title: "Class Routines",
        href: "/admin/academic/routines",
      },
      {
        title: "Academic Calendar",
        href: "/admin/academic/calendar",
      },
      {
        title: "Class Teacher Assignment",
        href: "/admin/academic/class-teachers",
      },
      {
        title: "Subject Teacher Assignment",
        href: "/admin/academic/subject-teachers",
      },
      {
        title: "Academic Rules & Regulations",
        href: "/admin/academic/rules",
      },
    ],
  },
  {
    title: "Examination & Results",
    href: "/admin/examinations",
    icon: "examinations",
    children: [
      {
        title: "Create Examinations",
        href: "/admin/examinations/create",
      },
      {
        title: "Exam Schedule",
        href: "/admin/examinations/schedule",
      },
      {
        title: "Exam Hall Management",
        href: "/admin/examinations/halls",
      },
      {
        title: "Marks Management",
        href: "/admin/examinations/marks",
      },
      {
        title: "Grading System",
        href: "/admin/examinations/grading",
      },
      {
        title: "Result Approval",
        href: "/admin/examinations/approval",
      },
      {
        title: "Publish Results",
        href: "/admin/examinations/publish",
      },
      {
        title: "Result Correction",
        href: "/admin/examinations/correction",
      },
      {
        title: "Merit List & Ranking",
        href: "/admin/examinations/merit-list",
      },
      {
        title: "Marksheet Generation",
        href: "/admin/examinations/marksheets",
      },
      {
        title: "Result History",
        href: "/admin/examinations/history",
      },
    ],
  },
  {
    title: "Attendance Management",
    href: "/admin/attendance",
    icon: "attendance",
    children: [
      {
        title: "View All Attendance",
        href: "/admin/attendance/all",
      },
      {
        title: "Student Attendance",
        href: "/admin/attendance/students",
      },
      {
        title: "Staff Attendance",
        href: "/admin/attendance/staff",
      },
      {
        title: "Attendance Correction",
        href: "/admin/attendance/correction",
      },
      {
        title: "Attendance Reports",
        href: "/admin/attendance/reports",
      },
      {
        title: "Attendance Rules & Deadlines",
        href: "/admin/attendance/rules",
      },
      {
        title: "Attendance Locking",
        href: "/admin/attendance/locking",
      },
    ],
  },
  {
    title: "Admission Management",
    href: "/admin/admissions",
    icon: "admissions",
    children: [
      {
        title: "Admission Applications",
        href: "/admin/admissions/applications",
      },
      {
        title: "Application Review & Verification",
        href: "/admin/admissions/review",
      },
      {
        title: "Admission Selection",
        href: "/admin/admissions/selection",
      },
      {
        title: "Admission Results",
        href: "/admin/admissions/results",
      },
      {
        title: "Student Enrollment",
        href: "/admin/admissions/enrollment",
      },
      {
        title: "Admission Settings",
        href: "/admin/admissions/settings",
      },
    ],
  },
  {
    title: "Finance Management",
    href: "/admin/finance",
    icon: "finance",
    children: [
      {
        title: "Fee Structure",
        href: "/admin/finance/fee-structure",
      },
      {
        title: "Student Payments",
        href: "/admin/finance/payments",
      },
      {
        title: "Due Payments",
        href: "/admin/finance/dues",
      },
      {
        title: "Payment Verification",
        href: "/admin/finance/verification",
      },
      {
        title: "Scholarships & Waivers",
        href: "/admin/finance/scholarships",
      },
      {
        title: "Payment Receipts",
        href: "/admin/finance/receipts",
      },
      {
        title: "Financial Reports",
        href: "/admin/finance/reports",
      },
      {
        title: "Payment Settings",
        href: "/admin/finance/settings",
      },
    ],
  },
  {
    title: "Content Management",
    href: "/admin/content",
    icon: "content",
    children: [
      {
        title: "Notice Management",
        href: "/admin/content/notices",
      },
      {
        title: "News & Events",
        href: "/admin/content/news-events",
      },
      {
        title: "Gallery Management",
        href: "/admin/content/gallery",
      },
      {
        title: "Photo & Video Uploads",
        href: "/admin/content/uploads",
      },
      {
        title: "Document Management",
        href: "/admin/content/documents",
      },
      {
        title: "Career Circulars",
        href: "/admin/content/career-circulars",
      },
      {
        title: "Holiday Management",
        href: "/admin/content/holidays",
      },
      {
        title: "Draft & Publish",
        href: "/admin/content/drafts",
      },
      {
        title: "Scheduled Publishing",
        href: "/admin/content/scheduled",
      },
    ],
  },
  {
    title: "Communication Center",
    href: "/admin/communication",
    icon: "communication",
    children: [
      {
        title: "Email Broadcast & Sender",
        href: "/admin/communication/email",
      },
      {
        title: "WhatsApp Broadcast & Sender",
        href: "/admin/communication/whatsapp",
      },
      {
        title: "SMS Broadcast",
        href: "/admin/communication/sms",
      },
      {
        title: "Message Templates",
        href: "/admin/communication/templates",
      },
      {
        title: "Communication History",
        href: "/admin/communication/history",
      },
      {
        title: "Delivery Reports",
        href: "/admin/communication/delivery-reports",
      },
    ],
  },
  {
    title: "Library Management",
    href: "/admin/library",
    icon: "library",
    children: [
      {
        title: "Book Management",
        href: "/admin/library/books",
      },
      {
        title: "Book Categories",
        href: "/admin/library/categories",
      },
      {
        title: "Book Issue & Return",
        href: "/admin/library/issue-return",
      },
      {
        title: "Library Members",
        href: "/admin/library/members",
      },
      {
        title: "Library Reports",
        href: "/admin/library/reports",
      },
    ],
  },
  {
    title: "Submission Approval Center",
    href: "/admin/approvals",
    icon: "approvals",
    sections: [
      "Review submission",
      "Approved? Yes -> Confirm & Publish",
      "Approved? No -> Return to teacher for correction",
    ],
    children: [
      {
        title: "Pending Attendance Submissions",
        href: "/admin/approvals/pending-attendance",
      },
      {
        title: "Pending Marks Submissions",
        href: "/admin/approvals/pending-marks",
      },
      {
        title: "Attendance Correction Requests",
        href: "/admin/approvals/attendance-corrections",
      },
      {
        title: "Marks Correction Requests",
        href: "/admin/approvals/marks-corrections",
      },
    ],
  },
  {
    title: "Reports & Analytics",
    href: "/admin/reports",
    icon: "reports",
    children: [
      {
        title: "Student Reports",
        href: "/admin/reports/students",
      },
      {
        title: "Academic Reports",
        href: "/admin/reports/academic",
      },
      {
        title: "Examination Reports",
        href: "/admin/reports/examination",
      },
      {
        title: "Attendance Reports",
        href: "/admin/reports/attendance",
      },
      {
        title: "Financial Reports",
        href: "/admin/reports/financial",
      },
      {
        title: "Admission Reports",
        href: "/admin/reports/admission",
      },
      {
        title: "Teacher Performance Reports",
        href: "/admin/reports/teacher-performance",
      },
      {
        title: "Export PDF / Excel / CSV",
        href: "/admin/reports/export",
      },
    ],
  },
  {
    title: "Users & Permissions",
    href: "/admin/users",
    icon: "users",
    children: [
      {
        title: "Create User Accounts",
        href: "/admin/users/accounts",
      },
      {
        title: "Manage Roles & Permissions",
        href: "/admin/users/roles",
      },
      {
        title: "Custom Roles",
        href: "/admin/users/custom-roles",
      },
      {
        title: "Reset Passwords",
        href: "/admin/users/reset-passwords",
      },
      {
        title: "Activate / Suspend Accounts",
        href: "/admin/users/status",
      },
      {
        title: "Login History",
        href: "/admin/users/login-history",
      },
    ],
  },
  {
    title: "System Settings & Security",
    href: "/admin/settings",
    icon: "settings",
    children: [
      {
        title: "College Information",
        href: "/admin/settings/college-info",
      },
      {
        title: "Academic Settings",
        href: "/admin/settings/academic",
      },
      {
        title: "Grading Configuration",
        href: "/admin/settings/grading",
      },
      {
        title: "Fee Configuration",
        href: "/admin/settings/fees",
      },
      {
        title: "Portal Settings",
        href: "/admin/settings/portal",
      },
      {
        title: "Language & Timezone",
        href: "/admin/settings/language-timezone",
      },
      {
        title: "Integrations & API",
        href: "/admin/settings/integrations",
      },
      {
        title: "Database Backup & Restore",
        href: "/admin/security/backup",
      },
      {
        title: "Security Settings",
        href: "/admin/security/security-settings",
      },
      {
        title: "Session & Login Security",
        href: "/admin/security/sessions",
      },
      {
        title: "Activity Logs & Admin History",
        href: "/admin/security/activity-logs",
      },
    ],
  },
];
