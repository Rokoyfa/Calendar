const webSocketOrigin = (origin: string) => origin.replace(/^http/, 'ws')

export const connectOrigins = (urls: readonly (string | undefined)[]) =>
  [
    ...new Set(
      urls
        .filter((url): url is string => !!url && URL.canParse(url) && /^https?:$/.test(new URL(url).protocol))
        .map((url) => new URL(url).origin),
    ),
  ].flatMap((origin) => [origin, webSocketOrigin(origin)])

export const contentSecurityPolicy = (origins: readonly string[] = []) =>
  [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${["'self'", ...origins].join(' ')}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
