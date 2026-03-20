// ─── API Helper ─────────────────────────────────────────────────
// Centralized fetch wrapper. Automatically gets a valid token via
// the getValidToken() function from AuthContext.
//
// Usage in components:
//   const { getValidToken } = useAuth();
//   const data = await apiFetch('/transactions/', { getValidToken });

const API_BASE_URL = 'http://127.0.0.1:8000/api';

interface FetchOptions extends Omit<RequestInit, 'headers'> {
    /** Pass getValidToken from useAuth(). It handles refresh automatically. */
    getValidToken?: () => Promise<string | null>;
    headers?: Record<string, string>;
}

export async function apiFetch<T = any>(
    path: string,
    options: FetchOptions = {},
): Promise<T> {
    const { getValidToken, headers = {}, ...rest } = options;

    // Get a valid (auto-refreshed) token
    let token: string | null = null;
    if (getValidToken) {
        token = await getValidToken();
        if (!token) {
            throw new Error('AUTH_EXPIRED'); // Caller can catch this to redirect to login
        }
    }

    const res = await fetch(`${API_BASE_URL}${path}`, {
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...headers,
        },
        ...rest,
    });

    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.warn(`API ${res.status} on ${path}:`, errorData);
        throw new Error(`API_ERROR_${res.status}`);
    }

    if (res.status === 204) {
        return null as any;
    }

    const text = await res.text();
    return text ? JSON.parse(text) : (null as any);
}

export { API_BASE_URL };
