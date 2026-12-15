export const uploadRules = {
  image: {
    types: ["image/png", "image/jpeg", "image/webp"],
    maxBytes: 2 * 1024 * 1024,
    label: "PNG, JPG or WebP, up to 2 MB",
  },
  video: {
    types: ["video/mp4", "video/webm", "video/quicktime"],
    maxBytes: 200 * 1024 * 1024,
    label: "MP4, WebM or MOV, up to 200 MB",
  },
} as const;

export type UploadKind = keyof typeof uploadRules;

export const mockFileUrl = (id: string) => `/api/mock/files/${id}`;
