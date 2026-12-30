const RAW_API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
const FORCE_MOCK_API = process.env.NEXT_PUBLIC_USE_MOCK_API !== "false";
const API_TIMEOUT_MS = Number(process.env.NEXT_PUBLIC_API_TIMEOUT_MS ?? 10000);

export const apiConfig = {
  baseUrl: RAW_API_BASE_URL.replace(/\/+$/, ""),
  useMock: FORCE_MOCK_API || RAW_API_BASE_URL.length === 0,
  timeoutMs: Number.isFinite(API_TIMEOUT_MS) && API_TIMEOUT_MS > 0 ? API_TIMEOUT_MS : 10000,
};

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  if (!apiConfig.baseUrl) {
    throw new ApiError(
      "Backend API URL is not configured. Running in client-side demonstration mode."
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), apiConfig.timeoutMs);

  try {
    const response = await fetch(`${apiConfig.baseUrl}${endpoint}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new ApiError(
        text || `API request failed with status ${response.status}`,
        response.status
      );
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(`Request timed out after ${apiConfig.timeoutMs}ms`);
    }
    throw new ApiError(
      err instanceof Error ? err.message : "Network request failed."
    );
  } finally {
    clearTimeout(timeout);
  }
}
