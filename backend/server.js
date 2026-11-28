// Why: dotenv must run before any other file reads process.env.
if (!process.argv.includes('--env-only')) require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const morgan = require('morgan');

const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiters');
const authRoutes = require('./routes/authRoutes');
const courseRoutes = require('./routes/courseRoutes');
const lessonRoutes = require('./routes/lessonRoutes');
const enrollmentRoutes = require('./routes/enrollmentRoutes');
const statsRoutes = require('./routes/statsRoutes');
const adminRoutes = require('./routes/adminRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const sectionRoutes = require('./routes/sectionRoutes');
const v2StoreRoutes = require('./routes/v2StoreRoutes');
const learningRoutes = require('./routes/learningRoutes');
const libraryRoutes = require('./routes/libraryRoutes');
const { CATEGORIES } = require('./utils/constants');

// Fail fast and name the missing keys, so a bad .env file is easy to fix.
const requiredEnv = ['MONGO_URI', 'JWT_SECRET', 'CLIENT_URL'];
const missingEnv = requiredEnv.filter((name) => !process.env[name]);

if (missingEnv.length > 0) {
  console.error(`Missing required environment variable(s): ${missingEnv.join(', ')}`);
  console.error('Copy backend/.env.example to backend/.env and fill in the values.');
  process.exit(1);
}

const app = express();

// Render and similar hosts put the app behind a proxy. Without this, Express sees the
// proxy IP and express-rate-limit would throttle every user as if they were one client.
app.set('trust proxy', 1);

// Secure HTTP headers.
app.use(helmet());

// Only the configured frontend may call the API. A comma-separated list is allowed,
// so local development and a deployed frontend can both be trusted.
const allowedOrigins = process.env.CLIENT_URL.split(',').map((origin) => origin.trim());
app.use(cors({ origin: allowedOrigins }));

// Only quiz authoring needs space for up to 20 multibyte questions and options.
const parseQuiz = express.json({ limit: '192kb' });
const parseJSON = express.json({ limit: '10kb' });
app.use((req, res, next) => {
  const quizWrite = (req.method === 'POST' && /^\/api\/courses\/[^/]+\/quizzes\/?$/i.test(req.path)) ||
    (req.method === 'PUT' && /^\/api\/quizzes\/[^/]+\/?$/i.test(req.path));
  return (quizWrite ? parseQuiz : parseJSON)(req, res, next);
});

// Removes $ and . from request input, which stops common NoSQL injection attempts.
app.use(mongoSanitize());

// Request logs help while developing but are noise in production.
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Every API request is rate limited before it reaches a route.
app.use('/api', apiLimiter);

// Public check used by hosting platforms and by the frontend to confirm the API is up.
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Public list used to build the category filter on the course page.
app.get('/api/categories', (req, res) => {
  res.status(200).json(CATEGORIES);
});

// Public counters for the landing page.
app.use('/api', statsRoutes);

// ----------------------------- ROUTES GO HERE -----------------------------
// Authentication: POST /api/register, POST /api/login, GET /api/me
app.use('/api', authRoutes);

// Courses: public list and details, protected create, edit and delete.
app.use('/api/courses', courseRoutes);

// Lessons and private file access: /api/courses/:courseId/lessons,
// /api/lessons/:id, /api/files/:token
app.use('/api', lessonRoutes);

// Student enrollments and lesson progress: /api/enroll, /api/my-courses
app.use('/api', enrollmentRoutes);

// Admin area: every route inside checks for an admin token.
app.use('/api/admin', adminRoutes);
app.use('/api', dashboardRoutes);
app.use('/api', sectionRoutes);
app.use('/api', v2StoreRoutes);
app.use('/api', learningRoutes);
app.use('/api', libraryRoutes);

// Later tasks mount their own route files here.
// --------------------------------------------------------------------------

// Unknown URLs and thrown errors are handled last, in that order.
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Why: the API should only accept traffic once the database is reachable.
async function startServer() {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
