# Portfolio and dashboard roadmap

Review date: 26 December 2026. Covers the working tree, including the uncommitted Find Jobs changes.

**Effort:** S = under 2 hours, M = about half a day to 2 days, L = several days (rough guesses).
**Checked:** the frontend builds (with a warning about two files over 500 kB). There are no test or lint scripts. Nothing was run in a browser or against the database.

## Verdict

The base is solid. The backend review found no SQL injection and no way to reach another user's records by ID, and backup covers the personal-data tables. The weak spots are:

1. Some failures are silent, so the screen shows old or missing data with no warning.
2. Your profile lives in several places, and the dashboard can edit only part of the public site.
3. Job tracking stops at one interview date per application.

## Before anything else

- [ ] Commit your uncommitted Find Jobs and footer files. This file lists unfixed security weaknesses, so leave it out of the commit if your repository is public.
- [ ] Note that `npm run dev` talks to the **live** backend by default ([vite.config.js](frontend/vite.config.js#L7)), so local testing edits real data. Set `VITE_API_URL` in `frontend/.env` to use a local one.
- [ ] Check which database plan production uses. [render.yaml](render.yaml#L52) says free (it may not describe your live setup), and free Render databases expire if production is on that plan. Download a backup from the Security page.

## Today (all S)

| # | Fix | What you see now | Where |
|---|---|---|---|
| T1 | Put the per-visitor limiter before the total limiter | One visitor sending 40 contact requests blocks the form for everyone for up to an hour. The same pattern can block the whole API, including your login | [rateLimiter.js](backend/src/middleware/rateLimiter.js#L12-L14) |
| T2 | Count a failed jobs or messages request as a problem | The dashboard can show nothing to do while interviews and follow-ups failed to load | [dashboardData.js](frontend/src/features/dashboard/utils/dashboardData.js#L33-L34) |
| T3 | Ask before leaving when only the query string changes | Unsaved edits to a resume version are lost when you click "Resume Builder" in the sidebar | [useUnsavedChanges.js](frontend/src/hooks/useUnsavedChanges.js#L19) |
| T4 | Let an empty value override the default | Clearing a field in the Portfolio Editor brings the built-in text back on the public site | [portfolioConfig.js](frontend/src/features/portfolio/config/portfolioConfig.js#L4-L20) |
| T5 | Do not silently hand out the built-in resume when the server does not answer | A recruiter can download an old resume | [publicResume.js](frontend/src/features/resume-builder/utils/publicResume.js#L10-L17) |

T1 note: this stops an ordinary visitor using up the shared total. Someone faking IP addresses still can.

T3 note: check that changing filters on the same page does not start asking too.

T4 note: before shipping, look for fields already saved as empty, because they will turn blank on the live site. Check that each section hides cleanly when its value is empty, and check other users of `merge`.

## Next: bugs and fixes

| Item | Impact | Where | Effort |
|---|---|---|---|
| Resume version name is cut at 100 characters without trimming (uncommitted code) | If the cut ends on a space, each save makes a duplicate and "Download PDF" ignores your edits. Fix: add `.trim()`. Also, two openings with the same company and title share one version | [tailor.js](frontend/src/features/find-jobs/utils/tailor.js) (`versionName`) | S |
| Failed job-detail calls count as success | A company's saved openings can disappear with no notice | [jobSources.js](backend/src/services/jobSources.js#L66-L74) | S |
| Matching always includes skills from the built-in profile | Removing a skill from your resume does not remove it from job matching | [jobSearchController.js](backend/src/controllers/jobSearchController.js#L55-L57) | S |
| Jobs added after applying by email get no follow-up date | They never show as due | [FindJobsPage.jsx](frontend/src/features/find-jobs/FindJobsPage.jsx) (`addMailed`) | S |
| Learning links are not validated | A link without `https://` opens your own site | [learningController.js](backend/src/controllers/learningController.js#L18) | S |
| Cancelled projects still show as deadlines | Calendar noise | [events.js](frontend/src/features/calendar/utils/events.js#L26-L27) | S |
| Renaming a resume version leaves the old name on jobs | Tracker and CSV show the wrong name | [resumeVersionController.js](backend/src/controllers/resumeVersionController.js#L4) | S |
| Resume versions failing to load shows "(deleted)" | Looks like data loss | [JobForm.jsx](frontend/src/features/jobs/components/JobForm.jsx#L43) | S |
| New experience is added last, with no reordering | "Currently" keeps showing the old employer | [ExperienceTab.jsx](frontend/src/features/portfolio-editor/tabs/ExperienceTab.jsx#L6) | S |
| Forms lose typed text on Back, reload or close | Notes, tasks, questions and jobs can be lost | [useUnsavedChanges.js](frontend/src/hooks/useUnsavedChanges.js) | M |
| Bookmark titles ignore redirects and error pages; stored icons are unused | Wrong titles; bookmarked sites are sent to Google for icons | [bookmarkController.js](backend/src/controllers/bookmarkController.js#L38-L55), [BookmarksPage.jsx](frontend/src/features/bookmarks/BookmarksPage.jsx#L73) | M |
| Search misses new or edited items for up to a minute | Looks like the save failed | [searchIndex.js](frontend/src/features/search/utils/searchIndex.js#L27) | S |
| Reminders only fire while the server is awake | The morning reminder can arrive late or not until you visit | [reminderService.js](backend/src/services/reminderService.js#L87-L90) | S (external scheduled ping) |

## Next: security and hosting

| Item | Where | Effort |
|---|---|---|
| Stop returning the refresh token in the login response | [authController.js](backend/src/controllers/authController.js#L105) | S |
| Give the same login error for known and unknown emails | [authController.js](backend/src/controllers/authController.js#L223) | S |
| Add a limiter to change-password | [authRoutes.js](backend/src/routes/authRoutes.js#L82) | S |
| Keep the lockout counter across restarts | [seedSuperAdmin.js](backend/src/database/seedSuperAdmin.js#L42) | S |
| Docker only: set `DB_SSL: "false"` and bind Postgres to 127.0.0.1 | [docker-compose.yml](docker-compose.yml) | S |
| Return 400 rather than 500 for bad IDs, values and page numbers | [errorHandler.js](backend/src/middleware/errorHandler.js) | M |

## Improvements: public site

| Item | Effort |
|---|---|
| Use a full address for the social preview image; add canonical link, `robots.txt`, `sitemap.xml` | S |
| Link contact form labels to inputs; add a main landmark and skip link | S |
| Decide whether service prices on `/advanced` should be visible to recruiters | S |
| Stop showing the app install prompt to visitors | S |
| Show a static ID card on phones instead of the 3D one | M |

## Profile updates from the dashboard

| Content | Editable today? |
|---|---|
| Hero text, about, skills, experience, projects, contact links | Yes, Portfolio Editor (classic view) |
| Resume, phone, location, education, certifications | Yes, Resume Builder (education and certifications are not shown on the site) |
| Photo | No (the avatar setting changes only one small picture) |
| Rotating role titles, footer roles, about facts, section copy | No |
| Services and prices | No |
| Most of the 3D view (name, titles, about, tech chips) | No |
| Page title, description, social image | No |

Build in this order:

1. **One Profile record** that feeds the site, resume, chatbot and job matching (L). Today a saved resume overrides the editor in chatbot answers ([knowledgeService.js](backend/src/services/knowledgeService.js#L176-L177)).
2. Make the 3D view read that record (M).
3. Photo upload (M). This needs somewhere to store files.
4. Editable roles, section copy, SEO text, and show/hide switches per section (M).
5. Education and certifications sections on the site (S to M).
6. A checklist for external profiles (LinkedIn, Naukri, GitHub) with "last updated" dates and a reminder (M).

## New features: jobs, notes and tasks

Suggested order:

| # | Feature | Why | Effort |
|---|---|---|---|
| F1 | More stages: saved, applied, screening, interview, offer, rejected | You can park jobs before applying | S |
| F2 | Follow-up "Done" and "Snooze", with a contact log | A follow-up now stays due until you edit the date | M |
| F3 | Job detail page with linked notes, tasks and prep checklist | Nothing links tasks or notes to a job | L |
| F4 | Interview rounds: type, date, questions asked, result | Only one interview date per job now | L |
| F5 | Freeze a copy of the resume you sent | The saved version can still be edited afterwards | M |
| F6 | Turn a contact message into a job entry; mark messages replied | Recruiter messages stay in a separate inbox | M |
| F7 | Pipeline chart: applications per week, response rate | The dashboard has no job trend | M |
| F8 | Alert before an interview (push) | Only a daily digest now | M |
| F9 | Missed mock questions go into revision | Mock results do not affect Daily Prep | M |

F3, F4 and F5 fit together as one piece of work.

## Small or optional

- Page the Super Admin user list (only the first 20 show).
- Hide "Find Jobs" from non-owner accounts, and decide whether the admin pages are still needed.
- Add amount paid to projects, so partial payments are not counted as fully pending.
- Add tests for job matching and backup/restore.
- Worth checking: the job list re-scores every opening on each load, which may be slow on a small server.

## What this review covered

Three reviewers read the backend, the dashboard and the public site, and one pass covered the uncommitted changes. The backend code was read in full apart from most of the built-in profile data. Only partly read or skipped: most of the 3D view, CSS, the chatbot components, login screens, resume editor and PDF code, several shared UI components, and parts of some dashboard pages. The top items were checked a second time in the code; the others come from a single reading, so confirm each one as you pick it up.
