import React, { useEffect, useState, useMemo } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TextInput,
    ActivityIndicator, Pressable, Platform, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/utils/api';
import { useTransactions, TransactionItem } from '@/hooks/useTransactions';
import { COLORS, SPACING, RADIUS, FONT, FONT_FAMILY, GLASS_CARD, GLASS_SHADOW } from '@/constants/Theme';
import { GlassBackground } from '@/components/GlassBackground';
import { NewTransactionModal } from '@/components/NewTransactionModal';
import { useRouter } from 'expo-router';
import { getCategoryStyle } from '@/constants/Categories';

const IS_WEB = Platform.OS === 'web';

export default function TransactionsScreen() {
    const { isLoggedIn } = useAuth();
    const router = useRouter();
    const { transactions, loading, loadTransactions, createTransaction } = useTransactions();

    const [search, setSearch] = useState('');
    const [activeFilter, setActiveFilter] = useState<string | null>(null);
    const [showModal, setShowModal] = useState(false);

    useEffect(() => {
        if (isLoggedIn) loadTransactions();
    }, [isLoggedIn, loadTransactions]);

    const handleCreateTransaction = async (payload: { name: string; amount: number; category: number }) => {
        await createTransaction({
            name: payload.name,
            amount: payload.amount,
            category: payload.category,
        });
    };

    const allCategories = useMemo(() => {
        const cats = new Set<string>();
        transactions.forEach((tx) => cats.add(getCategoryStyle(tx.category_name ?? 'other').key));
        return Array.from(cats);
    }, [transactions]);

    const filtered = useMemo(() => {
        return transactions.filter((tx) => {
            const matchesSearch = !search || tx.name.toLowerCase().includes(search.toLowerCase());
            const txCatKey = getCategoryStyle(tx.category_name ?? 'other').key;
            const matchesCategory = !activeFilter || txCatKey === activeFilter;
            return matchesSearch && matchesCategory;
        });
    }, [transactions, search, activeFilter]);

    const totalByCategory = useMemo(() => {
        const totals: Record<string, number> = {};
        transactions.forEach((tx) => {
            const catKey = getCategoryStyle(tx.category_name ?? 'other').key;
            totals[catKey] = (totals[catKey] ?? 0) + tx.amount;
        });
        return Object.entries(totals).sort((a, b) => b[1] - a[1]);
    }, [transactions]);

    if (loading) {
        return (<GlassBackground><View style={[st.container, st.center]}><ActivityIndicator size="large" color={COLORS.accent} /></View></GlassBackground>);
    }

    return (
        <GlassBackground>
            <ScrollView style={st.container} contentContainerStyle={st.content}>
                {/* Header */}
                <View style={st.headerRow}>
                    <View>
                        <Text style={st.pageLabel}>Overview</Text>
                        <Text style={st.pageTitle}>Transactions</Text>
                    </View>
                    <View style={st.headerRight}>
                        <View style={st.countBadge}><Text style={st.countBadgeText}>{filtered.length} total</Text></View>
                        <Pressable
                            id="new-transaction-btn"
                            style={({ pressed }) => [st.newTxBtn, pressed && { opacity: 0.8 }]}
                            onPress={() => setShowModal(true)}
                        >
                            <Ionicons name="add" size={16} color="#fff" style={{ marginRight: 5 }} />
                            <Text style={st.newTxBtnText}>New Transaction</Text>
                        </Pressable>
                    </View>
                </View>

                {/* Search */}
                <View style={st.searchBar}>
                    <Ionicons name="search-outline" size={18} color={COLORS.textTertiary} style={{ marginRight: 8 }} />
                    <TextInput
                        style={st.searchInput}
                        placeholder="Search transactions..."
                        placeholderTextColor={COLORS.textTertiary}
                        value={search}
                        onChangeText={setSearch}
                    />
                    {search.length > 0 && (
                        <Pressable onPress={() => setSearch('')}>
                            <Ionicons name="close-circle" size={18} color={COLORS.textTertiary} />
                        </Pressable>
                    )}
                </View>

                {/* Filter Chips */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }} contentContainerStyle={{ flexDirection: 'row', gap: 8 }}>
                    <Pressable style={[st.chip, !activeFilter && st.chipActive]} onPress={() => setActiveFilter(null)}>
                        <Text style={[st.chipText, !activeFilter && st.chipTextActive]}>All</Text>
                    </Pressable>
                    {allCategories.map((catKey) => {
                        const meta = getCategoryStyle(catKey);
                        const isActive = activeFilter === catKey;
                        return (
                            <Pressable key={catKey} style={[st.chip, isActive && st.chipActive]} onPress={() => setActiveFilter(isActive ? null : catKey)}>
                                <Image source={meta.image} style={{ width: 14, height: 14, marginRight: 4 }} />
                                <Text style={[st.chipText, isActive && st.chipTextActive]}>{meta.label}</Text>
                            </Pressable>
                        );
                    })}
                </ScrollView>

                {/* Breakdown Cards */}
                <Text style={st.sectionTitle}>Breakdown</Text>
                <View style={st.breakdownRow}>
                    {totalByCategory.slice(0, 4).map(([catKey, total]) => {
                        const meta = getCategoryStyle(catKey);
                        return (
                            <View key={catKey} style={st.breakdownCard}>
                                <View style={st.breakdownIcon}>
                                    <Image source={meta.image} style={{ width: 36, height: 36 }} resizeMode="contain" />
                                </View>
                                <Text style={st.breakdownLabel}>{meta.label}</Text>
                                <Text style={st.breakdownAmount}>₹{total}</Text>
                            </View>
                        );
                    })}
                </View>

                {/* Transaction List */}
                <Text style={st.sectionTitle}>Recent</Text>
                {filtered.map((tx) => {
                    const meta = getCategoryStyle(tx.category_name ?? 'other');
                    const isGroup = tx.group_transaction != null;
                    return (
                        <Pressable
                            key={tx.id}
                            style={({ pressed }) => [st.txRow, pressed && { opacity: 0.75 }]}
                            onPress={() => {
                                if (isGroup) {
                                    router.push(`/(tabs)/edit-group-transaction/${tx.group_transaction}` as any);
                                } else {
                                    router.push(`/(tabs)/edit-transaction/${tx.id}` as any);
                                }
                            }}
                        >
                            <View style={st.txIcon}>
                                <Image source={meta.image} style={{ width: 32, height: 32 }} resizeMode="contain" />
                            </View>
                            <View style={st.txInfo}>
                                <Text style={st.txName}>{tx.name}</Text>
                                <View style={st.txMeta}>
                                    {isGroup && (
                                        <View style={st.groupBadge}>
                                            <Ionicons name="people" size={10} color={COLORS.accent} />
                                            <Text style={st.groupBadgeText}> {tx.group_transaction_name || 'Group'}</Text>
                                        </View>
                                    )}
                                    <Text style={st.txCat}>{meta.label}</Text>
                                </View>
                            </View>
                            <View style={st.txAmounts}>
                                <Text style={st.txTotal}>-₹{tx.amount}</Text>
                                {isGroup && <Text style={st.txShare}>Your share: ₹{tx.amount}</Text>}
                            </View>
                            <Ionicons name="chevron-forward" size={16} color={COLORS.textTertiary} style={{ marginLeft: 4 }} />
                        </Pressable>
                    );
                })}

                {filtered.length === 0 && (
                    <View style={st.emptyState}>
                        <Ionicons name="mail-open-outline" size={48} color={COLORS.textTertiary} />
                        <Text style={st.emptyTitle}>No transactions found</Text>
                        <Text style={st.emptySubtitle}>{search ? 'Try a different search term' : 'Start tracking your spending!'}</Text>
                    </View>
                )}
            </ScrollView>

            <NewTransactionModal
                visible={showModal}
                onClose={() => setShowModal(false)}
                onSuccess={loadTransactions}
                onCreate={handleCreateTransaction}
            />
        </GlassBackground>
    );
}

const st = StyleSheet.create({
    container: { flex: 1, backgroundColor: 'transparent' },
    content: {
        padding: IS_WEB ? 32 : SPACING.xl,
        paddingBottom: 40,
        maxWidth: IS_WEB ? 1000 : undefined,
        alignSelf: IS_WEB ? 'center' : 'auto',
        width: '100%',
    },
    center: { justifyContent: 'center', alignItems: 'center' },

    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 20 },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    newTxBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: RADIUS.pill,
        ...(IS_WEB ? {
            backgroundImage: 'linear-gradient(135deg, #BB86FC 0%, #9C45FC 60%, #7C3AED 100%)',
            boxShadow: '0 2px 16px rgba(187,134,252,0.30)',
        } as any : { backgroundColor: COLORS.accent }),
    },
    newTxBtnText: { fontSize: FONT.sm, fontWeight: '700', color: '#fff', fontFamily: FONT_FAMILY, letterSpacing: 0.2 },
    pageLabel: { fontSize: FONT.sm, fontWeight: '500', color: COLORS.textTertiary, fontFamily: FONT_FAMILY, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 4 },
    pageTitle: { fontSize: FONT.xxl, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, letterSpacing: -0.5 },
    countBadge: { backgroundColor: COLORS.accentDim, paddingHorizontal: 12, paddingVertical: 4, borderRadius: RADIUS.pill, borderWidth: 1, borderColor: COLORS.borderAccent },
    countBadgeText: { fontSize: FONT.xs, color: COLORS.accent, fontWeight: '600', fontFamily: FONT_FAMILY },

    searchBar: { flexDirection: 'row', alignItems: 'center', borderRadius: RADIUS.md, paddingHorizontal: 14, height: 46, marginBottom: 16, ...GLASS_CARD },
    searchInput: { flex: 1, fontSize: FONT.md, color: COLORS.textPrimary, fontFamily: FONT_FAMILY, outlineStyle: 'none' } as any,

    chip: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, paddingHorizontal: 14, borderRadius: RADIUS.pill, ...GLASS_CARD },
    chipActive: { backgroundColor: COLORS.accentDim, borderColor: COLORS.accent },
    chipText: { fontSize: FONT.sm, color: COLORS.textSecondary, fontWeight: '500', fontFamily: FONT_FAMILY },
    chipTextActive: { color: COLORS.accent },

    sectionTitle: { fontSize: FONT.lg, fontWeight: '600', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, marginBottom: 12, letterSpacing: -0.2 },

    breakdownRow: { flexDirection: 'row', gap: 12, marginBottom: 24, flexWrap: 'wrap' },
    breakdownCard: { borderRadius: RADIUS.md, padding: 16, minWidth: 120, flexGrow: 1, alignItems: 'center', ...GLASS_CARD },
    breakdownIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
    breakdownLabel: { fontSize: FONT.xs, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, marginBottom: 2 },
    breakdownAmount: { fontSize: FONT.lg, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },

    txRow: { flexDirection: 'row', alignItems: 'center', borderRadius: RADIUS.md, padding: 14, marginBottom: 8, ...GLASS_CARD },
    txIcon: { width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    txInfo: { flex: 1 },
    txName: { fontSize: FONT.md, fontWeight: '600', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    txMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
    txCat: { fontSize: FONT.xs, color: COLORS.textTertiary, fontFamily: FONT_FAMILY },
    groupBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.accentDim, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    groupBadgeText: { fontSize: 10, color: COLORS.accent, fontWeight: '600', fontFamily: FONT_FAMILY },
    txAmounts: { alignItems: 'flex-end' },
    txTotal: { fontSize: FONT.md, fontWeight: '700', color: COLORS.negative, fontFamily: FONT_FAMILY },
    txShare: { fontSize: FONT.xs, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, marginTop: 2 },

    emptyState: { alignItems: 'center', paddingVertical: 40 },
    emptyTitle: { fontSize: FONT.lg, fontWeight: '600', color: COLORS.textSecondary, fontFamily: FONT_FAMILY, marginTop: 12, marginBottom: 4 },
    emptySubtitle: { fontSize: FONT.sm, color: COLORS.textTertiary, fontFamily: FONT_FAMILY },
});
