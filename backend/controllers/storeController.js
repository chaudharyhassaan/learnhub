const mongoose = require('mongoose');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Wishlist = require('../models/Wishlist');
const CartItem = require('../models/CartItem');
const Order = require('../models/Order');
const courseMetrics = require('../utils/courseMetrics');
const { fail } = require('../utils/dashboardAccess');
const { published } = require('../utils/courseVisibility');
const asyncHandler = require('../utils/asyncHandler');
const notify = require('../utils/notify');
const orderSales = require('../utils/orderSales');

const totalPkr = courses => courses.reduce((sum, course) => sum + course.price, 0);

// Student lists never expose another user's items or unavailable courses.
function list(model, cart) {
  return asyncHandler(async (req, res) => {
    const rows = await model.find({ student: req.user.id }).sort({ createdAt: -1 })
      .populate({ path: 'course', match: published, populate: { path: 'instructor', select: 'name headline' } }).lean();
    const items = await courseMetrics(rows.map(row => row.course).filter(Boolean), req.user);
    res.json(cart ? { items, total: totalPkr(items), currency: 'PKR' } : { courses: items });
  });
}

function add(model, cart) {
  return asyncHandler(async (req, res) => {
    const course = await Course.findOne({ _id: req.body.courseId, ...published }).select('price').lean();
    if (!course) fail(404, 'Course not found');
    const filter = { student: req.user.id, course: course._id };
    if (cart && course.price <= 0) fail(400, 'Enroll directly in a free course.');
    if (cart && await Enrollment.exists(filter)) fail(400, 'You are already enrolled in this course.');
    await model.updateOne(filter, { $setOnInsert: filter }, { upsert: true });
    res.json({ message: cart ? 'Added to cart.' : 'Added to wishlist.' });
  });
}

function remove(model) {
  return asyncHandler(async (req, res) => {
    await model.deleteOne({ student: req.user.id, course: req.params.courseId });
    res.json({ message: 'Course removed.' });
  });
}

// Keep the Order, its enrollments, and cleanup in one Atlas transaction.
const checkout = asyncHandler(async (req, res) => {
  const student = req.user.id;
  const order = await mongoose.connection.transaction(async session => {
    const filter = { student };
    if (req.body?.courseIds) filter.course = { $in: req.body.courseIds };
    const cart = await CartItem.find(filter).session(session).lean();
    if (!cart.length) fail(400, 'Add paid courses to your cart before checkout.');
    if (req.body?.courseIds && cart.length !== req.body.courseIds.length) fail(400, 'Choose only courses in your cart.');
    const ids = cart.map(item => item.course);
    const enrolled = await Enrollment.distinct('course', { student, course: { $in: ids } }).session(session);
    const purchased = new Set(enrolled.map(String));
    const eligible = ids.filter(id => !purchased.has(String(id)));
    const courses = await Course.find({ _id: { $in: eligible }, ...published }).session(session).lean();
    if (courses.length !== eligible.length || courses.some(course => course.price <= 0)) {
      fail(400, 'Remove unavailable or free courses from your cart and try again.');
    }
    let saved = null;
    if (courses.length) {
      const items = courses.map(course => ({
        course: course._id, instructor: course.instructor, title: course.title, price: course.price,
      }));
      const total = totalPkr(courses);
      if (total > Number.MAX_SAFE_INTEGER) fail(400, 'The cart total is too large. Check out with fewer courses.');
      [saved] = await Order.create([{ student, items, total, currency: 'PKR' }], { session });
      await Enrollment.insertMany(courses.map(course => ({ student, course: course._id })), { session });
    }
    const clear = { student, course: { $in: ids } };
    await CartItem.deleteMany(clear).session(session);
    await Wishlist.deleteMany(clear).session(session);
    return saved;
  });
  if (order) await Promise.all(order.items.map(item => notify([item.instructor], 'enrollment',
    'New enrollment in ' + item.title, '/courses/' + item.course)));
  res.status(order ? 201 : 200).json({ order, message: 'Demo payment, no real money' });
});

const orders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ student: req.user.id }).sort({ createdAt: -1 }).lean();
  res.json({ orders });
});

const sales = asyncHandler(async (req, res) => res.json(await orderSales(req.user, true)));

module.exports = {
  wishlist: list(Wishlist, false), addWish: add(Wishlist, false), removeWish: remove(Wishlist),
  cart: list(CartItem, true), addCart: add(CartItem, true), removeCart: remove(CartItem),
  checkout, orders, sales,
};
