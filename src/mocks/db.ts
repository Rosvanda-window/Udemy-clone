/**
 * In-memory stand-in for the backend databases (USE_MOCKS=true). Changes last until the
 * server restarts. The rules that act on it are in src/mocks/backend/.
 */
import type { Category, CourseRecord, Review } from "@/features/catalog/types";
import { env } from "@/config/env";
import { roundMoney } from "@/lib/format";
import type { Role } from "@/lib/roles";

import { mockCategories, mockCourseDetail, mockCourses } from "./catalog";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  password: string;
  roles: Role[];
  headline: string;
  bio: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface ApplicationRecord {
  id: string;
  userId: string;
  headline: string;
  bio: string;
  expertise: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reason?: string;
  createdAt: string;
}

export interface OrderItem {
  courseId: string;
  courseTitle: string;
  instructorId: string;
  price: number;
  instructorEarning: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  email: string;
  name: string;
  status: "PENDING_PAYMENT" | "PAID" | "CANCELLED";
  total: number;
  items: OrderItem[];
  createdAt: string;
  paymentId?: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  userId: string;
  amount: number;
  status: "PENDING" | "PAID" | "EXPIRED";
  qr: string;
  expiresAt: number;
}

export interface EnrollmentRecord {
  userId: string;
  courseId: string;
  completed: string[];
  lastLectureId?: string;
  createdAt: string;
  completedAt?: string;
}

export interface ReviewRecord extends Review {
  courseId: string;
  userId?: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  read: boolean;
}

export interface UploadRecord {
  ownerId: string;
  type: string;
  maxBytes: number;
  chunks: Map<number, Uint8Array>;
  /** Set when every byte has arrived. */
  bytes?: Uint8Array;
}

export interface Database {
  users: UserRecord[];
  categories: Category[];
  courses: CourseRecord[];
  applications: ApplicationRecord[];
  carts: Map<string, string[]>;
  wishlists: Map<string, string[]>;
  orders: OrderRecord[];
  payments: PaymentRecord[];
  enrollments: EnrollmentRecord[];
  reviews: ReviewRecord[];
  notifications: NotificationRecord[];
  files: Map<string, UploadRecord>;
  sequence: number;
}

function user(
  id: string,
  name: string,
  email: string,
  roles: Role[],
  headline = "",
  bio = "",
): UserRecord {
  // Test-only password shared by the seeded accounts; see src/mocks/users.ts.
  return {
    id,
    name,
    email,
    password: "rean-test-only",
    roles,
    headline,
    bio,
    avatarUrl: null,
    createdAt: "2026-09-01T00:00:00.000Z",
  };
}

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

function seed(): Database {
  const users: UserRecord[] = [
    user("user-learner", "Lina Learner", "learner@rean.test", ["LEARNER"]),
    user(
      "user-instructor",
      "Dara Sok",
      "instructor@rean.test",
      ["LEARNER", "INSTRUCTOR"],
      "Backend developer and mentor",
      "I teach backend development in small, practical steps.",
    ),
    user("user-admin", "Ada Admin", "admin@rean.test", ["LEARNER", "ADMIN"]),
    user("user-sokha", "Sokha Pen", "sokha@rean.test", ["LEARNER"]),
  ];

  const instructorIds = new Map<string, string>([["Dara Sok", "user-instructor"]]);
  const reviews: ReviewRecord[] = [];
  const courses: CourseRecord[] = mockCourses.map((summary) => {
    let instructorId = instructorIds.get(summary.instructorName);
    if (!instructorId) {
      instructorId = `inst-${instructorIds.size}`;
      instructorIds.set(summary.instructorName, instructorId);
      users.push(
        user(
          instructorId,
          summary.instructorName,
          `${instructorId}@rean.test`,
          ["LEARNER", "INSTRUCTOR"],
          "Instructor",
          `${summary.instructorName} teaches with a focus on small steps and real practice.`,
        ),
      );
    }
    const detail = mockCourseDetail(summary);
    reviews.push(...detail.reviews.map((r) => ({ ...r, courseId: summary.id })));
    return {
      ...summary,
      instructorId,
      status: "PUBLISHED" as const,
      whatYouWillLearn: detail.whatYouWillLearn,
      requirements: detail.requirements,
      description: detail.description,
      sections: detail.sections,
      ratingBreakdown: detail.ratingBreakdown,
    };
  });

  // A course waiting for review, so the admin queue is not empty.
  const template = courses[0]!;
  courses.push({
    ...structuredClone(template),
    id: "course-pending",
    slug: "testing-spring-applications",
    title: "Testing Spring Applications",
    subtitle: "Unit, slice and integration tests that are worth keeping.",
    instructorId: "user-instructor",
    instructorName: "Dara Sok",
    status: "IN_REVIEW",
    rating: 0,
    reviewCount: 0,
    studentCount: 0,
    bestseller: false,
    ratingBreakdown: [0, 0, 0, 0, 0],
    createdAt: daysAgo(2),
    updatedAt: daysAgo(1),
  });

  // Extra learners and recent sales, so the instructor dashboard and admin orders have data.
  const learnerNames = [
    "Chan Dara",
    "Kim Sreyleak",
    "Ly Visal",
    "Mao Sothea",
    "Nget Ratha",
    "Ouk Sreypov",
    "Prak Vuthy",
    "Som Chanthy",
    "Tep Borey",
    "Uy Kanha",
    "Yim Sovann",
    "Keo Pisey",
  ];
  learnerNames.forEach((name, i) =>
    users.push(user(`learner-${i + 1}`, name, `learner-${i + 1}@rean.test`, ["LEARNER"])),
  );
  const buyers = users.filter(
    (u) => u.id === "user-sokha" || u.id.startsWith("learner-") || u.id.startsWith("inst-"),
  );

  const own = courses.filter(
    (c) => c.instructorId === "user-instructor" && c.status === "PUBLISHED",
  );
  const sold = own.filter((c) => c.price > 0);
  const orders: OrderRecord[] = [];
  const enrollments: EnrollmentRecord[] = [];
  // Buyer i and course i repeat together only after 60 sales, so 36 sales are all different.
  const total = 36;
  for (let i = 0; i < total && sold.length > 0; i += 1) {
    const course = sold[i % sold.length]!;
    const buyer = buyers[i % buyers.length]!;
    if (enrollments.some((e) => e.userId === buyer.id && e.courseId === course.id)) continue;
    const createdAt = daysAgo(Math.max(0, 29 - Math.floor((i * 30) / total)));
    orders.push({
      id: `order-seed-${i + 1}`,
      orderNumber: `ORD-${createdAt.slice(0, 10).replaceAll("-", "")}-${String(orders.length + 1).padStart(6, "0")}`,
      userId: buyer.id,
      email: buyer.email,
      name: buyer.name,
      status: "PAID",
      total: course.price,
      items: [
        {
          courseId: course.id,
          courseTitle: course.title,
          instructorId: course.instructorId,
          price: course.price,
          instructorEarning: roundMoney((course.price * env.instructorSharePercent) / 100),
        },
      ],
      createdAt,
    });
    enrollments.push({ userId: buyer.id, courseId: course.id, completed: [], createdAt });
  }

  // The test learner is part way through one free course.
  const free = courses.find((c) => c.slug === "introduction-to-python-programming")!;
  const lectureIds = free.sections.flatMap((s) => s.lectures.map((l) => l.id));
  enrollments.unshift({
    userId: "user-learner",
    courseId: free.id,
    completed: lectureIds.slice(0, 5),
    lastLectureId: lectureIds[5],
    createdAt: daysAgo(6),
  });

  // The test instructor's numbers match the data above, so the dashboard adds up.
  for (const course of own) {
    course.studentCount = enrollments.filter((e) => e.courseId === course.id).length;
    const kept = reviews
      .filter((r) => r.courseId === course.id)
      .slice(0, Math.ceil(course.studentCount / 2));
    for (let i = reviews.length - 1; i >= 0; i -= 1) {
      if (reviews[i]!.courseId === course.id && !kept.includes(reviews[i]!)) reviews.splice(i, 1);
    }
    course.reviewCount = kept.length;
    course.rating = kept.length ? kept.reduce((sum, r) => sum + r.rating, 0) / kept.length : 0;
    course.bestseller = false;
    course.ratingBreakdown = [5, 4, 3, 2, 1].map((star) =>
      kept.length
        ? Math.round((kept.filter((r) => Math.round(r.rating) === star).length / kept.length) * 100)
        : 0,
    );
  }

  return {
    users,
    categories: structuredClone(mockCategories),
    courses,
    applications: [
      {
        id: "app-1",
        userId: "user-sokha",
        headline: "Network engineer",
        bio: "Eight years setting up office and campus networks.",
        expertise: "Networking and Linux",
        status: "PENDING",
        createdAt: daysAgo(3),
      },
    ],
    carts: new Map(),
    wishlists: new Map(),
    orders,
    payments: [],
    enrollments,
    reviews,
    notifications: [
      {
        id: "note-1",
        userId: "user-learner",
        title: "Welcome to Rean",
        body: "Start with a free course, or browse by category.",
        href: "/search?price=free",
        createdAt: daysAgo(6),
        read: false,
      },
    ],
    files: new Map(),
    sequence: 100,
  };
}

const store = globalThis as typeof globalThis & { reanDb?: Database };

export function db(): Database {
  return (store.reanDb ??= seed());
}

export function nextId(prefix: string): string {
  const database = db();
  database.sequence += 1;
  return `${prefix}-${database.sequence}`;
}
