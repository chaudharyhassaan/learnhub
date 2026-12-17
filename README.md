# LearnHub

<img src="docs/brand/logo-lockup.svg" alt="LearnHub Open Window logo" width="280" />

LearnHub is a MERN learning management system for browsing courses, publishing lessons, and tracking learning progress. Students enroll and continue lessons from their dashboards, instructors manage course content, and administrators manage accounts and review platform activity.

- Repository: [chaudharyhassaan/learnhub](https://github.com/chaudharyhassaan/learnhub)
- Live frontend: [Vercel URL]
- Live API: [Render URL]

## Screenshots

- [Add home page and course catalogue screenshots]
- [Instructor dashboard](docs/screenshots/instructor-dashboard.png)
- [Student dashboard](docs/screenshots/student-dashboard.png)
- [Add student lesson viewer and admin overview screenshots]

## Features by role

| Role | Features |
| --- | --- |
| Visitor | Browse, search, filter and sort the catalogue, view course details, and register as a student or instructor. |
| Student | Enroll, open lessons, track progress, review courses, view events and groups, and follow learning paths. |
| Instructor | Manage courses and lessons, review learning and enrollment metrics, schedule events, manage groups, evaluate students, and build ordered learning paths. |
| Admin | Review analytics and audit activity, change user roles, remove accounts, and manage courses. |

All signed-in roles can use Inbox, dashboard search, notifications, profile settings, and Help & Support. Voice search appears on browsers that support speech recognition. Earnings come from demo orders and are displayed in PKR.

## Technologies used

- Frontend: React, Vite, React Router, Axios, React Bootstrap.
- Backend: Node.js, Express, MongoDB Atlas, Mongoose, JWT, bcryptjs, Multer, Helmet, express-validator, express-rate-limit.

## Project structure

```text
learnhub/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── postman/
│   ├── routes/
│   ├── scripts/
│   ├── uploads/
│   ├── utils/
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── styles/
│   │   └── utils/
│   └── vercel.json
└── docs/
```

## Installation

Use Git, Node.js 22.12+ on the 22.x line or a newer supported LTS release, npm, and a MongoDB Atlas cluster with a database user and network access configured. The commands below are for Windows PowerShell.

```powershell
git clone https://github.com/chaudharyhassaan/learnhub.git
cd learnhub/backend
npm.cmd install
Copy-Item .env.example .env
```

Set the Atlas connection string, a long random JWT secret, and your chosen seed admin credentials in the local backend environment file. Keep `NODE_ENV=development`, `PORT=5000`, and `CLIENT_URL=http://localhost:5173,http://localhost:4173` for local development and preview.

**The seed command replaces users, courses, lessons, enrollments, and audit logs in the configured database.** Run it only against a dedicated demo database you intend to reset.

```powershell
npm.cmd run seed
npm.cmd run dev
```

In another terminal, from the repository root:

```powershell
cd frontend
npm.cmd install
Copy-Item .env.example .env
npm.cmd run dev
```

Set `VITE_API_URL=http://localhost:5000/api` in the local frontend environment if it differs from the example. Open <http://localhost:5173>. Check the API at <http://localhost:5000/api/health>.

To test the production bundle locally, leave the backend running and run these commands in `frontend/`. Open <http://localhost:4173> and confirm the catalogue loads and a direct visit to `/courses` works.

```powershell
npm.cmd run build
npm.cmd run preview -- --port 4173 --strictPort
```

## Demo accounts

| Role | Name | Login email | Password |
| --- | --- | --- | --- |
| Admin | Bilal Mahmood | The `SEED_ADMIN_EMAIL` you set | the `SEED_ADMIN_PASSWORD` you set |
| Instructor | Amina Khan | `amina@learnhub.test` | `Password123` |
| Instructor | Usman Malik | `daniel@learnhub.test` | `Password123` |
| Student | Sara Ahmed | `sara@learnhub.test` | `Password123` |
| Student | Ali Hassan | `ali@learnhub.test` | `Password123` |
| Student | Hira Siddiqui | `mei@learnhub.test` | `Password123` |
| Student | Hamza Iqbal | `tom@learnhub.test` | `Password123` |

These instructor and student credentials are for the demo database. Choose a private password for the admin account.

## API reference

Protected requests use `Authorization: Bearer <token>`.

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Check API availability. |
| GET | `/api/stats` | Public | Read landing-page totals. |
| GET | `/api/categories` | Public | List course categories. |
| POST | `/api/register` | Public | Create a student or instructor account. |
| POST | `/api/login` | Public | Sign in and receive a JWT. |
| GET | `/api/me` | Signed in | Read the current account. |
| GET | `/api/courses` | Public | Search, filter, sort, and paginate courses. |
| GET | `/api/courses/mine` | Instructor, admin | List owned courses for instructors or all courses for admins. |
| GET | `/api/courses/:id` | Public | Read a course and its counts. |
| POST | `/api/courses` | Instructor, admin | Create a course. |
| PUT | `/api/courses/:id` | Course owner, admin | Update a course. |
| DELETE | `/api/courses/:id` | Course owner, admin | Delete a course and its lessons and enrollments. |
| GET | `/api/courses/:courseId/lessons` | Public | List lesson summaries. |
| POST | `/api/courses/:courseId/lessons` | Course owner, admin | Add a file or link lesson with multipart form data. |
| GET | `/api/lessons/:id/access` | Enrolled student, course owner, admin | Get lesson content or a signed file URL. |
| DELETE | `/api/lessons/:id` | Course owner, admin | Delete a lesson. |
| GET | `/api/files/:token` | Valid signed token | Stream an authorized file. |
| POST | `/api/enroll` | Student | Enroll in a course. |
| GET | `/api/my-courses` | Student | List the current student's enrollments. |
| GET | `/api/my-courses/:courseId` | Enrolled student | Read lessons and progress. |
| PATCH | `/api/my-courses/:courseId/lessons/:lessonId` | Enrolled student | Update lesson completion. |
| GET | `/api/admin/users` | Admin | Search and paginate users. |
| PATCH | `/api/admin/users/:id/role` | Admin | Change another user's role. |
| DELETE | `/api/admin/users/:id` | Admin | Delete an eligible account. |
| GET | `/api/admin/analytics` | Admin | Read platform analytics. |
| GET | `/api/admin/audit-logs` | Admin | List recent administrative activity. |
| GET | `/api/courses/:id/reviews` | Public | List recent course reviews. |
| POST | `/api/courses/:id/reviews` | Enrolled student | Save a review. |
| PATCH | `/api/my-courses/:courseId/heartbeat` | Enrolled student | Record active lesson time. |
| GET | `/api/instructor/overview` | Instructor, admin | Read dashboard metrics and summaries. |
| GET | `/api/instructor/tracking` | Instructor, admin | Read 30-day tracking by optional course. |
| GET | `/api/instructor/students` | Instructor, admin | Read enrolled students and evaluations. |
| GET | `/api/search` | Signed in | Search scoped courses, students, and groups. |
| GET | `/api/events` | Signed in | Read accessible events between ISO timestamps with a zone. |
| POST | `/api/events` | Course owner, admin | Create a schedule event. |
| PUT | `/api/events/:id` | Course owner, admin | Update a schedule event. |
| DELETE | `/api/events/:id` | Course owner, admin | Remove a schedule event. |
| GET | `/api/groups` | Instructor, admin | List manageable groups. |
| GET | `/api/my-groups` | Student | List the student's groups. |
| POST | `/api/groups` | Course owner, admin | Create a course group. |
| PUT | `/api/groups/:id` | Course owner, admin | Update a group. |
| DELETE | `/api/groups/:id` | Course owner, admin | Delete a group. |
| POST | `/api/groups/:id/members` | Course owner, admin | Add an enrolled student. |
| DELETE | `/api/groups/:id/members/:studentId` | Course owner, admin | Remove a group member. |
| POST | `/api/messages` | Signed in, eligible contact | Send a message. |
| GET | `/api/messages/contacts` | Signed in | List eligible contacts. |
| GET | `/api/messages/conversations` | Signed in | List conversations and unread counts. |
| GET | `/api/messages/with/:userId` | Signed in, eligible contact | Read a thread and mark incoming messages read. |
| GET | `/api/notifications` | Signed in | List recent notifications and unread count. |
| PATCH | `/api/notifications/read-all` | Signed in | Mark all notifications read. |
| PATCH | `/api/notifications/:id/read` | Notification recipient | Mark one notification read. |
| GET | `/api/evaluations` | Signed in | List accessible student evaluations. |
| PUT | `/api/evaluations` | Course owner, admin | Save an enrolled student's evaluation. |
| GET | `/api/learning-paths` | Signed in | List learning paths. |
| GET | `/api/learning-paths/:id` | Signed in | Read a path and student progress. |
| POST | `/api/learning-paths` | Instructor, admin | Create an ordered learning path. |
| PUT | `/api/learning-paths/:id` | Path owner, admin | Update a learning path. |
| DELETE | `/api/learning-paths/:id` | Path owner, admin | Delete a learning path. |
| PUT | `/api/me` | Signed in | Update name and headline. |
| PUT | `/api/me/password` | Signed in | Change password after verifying the current one. |

### Dashboard v2 API

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| PATCH | `/api/courses/:id/status` | Owner/admin | Publish or unpublish a course. |
| GET | `/api/courses/:id/content` | Public or draft owner/admin | Read sections, lesson summaries, and activity counts. |
| POST | `/api/courses/:courseId/sections` | Owner/admin | Create a section. |
| PUT | `/api/sections/:id` | Owner/admin | Edit a section. |
| DELETE | `/api/sections/:id` | Owner/admin | Delete an empty section. |
| PATCH | `/api/courses/:courseId/sections/reorder` | Owner/admin | Reorder all sections of a course. |
| PATCH | `/api/sections/:id/lessons/reorder` | Owner/admin | Reorder all lessons of a section. |
| PATCH | `/api/lessons/:id` | Owner/admin | Edit lesson metadata and section. |
| GET | `/api/lessons/:id/preview` | Public | Open a published preview. |
| GET | `/api/wishlist` | Student | Read the current wishlist. |
| POST | `/api/wishlist` | Student | Add a course to the wishlist. |
| DELETE | `/api/wishlist/:courseId` | Student | Remove a course from the wishlist. |
| GET | `/api/cart` | Student | Read the current cart and total. |
| POST | `/api/cart` | Student | Add an eligible paid course to the cart. |
| DELETE | `/api/cart/:courseId` | Student | Remove a course from the cart. |
| POST | `/api/checkout` | Student | Create a demo order and enrollments. |
| GET | `/api/orders` | Student | Read the student's demo orders. |
| GET | `/api/instructor/sales` | Instructor/admin | Read order totals and recent sales. |
| POST | `/api/courses/:courseId/quizzes` | Owner/admin | Create a course quiz. |
| PUT | `/api/quizzes/:id` | Owner/admin | Edit a quiz. |
| DELETE | `/api/quizzes/:id` | Owner/admin | Delete a quiz and its attempts. |
| GET | `/api/quizzes` | Instructor/admin | List managed quizzes and attempt statistics. |
| GET | `/api/quizzes/:id/attempts` | Owner/admin | Read quiz attempts. |
| GET | `/api/my-quizzes` | Student | Read enrolled quizzes without answer keys. |
| POST | `/api/quizzes/:id/attempts` | Enrolled student | Score and record a quiz attempt. |
| POST | `/api/courses/:courseId/assignments` | Owner/admin | Create an assignment. |
| PUT | `/api/assignments/:id` | Owner/admin | Edit an assignment. |
| DELETE | `/api/assignments/:id` | Owner/admin | Delete an assignment and submissions. |
| GET | `/api/assignments` | Instructor/admin | List managed assignments and submission counts. |
| GET | `/api/my-assignments` | Student | Read enrolled assignments and statuses. |
| POST | `/api/assignments/:id/submit` | Enrolled student | Submit text and an optional file. |
| GET | `/api/assignments/:id/submissions` | Owner/admin | Read assignment submissions. |
| PUT | `/api/submissions/:id/grade` | Owner/admin | Grade a submission. |
| GET | `/api/submissions/:id/access` | Submitter or owner/admin | Issue a private submission link. |
| GET | `/api/student/overview` | Student | Read stats, achievements, courses, groups, and upcoming work. |
| GET | `/api/student/tracking` | Student | Read learning metrics by course. |
| GET | `/api/browse` | Public or student | Read recommendations and best sellers. |
| GET | `/api/my-certificates` | Student | List earned certificates. |
| GET | `/api/my-certificates/:courseId` | Student | Read one earned certificate. |
| GET | `/api/library/folders` | Instructor/admin | List accessible folders. |
| POST | `/api/library/folders` | Instructor/admin | Create a folder. |
| PUT | `/api/library/folders/:id` | Owner/admin | Rename or move a folder. |
| DELETE | `/api/library/folders/:id` | Owner/admin | Delete an empty folder. |
| GET | `/api/library/files` | Instructor/admin | List accessible files. |
| POST | `/api/library/files` | Instructor/admin | Upload a library file. |
| PATCH | `/api/library/files/:id` | Owner/admin | Rename or move a file. |
| DELETE | `/api/library/files/:id` | Owner/admin | Delete a library record and clean up an unused file. |
| GET | `/api/library/files/:id/access` | Owner/admin | Issue a private library link. |

The public catalogue lists published courses and supports level, duration, price, and minimum-rating filters plus rating and student-count sorting. Catalogue reads accept optional authentication for student flags. Free courses use direct enrolment. Priced courses use demo checkout with the simulated options Card, Bank transfer and Mobile wallet. No money is charged and no payment details are collected.

All course prices and order amounts are in Pakistani rupees (PKR). When entered, `price` and `originalPrice` must be non-negative whole numbers. New demo orders record `currency: "PKR"`. Price filters use `free`, `under2500`, `2500to5000`, and `over5000`.

The calendar starts on Monday. Dates, event times, due dates and daily analytics use Asia/Karachi (PKT, UTC+05:00). Event start/end times, event query boundaries and assignment or quiz due times sent to the API must be ISO timestamps with `Z` or an explicit offset, such as `2026-11-29T11:00:00+05:00`.

The demo seed calculates dates relative to the current Karachi day. Amina’s schedule includes lectures at 11 am and 2 pm PKT on the day you seed. Quiz and assignment deadlines use 5 pm PKT, and learning activity uses Karachi day keys.

Atlas or a MongoDB replica set is required for checkout, heartbeat updates, and shared library attachments. Seeded library documents illustrate metadata and have no sample binaries.

## Security

- bcryptjs hashes passwords before storage.
- JWT authentication, role checks, and ownership rules protect restricted operations.
- Request validation and MongoDB input sanitization reject malformed inputs.
- Helmet sets security headers and CORS matches configured frontend origins.
- API rate limits apply globally, with stricter limits for login and registration.
- Uploads are limited to PDF, MP4, PNG, and JPEG up to 50 MB. Private files use short-lived signed URLs.
- The API returns generic unexpected server errors in production and records administrative actions in the audit log.

## Deployment

### Render backend

Connect `chaudharyhassaan/learnhub` as a Node Web Service and deploy the `main` branch. [Render Web Services](https://render.com/docs/web-services)

| Setting | Value |
| --- | --- |
| Root directory | `backend` |
| Build command | `npm ci` |
| Start command | `npm start` (runs `node server.js`) |
| Health check path | `/api/health` |

| Environment variable | Value |
| --- | --- |
| `PORT` | Use the value Render supplies. |
| `NODE_ENV` | `production` |
| `MONGO_URI` | Atlas connection string for the deployed database. |
| `JWT_SECRET` | A long, random secret stored in Render. |
| `JWT_EXPIRES_IN` | `7d` or the desired token lifetime. |
| `CLIENT_URL` | Exact Vercel origin with HTTPS and no trailing slash. Separate multiple permitted origins with commas. |
| `SEED_ADMIN_EMAIL` | Required only when running the seed script. |
| `SEED_ADMIN_PASSWORD` | Required only when running the seed script. |

Allow the Render service to reach Atlas. On startup the API creates the upload directory if needed, reads the port from the environment, and trusts one reverse-proxy hop. Visit `<Render URL>/api/health` after deployment.

### Vercel frontend

Import `chaudharyhassaan/learnhub` from GitHub. [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)

| Setting | Value |
| --- | --- |
| Framework preset | Vite |
| Root directory | `frontend` |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Start command | Vercel serves the static output. |
| Environment variable | Set `VITE_API_URL` to `<Render URL>/api`. |

After Vercel assigns the frontend URL, set that exact origin in Render's `CLIENT_URL` and redeploy the backend. The Vercel rewrite serves `index.html` on direct visits to React Router paths. Rebuild the frontend after changing `VITE_API_URL`.

## Known limitations

- The checkout options simulate payment. The project has no payment processing.
- Render's free tier uses an ephemeral disk. Uploaded files can disappear after a redeploy or restart. Link lessons are unaffected. [Render free service limitations](https://render.com/docs/free)

## Author

- Name: [Your name]
- Batch: [Your batch]

LearnHub is my MERN Stack final project. I used AI for some coding assistance.
