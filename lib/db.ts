// This file is kept for backward compatibility.
// All database logic lives in db-server.ts.
export { createShortUrl, getOriginalUrl, getUrlStats, getAllUrls, deleteUrl } from './db-server';
export type { UrlEntry } from './db-server';
export { default } from './db-server';
