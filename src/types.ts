/**
 * A flat map of route names to URL templates.
 * Templates may contain `{param}` placeholders, e.g. `/users/{id}/posts/{postId}`.
 */
export type RouteConfig = Record<string, string>;

/**
 * Params passed to `route()`. Keys matching `{placeholders}` in the template
 * are interpolated; leftover keys are appended as query-string parameters.
 */
export type RouteParams = Record<string, string | number | boolean | null | undefined>;

/**
 * The callable returned by `createRouter`.
 *
 * @param name     - A key that exists in the route config.
 * @param params   - Dynamic segments and/or query-string values.
 * @param absolute - When `true`, prepends `window.location.origin` (browser only).
 */
export type RouteFn<T extends RouteConfig> = (
  name: keyof T & string,
  params?: RouteParams,
  absolute?: boolean,
) => string;

/**
 * Object returned by `createRouter`.
 */
export interface Router<T extends RouteConfig> {
  /** Resolve a named route to a URL string. */
  route: RouteFn<T>;
  /** The original route config this router was built from. */
  routes: T;
}
