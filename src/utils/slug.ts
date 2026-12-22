export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .slice(0, 60) || 'item';

export const uniqueSlug = (text: string) => `${slugify(text)}-${Math.random().toString(36).slice(2, 7)}`;
