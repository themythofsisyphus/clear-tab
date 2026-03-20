import { useState, useCallback } from 'react';
import { apiFetch } from '@/utils/api';
import { useAuth } from '@/contexts/AuthContext';

interface UseApiOptions {
    onSuccess?: (data: any) => void;
    onError?: (error: any) => void;
}

/**
 * Custom hook to handle common API request states (loading, error, data).
 * Simplifies data fetching and submission by automating state management.
 */
export function useApi() {
    const { getValidToken } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [data, setData] = useState<any>(null);

    const request = useCallback(async (path: string, options: any = {}, hookOptions: UseApiOptions = {}) => {
        setLoading(true);
        setError(null);
        try {
            const res = await apiFetch(path, { ...options, getValidToken });
            setData(res);
            if (hookOptions.onSuccess) hookOptions.onSuccess(res);
            return res;
        } catch (e: any) {
            const msg = e.message || 'An unexpected error occurred';
            setError(msg);
            if (hookOptions.onError) hookOptions.onError(msg);
            throw e;
        } finally {
            setLoading(false);
        }
    }, [getValidToken]);

    return { request, loading, error, data, setError, setData };
}
