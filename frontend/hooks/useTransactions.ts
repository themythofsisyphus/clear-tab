import { useState, useCallback, useEffect } from 'react';
import { useApi } from './useApi';

export interface TransactionItem {
    id: number;
    name: string;
    amount: number;
    category?: number | null;
    category_name?: string | null;
    user?: number;
    group_transaction?: number | null;
    group_transaction_name?: string | null;
}

/**
 * Specialized hook for managing transaction data.
 * Handles fetching, searching, and filtering of transactions.
 */
export function useTransactions() {
    const [transactions, setTransactions] = useState<TransactionItem[]>([]);
    const { request, loading, error } = useApi();

    const loadTransactions = useCallback(async () => {
        try {
            const data = await request('/transactions/');
            setTransactions(data.results ?? data ?? []);
        } catch (e) {
            console.error('Failed to load transactions', e);
        }
    }, [request]);

    const createTransaction = useCallback(async (payload: any) => {
        await request('/transactions/', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        await loadTransactions();
    }, [request, loadTransactions]);

    return {
        transactions,
        loading,
        error,
        loadTransactions,
        createTransaction,
    };
}
