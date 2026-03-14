import type { RouteConfig, RouteParams, Router, RouteFn } from './types';

/**
 * Strip `undefined`, `null`, and empty-string values from a params object so
 * they neither fill placeholders nor appear in the query string.
 */
function sanitizeParams(params: RouteParams): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      out[key] = String(value);
    }
  }
  return out;
}

/**
 * Core URL resolution logic.
 *
 * 1. Replace `{param}` placeholders with the matching param value (URI-encoded).
 * 2. Remove any placeholders that had no matching param.
 * 3. Strip a trailing `/` (unless the URL is just `/`).
 * 4. Append unused params as a query string.
 * 5. Optionally prefix with `window.location.origin` for absolute URLs.
 */
function resolveUrl(
  template: string,
  params: RouteParams = {},
  absolute: boolean = false,
): string {
  const clean = sanitizeParams(params);
  const usedKeys = new Set<string>();

  // 1. Interpolate {param} placeholders
  let url = template.replace(/\{(\w+)\}/g, (_, key: string) => {
    if (Object.prototype.hasOwnProperty.call(clean, key)) {
      usedKeys.add(key);
      return encodeURIComponent(clean[key]);
    }
    return `{${key}}`;
  });

  // 2. Remove any remaining unmatched placeholders
  url = url.replace(/\{[^}]+\}/g, '');

  // 3. Strip trailing slash (but keep bare `/`)
  if (url.endsWith('/') && url.length > 1) {
    url = url.slice(0, -1);
  }

  // 4. Append unused params as query string
  const queryParts = Object.entries(clean)
    .filter(([key]) => !usedKeys.has(key))
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`);

  if (queryParts.length > 0) {
    url = `${url}${url.includes('?') ? '&' : '?'}${queryParts.join('&')}`;
  }

  // 5. Make absolute when requested (browser-only)
  if (absolute) {
    if (typeof window === 'undefined') {
      throw new Error(
        '[uzor] The `absolute` option requires a browser environment (window is not defined).',
      );
    }
    url = `${window.location.protocol}//${window.location.host}${url}`;
  }

  return url;
}

/**
 * Build a type-safe router bound to the given route config.
 *
 * @example
 * ```ts
 * import { defineRoutes, createRouter } from '@sirmekus/uzor';
 *
 * const routes = defineRoutes({
 *   'home':       '/',
 *   'api.users':  '/api/users/{id}',
 *   'api.posts':  '/api/posts/{postId}',
 * });
 *
 * const { route } = createRouter(routes);
 *
 * route('api.users', { id: 42 });              // '/api/users/42'
 * route('api.users', { id: 1, page: 2 });      // '/api/users/1?page=2'
 * route('home', {}, true);                     // 'https://example.com'
 * ```
 */
export function createRouter<T extends RouteConfig>(routes: T): Router<T> {
  const route: RouteFn<T> = (name, params = {}, absolute = false) => {
    const template = routes[name];
    if (template === undefined) {
      throw new Error(`[uzor] Route "${name}" is not defined.`);
    }
    return resolveUrl(template, params, absolute);
  };

  return { route, routes };
}

/**
 * Identity helper that gives you type inference and IDE autocompletion when
 * declaring your route config in a separate file.
 *
 * @example
 * ```ts
 * // routes.config.ts
 * import { defineRoutes } from '@sirmekus/uzor';
 *
 * export default defineRoutes({
 *   'home':      '/',
 *   'api.users': '/api/users/{id}',
 * });
 * ```
 */
export function defineRoutes<T extends RouteConfig>(config: T): T {
  return config;
}
