/**
 * Test accounts for AUTH_MODE=mock only. These are not real credentials.
 * Accounts created on the sign-up page live in memory and disappear when the server restarts.
 */
import type { Role } from "@/lib/roles";

export interface MockUser {
  id: string;
  name: string;
  email: string;
  password: string;
  roles: Role[];
}

export const demoUsers = {
  learner: {
    id: "user-learner",
    name: "Lina Learner",
    email: "learner@rean.test",
    password: "rean-test-only",
    roles: ["LEARNER"],
  },
  instructor: {
    id: "user-instructor",
    name: "Dara Sok",
    email: "instructor@rean.test",
    password: "rean-test-only",
    roles: ["LEARNER", "INSTRUCTOR"],
  },
  admin: {
    id: "user-admin",
    name: "Ada Admin",
    email: "admin@rean.test",
    password: "rean-test-only",
    roles: ["LEARNER", "ADMIN"],
  },
} satisfies Record<string, MockUser>;

export type DemoRole = keyof typeof demoUsers;

const store = globalThis as typeof globalThis & { reanMockUsers?: Map<string, MockUser> };
const users = (store.reanMockUsers ??= new Map(
  Object.values(demoUsers).map((u) => [u.email, u as MockUser]),
));

export function findMockUser(email: string): MockUser | undefined {
  return users.get(email.trim().toLowerCase());
}

export function addMockUser(input: { name: string; email: string; password: string }): MockUser {
  const email = input.email.trim().toLowerCase();
  const user: MockUser = { ...input, email, id: `user-${users.size + 1}`, roles: ["LEARNER"] };
  users.set(email, user);
  return user;
}

/** The test learner already owns one free course, to show the "Go to course" state. */
export function isMockEnrolled(email: string | null | undefined, courseSlug: string): boolean {
  return email === demoUsers.learner.email && courseSlug === "introduction-to-python-programming";
}
