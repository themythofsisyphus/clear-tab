import { useState, useCallback, useEffect } from 'react';
import { useApi } from './useApi';

/**
 * Specialized hook for managing spending summary data.
 */
export function useSpending() {
    const [total, setTotal] = useState<number>(0);
    const { request, loading, error } = useApi();

    const loadSummary = useCallback(async () => {
        try {
            const data = await request('/spending/summary');
            setTotal(data.total ?? 0);
        } catch (e) {
            console.error('Failed to load spending summary', e);
        }
    }, [request]);

    return {
        total,
        loading,
        error,
        loadSummary,
    };
}
