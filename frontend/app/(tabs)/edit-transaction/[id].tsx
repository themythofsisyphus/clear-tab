import React, { useState, useEffect } from 'react';
import {
    View, Text, TextInput, StyleSheet, ScrollView,
    Pressable, ActivityIndicator, Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '@/utils/api';
import { useAuth } from '@/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { COLORS, FONT, FONT_FAMILY, RADIUS, SPACING, GLASS_CARD } from '@/constants/Theme';
import { GlassBackground } from '@/components/GlassBackground';
import { getCategoryStyle } from '@/constants/Categories';

const IS_WEB = Platform.OS === 'web';

export default function EditTransactionScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { getValidToken } = useAuth();
    const { request, loading: saving, error, setError } = useApi();

    const [name, setName] = useState('');
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState<number | null>(null);
    const [apiCategories, setApiCategories] = useState<{ id: number; name: string }[]>([]);

    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            apiFetch(`/transactions/${id}/`, { getValidToken }),
            apiFetch('/categories/', { getValidToken }),
        ]).then(([tx, cats]) => {
            setName(tx.name || '');
            setAmount(String(tx.amount || ''));
            setCategory(tx.category ?? null);
            setApiCategories(cats.results ?? cats ?? []);
        }).catch(() => setError('Failed to load transaction'))
            .finally(() => setLoading(false));
    }, [id]);

    const handleSave = async () => {
        const n = Math.round(parseFloat(amount));
        if (!name.trim()) return setError('Please enter a description');
        if (isNaN(n) || n <= 0) return setError('Please enter a valid amount');

        try {
            await request(`/transactions/${id}/`, {
                method: 'PATCH',
                body: JSON.stringify({ name: name.trim(), amount: n, category }),
            }, {
                onSuccess: () => router.back()
            });
        } catch { }
    };

    const handleDelete = async () => {
        try {
            await request(`/transactions/${id}/`, { method: 'DELETE' }, {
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
                        <Text style={st.pageLabel}>Transactions</Text>
                        <Text style={st.pageTitle}>Edit Transaction</Text>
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
                            placeholder="e.g. Coffee"
                            placeholderTextColor={COLORS.textTertiary}
                        />
                    </View>

                    {/* Amount */}
                    <Text style={st.label}>Amount</Text>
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
                </View>

                {/* Delete Button */}
                <Pressable
                    style={({ pressed }) => [st.deleteBtn, pressed && { opacity: 0.8 }]}
                    onPress={() => {
                        if (Platform.OS === 'web') {
                            if (window.confirm('Are you sure you want to delete this transaction?')) handleDelete();
                        } else {
                            // On mobile you'd normally use Alert.alert
                            handleDelete();
                        }
                    }}
                    disabled={saving}
                >
                    <Ionicons name="trash-outline" size={18} color={COLORS.negative} style={{ marginRight: 8 }} />
                    <Text style={st.deleteBtnText}>Delete Transaction</Text>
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
        ...(IS_WEB ? {
            backgroundImage: 'linear-gradient(135deg, #BB86FC 0%, #9C45FC 60%, #7C3AED 100%)',
        } as any : { backgroundColor: COLORS.accent }),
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

    categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginTop: SPACING.xs },
    catChip: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, borderRadius: RADIUS.pill, gap: 7, borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', backgroundColor: 'rgba(255,255,255,0.04)' },
    catIcon: { width: 22, height: 22, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
    catLabel: { fontSize: FONT.sm, color: COLORS.textSecondary, fontFamily: FONT_FAMILY, maxWidth: 80 },

    deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: RADIUS.md, borderWidth: 1, borderColor: 'rgba(207,102,121,0.25)', backgroundColor: 'rgba(207,102,121,0.05)' },
    deleteBtnText: { fontSize: FONT.sm, fontWeight: '600', color: COLORS.negative, fontFamily: FONT_FAMILY },
});
