/** order-service and payment-service rules (docs/phase1-scope.md → Business rules). */
import { env } from "@/config/env";
import { roundMoney } from "@/lib/format";

import { db, nextId, type OrderRecord, type PaymentRecord } from "../db";
import { courseById, fail, isEnrolled, notify, userById } from "./common";

const QR_LIFETIME_MS = 10 * 60_000;

function listOf(map: Map<string, string[]>, userId: string): string[] {
  let list = map.get(userId);
  if (!list) map.set(userId, (list = []));
  return list;
}

function remove(list: string[], value: string): void {
  const index = list.indexOf(value);
  if (index >= 0) list.splice(index, 1);
}

export const cartIds = (userId: string) => [...listOf(db().carts, userId)];
export const wishlistIds = (userId: string) => [...listOf(db().wishlists, userId)];

export function addToCart(userId: string, courseId: string): void {
  const course = courseById(courseId);
  if (course.status !== "PUBLISHED")
    fail(409, "COURSE_NOT_AVAILABLE", "This course isn't on sale.");
  if (course.price === 0)
    fail(409, "COURSE_IS_FREE", "Free courses don't go in the cart. Use Enroll now.");
  if (course.instructorId === userId) fail(409, "OWN_COURSE", "You can't buy your own course.");
  if (isEnrolled(userId, courseId)) fail(409, "ALREADY_OWNED", "You already own this course.");
  const cart = listOf(db().carts, userId);
  if (!cart.includes(courseId)) cart.push(courseId);
}

export const removeFromCart = (userId: string, courseId: string) =>
  remove(listOf(db().carts, userId), courseId);

export function setWishlisted(userId: string, courseId: string, on: boolean): void {
  courseById(courseId);
  const list = listOf(db().wishlists, userId);
  remove(list, courseId);
  if (on) list.unshift(courseId);
}

export function moveToWishlist(userId: string, courseId: string): void {
  setWishlisted(userId, courseId, true);
  removeFromCart(userId, courseId);
}

export function moveToCart(userId: string, courseId: string): void {
  addToCart(userId, courseId);
  setWishlisted(userId, courseId, false);
}

function orderNumber(): string {
  const day = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `ORD-${day}-${String(db().orders.length + 1).padStart(6, "0")}`;
}

/** Marks an order paid: snapshot earnings, enrol, empty those items from the cart, notify. */
function fulfil(order: OrderRecord): void {
  order.status = "PAID";
  for (const item of order.items) {
    item.instructorEarning = roundMoney((item.price * env.instructorSharePercent) / 100);
    if (!isEnrolled(order.userId, item.courseId)) {
      db().enrollments.unshift({
        userId: order.userId,
        courseId: item.courseId,
        completed: [],
        createdAt: new Date().toISOString(),
      });
      courseById(item.courseId).studentCount += 1;
    }
    removeFromCart(order.userId, item.courseId);
    setWishlisted(order.userId, item.courseId, false);
  }
  if (order.total > 0) {
    notify(order.userId, "Payment received", `Order ${order.orderNumber} is paid.`, "/orders");
  }
}

function newOrder(userId: string, courseIds: string[]): OrderRecord {
  const buyer = userById(userId);
  const items = courseIds.map((id) => {
    const course = courseById(id);
    return {
      courseId: id,
      courseTitle: course.title,
      instructorId: course.instructorId,
      price: course.price,
      instructorEarning: 0,
    };
  });
  const order: OrderRecord = {
    id: nextId("order"),
    orderNumber: orderNumber(),
    userId,
    email: buyer.email,
    name: buyer.name,
    status: "PENDING_PAYMENT",
    total: roundMoney(items.reduce((sum, i) => sum + i.price, 0)),
    items,
    createdAt: new Date().toISOString(),
  };
  db().orders.push(order);
  return order;
}

export function enrolFree(userId: string, courseId: string): void {
  const course = courseById(courseId);
  if (course.status !== "PUBLISHED" || course.price !== 0)
    fail(409, "NOT_FREE", "This course isn't free.");
  if (course.instructorId === userId) fail(409, "OWN_COURSE", "You teach this course.");
  if (isEnrolled(userId, courseId)) return;
  fulfil(newOrder(userId, [courseId]));
}

export function checkout(userId: string): PaymentRecord {
  const ids = cartIds(userId).filter(
    (id) => !isEnrolled(userId, id) && courseById(id).status === "PUBLISHED",
  );
  if (ids.length === 0) fail(409, "CART_EMPTY", "Your cart is empty.");
  const order = newOrder(userId, ids);
  const payment: PaymentRecord = {
    id: nextId("pay"),
    orderId: order.id,
    userId,
    amount: order.total,
    status: "PENDING",
    // Sample text only: not a real KHQR string, so banking apps will not accept it.
    qr: `REAN-SAMPLE-QR|${order.orderNumber}|USD|${order.total.toFixed(2)}`,
    expiresAt: Date.now() + QR_LIFETIME_MS,
  };
  order.paymentId = payment.id;
  db().payments.push(payment);
  return payment;
}

function expire(payment: PaymentRecord): void {
  payment.status = "EXPIRED";
  const order = db().orders.find((o) => o.id === payment.orderId);
  if (order) order.status = "CANCELLED";
}

export function getPayment(userId: string, paymentId: string): PaymentRecord {
  const payment = db().payments.find((p) => p.id === paymentId && p.userId === userId);
  if (!payment) fail(404, "PAYMENT_NOT_FOUND", "That payment doesn't exist.");
  if (payment.status === "PENDING" && Date.now() >= payment.expiresAt) expire(payment);
  return payment;
}

/** Test control that stands in for Bakong confirming or not confirming the payment. */
export function simulatePayment(
  userId: string,
  paymentId: string,
  outcome: "PAID" | "EXPIRED",
): void {
  const payment = getPayment(userId, paymentId);
  if (payment.status !== "PENDING") return;
  if (outcome === "EXPIRED") return expire(payment);
  payment.status = "PAID";
  const order = db().orders.find((o) => o.id === payment.orderId);
  if (order) fulfil(order);
}
