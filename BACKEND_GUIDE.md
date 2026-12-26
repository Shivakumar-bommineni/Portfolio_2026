# Backend guide

How the backend works, from start to end. All paths are inside `backend/src/`.

---

## 1. The big picture

It is a **Node.js + Express** server with a **PostgreSQL** database, **Socket.IO** for live messages and **JWT cookies** for login.

```
Browser
  |
  |-- /api/... --------> Vercel (frontend) --forwards--> Render (this backend) --> PostgreSQL
  |
  |-- live socket ------------------------------------> Render (direct)

Backend also talks to: SMTP server (email), Twilio (SMS), 4 news feeds, Ollama (optional chatbot)
```

The app has **one owner** (role `super_admin`). Visitors can only read the public portfolio and resume, use the chatbot, send a contact message and be counted as a visit.

## 2. Folders: who does what

| Folder | Job | Think of it as |
|---|---|---|
| `routes/` | Which URL calls which function, and which checks run first | the menu |
| `middleware/` | Checks that run before the function | the security guards |
| `controllers/` | Read the request, do the work, send the answer | the workers |
| `services/` | Bigger logic that several workers share | the specialists |
| `utils/` | Small helpers | the tools |
| `database/` | Creates tables and the owner account | the setup |
| `config/database.js` | Connection pool to PostgreSQL | the pipe to the database |
| `data/ownerProfile.js` | Fixed text about you, used by the chatbot when the database has none | |

Every request follows this line:

```
route -> middleware -> controller -> service (if needed) -> database -> JSON answer
```

## 3. Server start (`server.js`)

1. Loads `.env`.
2. `database/setupDb.js`: creates missing tables, columns and indexes. If this fails, the server stops.
3. `database/seedSuperAdmin.js`: creates or checks your owner account from `SUPER_ADMIN_*`.
4. Deletes old data (also once a day): revoked sessions after 30 days, old OTPs and refresh tokens, activity log after 90 days.
5. Starts listening (HTTP and Socket.IO on one port).
6. Starts the daily reminder check.
7. On shutdown, closes the server and database cleanly.

## 4. What every request passes through (`app.js`, in this order)

1. **helmet**: safety headers.
2. **CORS** (which web pages may call it): your frontend addresses (`FRONTEND_URL`, `CLIENT_URL`) and `localhost:5173` / `5174`, also in production. Requests with no `Origin` (curl, server to server) pass too.
3. **apiLimiter**: 300 requests per 15 minutes per visitor, 3000 for everyone together.
4. **cookie reader**.
5. **/api/backup** is mounted here, before the body readers, so a big backup file is read only after the owner check.
6. **Body size limits**: 10 KB normally, 50 KB for chat, 300 KB for your own content, 20 MB for restore.
7. **activityLog**: after a successful create, update or delete on your content, writes one line to `audit_logs`.
8. **The routes**.
9. **404**, then **errorHandler** (hides error details in production).

---

## 5. Login, the most important part

### Three things to remember

| Thing | Lives for | Purpose |
|---|---|---|
| **Access token** (JWT) | 15 minutes | Sent with every request |
| **Refresh token** (JWT) | 7 days | Gets a new access token. Only its hash is stored in the database |
| **Session** (row in `user_sessions`) | until logout, or 7 days without use | The master switch. No active session means no access |

Tokens travel in **HttpOnly cookies**, so page scripts cannot read the cookies.

### Login flow (`POST /api/auth/login`, `controllers/authController.js`)

```
loginLimiter (10 tries / 15 min)
  -> find user by email or phone
  -> account locked?  (5 wrong tries = 30 min)      -> 423
  -> count this try
  -> bcrypt compare password                        -> wrong: 401
  -> two-step on?  no code yet                      -> 403, ask for code
                   wrong code                       -> 401
  -> openSession()  another device active?          -> 409, show that device
  -> new-login notification + activity log
  -> issueTokens(): make both tokens, save hash, set cookies
```

A browser you already logged in from gets a **known device** cookie (180 days). The account lock does not apply to it, so a stranger cannot lock you out. It gives no access by itself.

### One device at a time (`services/sessionService.js`)

- `openSession()` locks your user row, so two logins at the same moment cannot both win.
- If another device is active, you get back its name, place and time, plus a 5 minute "selection token".
- You choose to log it out: `POST /api/auth/sessions/force-logout-and-login`. The old session is revoked, its socket gets `ForceLogout`, and you are logged in.
- The database also enforces it with a unique index (`idx_one_active_session`).

### Every protected request (`middleware/authenticate.js`)

```
token from header or cookie
  -> signature, issuer and expiry ok?     no -> 401 (TOKEN_EXPIRED if only old)
  -> is its session still active?         no -> 401 SESSION-REVOKED
  -> role is read from the database
  -> req.user is set, controller runs
```
If the database is down you get **503**, not 401, so the app does not log you out.

`requireRole('super_admin')` runs after this for owner-only pages.

### Refresh, logout, change password

- **Refresh** (`/auth/refresh`): checks token, session and stored hash, then gives new tokens. The old one stays valid 30 seconds, for two tabs refreshing together.
- **Logout**: works even with an expired access token. Ends the session, deletes the refresh token, clears cookies.
- **Change password**: checks the old one, ends every other session.

### Two-step login (`services/twoStepService.js`, `utils/totp.js`)

- Your phone app and the server share a secret and both calculate a 6 digit code every 30 seconds.
- The secret is **encrypted** in the database. The key comes from `TWO_STEP_KEY`, or `JWT_REFRESH_SECRET` if that is not set. **If that key changes, the phone app codes stop working** (recovery codes still work). Adding `TWO_STEP_KEY` after two-step is already on counts as a change.
- 10 recovery codes, each usable once, stored as hashes.
- Lost phone and codes: set `SUPER_ADMIN_RESET_2FA=true` for one start, then remove it.

### Turned off by default

Registration (`ALLOW_REGISTRATION`) and SMS password reset (`ALLOW_PASSWORD_RESET`). The code exists but answers 403.

---

## 6. All the addresses

"Login" = any signed-in user. "Owner" = `super_admin`.

| Address | What it does | Who |
|---|---|---|
| `/api/auth` | login, refresh, logout, me, sessions, two-step, password | mixed |
| `/api/notes`, `/interview`, `/learning`, `/todos`, `/bookmarks`, `/projects` | create, read, update, delete your items | Login |
| `/api/jobs`, `/resume-versions`, `/snippets` | same, built by one shared helper | Login |
| `/api/prep` | daily prep progress, question ratings, mock results | Login |
| `/api/portfolio`, `/api/resume` | `/public` to read; save and load your own | Public / Login |
| `/api/news` | React, Next.js, Node.js, PostgreSQL news | Login |
| `/api/notifications` | list, read, delete, settings, test | Login |
| `/api/chat` | portfolio chatbot | Public |
| `/api/contact` | contact form | Public (5 per hour) |
| `/api/site` | `POST /visit` public; `GET /visits`, `/status` | Public / Owner |
| `/api/messages` | contact message inbox | Owner |
| `/api/backup` | download and restore your data | Owner |
| `/api/super-admin` | stats, admins, users, activity log | Owner |
| `/api/admin` | user stats and on/off | Admin, Owner |
| `/health` | is the server alive | Public |

### The shared list helper (`utils/ownedList.js`)

Jobs, resume versions and snippets do not have their own create/read/update/delete code. You give the helper a **table name and a list of fields**, and it builds all five actions, checks each value and always filters by `user_id`. To add a new list: add the table in `setupDb.js`, write one small controller like `snippetController.js`, mount it in `app.js`, add its name to `NAME` in `middleware/activityLog.js` (or changes are not logged), add its path to the 300 KB list in `app.js` (or it stays at 10 KB), and add it to the backup list.

---

## 7. Main flows

### Contact form
```
visitor sends -> limit -> hidden "website" field filled? (bot: pretend success)
  -> validate -> SAVE in contact_messages -> answer the visitor
  -> then: notification to you -> email -> store email status (sent / failed / off)
```
Saved first, so a mail problem never loses a message.

### Notifications (`services/notificationService.js`)
```
check your on/off switch -> save in notifications -> push by socket to room user:<your id>
```

### Live connection (`services/socketService.js`)
The login cookies belong to the Vercel address, but the socket goes straight to Render, so cookies are not enough. The browser asks `/api/auth/me` for the access token and sends that. If you remove the token from that answer, live notifications break.

The server checks token and session, then puts the socket into rooms `user:<id>`, `role:<role>`, `session:<id>`.
Events sent: `ReceiveNotification`, `UnreadCountUpdated`, `ForceLogout`.

### Daily reminder (`services/reminderService.js`)
Every 10 minutes: is it past your reminder hour and not yet sent today? Then collect due tasks, job follow-ups, interviews, prep day and questions to revise, and send a notification (and email if switched on).
On free Render the server sleeps, so a reminder can be late.

### Question revision (`utils/prepSchedule.js`)
Hard = tomorrow. Okay = at least 3 days, then doubles. Easy = at least 7 days, then 2.5 times. Maximum 60 days.

### Chatbot (`services/knowledgeService.js`, `chatEngine.js`)
Builds facts from your saved resume and portfolio (kept 5 minutes, refreshed when you save). Matches the question by topic words and search. No paid AI. It uses Ollama only if `OLLAMA_HOST` is set.

### Visitor count (`services/visitService.js`)
Stores only daily totals by source and device. Bots are skipped. No IP address is kept.

### Backup (`services/backupService.js`)
Downloads your content as one JSON file. Restore runs in one transaction: all or nothing. Passwords, sessions and logs are never included. **A new table with your data must be added to `BACKUP_TABLES`.**

### News (`services/newsService.js`)
Reads four fixed feeds, keeps them 6 hours.

---

## 8. Database tables

| Group | Tables |
|---|---|
| Accounts and security | `users`, `user_sessions`, `refresh_tokens`, `otps`, `audit_logs` |
| Your content | `notes`, `interview_questions`, `learning_resources`, `todos`, `bookmarks`, `projects`, `snippets`, `job_applications`, `resume_versions` |
| Site content | `portfolio_config`, `resume_data` (stored as JSON) |
| Prep | `prep_days`, `prep_reviews`, `prep_activity`, `prep_mocks` |
| Messages and alerts | `contact_messages`, `notifications`, `user_notification_settings`, `user_push_tokens` (left from the removed Firebase) |
| Visitors | `site_visits`, `site_visit_marks` |

There are no migration files. `setupDb.js` runs at every start and only adds what is missing. To add a column, add an `ADD COLUMN IF NOT EXISTS` line.

## 9. Settings (environment variables)

| Group | Names |
|---|---|
| Server | `PORT`, `NODE_ENV`, `FRONTEND_URL`, `CLIENT_URL` |
| Database | `DATABASE_URL`, or `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`; `DB_SSL`, `DB_POOL_MAX` |
| Security | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET`, `TWO_STEP_KEY`, `JWT_ACCESS_EXPIRES` (default 15m), `JWT_REFRESH_EXPIRES` (default 7d) |
| Owner | `SUPER_ADMIN_EMAIL`, `_PASSWORD`, `_PHONE`, `_NAME`, `_RESET_PASSWORD`, `_RESET_2FA` |
| Email | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `SMTP_TO` |
| Optional | `ALLOW_REGISTRATION`, `ALLOW_PASSWORD_RESET`, `TWILIO_*`, `OLLAMA_*` |

Changing `SUPER_ADMIN_PASSWORD` does nothing to an existing account unless `SUPER_ADMIN_RESET_PASSWORD=true` is set for one start.

**Running on your computer:** the frontend dev server talks to the **live** backend by default. To use your local backend, put `VITE_API_URL=http://localhost:5000` in `frontend/.env`. Without it you log in to, and change, the live site.

Commands: `npm run dev`, `npm start`, `npm run db:setup`, `npm run seed:admin`, `npm run mail:test`.

## 10. Recall in 30 seconds

> Request -> safety headers, CORS, limit -> route -> `authenticate` (token **and** active session) -> `requireRole` -> controller -> service -> PostgreSQL -> JSON.
> Login = password (+ phone code) -> one session only -> 15 minute access token + 7 day refresh token in cookies.
> Socket.IO pushes notifications and forced logout.

## 11. Read the code in this order

1. `server.js`, `app.js`
2. `routes/authRoutes.js`, `controllers/authController.js` (`login`)
3. `services/sessionService.js`, `utils/jwtHelper.js`, `middleware/authenticate.js`
4. `controllers/contactController.js` (a small full flow)
5. `utils/ownedList.js`, then `controllers/snippetController.js`
6. `database/setupDb.js`
