/**
 * Default backend URL, used when NEXT_PUBLIC_API_BASE_URL is not set.
 * The backend runs on port 3001 locally (the frontend uses 3000).
 *
 * Kept in its own dependency-free module so middleware (Edge runtime) and
 * client components can import it without pulling in the env validator.
 */
export const DEFAULT_API_BASE_URL = 'http://localhost:3001';
