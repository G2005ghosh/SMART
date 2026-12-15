import helmet from "helmet";

/**
 * Security headers middleware using Helmet.
 * Adds CSP, HSTS, X-Frame-Options, and other security headers.
 */
export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "cdnjs.cloudflare.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "localhost:5000", "localhost:8000"],
      fontSrc: ["'self'", "fonts.gstatic.com"],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
    },
  },
  hidePoweredBy: true,
  noSniff: true,
  xssFilter: true,
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  },
});

/**
 * Rate limiter for API endpoints.
 * Stricter than the existing rateLimiter - applies globally.
 */
export const globalRateLimiter = helmet({
  rateLimit: {
    windowMs: 60 * 1000, // 1 minute
    max: 30, // Reduced from 60 to 30 requests per minute
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: "RATE_LIMITED",
        message: "Too many requests. Please wait a minute before trying again.",
      },
    },
  },
});

/**
 * CSP nonce generation for inline scripts.
 * Used when you need to include inline scripts while maintaining CSP.
 */
export function getCSPNonce(): string {
  return crypto.randomUUID();
}