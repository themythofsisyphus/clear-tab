import React, {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback,
    useRef,
} from 'react';
import * as Google from 'expo-auth-session/providers/google';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import {
    View, Text, Pressable, StyleSheet, ActivityIndicator, Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

WebBrowser.maybeCompleteAuthSession();

// ─── Configuration ──────────────────────────────────────────────

const GOOGLE_WEB_CLIENT_ID =
    '640066843200-5hfd49bc2sollk2591lv8j65mkjgvrfp.apps.googleusercontent.com';

// 🚀 DEFINITIVE FIX FOR EXPO GO:
// We use the Web Client ID for ALL platforms because the Expo Proxy 
// (auth.expo.io) acts as a web-based mediator.
const GOOGLE_ANDROID_CLIENT_ID = GOOGLE_WEB_CLIENT_ID;
const GOOGLE_IOS_CLIENT_ID = GOOGLE_WEB_CLIENT_ID;

const API_BASE_URL = 'http://192.168.0.124:8000';

// AsyncStorage keys
const STORAGE = {
    ACCESS: 'cleartab_access_token',
    REFRESH: 'cleartab_refresh_token',
    EXPIRY: 'cleartab_token_expiry',
    USER: 'cleartab_user',
} as const;

// Refresh the token 2 minutes before it actually expires
const EXPIRY_BUFFER_MS = 2 * 60 * 1000;

// Redirect URI for Google OAuth
// Special handling for Expo Go dev environment to ensure we use the Proxy
const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'cleartab',
    preferLocalhost: Platform.OS === 'web',
});

// ─── Types ──────────────────────────────────────────────────────

interface UserInfo {
    id: number;
    email: string;
    name: string;
    username?: string;
}

interface AuthContextType {
    user: UserInfo | null;
    isLoggedIn: boolean;
    isLoading: boolean;
    signIn: () => Promise<void>;
    signOut: () => Promise<void>;
    updateUser: (user: UserInfo) => Promise<void>;
    /** Always returns a valid access token (refreshes automatically if needed).
     *  Returns null only if the user must re-authenticate. */
    getValidToken: () => Promise<string | null>;
    request: any;
}

// ─── Context ────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextType>({
    user: null,
    isLoggedIn: false,
    isLoading: true,
    signIn: async () => { },
    signOut: async () => { },
    updateUser: async () => { },
    getValidToken: async () => null,
    request: null,
});

export const useAuth = () => useContext(AuthContext);

// ─── Provider ───────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<UserInfo | null>(null);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Keep tokens in refs so getValidToken() always has the latest
    // without triggering re-renders on every refresh.
    const accessTokenRef = useRef<string | null>(null);
    const refreshTokenRef = useRef<string | null>(null);
    const expiryRef = useRef<number>(0); // timestamp ms

    // Guard against concurrent refresh calls
    const refreshPromiseRef = useRef<Promise<string | null> | null>(null);

    // Google Auth Request
    const [request, response, promptAsync] = Google.useAuthRequest({
        webClientId: GOOGLE_WEB_CLIENT_ID,
        iosClientId: GOOGLE_IOS_CLIENT_ID,
        androidClientId: GOOGLE_ANDROID_CLIENT_ID,
        redirectUri,
    });

    // ── Helpers: persist / clear tokens ──

    const persistTokens = async (
        access: string,
        refresh: string,
        expiresAt: number,
        userData: UserInfo,
    ) => {
        accessTokenRef.current = access;
        refreshTokenRef.current = refresh;
        expiryRef.current = expiresAt;

        await AsyncStorage.multiSet([
            [STORAGE.ACCESS, access],
            [STORAGE.REFRESH, refresh],
            [STORAGE.EXPIRY, String(expiresAt)],
            [STORAGE.USER, JSON.stringify(userData)],
        ]);

        setUser(userData);
        setIsLoggedIn(true);
    };

    const clearTokens = async () => {
        accessTokenRef.current = null;
        refreshTokenRef.current = null;
        expiryRef.current = 0;

        await AsyncStorage.multiRemove([
            STORAGE.ACCESS,
            STORAGE.REFRESH,
            STORAGE.EXPIRY,
            STORAGE.USER,
        ]);

        setUser(null);
        setIsLoggedIn(false);
    };

    // ── Restore session on mount ──

    useEffect(() => {
        (async () => {
            try {
                const [[, access], [, refresh], [, expiry], [, userJson]] =
                    await AsyncStorage.multiGet([
                        STORAGE.ACCESS,
                        STORAGE.REFRESH,
                        STORAGE.EXPIRY,
                        STORAGE.USER,
                    ]);

                if (access && refresh && userJson) {
                    accessTokenRef.current = access;
                    refreshTokenRef.current = refresh;
                    expiryRef.current = Number(expiry ?? 0);
                    setUser(JSON.parse(userJson));
                    setIsLoggedIn(true);
                }
            } catch (e) {
                console.error('Session restore failed:', e);
            } finally {
                setIsLoading(false);
            }
        })();
    }, []);

    // ── Handle Google auth response ──

    useEffect(() => {
        if (response?.type === 'success') {
            const googleToken = response.authentication?.accessToken;
            if (googleToken) {
                exchangeGoogleToken(googleToken);
            }
        }
    }, [response]);

    // ── Exchange Google token → Django JWT ──

    const exchangeGoogleToken = async (googleAccessToken: string) => {
        try {
            setIsLoading(true);

            const res = await fetch(`${API_BASE_URL}/api/auth/google/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ access_token: googleAccessToken }),
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                console.error('Google auth backend error:', err);
                throw new Error('Backend authentication failed');
            }

            const data = await res.json();
            handleAuthResponse(data);
        } catch (e) {
            console.error('Google token exchange failed:', e);
        } finally {
            setIsLoading(false);
        }
    };

    // ── Parse auth response from dj-rest-auth ──

    const handleAuthResponse = async (data: any) => {
        const access = data.access ?? data.access_token ?? data.key;
        const refresh = data.refresh ?? data.refresh_token;

        if (!access || !refresh) {
            console.error('Missing tokens in auth response:', Object.keys(data));
            return;
        }

        // Calculate expiry: use server-provided or default to 55 minutes from now
        let expiresAt: number;
        if (data.access_expiration) {
            expiresAt = new Date(data.access_expiration).getTime();
        } else {
            expiresAt = Date.now() + 55 * 60 * 1000; // 55 min fallback
        }

        const userData: UserInfo = {
            id: data.user?.pk ?? data.user?.id ?? 0,
            email: data.user?.email ?? '',
            name: data.user?.first_name
                ? `${data.user.first_name} ${data.user.last_name ?? ''}`.trim()
                : data.user?.username ?? '',
        };

        await persistTokens(access, refresh, expiresAt, userData);
    };

    // ── Refresh the access token using the refresh token ──

    const refreshAccessToken = async (): Promise<string | null> => {
        const refresh = refreshTokenRef.current;
        if (!refresh) {
            await clearTokens();
            return null;
        }

        try {
            const res = await fetch(`${API_BASE_URL}/api/auth/token/refresh/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refresh }),
            });

            if (!res.ok) {
                // Refresh token is invalid/expired → user must log in again
                console.warn('Refresh token expired, signing out.');
                await clearTokens();
                return null;
            }

            const data = await res.json();
            const newAccess = data.access;
            const newRefresh = data.refresh ?? refresh; // rotated or same

            // Calculate new expiry
            let expiresAt: number;
            if (data.access_expiration) {
                expiresAt = new Date(data.access_expiration).getTime();
            } else {
                expiresAt = Date.now() + 55 * 60 * 1000;
            }

            // Persist the new tokens (keep existing user data)
            accessTokenRef.current = newAccess;
            refreshTokenRef.current = newRefresh;
            expiryRef.current = expiresAt;

            await AsyncStorage.multiSet([
                [STORAGE.ACCESS, newAccess],
                [STORAGE.REFRESH, newRefresh],
                [STORAGE.EXPIRY, String(expiresAt)],
            ]);

            return newAccess;
        } catch (e) {
            console.error('Token refresh failed:', e);
            await clearTokens();
            return null;
        }
    };

    // ── getValidToken: the key function ──
    // Returns a valid access token. Refreshes automatically if expired.
    // Uses a lock to prevent multiple concurrent refreshes.

    const getValidToken = useCallback(async (): Promise<string | null> => {
        const access = accessTokenRef.current;
        const expiry = expiryRef.current;

        // Token exists and is not expired (with buffer)
        if (access && expiry > Date.now() + EXPIRY_BUFFER_MS) {
            return access;
        }

        // Token is expired or about to expire — refresh it.
        // Use a lock so only one refresh runs at a time.
        if (!refreshPromiseRef.current) {
            refreshPromiseRef.current = refreshAccessToken().finally(() => {
                refreshPromiseRef.current = null;
            });
        }

        return refreshPromiseRef.current;
    }, []);

    // ── Sign In ──

    const signIn = useCallback(async () => {
        try {
            await promptAsync();
        } catch (e) {
            console.error('Sign-in error:', e);
        }
    }, [promptAsync]);

    // ── Sign Out ──

    const signOut = useCallback(async () => {
        await clearTokens();
    }, []);

    // ── Update User ──

    const updateUser = useCallback(async (newUser: UserInfo) => {
        setUser(newUser);
        await AsyncStorage.setItem(STORAGE.USER, JSON.stringify(newUser));
    }, []);

    // ── Render ──

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoggedIn,
                isLoading,
                signIn,
                signOut,
                updateUser,
                getValidToken,
                request,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
