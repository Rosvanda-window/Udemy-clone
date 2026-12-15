/** Admin actions of user-service and course-service. Callers must check the ADMIN role. */
import { db, nextId } from "../db";
import { slugify } from "../catalog";
import { courseById, fail, notify, userById } from "./common";

export function decideApplication(id: string, approve: boolean, reason: string): void {
  const application = db().applications.find((a) => a.id === id);
  if (!application || application.status !== "PENDING")
    fail(409, "ALREADY_DECIDED", "This application was already decided.");
  application.status = approve ? "APPROVED" : "REJECTED";
  application.reason = approve ? undefined : reason;
  const user = userById(application.userId);
  if (approve) {
    if (!user.roles.includes("INSTRUCTOR")) user.roles.push("INSTRUCTOR");
    Object.assign(user, { headline: application.headline, bio: application.bio });
    notify(
      user.id,
      "You're an instructor now",
      "Log out and log in again to open the instructor area.",
      "/account/become-instructor",
    );
  } else {
    notify(user.id, "Instructor application not approved", reason, "/account/become-instructor");
  }
}

export function decideCourse(courseId: string, approve: boolean, reason: string): void {
  const course = courseById(courseId);
  if (course.status !== "IN_REVIEW")
    fail(409, "ALREADY_DECIDED", "This course was already reviewed.");
  course.status = approve ? "PUBLISHED" : "REJECTED";
  course.rejectionReason = approve ? undefined : reason;
  course.updatedAt = new Date().toISOString();
  notify(
    course.instructorId,
    approve ? "Course approved" : "Course needs changes",
    approve ? `${course.title} is now published.` : reason,
    `/instructor/courses/${course.id}`,
  );
}

export function saveCategory(id: string | null, name: string): void {
  const slug = slugify(name);
  if (!slug) fail(400, "BAD_NAME", "Use letters or numbers.", { name: "Use letters or numbers." });
  if (
    db().categories.some(
      (c) => c.id !== id && (c.slug === slug || c.name.toLowerCase() === name.toLowerCase()),
    )
  ) {
    fail(409, "CATEGORY_EXISTS", "A category with this name already exists.", {
      name: "A category with this name already exists.",
    });
  }
  const existing = db().categories.find((c) => c.id === id);
  // Renaming keeps the slug, so courses and links stay attached.
  if (existing) existing.name = name;
  else db().categories.push({ id: nextId("cat"), slug, name });
}

export function deleteCategory(id: string): void {
  const category = db().categories.find((c) => c.id === id);
  if (!category) return;
  if (db().courses.some((c) => c.categorySlug === category.slug))
    fail(409, "CATEGORY_IN_USE", "This category still has courses.");
  db().categories = db().categories.filter((c) => c.id !== id);
}
