import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const emptyToUndefined = (value: unknown) =>
  value === '' || value === null ? undefined : value;

// 仅允许 http(s) 外链，防止 javascript: / data: 等危险协议进入 href
const httpUrl = z
  .string()
  .url()
  .refine((value) => /^https?:\/\//i.test(value), {
    message: '仅允许 http:// 或 https:// 链接',
  });

// 仅允许站内绝对路径（以单个 / 开头）或 http(s) 链接，防止协议相对 URL（//evil.com）
const localOrHttpUrl = z.string().refine(
  (value) => /^(\/(?!\/)|https?:\/\/)/i.test(value),
  { message: '仅允许站内路径（/ 开头）或 http(s) 链接' }
);

const baseFields = z.object({
  title: z.string(),
  description: z.string().default(''),
  date: z.coerce.date(),
  category: z.string().default('未分类'),
  tags: z.array(z.string()).default([]),
  cover: z.preprocess(emptyToUndefined, localOrHttpUrl.optional()),
  url: z.preprocess(emptyToUndefined, httpUrl.optional()),
  draft: z.boolean().default(false),
});

const links = z
  .array(z.object({ label: z.string(), href: httpUrl }))
  .default([]);

const fileList = z.array(localOrHttpUrl).default([]);

const writing = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/writing',
    // 保留文件名大小写，让文章 URL 与文件名一致（如 Diary.md → /writing/Diary/）
    generateId: ({ entry }) => entry.replace(/\.md$/i, ''),
  }),
  schema: baseFields.omit({ category: true }),
});

const music = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/music' }),
  schema: baseFields.extend({
    artist: z.preprocess(emptyToUndefined, z.string().optional()),
    audio: z.preprocess(emptyToUndefined, localOrHttpUrl.optional()),
    video: z.preprocess(emptyToUndefined, localOrHttpUrl.optional()),
    links,
  }),
});

const course = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/course' }),
  schema: baseFields.extend({
    order: z.preprocess(emptyToUndefined, z.number().optional()),
    files: fileList,
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    eyebrow: z.string().optional(),
    description: z.string().optional(),
  }),
});

export const collections = { course, writing, music, pages };
