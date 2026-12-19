const TOKEN_KEY = 'shopcuzdan_token';
const ADMIN_PASS_KEY = 'shopcuzdan_admin_pass';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getAdminPassword(): string | null {
  return sessionStorage.getItem(ADMIN_PASS_KEY);
}

export function setAdminPassword(password: string | null): void {
  if (password) {
    sessionStorage.setItem(ADMIN_PASS_KEY, password);
  } else {
    sessionStorage.removeItem(ADMIN_PASS_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit & { auth?: boolean; admin?: boolean } = {}
): Promise<T> {
  const { auth = true, admin = false, headers: customHeaders, ...rest } = options;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(customHeaders as Record<string, string> | undefined),
  };

  if (admin) {
    const adminPass = getAdminPassword();
    if (adminPass) {
      headers['x-admin-password'] = adminPass;
    }
  } else if (auth) {
    const token = getAuthToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(url, {
    ...rest,
    headers,
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    const message =
      typeof data.error === 'string' && data.error.trim().length > 0
        ? data.error
        : `İstek başarısız oldu (${res.status})`;
    throw new ApiError(res.status, message);
  }

  return data as T;
}
