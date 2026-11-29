const crypto = require('node:crypto');
const Course = require('./models/Course');
const Section = require('./models/Section');
const Lesson = require('./models/Lesson');
const Order = require('./models/Order');
const Wishlist = require('./models/Wishlist');
const CartItem = require('./models/CartItem');
const DailyActivity = require('./models/DailyActivity');
const Quiz = require('./models/Quiz');
const QuizAttempt = require('./models/QuizAttempt');
const Assignment = require('./models/Assignment');
const Submission = require('./models/Submission');
const LibraryFolder = require('./models/LibraryFolder');
const LibraryFile = require('./models/LibraryFile');
const { DAY_MS, dayKey, startOfDay } = require('./utils/locale');

const collections = [Section, Order, Wishlist, CartItem, DailyActivity, Quiz, QuizAttempt, Assignment, Submission, LibraryFolder, LibraryFile];

// Keep the original fixture indexes stable for the existing dashboard seed.
async function seedCourseContent(courses, instructor) {
  const drafts = await Course.insertMany(['Design Systems Workshop', 'Web Accessibility Studio'].map(title => ({
    title, instructor, status: 'draft', category: 'Design', level: 'Intermediate', description: 'A hands-on course draft with a workshop and practice exercises.',
    language: 'English', subtitles: ['English', 'Urdu'], learningOutcomes: ['Create an accessible prototype.'],
  })));

  for (const draft of drafts) {
    await Lesson.insertMany(['Introduction', 'Workshop', 'Practice exercise'].map((title, index) => ({
      title, course: draft._id, type: 'link', contentUrl: 'https://developer.mozilla.org/en-US/docs/Learn_web_development',
      order: index + 1,
    })));
  }
  for (const course of [...courses, ...drafts]) {
    const sections = await Section.insertMany(['Foundations', 'Practical work'].map((title, index) => ({
      course: course._id, title, description: 'Lessons and exercises for this section.', order: index + 1,
    })));
    const lessons = await Lesson.find({ course: course._id }).sort({ order: 1, _id: 1 });
    await Lesson.bulkWrite(lessons.map((lesson, index) => ({
      updateOne: { filter: { _id: lesson._id }, update: { $set: {
        section: sections[index === 0 ? 0 : 1]._id, isPreview: index === 0,
        durationMinutes: 12 + index * 8, order: index === 0 ? 1 : index,
      } } },
    })));
  }
}

async function seedLearning({ courses, enrollments, students, now }) {
  const [react, , design] = courses;
  const sara = students[0]._id;
  // Anchor due dates and completed work to Pakistan wall-clock hours.
  const dateAt = (offset, hour = 17) => new Date(startOfDay(now, -offset).getTime() + hour * 3600000);
  const quizQuestions = [
    { text: 'What helps you check your understanding?', options: ['A practice task', 'Skipping examples'], correctIndex: 0 },
    { text: 'When should you test your work?', options: ['Only at the end', 'As you develop it'], correctIndex: 1 },
  ];
  const quizzes = await Quiz.insertMany([
    { course: react._id, title: 'React fundamentals check', dueAt: dateAt(-2), createdBy: react.instructor, questions: quizQuestions },
    { course: design._id, title: 'Design foundations check', dueAt: dateAt(3), createdBy: design.instructor, questions: quizQuestions },
  ]);
  const tasks = await Assignment.insertMany([
    { course: react._id, title: 'Build a component', description: 'Submit a reusable React component.', dueAt: dateAt(-2) },
    { course: design._id, title: 'Sketch an interface', description: 'Outline the main steps in a user journey.', dueAt: dateAt(2) },
    { course: react._id, title: 'Reflect on your project', description: 'Describe what you would improve.', dueAt: dateAt(5) },
  ]);
  await Promise.all([
    QuizAttempt.insertMany([
      { quiz: quizzes[0]._id, student: sara, answers: [0, 0], score: 50, passed: false, createdAt: dateAt(-3, 15) },
      { quiz: quizzes[0]._id, student: sara, answers: [0, 1], score: 100, passed: true, createdAt: dateAt(-2, 15) },
    ]),
    Submission.insertMany([
      { assignment: tasks[0]._id, student: sara, text: 'I split the interface into reusable components.',
        score: 92, feedback: 'The components are clear and reusable.', createdAt: dateAt(-2, 15), gradedAt: dateAt(-1) },
      { assignment: tasks[1]._id, student: sara, text: 'My draft starts with the search and filter controls.' },
    ]),
    DailyActivity.insertMany(enrollments.flatMap(row => {
      if (!row.totalSeconds) return [];
      const enrolledDay = startOfDay(row.createdAt);
      const lastDay = startOfDay(row.lastAccessedAt);
      const days = Math.min(30, (lastDay - enrolledDay) / DAY_MS + 1);
      const daily = Math.floor(row.totalSeconds / days);
      return Array.from({ length: days }, (_, index) => ({
        student: row.student, course: row.course, day: dayKey(startOfDay(lastDay, index)),
        seconds: daily + (index < row.totalSeconds % days ? 1 : 0),
      }));
    })),
  ]);
}

async function seedV2({ instructors, students, courses, enrollments, now }) {
  const owner = instructors[0]._id;
  const sara = students[0]._id;
  await seedCourseContent(courses, owner);
  await seedLearning({ courses, enrollments, students, now });
  const paid = enrollments.flatMap(row => {
    const course = courses.find(course => course._id.equals(row.course));
    if (!course || !course.price) return [];
    return [{ student: row.student, createdAt: row.createdAt, total: course.price, currency: 'PKR',
      items: [{ course: course._id, instructor: course.instructor, title: course.title, price: course.price }] }];
  });
  const folder = await LibraryFolder.create({ instructor: owner, name: 'Course Resources' });
  const handouts = await LibraryFolder.create({ instructor: owner, name: 'Handouts', parent: folder._id });
  await Promise.all([
    Order.insertMany(paid),
    Wishlist.create({ student: sara, course: courses[4]._id }),
    CartItem.create({ student: sara, course: courses[4]._id }),
    // This entry demonstrates library metadata without bundling a binary file.
    LibraryFile.create({ instructor: owner, folder: handouts._id, originalName: 'Design worksheet.pdf',
      storedName: crypto.randomBytes(16).toString('hex') + '.pdf', mimeType: 'application/pdf', size: 0 }),
  ]);
}

module.exports = { collections, seedV2 };
