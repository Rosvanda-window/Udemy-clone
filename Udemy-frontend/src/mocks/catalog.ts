/**
 * Mock catalog data, used while USE_MOCKS=true (see api-status/).
 * Titles are written by hand; numbers, people and dates come from Faker with a fixed seed,
 * so the data is the same on every run. Shapes are provisional until docs/api/course-service.md exists.
 */
import { faker } from "@faker-js/faker";

import type {
  Category,
  CourseDetail,
  CourseLevel,
  CourseSummary,
  Instructor,
  Review,
  Section,
} from "@/features/catalog/types";

export const mockCategories: Category[] = [
  { id: "cat-1", slug: "development", name: "Development" },
  { id: "cat-2", slug: "business", name: "Business" },
  { id: "cat-3", slug: "it-and-software", name: "IT & Software" },
  { id: "cat-4", slug: "design", name: "Design" },
  { id: "cat-5", slug: "marketing", name: "Marketing" },
  { id: "cat-6", slug: "data-science", name: "Data Science" },
  { id: "cat-7", slug: "personal-development", name: "Personal Development" },
];

/** [title, subtitle, price, level] */
type Seed = [string, string, number, CourseLevel];

const seeds: Record<string, Seed[]> = {
  development: [
    [
      "Spring Boot Microservices from Zero",
      "Build and secure a real system with Spring Cloud.",
      19.99,
      "INTERMEDIATE",
    ],
    [
      "Next.js App Router: The Complete Guide",
      "Server Components, server actions and data fetching.",
      14.99,
      "ALL_LEVELS",
    ],
    [
      "Introduction to Python Programming",
      "Start coding today with hands-on exercises.",
      0,
      "BEGINNER",
    ],
    [
      "Modern JavaScript, Step by Step",
      "From variables to async code, with small projects.",
      12.99,
      "BEGINNER",
    ],
    [
      "Java 21 for Working Developers",
      "Records, virtual threads and pattern matching in practice.",
      16.99,
      "ADVANCED",
    ],
    [
      "Git and GitHub for Team Projects",
      "Branches, pull requests and fixing merge conflicts.",
      0,
      "BEGINNER",
    ],
  ],
  business: [
    [
      "Start a Small Business in Cambodia",
      "Plan, price and launch your first product.",
      13.99,
      "BEGINNER",
    ],
    [
      "Bookkeeping Basics for Founders",
      "Read a profit and loss sheet with confidence.",
      9.99,
      "BEGINNER",
    ],
    [
      "Project Management in Practice",
      "Scope, schedule and keep a team on track.",
      15.99,
      "INTERMEDIATE",
    ],
    ["Presenting Your Idea Clearly", "Structure a pitch people remember.", 0, "ALL_LEVELS"],
    [
      "Product Thinking for Developers",
      "Choose what to build before you build it.",
      11.99,
      "INTERMEDIATE",
    ],
    ["Negotiation Skills That Work", "Prepare, listen and reach a fair deal.", 12.99, "ALL_LEVELS"],
  ],
  "it-and-software": [
    [
      "Docker and Kubernetes in Practice",
      "Containers, clusters and delivery pipelines.",
      17.99,
      "INTERMEDIATE",
    ],
    ["Linux Command Line Basics", "Work comfortably in a terminal.", 0, "BEGINNER"],
    [
      "Computer Networking Fundamentals",
      "IP addresses, DNS and HTTP explained simply.",
      10.99,
      "BEGINNER",
    ],
    [
      "Cybersecurity for Web Developers",
      "Protect your app from common attacks.",
      18.99,
      "INTERMEDIATE",
    ],
    ["PostgreSQL Administration", "Backups, indexes and slow queries.", 16.99, "ADVANCED"],
    [
      "Cloud Deployment from Scratch",
      "Take a project from your laptop to a server.",
      14.99,
      "INTERMEDIATE",
    ],
  ],
  design: [
    [
      "UI Design Fundamentals with Figma",
      "Layout, type, colour and components.",
      12.99,
      "BEGINNER",
    ],
    ["Design Systems for Product Teams", "Tokens, components and clear rules.", 19.99, "ADVANCED"],
    ["Typography You Can Use Today", "Choose and pair typefaces with purpose.", 8.99, "ALL_LEVELS"],
    [
      "User Research on a Small Budget",
      "Interview people and act on what you learn.",
      11.99,
      "BEGINNER",
    ],
    ["Drawing Icons That Read Well", "Grids, shapes and consistency.", 0, "BEGINNER"],
    ["Prototyping Mobile Apps", "Turn sketches into clickable prototypes.", 13.99, "INTERMEDIATE"],
  ],
  marketing: [
    [
      "Digital Marketing Essentials",
      "Reach the right people without wasting money.",
      12.99,
      "BEGINNER",
    ],
    ["Social Media Content Planning", "A month of posts you can keep up with.", 9.99, "BEGINNER"],
    ["Search Engine Optimisation Basics", "Help people find your pages.", 0, "BEGINNER"],
    ["Email Campaigns That Get Read", "Subject lines, timing and testing.", 10.99, "ALL_LEVELS"],
    ["Brand Storytelling", "Say what you stand for in plain words.", 14.99, "ALL_LEVELS"],
    ["Measuring Ads with Analytics", "Know which campaign paid for itself.", 15.99, "INTERMEDIATE"],
  ],
  "data-science": [
    ["Data Analysis with SQL", "Query, join and summarise real datasets.", 9.99, "BEGINNER"],
    ["Statistics for Data Work", "Averages, spread and fair comparisons.", 11.99, "BEGINNER"],
    ["Data Visualisation with Python", "Charts that answer a question.", 13.99, "INTERMEDIATE"],
    [
      "Machine Learning Foundations",
      "Train, test and judge your first models.",
      19.99,
      "INTERMEDIATE",
    ],
    ["Spreadsheets for Analysis", "Formulas and pivot tables that save hours.", 0, "BEGINNER"],
    ["Deep Learning with Images", "Build an image classifier end to end.", 18.99, "ADVANCED"],
  ],
  "personal-development": [
    ["Study Skills That Last", "Remember more with less cramming.", 0, "ALL_LEVELS"],
    [
      "Public Speaking Without Panic",
      "Practise in small steps until it feels normal.",
      12.99,
      "BEGINNER",
    ],
    ["English for Tech Interviews", "Explain your work clearly in English.", 14.99, "INTERMEDIATE"],
    ["Time Management for Students", "Plan a week you can actually follow.", 8.99, "ALL_LEVELS"],
    ["Writing Clear Emails", "Get an answer the first time.", 7.99, "ALL_LEVELS"],
    ["Building Better Habits", "Small changes you can keep.", 9.99, "ALL_LEVELS"],
  ],
};

const instructorNames = [
  "Dara Sok",
  "Sophea Chan",
  "Vicheka Lim",
  "Malis Kong",
  "Rithy Heng",
  "Srey Neang",
  "Bopha Meas",
  "Piseth Ouk",
];

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function buildCourses(): CourseSummary[] {
  faker.seed(2026);
  const courses: CourseSummary[] = [];
  let index = 0;
  for (const category of mockCategories) {
    for (const [title, subtitle, price, level] of seeds[category.slug] ?? []) {
      const createdAt = faker.date.between({ from: "2025-01-01", to: "2026-11-30" });
      courses.push({
        id: `course-${index + 1}`,
        slug: slugify(title),
        title,
        subtitle,
        price,
        level,
        categorySlug: category.slug,
        instructorName: instructorNames[index % instructorNames.length] ?? "Dara Sok",
        rating: faker.number.float({ min: 3.6, max: 4.9, fractionDigits: 1 }),
        reviewCount: faker.number.int({ min: 40, max: 4800 }),
        studentCount: faker.number.int({ min: 5000, max: 32000 }),
        durationSeconds: faker.number.int({ min: 90, max: 1500 }) * 60,
        lectureCount: 0,
        language: "English",
        thumbnailUrl: null,
        bestseller: index % 7 === 0,
        createdAt: createdAt.toISOString(),
        updatedAt: faker.date.between({ from: createdAt, to: "2026-12-10" }).toISOString(),
      });
      index += 1;
    }
  }
  for (const course of courses)
    course.lectureCount = sectionsFor(course).flatMap((s) => s.lectures).length;
  return courses;
}

const sectionTitles = [
  "Getting started",
  "The core ideas",
  "Your first project",
  "Working with real examples",
  "Common mistakes and fixes",
  "Going further",
  "Final project",
];

const lectureTitles = [
  "What you will build",
  "Setting up your tools",
  "The idea in plain words",
  "A small worked example",
  "Practise it yourself",
  "Reading the result",
  "Where people get stuck",
  "Recap and next step",
];

function sectionsFor(course: CourseSummary): Section[] {
  const number = Number(course.id.split("-")[1]);
  const sectionCount = 4 + (number % 4);
  const perSection = 3 + (number % 4);
  const weights = sectionCount * perSection;
  const average = Math.floor(course.durationSeconds / weights);
  let remaining = course.durationSeconds;

  return Array.from({ length: sectionCount }, (_, s) => ({
    id: `${course.id}-s${s + 1}`,
    title: sectionTitles[s] ?? `Part ${s + 1}`,
    lectures: Array.from({ length: perSection }, (_, l) => {
      const isLast = s === sectionCount - 1 && l === perSection - 1;
      const offset = ((s + l) % 3) * 40 - 40;
      const durationSeconds = isLast ? remaining : average + offset;
      remaining -= durationSeconds;
      return {
        id: `${course.id}-s${s + 1}-l${l + 1}`,
        title: lectureTitles[(s + l) % lectureTitles.length] ?? "Lecture",
        type: l === perSection - 1 && s % 2 === 1 ? ("ARTICLE" as const) : ("VIDEO" as const),
        durationSeconds,
        freePreview: s === 0 && l < 2,
      };
    }),
  }));
}

export const mockCourses: CourseSummary[] = buildCourses();

const reviewTexts = [
  "Clear explanations and the examples matched what I needed.",
  "The pace is comfortable. I paused and practised after each lecture.",
  "Good course. I would like a few more exercises near the end.",
  "I finally understand the parts that confused me before.",
  "Short lectures, so it was easy to study after class.",
  "Useful content, although the first section felt slow to me.",
];

export function mockCourseDetail(course: CourseSummary): CourseDetail {
  const number = Number(course.id.split("-")[1]);
  faker.seed(9000 + number);

  const own = mockCourses.filter((c) => c.instructorName === course.instructorName);
  const instructor: Instructor = {
    name: course.instructorName,
    headline: `${faker.helpers.arrayElement(["Lecturer", "Practitioner", "Mentor"])} in ${
      mockCategories.find((c) => c.slug === course.categorySlug)?.name ?? "this field"
    }`,
    bio: `${course.instructorName} has taught students and working adults for ${faker.number.int({ min: 3, max: 12 })} years, with a focus on small steps and real practice.`,
    courseCount: own.length,
    studentCount: own.reduce((sum, c) => sum + c.studentCount, 0),
  };

  const reviews: Review[] = Array.from({ length: 12 }, (_, i) => ({
    id: `${course.id}-r${i + 1}`,
    authorName: faker.person.fullName(),
    rating: faker.helpers.weightedArrayElement([
      { value: 5, weight: 6 },
      { value: 4, weight: 3 },
      { value: 3, weight: 1 },
    ]),
    text: faker.helpers.arrayElement(reviewTexts),
    createdAt: faker.date.between({ from: course.createdAt, to: "2026-12-10" }).toISOString(),
  }));

  const five = Math.round((course.rating - 3.5) * 50);
  const ratingBreakdown = [five, 82 - five, 12, 4, 2];

  return {
    ...course,
    instructorId: "",
    status: "PUBLISHED",
    instructor,
    reviews,
    ratingBreakdown,
    sections: sectionsFor(course),
    whatYouWillLearn: [
      "Explain the main ideas in your own words",
      "Set up your tools and start a project on your own",
      "Work through real examples from start to finish",
      "Find and fix the mistakes beginners make most",
      "Finish a project you can show to other people",
      "Know what to learn next",
    ],
    requirements: [
      "A computer with an internet connection",
      course.level === "BEGINNER" || course.level === "ALL_LEVELS"
        ? "No earlier experience needed"
        : "Some earlier experience with the basics",
    ],
    description: [
      `${course.subtitle} This course takes one topic at a time and shows each one with an example before asking you to try it.`,
      "Each section ends with a short task, so you can check what you understood before moving on.",
      "You can watch the first lectures for free and decide whether the teaching style suits you.",
    ],
  };
}
