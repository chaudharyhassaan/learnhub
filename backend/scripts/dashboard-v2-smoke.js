// Use isolated course, library, and purchase fixtures on the third API instance.
module.exports = async function dashboardV2Smoke({ api, test, assert, assertStatus, context, runId }) {
  const { instructorToken: owner, secondInstructorToken: other, studentToken: student, adminToken: admin } = context;
  const data = {};
  const future = new Date(Date.now() + 86400000).toISOString();
  const sample = { title: 'Dashboard v2 smoke ' + runId, description: 'A temporary dashboard test course.',
    category: 'Programming', level: 'Intermediate', durationHours: 7, price: 3000, status: 'draft',
    subtitles: ['English'], learningOutcomes: ['Complete a practical exercise.'] };
  const pdf = () => new Blob(['%PDF-1.4\n%%EOF\n'], { type: 'application/pdf' });
  const file = url => url.replace(/^\/api/, '');

  function check(method, url, expected, token, json, inspect, options = {}) {
    const label = url.startsWith('/files/') ? '/files/:token' : url;
    return test('v2 ' + method + ' ' + label + ' expects ' + expected, async () => {
      const response = await api(method, url, { ...options, token, json });
      assertStatus(response, expected, label);
      if (inspect) inspect(response.body);
    });
  }

  await check('GET', '/cart', 401);
  await check('GET', '/student/overview', 403, owner);
  await check('GET', '/library/folders', 403, student);
  await check('POST', '/register', 201, undefined, {
    name: 'Dashboard V2 Outsider', email: 'v2-outsider-' + runId + '@learnhub.test',
    password: 'SmokePassword123', role: 'student',
  }, body => { data.outsider = body; });
  await check('POST', '/courses', 201, owner, sample, body => { data.course = body.course._id; });
  const base = '/courses/' + data.course;
  try {
    await check('POST', '/courses', 400, owner, { ...sample, price: 1500.5 });
    await check('PUT', base, 400, owner, { originalPrice: 2500.5 });
    await check('GET', base, 404, other);
    await check('GET', base + '/content', 404, student);
    await check('GET', base + '/lessons', 404);
    await check('GET', base + '/content', 200, owner, undefined, body => assert(!body.sections.length, 'Expected empty course'));
    await check('PATCH', base + '/status', 403, other, { status: 'published' });
    await check('PATCH', base + '/status', 400, owner, { status: 'published' });
    await check('POST', base + '/sections', 201, owner, { title: 'Getting started' }, body => { data.section = body.section._id; });
    const section = '/sections/' + data.section;
    await check('PUT', section, 403, other, { title: 'Another title' });
    await check('PUT', section, 200, owner, { title: 'Welcome lessons' });
    await check('PATCH', base + '/sections/reorder', 400, owner, { ids: [] });
    await check('PATCH', base + '/sections/reorder', 200, owner, { ids: [data.section] });

    await check('POST', '/library/folders', 201, owner, { name: 'Smoke Resources' }, body => { data.folder = body.folder._id; });
    const folder = '/library/folders/' + data.folder;
    await check('GET', '/library/folders', 200, owner);
    await check('PUT', folder, 404, other, { name: 'Unauthorized rename' });
    await check('PUT', folder, 400, owner, { parentId: data.folder });
    await check('PUT', folder, 200, owner, { name: 'Smoke Handouts' });
    const upload = new FormData();
    upload.set('file', pdf(), 'smoke.pdf');
    upload.set('folderId', data.folder);
    await check('POST', '/library/files', 201, owner, undefined, body => {
      data.file = body.file._id;
      assert(!body.file.storedName, 'Upload exposed a storage name');
    }, { form: upload });
    const library = '/library/files/' + data.file;
    await check('GET', '/library/files?folderId=' + data.folder, 404, other);
    await check('GET', '/library/files?folderId=' + data.folder, 200, owner);
    await check('DELETE', folder, 400, owner);
    await check('PATCH', library, 200, owner, { originalName: 'Course guide.pdf' });
    await check('GET', library + '/access', 404, other);
    await check('GET', library + '/access', 200, owner, undefined, body => { data.libraryUrl = body.fileUrl; });
    await check('GET', file(data.libraryUrl || '/api/files/invalid'), 200, undefined, undefined, undefined, { binary: true });

    await check('POST', base + '/lessons', 201, owner, {
      title: 'Preview lesson', libraryFileId: data.file, sectionId: data.section, isPreview: true, durationMinutes: 24,
    }, body => { data.lesson = body._id; });
    const lesson = '/lessons/' + data.lesson;
    await check('PATCH', lesson, 403, other, { title: 'Unauthorized change' });
    await check('PATCH', lesson, 200, owner, { durationMinutes: 28 });
    await check('PATCH', section + '/lessons/reorder', 200, owner, { ids: [data.lesson] });
    await check('DELETE', section, 400, owner);
    await check('GET', lesson + '/preview', 404);
    await check('DELETE', library, 200, owner);
    if (data.libraryUrl) await check('GET', file(data.libraryUrl), 404);
    await check('DELETE', folder, 200, owner);
    await check('PATCH', base + '/status', 200, owner, { status: 'published' });
    await check('GET', lesson + '/preview', 200, undefined, undefined, body => { data.previewUrl = body.fileUrl; });
    await check('GET', file(data.previewUrl || '/api/files/invalid'), 200, undefined, undefined, undefined, { binary: true });
    await check('GET', base + '/content', 200, student, undefined, body =>
      assert(body.sections[0].lessons[0].durationMinutes === 28, 'Section lesson metadata missing'));
    await check('GET', '/courses?level=Intermediate&price=2500to5000&duration=5to10&minRating=0&sort=students', 200);
    await check('POST', '/enroll', 400, student, { courseId: data.course });
    await check('POST', '/wishlist', 200, student, { courseId: data.course });
    await check('GET', '/wishlist', 200, student, undefined, body =>
      assert(body.courses.some(course => course._id === data.course), 'Wishlist course missing'));
    await check('DELETE', '/wishlist/' + data.course, 200, student);
    await check('POST', '/wishlist', 200, student, { courseId: data.course });
    await check('POST', '/cart', 200, student, { courseId: data.course });
    await check('GET', '/cart', 200, student, undefined, body =>
      assert(body.items.some(course => course._id === data.course && course.price === 3000) &&
        body.currency === 'PKR' && body.total === 3000, 'Cart total or course missing'));
    await check('GET', base, 200, student, undefined, body =>
      assert(body.course.inCart && body.course.wishlisted, 'Personal course flags missing'));
    await check('DELETE', '/cart/' + data.course, 200, student);
    await check('POST', '/cart', 200, student, { courseId: data.course });
    await check('POST', '/checkout', 201, student, { courseIds: [data.course] }, body =>
      assert(body.order.total === 3000 && body.order.currency === 'PKR' &&
        body.message === 'Demo payment, no real money', 'Unexpected demo order'));
    await check('GET', '/orders', 200, student, undefined, body =>
      assert(body.orders.some(order => order.items.some(item => item.course === data.course)), 'Order missing'));
    await check('GET', '/instructor/sales', 200, owner, undefined, body =>
      assert(body.currency === 'PKR' && body.total >= 3000 &&
        body.recent.some(item => item.course._id === data.course && item.amount === 3000), 'PKR sale missing'));
    await check('GET', '/instructor/sales', 200, other, undefined, body =>
      assert(!body.recent.some(item => item.course._id === data.course), 'Sale leaked'));

    const questions = [{ text: 'Which option is correct?', options: ['A', 'B'], correctIndex: 1 }];
    const quizFields = { title: 'Practice quiz', questions, dueAt: future, passMark: 50 };
    await check('POST', base + '/quizzes', 400, owner, { ...quizFields, dueAt: future.slice(0, -1) });
    await check('POST', base + '/quizzes', 201, owner, quizFields, body => { data.quiz = body.quiz._id; });
    const quiz = '/quizzes/' + data.quiz;
    await check('PUT', quiz, 200, owner, { ...quizFields, title: 'Updated quiz' });
    await check('GET', '/quizzes?courseId=' + data.course, 403, other);
    await check('GET', '/quizzes?courseId=' + data.course, 200, owner);
    await check('GET', '/my-quizzes', 200, student, undefined, body => {
      const quiz = body.quizzes.find(item => item._id === data.quiz);
      assert(quiz && !quiz.bestAttempt && !JSON.stringify(quiz).includes('correctIndex'), 'Answers leaked before an attempt');
    });
    await check('POST', quiz + '/attempts', 403, data.outsider?.token, { answers: [1] });
    await check('POST', quiz + '/attempts', 201, student, { answers: [1] }, body =>
      assert(body.score === 100 && body.passed && body.correctIndexes[0] === 1, 'Server scoring mismatch'));
    await check('GET', quiz + '/attempts', 403, other);
    await check('GET', quiz + '/attempts', 200, owner);

    const fields = { title: 'Practice assignment', description: 'Submit an explanation.', dueAt: future };
    await check('POST', base + '/assignments', 400, owner, { ...fields, dueAt: future.slice(0, -1) });
    await check('POST', base + '/assignments', 201, owner, fields, body => { data.assignment = body.assignment._id; });
    const assignment = '/assignments/' + data.assignment;
    await check('PUT', assignment, 200, owner, { ...fields, maxScore: 50 });
    await check('GET', '/assignments?courseId=' + data.course, 200, owner);
    await check('GET', '/my-assignments', 200, student);
    const work = new FormData();
    work.set('text', 'Practical submission.');
    work.set('file', pdf(), 'submission.pdf');
    await check('POST', assignment + '/submit', 201, student, undefined, body => {
      data.submission = body.submission._id;
      assert(!body.submission.filePath, 'Submission exposed its stored path');
    }, { form: work });
    const submission = '/submissions/' + data.submission;
    await check('GET', assignment + '/submissions', 403, other);
    await check('GET', assignment + '/submissions', 200, owner);
    await check('PUT', submission + '/grade', 400, owner, { score: 60 });
    await check('PUT', submission + '/grade', 200, owner, { score: 45, feedback: 'Good work.' });
    await check('POST', assignment + '/submit', 409, student, { text: 'Replace graded work.' });
    await check('GET', submission + '/access', 403, other);
    await check('GET', submission + '/access', 403, data.outsider?.token);
    await check('GET', submission + '/access', 200, student, undefined, body => { data.submissionUrl = body.fileUrl; });
    await check('GET', file(data.submissionUrl || '/api/files/invalid'), 200, undefined, undefined, undefined, { binary: true });

    await check('PATCH', '/my-courses/' + data.course + '/heartbeat', 200, student, { seconds: 30 });
    await check('PATCH', '/my-courses/' + data.course + '/lessons/' + data.lesson, 200, student, { completed: true });
    await check('GET', '/student/overview?period=week', 200, student, undefined, body =>
      assert(body.stats.learningSeconds >= 30 && body.achievements.badges.length === 7, 'Activity or badges missing'));
    await check('GET', '/student/tracking', 200, student, undefined, body =>
      assert(body.courses.some(item => item.course._id === data.course && item.quizAverage === 100), 'Tracking data missing'));
    await check('GET', '/browse', 200, student, undefined, body =>
      assert(!body.recommended.some(course => course._id === data.course), 'Recommended an enrolled course'));
    await check('GET', '/my-certificates', 200, student);
    await check('GET', '/my-certificates/' + data.course, 200, student, undefined, body =>
      assert(/^[A-Z0-9]{10}$/.test(body.certificateCode), 'Invalid certificate code'));
    await check('GET', '/my-certificates/' + data.course, 404, data.outsider?.token);
    await check('DELETE', assignment, 200, owner);
    await check('DELETE', quiz, 200, owner);
    await check('PATCH', lesson, 200, owner, { sectionId: null });
    await check('DELETE', section, 200, owner);
  } finally {
    if (data.file) await api('DELETE', '/library/files/' + data.file, { token: admin }).catch(() => {});
    if (data.folder) await api('DELETE', '/library/folders/' + data.folder, { token: admin }).catch(() => {});
    if (data.course) await check('DELETE', base, 200, owner);
    if (data.outsider?.user.id) await check('DELETE', '/admin/users/' + data.outsider.user.id, 200, admin);
  }
};
