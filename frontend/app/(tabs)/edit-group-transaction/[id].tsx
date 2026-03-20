import React, { useState, useEffect } from 'react';
import {
    View, Text, TextInput, StyleSheet, ScrollView,
    Pressable, ActivityIndicator, Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '@/utils/api';
import { computeTransactionSplits, SplitType } from '@/utils/transactions';
import { useAuth } from '@/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { COLORS, FONT, FONT_FAMILY, RADIUS, SPACING } from '@/constants/Theme';
import { GlassBackground } from '@/components/GlassBackground';
import { getCategoryStyle } from '@/constants/Categories';

const IS_WEB = Platform.OS === 'web';

interface MemberSplit {
    id: number;
    name: string;
    amount: number;
}

export default function EditGroupTransactionScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { request, loading: saving, error, setError } = useApi();

    const [name, setName] = useState('');
    const [amount, setAmount] = useState('');
    const [splitType, setSplitType] = useState<SplitType>('equal');
    const [splits, setSplits] = useState<MemberSplit[]>([]);
    const [category, setCategory] = useState<number | null>(null);
    const [apiCategories, setApiCategories] = useState<{ id: number; name: string }[]>([]);
    const [paidByName, setPaidByName] = useState('');
    const [paidById, setPaidById] = useState<number | null>(null);

    const [exactAmounts, setExactAmounts] = useState<Record<number, string>>({});
    const [percentages, setPercentages] = useState<Record<number, string>>({});
    const [sharesMap, setSharesMap] = useState<Record<number, string>>({});

    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const [gtx, cats] = await Promise.all([
                    request(`/group-transactions/${id}/`),
                    request('/categories/'),
                ]);
                setName(gtx.name || '');
                setAmount(String(gtx.amount || ''));
                setPaidByName(gtx.paid_by?.name || '');
                setPaidById(gtx.paid_by?.id ?? null);

                const existing: MemberSplit[] = (gtx.transactions || []).map((tx: any) => ({
                    id: tx.user?.id ?? tx.user,
                    name: tx.user_name,
                    amount: tx.amount,
                }));
                setSplits(existing);

                const totalAmt = gtx.amount || 1;
                const eAmounts: Record<number, string> = {};
                const pcts: Record<number, string> = {};
                const shs: Record<number, string> = {};

                existing.forEach(s => {
                    eAmounts[s.id] = String(s.amount);
                    pcts[s.id] = String((s.amount / totalAmt * 100).toFixed(1));
                    shs[s.id] = '1';
                });
                setExactAmounts(eAmounts);
                setPercentages(pcts);
                setSharesMap(shs);
                if (Object.keys(pcts).length > 0) setSplitType('exact');

                const firstCat = (gtx.transactions || []).find((tx: any) => tx.category);
                setCategory(firstCat?.category ?? null);
                setApiCategories(cats.results ?? cats ?? []);
            } catch (e) {
                // error handled by hook
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [id]);

    // ----- Preview helpers -----
    const previewNumAmount = Math.round(parseFloat(amount || '0'));

    const computedSplits = React.useMemo(() => {
        return computeTransactionSplits(splitType, previewNumAmount, splits, {
            exactAmounts,
            percentages,
            shares: sharesMap,
        });
    }, [splitType, previewNumAmount, splits, exactAmounts, percentages, sharesMap]);

    // ----- Validation -----
    const validate = (): string | null => {
        const n = Math.round(parseFloat(amount));
        if (!name.trim()) return 'Description cannot be empty';
        if (isNaN(n) || n <= 0) return 'Enter a valid whole number amount';
        if (splits.length === 0) return 'No members to split with';

        if (splitType === 'exact') {
            const total = computedSplits.reduce((s, x) => s + x.amount, 0);
            if (total !== n) return `Exact amounts (₹${total}) must equal total (₹${n})`;
        }
        if (splitType === 'percentage') {
            const totalPct = splits.reduce((s, m) => s + parseFloat(percentages[m.id] || '0'), 0);
            if (Math.abs(totalPct - 100) > 0.5) return 'Percentages must add up to 100%';
        }
        return null;
    };

    const handleSave = async () => {
        const validationError = validate();
        if (validationError) return setError(validationError);

        const numAmount = Math.round(parseFloat(amount));
        const transactions = computedSplits
            .filter(s => s.amount > 0)
            .map(s => ({ user: s.id, amount: s.amount, category }));

        try {
            await request(`/group-transactions/${id}/`, {
                method: 'PATCH',
                body: JSON.stringify({
                    name: name.trim(),
                    amount: numAmount,
                    transactions,
                }),
            }, {
                onSuccess: () => router.back()
            });
        } catch { }
    };

    const handleDelete = async () => {
        try {
            await request(`/group-transactions/${id}/`, { method: 'DELETE' }, {
                onSuccess: () => router.back()
            });
        } catch { }
    };

    if (loading) {
        return (
            <GlassBackground>
                <View style={[st.container, st.center]}>
                    <ActivityIndicator size="large" color={COLORS.accent} />
                </View>
            </GlassBackground>
        );
    }

    return (
        <GlassBackground>
            <ScrollView style={st.container} contentContainerStyle={st.scroll}>
                {/* Header */}
                <View style={st.headerRow}>
                    <Pressable onPress={() => router.back()} style={st.backBtn}>
                        <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
                    </Pressable>
                    <View style={{ flex: 1 }}>
                        <Text style={st.pageLabel}>Group Expense</Text>
                        <Text style={st.pageTitle}>Edit Expense</Text>
                    </View>
                    <Pressable
                        style={({ pressed }) => [st.saveBtn, pressed && { opacity: 0.85 }]}
                        onPress={handleSave}
                        disabled={saving}
                    >
                        {saving
                            ? <ActivityIndicator size="small" color="#fff" />
                            : <Text style={st.saveBtnText}>Save</Text>}
                    </Pressable>
                </View>

                <View style={st.card}>
                    {error && (
                        <View style={st.errorBox}>
                            <Ionicons name="alert-circle-outline" size={14} color={COLORS.negative} />
                            <Text style={st.errorText}>{error}</Text>
                        </View>
                    )}

                    {/* Name */}
                    <Text style={st.label}>Description</Text>
                    <View style={st.inputWrap}>
                        <TextInput
                            style={st.input as any}
                            value={name}
                            onChangeText={setName}
                            placeholder="e.g. Dinner"
                            placeholderTextColor={COLORS.textTertiary}
                        />
                    </View>

                    {/* Amount */}
                    <Text style={st.label}>Total Amount</Text>
                    <View style={[st.inputWrap, st.amountWrap]}>
                        <Text style={st.currency}>₹</Text>
                        <TextInput
                            style={[st.input, st.amountInput] as any}
                            value={amount}
                            onChangeText={setAmount}
                            placeholder="0"
                            placeholderTextColor={COLORS.textTertiary}
                            keyboardType="numeric"
                        />
                    </View>

                    {/* Paid by (info) */}
                    {paidByName ? (
                        <Text style={st.paidByInfo}>
                            Paid by <Text style={{ color: COLORS.accent, fontWeight: '600' }}>{paidByName}</Text>
                        </Text>
                    ) : null}

                    {/* Category */}
                    <Text style={st.label}>Category</Text>
                    <View style={st.categoryGrid}>
                        {apiCategories.map((cat) => {
                            const style = getCategoryStyle(cat.name);
                            const active = category === cat.id;
                            return (
                                <Pressable
                                    key={cat.id}
                                    style={[st.catChip, active && { backgroundColor: style.bgColor, borderColor: style.color }]}
                                    onPress={() => setCategory(active ? null : cat.id)}
                                >
                                    <View style={[st.catIcon, { backgroundColor: active ? style.bgColor : 'rgba(255,255,255,0.06)' }]}>
                                        <Ionicons name={style.icon as any} size={14} color={active ? style.color : COLORS.textTertiary} />
                                    </View>
                                    <Text style={[st.catLabel, active && { color: style.color, fontWeight: '600' }]} numberOfLines={1}>
                                        {cat.name}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>

                    {/* Split type */}
                    <Text style={st.label}>Split Method</Text>
                    <View style={st.tabsRow}>
                        {([
                            { key: 'equal', title: 'Equal', icon: 'people' },
                            { key: 'exact', title: 'Exact', icon: 'logo-usd' },
                            { key: 'percentage', title: '%', icon: 'pie-chart' },
                            { key: 'shares', title: 'Shares', icon: 'stats-chart' },
                        ] as const).map(tab => (
                            <Pressable
                                key={tab.key}
                                style={[st.tabBtn, splitType === tab.key && st.tabBtnActive]}
                                onPress={() => setSplitType(tab.key)}
                            >
                                <Ionicons name={tab.icon as any} size={15} color={splitType === tab.key ? '#fff' : COLORS.textTertiary} />
                                <Text style={[st.tabText, splitType === tab.key && st.tabTextActive]}>{tab.title}</Text>
                            </Pressable>
                        ))}
                    </View>

                    {/* Member splits */}
                    <View style={st.splitList}>
                        {splits.map((member, idx) => {
                            const computed = computedSplits.find(c => c.id === member.id);
                            return (
                                <View key={member.id} style={st.splitRow}>
                                    <View style={st.avatarBox}>
                                        <Text style={st.avatarText}>{(member.name || '?').charAt(0).toUpperCase()}</Text>
                                    </View>
                                    <Text style={st.memberName}>{member.name}</Text>

                                    <View style={st.splitInputArea}>
                                        {splitType === 'equal' ? (
                                            <Text style={st.splitValue}>₹{computed?.amount ?? 0}</Text>
                                        ) : splitType === 'exact' ? (
                                            <TextInput
                                                style={st.splitInput as any}
                                                keyboardType="numeric"
                                                placeholder="0"
                                                placeholderTextColor={COLORS.textTertiary}
                                                value={exactAmounts[member.id] ?? String(member.amount)}
                                                onChangeText={v => setExactAmounts(p => ({ ...p, [member.id]: v }))}
                                            />
                                        ) : splitType === 'percentage' ? (
                                            <>
                                                <TextInput
                                                    style={st.splitInput as any}
                                                    keyboardType="numeric"
                                                    placeholder="0"
                                                    placeholderTextColor={COLORS.textTertiary}
                                                    value={percentages[member.id] ?? ''}
                                                    onChangeText={v => setPercentages(p => ({ ...p, [member.id]: v }))}
                                                />
                                                <Text style={st.splitSuffix}>%</Text>
                                            </>
                                        ) : (
                                            <>
                                                <TextInput
                                                    style={st.splitInput as any}
                                                    keyboardType="numeric"
                                                    placeholder="1"
                                                    placeholderTextColor={COLORS.textTertiary}
                                                    value={sharesMap[member.id] ?? '1'}
                                                    onChangeText={v => setSharesMap(p => ({ ...p, [member.id]: v }))}
                                                />
                                                <Text style={st.splitSuffix}>sh → ₹{computed?.amount ?? 0}</Text>
                                            </>
                                        )}
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                </View>

                {/* Delete Button */}
                <Pressable
                    style={({ pressed }) => [st.deleteBtn, pressed && { opacity: 0.8 }]}
                    onPress={() => {
                        if (Platform.OS === 'web') {
                            if (window.confirm('Are you sure you want to delete this group transaction? (This will remove the split for all members)')) handleDelete();
                        } else {
                            handleDelete();
                        }
                    }}
                    disabled={saving}
                >
                    <Ionicons name="trash-outline" size={18} color={COLORS.negative} style={{ marginRight: 8 }} />
                    <Text style={st.deleteBtnText}>Delete Expense</Text>
                </Pressable>
            </ScrollView>
        </GlassBackground>
    );
}

const st = StyleSheet.create({
    container: { flex: 1, backgroundColor: IS_WEB ? 'transparent' : COLORS.bg },
    scroll: { padding: IS_WEB ? 32 : SPACING.xl, paddingBottom: 60, maxWidth: IS_WEB ? 700 : undefined, alignSelf: IS_WEB ? 'center' : 'auto', width: '100%' },
    center: { justifyContent: 'center', alignItems: 'center' },

    headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
    backBtn: { padding: 8, borderRadius: RADIUS.md, backgroundColor: 'rgba(255,255,255,0.06)' },
    pageLabel: { fontSize: FONT.sm, fontWeight: '500', color: COLORS.textTertiary, fontFamily: FONT_FAMILY, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 2 },
    pageTitle: { fontSize: FONT.xl, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, letterSpacing: -0.5 },

    saveBtn: {
        paddingHorizontal: 20, paddingVertical: 10, borderRadius: RADIUS.pill,
        ...(IS_WEB ? { backgroundImage: 'linear-gradient(135deg, #BB86FC 0%, #9C45FC 60%, #7C3AED 100%)' } as any
            : { backgroundColor: COLORS.accent }),
    },
    saveBtnText: { fontSize: FONT.sm, fontWeight: '700', color: '#fff', fontFamily: FONT_FAMILY },

    card: {
        borderRadius: RADIUS.xl, padding: SPACING.xxl, marginBottom: SPACING.xl,
        ...(IS_WEB ? {
            backgroundColor: 'rgba(18,16,38,0.4)',
            backdropFilter: 'blur(32px) saturate(1.8)',
            borderWidth: 1, borderColor: 'rgba(187,134,252,0.15)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        } as any : { backgroundColor: COLORS.bgCard, borderWidth: 1, borderColor: COLORS.borderAccent }),
    },

    errorBox: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, borderRadius: RADIUS.sm, marginBottom: SPACING.lg, backgroundColor: 'rgba(207,102,121,0.12)', borderWidth: 1, borderColor: 'rgba(207,102,121,0.25)' },
    errorText: { flex: 1, fontSize: FONT.sm, color: COLORS.negative, fontFamily: FONT_FAMILY },

    label: { fontSize: FONT.sm, fontWeight: '500', color: COLORS.textSecondary, fontFamily: FONT_FAMILY, marginBottom: SPACING.sm, marginTop: SPACING.lg },
    inputWrap: {
        height: 50, borderRadius: RADIUS.md, justifyContent: 'center',
        ...(IS_WEB ? { backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)' } as any
            : { backgroundColor: COLORS.bgInput, borderWidth: 1, borderColor: COLORS.border }),
    },
    amountWrap: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.md },
    currency: { fontSize: 22, fontWeight: '600', color: COLORS.textSecondary, fontFamily: FONT_FAMILY, marginRight: 6 },
    input: { flex: 1, paddingHorizontal: SPACING.md, fontSize: FONT.md, color: COLORS.textPrimary, fontFamily: FONT_FAMILY, ...(IS_WEB ? { outlineStyle: 'none' } as any : {}) },
    amountInput: { paddingHorizontal: 0, fontSize: FONT.xl, fontWeight: '700' },

    paidByInfo: { fontSize: FONT.sm, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, marginTop: SPACING.md },

    categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginTop: SPACING.xs },
    catChip: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, borderRadius: RADIUS.pill, gap: 7, borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', backgroundColor: 'rgba(255,255,255,0.04)' },
    catIcon: { width: 22, height: 22, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
    catLabel: { fontSize: FONT.sm, color: COLORS.textSecondary, fontFamily: FONT_FAMILY, maxWidth: 80 },

    tabsRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: RADIUS.lg, padding: 4, marginBottom: SPACING.lg },
    tabBtn: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 10, borderRadius: RADIUS.md, gap: 5 },
    tabBtnActive: { backgroundColor: 'rgba(255,255,255,0.1)' },
    tabText: { fontSize: FONT.xs, fontWeight: '600', color: COLORS.textTertiary, fontFamily: FONT_FAMILY },
    tabTextActive: { color: '#fff' },

    splitList: { backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: RADIUS.lg, padding: 8 },
    splitRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
    avatarBox: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.accentDim, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    avatarText: { fontSize: FONT.sm, fontWeight: '700', color: COLORS.accent },
    memberName: { flex: 1, fontSize: FONT.md, color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    splitInputArea: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    splitValue: { fontSize: FONT.md, fontWeight: '700', color: COLORS.textSecondary, fontFamily: FONT_FAMILY, minWidth: 60, textAlign: 'right' },
    splitInput: { width: 70, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)', borderRadius: RADIUS.md, padding: 8, fontSize: FONT.md, color: '#fff', textAlign: 'right', fontFamily: FONT_FAMILY, ...(IS_WEB ? { outlineStyle: 'none' } as any : {}) },
    splitSuffix: { fontSize: FONT.sm, color: COLORS.textTertiary, fontFamily: FONT_FAMILY },

    deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: RADIUS.md, borderWidth: 1, borderColor: 'rgba(207,102,121,0.25)', backgroundColor: 'rgba(207,102,121,0.05)', marginTop: SPACING.md },
    deleteBtnText: { fontSize: FONT.sm, fontWeight: '600', color: COLORS.negative, fontFamily: FONT_FAMILY },
});
