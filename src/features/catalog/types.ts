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
  /** Missing means READY. */
  status?: "UPLOADING" | "PROCESSING" | "READY" | "ERROR";
  /** Text of an article lecture. */
  article?: string;
  videoName?: string;
  /** Mock mode: where the uploaded file is served from. Real video comes from Mux. */
  videoUrl?: string;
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

export type CourseStatus = "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "REJECTED" | "UNPUBLISHED";

/** A course as course-service stores it. */
export interface CourseRecord extends CourseSummary {
  instructorId: string;
  status: CourseStatus;
  rejectionReason?: string;
  whatYouWillLearn: string[];
  requirements: string[];
  description: string[];
  sections: Section[];
  /** Share of reviews per star, index 0 = 5 stars. Percentages. */
  ratingBreakdown: number[];
}

export interface CourseDetail extends CourseSummary {
  instructorId: string;
  status: CourseStatus;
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
