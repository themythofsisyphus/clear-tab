/**
 * Utility for calculating transaction splits with whole-number precision.
 * Distributes remainders fairly among members to ensure the sum of splits 
 * exactly equals the total amount.
 */

export type SplitType = 'equal' | 'exact' | 'percentage' | 'shares';

interface SplitMember {
    id: number;
    amount?: number; // Resulting split amount
}

/**
 * Calculates equal splits of a total amount across a list of members.
 * Distributes the remainder (mod total) by adding 1 to the first N members.
 */
export function calculateEqualSplits(total: number, members: SplitMember[]): { id: number; amount: number }[] {
    if (members.length === 0) return [];

    const base = Math.floor(total / members.length);
    const remainder = total % members.length;

    return members.map((m, idx) => ({
        id: m.id,
        amount: base + (idx < remainder ? 1 : 0)
    }));
}

/**
 * Standardizes exact amount splits. Ensures they are whole numbers.
 */
export function calculateExactSplits(members: SplitMember[], exactValues: Record<number, string>): { id: number; amount: number }[] {
    return members.map(m => ({
        id: m.id,
        amount: Math.round(parseFloat(exactValues[m.id] || '0'))
    }));
}

/**
 * Calculates percentage-based splits. 
 * Note: The last member takes the remaining balance to ensure total sum is exact.
 */
export function calculatePercentageSplits(total: number, members: SplitMember[], percentages: Record<number, string>): { id: number; amount: number }[] {
    if (members.length === 0) return [];

    let assignedTotal = 0;
    return members.map((m, idx) => {
        const pct = parseFloat(percentages[m.id] || '0');
        const val = (idx < members.length - 1)
            ? Math.round((total * pct) / 100)
            : total - assignedTotal;
        assignedTotal += val;
        return { id: m.id, amount: Math.max(0, val) };
    });
}

/**
 * Calculates share-based splits.
 * Note: The last member takes the remaining balance to ensure total sum is exact.
 */
export function calculateShareSplits(total: number, members: SplitMember[], shares: Record<number, string>): { id: number; amount: number }[] {
    if (members.length === 0) return [];

    const totalShares = members.reduce((sum, m) => sum + parseFloat(shares[m.id] || '1'), 0);
    if (totalShares === 0) return calculateEqualSplits(total, members);

    let assignedTotal = 0;
    return members.map((m, idx) => {
        const shareCount = parseFloat(shares[m.id] || '1');
        const val = (idx < members.length - 1)
            ? Math.round((total * shareCount) / totalShares)
            : total - assignedTotal;
        assignedTotal += val;
        return { id: m.id, amount: Math.max(0, val) };
    });
}

/**
 * Master function to compute splits based on type.
 */
export function computeTransactionSplits(
    type: SplitType,
    total: number,
    members: SplitMember[],
    data: {
        exactAmounts?: Record<number, string>;
        percentages?: Record<number, string>;
        shares?: Record<number, string>;
    }
): { id: number; amount: number }[] {
    const wholeTotal = Math.round(total);

    switch (type) {
        case 'equal':
            return calculateEqualSplits(wholeTotal, members);
        case 'exact':
            return calculateExactSplits(members, data.exactAmounts || {});
        case 'percentage':
            return calculatePercentageSplits(wholeTotal, members, data.percentages || {});
        case 'shares':
            return calculateShareSplits(wholeTotal, members, data.shares || {});
        default:
            return [];
    }
}
