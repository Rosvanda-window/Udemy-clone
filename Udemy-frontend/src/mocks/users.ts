/** Test accounts for AUTH_MODE=mock only. These are not real credentials. */
import { db, nextId, type UserRecord } from "./db";

export const demoUserIds = {
  learner: "user-learner",
  instructor: "user-instructor",
  admin: "user-admin",
} as const;

export type DemoRole = keyof typeof demoUserIds;

export function findDemoUser(role: string): UserRecord | undefined {
  return role in demoUserIds ? findUserById(demoUserIds[role as DemoRole]) : undefined;
}

export function findUserById(id: string): UserRecord | undefined {
  return db().users.find((u) => u.id === id);
}

export function findMockUser(email: string): UserRecord | undefined {
  const wanted = email.trim().toLowerCase();
  return db().users.find((u) => u.email === wanted);
}

export function addMockUser(input: { name: string; email: string; password: string }): UserRecord {
  const user: UserRecord = {
    ...input,
    email: input.email.trim().toLowerCase(),
    id: nextId("user"),
    roles: ["LEARNER"],
    headline: "",
    bio: "",
    avatarUrl: null,
    createdAt: new Date().toISOString(),
  };
  return insertUser(user);
}

function insertUser(user: UserRecord): UserRecord {
  db().users.push(user);
  db().notifications.push({
    id: nextId("note"),
    userId: user.id,
    title: "Welcome to Rean",
    body: "Your account is ready.",
    href: "/",
    createdAt: user.createdAt,
    read: false,
  });
  return user;
}

/**
 * Keycloak login with mock data: the mock backend needs a record for the signed-in person.
 * Keycloak stays in charge of email and roles; the name can still be edited on the profile page.
 */
export function syncKeycloakUser(input: {
  id: string;
  name: string;
  email: string;
  roles: UserRecord["roles"];
}): UserRecord {
  const email = input.email.trim().toLowerCase();
  const user =
    findUserById(input.id) ??
    insertUser({
      id: input.id,
      name: input.name,
      email,
      password: "",
      roles: [],
      headline: "",
      bio: "",
      avatarUrl: null,
      createdAt: new Date().toISOString(),
    });
  user.email = email;
  user.roles = [...input.roles];
  return user;
}
