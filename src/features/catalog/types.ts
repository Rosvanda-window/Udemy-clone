export type CourseLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "ALL_LEVELS";

export interface Category {
  id: string;
  slug: string;
  name: string;
}

export interface CourseSummary {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  instructorName: string;
  categorySlug: string;
  /** USD; 0 = free. */
  price: number;
  rating: number;
  reviewCount: number;
  studentCount: number;
  /** Total video length in seconds. */
  durationSeconds: number;
  lectureCount: number;
  level: CourseLevel;
  language: string;
  thumbnailUrl: string | null;
  bestseller: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Lecture {
  id: string;
  title: string;
  type: "VIDEO" | "ARTICLE";
  durationSeconds: number;
  freePreview: boolean;
}

export interface Section {
  id: string;
  title: string;
  lectures: Lecture[];
}

export interface Instructor {
  name: string;
  headline: string;
  bio: string;
  courseCount: number;
  studentCount: number;
}

export interface Review {
  id: string;
  authorName: string;
  rating: number;
  text: string;
  createdAt: string;
}

export interface CourseDetail extends CourseSummary {
  whatYouWillLearn: string[];
  requirements: string[];
  description: string[];
  sections: Section[];
  instructor: Instructor;
  reviews: Review[];
  /** Share of reviews per star, index 0 = 5 stars. Percentages. */
  ratingBreakdown: number[];
}

export interface CourseSearchParams {
  keyword?: string;
  categorySlug?: string;
  minRating?: number;
  levels: CourseLevel[];
  languages: string[];
  priceType?: "free" | "paid";
  minPrice?: number;
  maxPrice?: number;
  sort: "relevance" | "newest" | "rating" | "price-asc" | "price-desc";
  /** 1-based. */
  page: number;
  size: number;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}
