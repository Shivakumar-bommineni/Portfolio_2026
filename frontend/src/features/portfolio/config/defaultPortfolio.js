/* ── default portfolio config ── */
export const DEFAULT_CONFIG = {
  contentVersion: 2, // raise it together with contentUpdate.js when old saved content must be updated
  hero: {
    name: "Shivakumar Bommineni",
    title: "Full Stack Developer",
    bio: "I build business software from the screen to the database: the Skill Bridge LMS learning platform, an HR management system (HRMIS) and a recruitment system (ATS). React.js, Node.js, ASP.NET Core and PostgreSQL.",
    handle: "ShivaKumar_B",
    eyebrow: "Available to Work",
    avatarText: "SB",
    avatarUrl: "",
  },
  about: {
    paragraphs: [
      "I'm Shivakumar Bommineni, a full stack developer in Hyderabad. At CHRP-INDIA I work on three kinds of business software: the Skill Bridge LMS learning platform, an HR management system (HRMIS) and a recruitment system (ATS).",
      "My work covers the whole feature: the React.js or Vue screens, the REST APIs in Node.js or ASP.NET Core, the PostgreSQL tables behind them, and role-based access so each person sees only what they should.",
      "Before this I worked at Perennial Code on hospital booking and other web platforms. I like clear screens, readable code and features that remove manual work.",
    ],
    highlights: [
      {
        icon: "⚡",
        title: "Backend Engineering",
        desc: "REST APIs, authentication, database design with Node.js & Express.",
      },
      {
        icon: "🎨",
        title: "Frontend Development",
        desc: "Responsive, accessible UIs with React.js, Next.js, and modern CSS.",
      },
      {
        icon: "🔐",
        title: "Security First",
        desc: "JWT, bcrypt, rate limiting, RBAC — security is never an afterthought.",
      },
      {
        icon: "🗃️",
        title: "Database Design",
        desc: "PostgreSQL, MongoDB — schema design, indexing, and query optimization.",
      },
    ],
  },
  skills: [
    { icon: "🌐", name: "HTML5", level: "Expert", cat: "Frontend" },
    { icon: "🎨", name: "CSS3", level: "Expert", cat: "Frontend" },
    { icon: "⚡", name: "JavaScript", level: "Expert", cat: "Frontend" },
    { icon: "⚛️", name: "React.js", level: "Expert", cat: "Frontend" },
    { icon: "▲", name: "Next.js", level: "Advanced", cat: "Frontend" },
    { icon: "🔷", name: "TypeScript", level: "Advanced", cat: "Frontend" },
    { icon: "🟢", name: "Node.js", level: "Expert", cat: "Backend" },
    { icon: "📡", name: "REST APIs", level: "Expert", cat: "Backend" },
    { icon: "🔌", name: "Socket.io", level: "Advanced", cat: "Backend" },
    { icon: "🔐", name: "JWT / Auth", level: "Expert", cat: "Backend" },
    { icon: "🐘", name: "PostgreSQL", level: "Advanced", cat: "Database" },
    { icon: "🍃", name: "MongoDB", level: "Intermediate", cat: "Database" },
    { icon: "🐙", name: "Git/GitHub", level: "Expert", cat: "DevOps" },
    { icon: "🐋", name: "Docker", level: "Intermediate", cat: "DevOps" },
    { icon: "☁️", name: "AWS", level: "Intermediate", cat: "DevOps" },
  ],
  experience: [
    {
      company: "CHRP-INDIA",
      role: "Full Stack Developer",
      startDate: "Apr 2026",
      endDate: "Present",
      location: "Hyderabad",
      bullets: [
        "HRMIS: build attendance, leave, probation and exit features with React.js, ASP.NET Core and PostgreSQL, including eSSL biometric attendance and Excel reports.",
        "ATS: extend the recruitment system with walk-in registration, interview scheduling, review stages and hiring target reports, using Nuxt.js (Vue 3), TypeScript and PostgreSQL.",
        "Skill Bridge LMS: developed admin, trainer and learner screens in React.js for courses, assessments, certificates, events and dashboards.",
        "Work with QA and HR teams from requirement to release, with Git/GitHub and Agile/Scrum.",
      ],
    },
    {
      company: "Perennial Code IT & Consultant Pvt. Ltd.",
      role: "Full Stack Web Developer",
      startDate: "Mar 2025",
      endDate: "Apr 2026",
      location: "Hyderabad",
      bullets: [
        "Built BookMyOT, a platform where hospitals book anesthesiologists, with a hospital portal and Admin and Super Admin dashboards.",
        "Developed the company website, a CRM, construction management applications and health checkup websites.",
        "Built REST APIs with Node.js and Express.js, with authentication, form validation and SQL and MongoDB databases.",
        "Made landing pages that administrators can edit (text, images, banners) without code changes.",
      ],
    },
    {
      company: "SRNR IT SOLUTIONS PVT LTD",
      role: "MERN Full Stack Intern",
      startDate: "Dec 2024",
      endDate: "Mar 2025",
      location: "Hyderabad, Telangana, India · On-site",
      bullets: [
        "Worked as a MERN Full Stack Intern, gaining hands-on experience in developing and maintaining web applications.",
        "Developed responsive user interfaces using React.js, JavaScript, HTML, CSS."
      ],
    },
    {
      company: "Quality Thought Infosystems",
      role: "MERN Full Stack Web Development Trainee",
      startDate: "Nov 2023",
      endDate: "Apr 2024",
      location: "Hyderabad, Telangana, India · On-site",
      bullets: [
        "Completed intensive MERN Full Stack Web Development training with hands-on experience in building web applications.",
        "Gained hands-on experience in building dynamic web applications using MongoDB, Express.js, React.js, and Node.js."
      ],
    }
  ],
  projects: [
    {
      num: "01",
      title: "Skill Bridge LMS – Learning Management System",
      company: "CHRP-INDIA",
      desc: "A training platform where admins and trainers create courses and assessments, learners complete them, and dashboards show the progress.",
      points: [
        "Separate admin, trainer and learner portals with role-based access",
        "Assessments with question banks, attempt limits and links for external candidates",
        "SCORM, video and WebGL course content that opens in the browser",
        "Certificates, event calendar, notifications and dashboards with exports",
      ],
      tags: ["React.js", "Tailwind CSS", "ASP.NET Core", "REST APIs", "SignalR", "PostgreSQL", "AWS S3", "SCORM"],
      github: "#",
      live: "#",
    },
    {
      num: "02",
      title: "HRMIS – Human Resource Management System",
      company: "CHRP-INDIA",
      desc: "HR software for employee records, attendance, leave, probation and exit, with its own screens for HR, managers and employees.",
      points: [
        "Attendance from eSSL biometric devices, with break and half-day rules",
        "Leave requests, balances, comp-off and holiday calendar with manager approval",
        "Digital exit forms and clearance stages that print like the paper forms",
        "Daily work reports, audit logs, role-based access and Excel/PDF exports",
      ],
      tags: ["React.js", "Vite", "Recharts", "ASP.NET Core", "REST APIs", "RBAC", "PostgreSQL", "AWS S3", "Docker"],
      github: "#",
      live: "#",
    },
    {
      num: "03",
      title: "ATS – Applicant Tracking System",
      company: "CHRP-INDIA",
      desc: "Recruitment software that follows a candidate from job opening to walk-in, interview, offer and onboarding. Customised from an open-source ATS for CHRP's hiring process.",
      points: [
        "Walk-in registration with QR code, daily token queue and resume auto-fill",
        "Interview calendar, panel feedback and HR review stages",
        "Target reports for open positions, closing dates and hires",
        "PDF and Word resume previews in the browser, with OCR for scanned files",
      ],
      tags: ["Nuxt.js", "Vue 3", "TypeScript", "Tailwind CSS", "Node.js", "REST APIs", "PostgreSQL", "Drizzle ORM", "AWS S3"],
      github: "#",
      live: "#",
    },
    {
      num: "04",
      title: "ESH Portal – Safety, Health and Environment Training",
      company: "CHRP-INDIA",
      desc: "A training portal for safety, health and environment (ESH). Learners play XR and VR training modules with attendance tracking, admins and managers assign courses, and reports show who is trained.",
      points: [
        "XR and VR training modules that learners play, with attendance tracking",
        "Separate screens for admins, managers and trainers, with role-based access",
        "SCORM courses, quizzes, certificates and badges",
        "Courses assigned to groups and teams, plus events and feedback",
        "Organogram, activity log, live notifications and exportable reports",
      ],
      tags: ["React.js", "Tailwind CSS", "Recharts", "SignalR", "ASP.NET Core", "REST APIs", "JWT", "PostgreSQL", "AWS S3"],
      github: "#",
      live: "#",
    },
    {
      num: "05",
      title: "BookMyOT – Hospital Booking Platform",
      company: "Perennial Code",
      desc: "Developed a hospital booking platform to streamline scheduling of anesthetists and surgeons for planned and emergency procedures. Built with responsive dashboards and deployed on Hostinger.",
      tags: ["React.js", "SQL", "Node.js", "Hospital Mgmt", "Hostinger"],
      github: "#",
      live: "#",
    },
    {
      num: "06",
      title: "Giivv – E-Commerce Website (PWA)",
      desc: "Developed a responsive e-commerce platform with progressive web app (PWA) features, including cart, wishlist, category filtering, and secure online payment workflows.",
      tags: ["React.js", "PWA", "JavaScript", "E-Commerce", "REST APIs"],
      github: "#",
      live: "#",
    },
    {
      num: "07",
      title: "Smart Visitor Management System with QR Code",
      desc: "Developed a contactless visitor management system using QR code technology. Generates unique visitor passes delivered via WhatsApp and Email for instant, secure gate check-in.",
      tags: ["React.js", "Node.js", "Express.js", "SQL", "QR Code", "WhatsApp API"],
      github: "#",
      live: "#",
    },
  ],
  contact: {
    email: "shivabommineni3@gmail.com",
    github: "https://github.com/shivakumar-bommineni",
    linkedin: "https://www.linkedin.com/in/shivakumar-bommineni-331406292/",
  },
  theme: { primary: "#2563eb", accent: "#7c3aed" },
};

export const SKILL_CATS = ["Frontend", "Backend", "Database", "DevOps"];

export const CAT_COLORS = {
  Frontend: {
    bg: "rgba(96,165,250,.12)",
    border: "rgba(96,165,250,.25)",
    color: "#60a5fa",
  },
  Backend: {
    bg: "rgba(167,139,250,.12)",
    border: "rgba(167,139,250,.25)",
    color: "#a78bfa",
  },
  Database: {
    bg: "rgba(52,211,153,.12)",
    border: "rgba(52,211,153,.25)",
    color: "#34d399",
  },
  DevOps: {
    bg: "rgba(251,191,36,.12)",
    border: "rgba(251,191,36,.25)",
    color: "#fbbf24",
  },
};

export const LEVEL_PCT = { Expert: 100, Advanced: 80, Intermediate: 60, Beginner: 40 };
