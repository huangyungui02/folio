import { z } from 'zod';

export const CONTENT_LANGUAGES = ['zh-Hans', 'en'] as const;
export const contentLanguageSchema = z.enum(CONTENT_LANGUAGES);

export type ContentLanguage = (typeof CONTENT_LANGUAGES)[number];
