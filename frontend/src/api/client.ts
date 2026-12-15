/// <reference types="vite/client" />

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";
const DEFAULT_TIMEOUT_MS = 15000;

export interface ApiErrorOptions {
  status?: number | null;
  code?: string;
  title?: string;
  isNetworkError?: boolean;
  isTimeout?: boolean;
  details?: any;
}

/**
 * Structured API error carrying HTTP status, classification code, and user-friendly title.
 */
export class ApiError extends Error {
  status: number | null;
  code: string;
  title: string;
  isNetworkError: boolean;
  isTimeout: boolean;
  details?: any;

  constructor(message: string, { status = null, code = "API_ERROR", title = "Unable to load data", isNetworkError = false, isTimeout = false, details = undefined }: ApiErrorOptions = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.title = title;
    this.isNetworkError = isNetworkError;
    this.isTimeout = isTimeout;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

function sanitizeMessage(rawMessage: any): string {
  if (typeof rawMessage !== "string") return "";
  const trimmed = rawMessage.trim();
  if (!trimmed) return "";
  if (/\bat\s+\S+\s*\(|node_modules|ECONNREFUSED|stack\s*trace/i.test(trimmed)) {
    return "";
  }
  return trimmed;
}

/**
 * Classify an HTTP status code into a user-friendly title, message, and code
 * without exposing internal implementation details.
 */
export function classifyHttpStatus(status: number, backendMessage: string = "") {
  const safeBackend = sanitizeMessage(backendMessage);

  switch (status) {
    case 401:
      return {
        status,
        code: "UNAUTHORIZED",
        title: "Unauthorized (401)",
        message: "Authentication is required or your session has expired. Please sign in and try again.",
      };
    case 403:
      return {
        status,
        code: "FORBIDDEN",
        title: "Access Forbidden (403)",
        message: "You do not have permission to access this resource.",
      };
    case 404:
      return {
        status,
        code: "NOT_FOUND",
        title: "Not Found (404)",
        message: safeBackend || "The requested resource could not be found.",
      };
    case 500:
      return {
        status,
        code: "INTERNAL_SERVER_ERROR",
        title: "Internal Server Error (500)",
        message: "The server encountered an unexpected error. Please try again later.",
      };
    case 503:
      return {
        status,
        code: "SERVICE_UNAVAILABLE",
        title: "Service Unavailable (503)",
        message: "The service is temporarily unavailable. Please try again in a moment.",
      };
    default:
      if (status >= 500) {
        return {
          status,
          code: "SERVER_ERROR",
          title: `Server Error (${status})`,
          message: safeBackend || "The server returned an unexpected error. Please try again.",
        };
      }
      return {
        status,
        code: "CLIENT_ERROR",
        title: `Request Error (${status})`,
        message: safeBackend || "The request could not be completed.",
      };
  }
}

export interface ApiRequestOptions extends RequestInit {
  timeoutMs?: number;
}

/**
 * Perform an HTTP JSON request against the SMART Express backend with timeout and
 * structured HTTP/network error classification.
 */
export async function apiRequest<T = any>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal: externalSignal, headers, ...restOptions } = options;

  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const handleExternalAbort = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", handleExternalAbort, { once: true });
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...restOptions,
      headers: {
        "Content-Type": "application/json",
        ...((headers as Record<string, string>) || {}),
      },
      signal: controller.signal,
    });
  } catch (err: any) {
    if (timedOut || err?.name === "AbortError") {
      throw new ApiError("The server took too long to respond. Please try again.", {
        status: null,
        code: "TIMEOUT",
        title: "Request Timed Out",
        isTimeout: true,
      });
    }
    throw new ApiError(
      "Unable to reach the server. Please check your network connection and try again.",
      {
        status: null,
        code: "NETWORK_ERROR",
        title: "Network Error",
        isNetworkError: true,
      }
    );
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", handleExternalAbort);
    }
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const classified = classifyHttpStatus(response.status, data?.error?.message);
    throw new ApiError(classified.message, {
      status: response.status,
      code: classified.code,
      title: classified.title,
      details: data?.error?.details,
    });
  }
  return data;
}

/**
 * Convenience helper to classify any error (ApiError or generic Error) into title/message/code.
 */
export function classifyApiError(err: any, statusOverride?: number | null) {
  if (err instanceof ApiError) {
    const classified = classifyHttpStatus(err.status ?? statusOverride ?? 500, err.message);
    return {
      status: err.status ?? statusOverride ?? 500,
      code: err.code,
      title: err.title || classified.title,
      message: err.message || classified.message,
    };
  }
  const status = statusOverride ?? err?.status ?? 500;
  const msg = err?.message || String(err || "An unexpected error occurred.");
  const classified = classifyHttpStatus(status, msg);
  return {
    status,
    code: err?.code || classified.code,
    title: classified.title,
    message: msg || classified.message,
  };
}
