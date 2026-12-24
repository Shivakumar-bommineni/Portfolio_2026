# Project structure: where to change what

Tip: in VS Code press `Ctrl + P` and type the file name below. A page file always has the same name as the component inside it.

## I want to change…

### Public portfolio (`frontend/src/features/portfolio/`)

| What | File |
|---|---|
| Text, skills, projects, experience | No code: log in → **Edit Portfolio** |
| Built-in text used when nothing is saved | `config/defaultPortfolio.js` |
| Order of the sections, classic view | `classic/ClassicPortfolioView.jsx` |
| One section, classic view | `classic/sections/` (`HeroSection`, `AboutSection`, `ProjectsSection` …) |
| Order of the sections, 3D view | `view-3d/Portfolio3DView.jsx` |
| One section, 3D view | `view-3d/sections/` (`CyberHero`, `CyberAbout` …) |
| Rotating project cards, project cards in Work History | `shared/project-wheel/` |
| Footer (both views) | `shared/footer/` |
| Skills board and technology logos | `shared/skills/` (`TechLogo.jsx` draws the logos) |
| Text that updates an older saved portfolio | `config/contentUpdate.js` |
| Hanging 3D ID card | `shared/id-badge/IdBadge.jsx` (physics: `Lanyard.jsx`) |
| Scroll progress, reveal, count-up | `hooks/useScrollEffects.js` |
| Title blur, card tilt, magnetic buttons | `hooks/useTextAndTiltEffects.js` |
| Click sparks, cursor follower | `hooks/usePointerEffects.js` |
| Secret login shortcut | `hooks/useSecretLogin.js` |
| Contact form | `classic/components/ContactForm.jsx`, `view-3d/sections/CyberContact.jsx` |
| Ask AI window | `../chatbot/PortfolioChat.jsx` |

### Workspace after login (`frontend/src/`)

| What | File |
|---|---|
| Menu items (sidebar and phone bottom bar) | `layouts/sidebar/sidebarLinks.jsx` |
| Sidebar look and behaviour | `layouts/sidebar/DashSidebar.jsx` |
| Top bar, account menu | `layouts/topbar/` |
| Phone bottom bar and its "More" sheet | `layouts/tabbar/BottomTabBar.jsx` |
| Full text on hover for text cut with "…" | `layouts/TextTips.jsx` (classes `ws-cut`, `ws-clamp`) |
| Page addresses (URLs) | `routes/AppRoutes.jsx` |
| Dashboard | `features/dashboard/DashboardPage.jsx` (its numbers: `utils/dashboardData.js`) |
| Graphs | `components/charts/` (colours: `--chart-1` … in `styles/workspace.css`) |
| Filter box, page buttons, number cards, bottom sheet | `components/ui/` (`FilterPanel`, `Pagination`, `StatTile`, `Sheet`) |
| Filters of notes, todos, projects … | `useListView(…)` and `<ListToolbar>` in the page file |
| Filters of messages, activity, notifications (done by the server) | `hooks/useServerList.js`, backend `utils/listQuery.js` |
| Which page a notification opens | `features/notifications/utils/notificationLinks.js` |
| "Are you sure?" window | `utils/confirm.js`, `components/feedback/ConfirmDialog.jsx` |
| Login page | `features/auth/LoginPage.jsx` + `.css`, brand side in `features/auth/components/LoginBrand.jsx` |
| Animation after login | `features/auth/components/LoginOpening.jsx` + `.css` |
| Change password, devices windows | `features/auth/components/` |
| Resume editor | `features/resume-builder/ResumeBuilderPage.jsx` |
| Resume PDF design | `features/resume-builder/utils/resumePdf.js` |
| Portfolio editor tabs | `features/portfolio-editor/tabs/` |
| Notes, todos, bookmarks, messages … | `features/<name>/<Name>Page.jsx` |

### Shared by the whole site (`frontend/src/`)

| What | File |
|---|---|
| Colours, fonts, light and dark theme | `styles/base.css` (top of the file) |
| Workspace look | `styles/workspace.css` (newest, loaded last), `styles/dashboard.css` |
| Phone layout and fine adjustments | `styles/refinements.css` |
| Error messages, crash screens, the robot | `components/feedback/` (robot: `ErrorFigure.jsx`), `styles/error-states.css` |
| Backend addresses the site calls | `services/api.js` |
| Login refresh, "server is down" detection | `services/httpClient.js`, `services/apiStatus.js` |
| Logged-in user, theme, notifications | `context/` |

### Backend (`backend/src/`)

A request goes **route → middleware → controller → service → database**. To follow one feature, open the files that share its name, e.g. `routes/notesRoutes.js` → `controllers/notesController.js`.

| What | Folder or file |
|---|---|
| API addresses | `routes/<name>Routes.js` (all joined in `app.js`) |
| What an address does | `controllers/<name>Controller.js` |
| Login check, role check, limits | `middleware/authenticate.js`, `requireRole.js`, `rateLimiter.js` |
| One-device login sessions | `services/sessionService.js` |
| Ask AI answers | `services/chatEngine.js`, `services/knowledgeService.js` |
| Facts the AI uses if the resume lacks them | `data/ownerProfile.js` |
| Emails, SMS, live updates | `services/mailService.js`, `smsService.js`, `socketService.js` |
| Database tables | `database/setupDb.js` |
| Owner account creation | `database/seedSuperAdmin.js` |
| Database connection | `config/database.js` |

## Adding a new workspace page

1. Create `features/<name>/<Name>Page.jsx` (copy a small one, e.g. `NotesPage.jsx`).
2. Use `DashSidebar`, `DashTopbar` and, for a list, `useListView` with `ListToolbar` and `Pagination`.
3. Add its address in `routes/AppRoutes.jsx`.
4. Add its menu item in `layouts/sidebar/sidebarLinks.jsx`.
5. Add its API calls in `services/api.js`.
6. Backend: add `<name>Routes.js` and `<name>Controller.js`, then join the route in `app.js`.

## Rules that keep it tidy

- Used by one feature → stays in that feature's folder. Used by several → `components/`, `hooks/` or `utils/`.
- `@/` means `frontend/src/`: `import useLoader from '@/hooks/useLoader'`. Inside one feature use `./` or `../`.
- `features/auth/disabled/` holds the register and forgot-password pages. They are switched off because the site has one owner.
