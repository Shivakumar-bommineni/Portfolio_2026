// Default resume — mirrors Bommineni_Shivakumar_CHRP_Developer_Updated.docx.
// Section order: Summary, Technical Skills, Experience, Education, Certifications.
export const SCHEMA_VERSION = 2;

export const DEFAULT_RESUME = {
  "schemaVersion": 2,
  "header": {
    "name": "Bommineni Shivakumar",
    "title": "Full Stack Developer",
    "location": "Hyderabad, India (Open to relocation)",
    "phone": "+91 9177113297",
    "email": "shivabommineni3@gmail.com",
    "linkedin": "linkedin.com/in/shivakumar-bommineni-331406292/",
    "github": "",
    "website": ""
  },
  "summary": "Results-driven Full Stack Developer with 1.8+ years of professional experience in designing, developing, and maintaining scalable web applications using React.js, Next.js, JavaScript, TypeScript, Node.js, Express.js, and SQL/NoSQL databases. Experienced in building enterprise applications, including a Learning Management System (LMS) for Schneider Electric, HRMIS, Applicant Tracking System (ATS), and healthcare booking platforms. Proficient in developing responsive user interfaces, RESTful APIs, database integration, authentication, role-based access control (RBAC), dynamic dashboards, and workflow automation. Strong understanding of full-stack development, API integration, performance optimization, debugging, and version control using Git/GitHub, with hands-on experience contributing across the software development lifecycle in Agile environments.",
  "skills": [
    {
      "label": "Languages",
      "value": "JavaScript, SQL, HTML5, CSS3, TypeScript"
    },
    {
      "label": "Backend",
      "value": "Node.js, Express.js, Next.js API Routes / Route Handlers, RESTful APIs, API Integration, SignalR"
    },
    {
      "label": "Frontend",
      "value": "React.js, Next.js, Redux, Context API, Bootstrap, Responsive UI Development, Component-Based Architecture"
    },
    {
      "label": "Databases",
      "value": "MySQL, MongoDB, SQL Server, PostgreSQL (Npgsql)"
    },
    {
      "label": "Cloud & Tools",
      "value": "AWS S3, Azure, Hostinger, Git/GitHub, Visual Studio, Postman"
    },
    {
      "label": "Architecture",
      "value": "Full-Stack Development, MVC, CRUD Operations, Server-Side Rendering (SSR), Static Site Generation (SSG), API Routes, Agile/Scrum"
    },
    {
      "label": "Security",
      "value": "JWT Authentication, OTP-Based Two-Factor Authentication (2FA), Role-Based Access Control (RBAC), Authorization, Audit Logging"
    },
    {
      "label": "Development Practices",
      "value": "Unit Testing, Code Reviews, Debugging, Performance Optimization, Responsive Design, Agile/Scrum"
    }
  ],
  "experience": [
    {
      "role": "Full Stack Developer",
      "company": "CHRP-INDIA",
      "location": "",
      "startDate": "Apr 2026",
      "endDate": "Present",
      "bullets": [],
      "projects": [
        {
          "title": "Project: Schneider Electric – Learning Management System (LMS) | Enterprise Application) | Hyderabad",
          "intro": "",
          "bullets": [
            "Developed an enterprise Learning Management System (LMS) and XR assessment platform to manage training programs, course assignments, learner progress, assessments, and certification workflows.",
            "Implemented secure authentication and multi-tenant organization routing with OTP verification, JWT-based authentication, password policies, and role-based access control (RBAC) for Super Admins, Admins, Trainers, Learners, and External Candidates.",
            "Integrated HLS-based video streaming with AES-128 encryption and secure key delivery, and developed a SCORM 1.2/2004 runtime player to track lesson completion, session duration, bookmarking, and assessment scores.",
            "Developed a dynamic assessment engine with question banks, bulk Excel/CSV imports, randomized questions, configurable attempt limits, automated scoring, and secure tokenized assessment links for external candidates.",
            "Built automated certification workflows with customizable certificate templates, PDF generation, QR-code verification, and Microsoft Teams integration for training schedules, meeting links, and attendance tracking.",
            "Developed responsive analytics dashboards using React.js and Tailwind CSS to track learner completion rates, assessment performance, training effectiveness, target vs. achievement, and overdue learners, with CSV, Excel, and PDF export functionality."
          ]
        },
        {
          "title": "Internal Project: Human Resource Management Information System (HRMIS)",
          "intro": "Developed and enhanced internal HRMIS modules using React.js, Vite, Tailwind CSS, Recharts, REST APIs, ASP.NET Core (.NET), EF Core, PostgreSQL, AWS S3, and Git.",
          "bullets": [
            "Developed employee management modules for employee profiles, employment status, service records, profile-journey timeline, profile-completion reminders, reporting manager assignments, self-onboarding, and organizational charts.",
            "Integrated eSSL biometric attendance via a scheduled SOAP sync service with per-device sync logs, idempotent punch upserts, automatic retries, and failure/recovery email alerts; built daily, monthly, register, and personal attendance views.",
            "Built break tracking with break-in/break-out pairing, duration calculation, configurable break rules, real-time over-break alerts, and break corrections, along with attendance regularization approvals, grace-time and half-day rules, and selfie/IP-restricted attendance.",
            "Developed Leave Management with leave types, policies, rules, comp-off, carry-forward and lapse, automated accrual jobs, Excel balance imports, and manager approval dashboards; built Holiday Master with automated holiday reminder emails.",
            "Implemented a multi-step probation workflow (review, confirmation/extension, email notifications) and exit management covering resignations, notice-period tracking, and printable exit clearance sheets.",
            "Developed Daily SCRUM and worklog modules for task planning, end-of-day reports, manager reviews, missed-report tracking, automated reminders, Excel import, and scrum insight analytics.",
            "Built Team Skill Matrix (self/manager assessments, skill-gap analysis) and a Project Hub for milestones, resource allocation, and project metrics; implemented RBAC with a role switcher, audit logs, in-app notifications, Excel/PDF exports, and responsive role-based dashboards."
          ]
        },
        {
          "title": "Internal Project: Applicant Tracking System (ATS)",
          "intro": "Developed and enhanced recruitment management features using Nuxt.js (Vue 3), TypeScript, Node.js, PostgreSQL, Drizzle ORM, Tailwind CSS, AWS S3, and REST APIs.",
          "bullets": [
            "Developed end-to-end recruitment workflows covering job requisitions with hiring targets, custom application forms, a Kanban candidate pipeline with granular hiring stages, stage-history logs, call logging, and automated stage-based emails.",
            "Implemented QR-code-based walk-in registration with a daily token queue and printable summaries; integrated resume parsing (PDF/DOC/DOCX with Tesseract OCR fallback) and AI-based candidate scoring against per-job criteria.",
            "Built a secure, token-based candidate document portal with dynamic Fresher/Experienced checklists, in-browser previews, approval/rejection workflows, background verification, and reference checks.",
            "Developed multi-round interview scheduling with candidate self-scheduling slots, Google Calendar/Outlook sync, structured feedback scorecards, and guest reviewer access.",
            "Implemented offer acceptance and onboarding workflows, custom role-based access control with division-level data scoping, duplicate candidate detection, and audit logs with field-level change tracking.",
            "Built a public Jobs API, an embeddable careers widget, and a WordPress plugin for live job listings, along with recruitment reports, Excel exports, and multi-language (i18n) support."
          ]
        }
      ]
    },
    {
      "role": "Full Stack Web Developer",
      "company": "Perennial Code IT & Consultant Pvt. Ltd.",
      "location": "Hyderabad",
      "startDate": "Mar 2025",
      "endDate": "Apr 2026",
      "bullets": [
        "Developed full-stack web applications using React.js, JavaScript, Node.js, Express.js, SQL, and MongoDB, building responsive interfaces and scalable backend services to support business requirements.",
        "Developed BookMyOT, a platform for managing anesthesiologist doctors, hospital bookings, patient queries, and leads, including a doctor mobile application, hospital portal, and separate Admin and Super Admin dashboards.",
        "Implemented subscription-based hospital access, role-based login workflows, doctor availability management, booking coordination, and lead tracking to streamline communication between hospitals and anesthesiologists.",
        "Developed internal company projects, including the corporate website, CRM system, construction management applications, and health checkup websites, implementing business workflows, data management, and responsive user interfaces.",
        "Built dynamic landing pages and content management features that allowed administrators to update website text, images, banners, advertisements, and promotional content directly through the admin dashboard without requiring code changes.",
        "Developed and integrated RESTful APIs using Node.js and Express.js, implemented CRUD operations, database queries, authentication, form validation, and error handling, and supported API testing, Git/GitHub version control, deployment, debugging, and production issue resolution."
      ],
      "projects": []
    }
  ],
  "education": [
    {
      "degree": "Master of Computer Applications (MCA)",
      "school": "Chaitanya Deemed To Be University, Hanamkonda,Telangana",
      "startDate": "2021",
      "endDate": "2023",
      "grade": "CGPA: 9.8"
    },
    {
      "degree": "Bachelor of Science (B.Sc.)",
      "school": "Satavahana University, Karimnagar,Telangana",
      "startDate": "2018",
      "endDate": "2021",
      "grade": "CGPA: 9.55"
    }
  ],
  "certifications": [
    "MERN Stack Full Stack Development – Quality Thought, Hyderabad"
  ],
  "projects": []
};
