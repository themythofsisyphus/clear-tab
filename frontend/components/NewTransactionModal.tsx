import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    Pressable,
    ScrollView,
    Animated,
    Platform,
    ActivityIndicator,
    KeyboardAvoidingView,
    Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
    COLORS,
    FONT,
    FONT_FAMILY,
    RADIUS,
    SPACING,
    CATEGORIES,
    GLASS_CARD_ELEVATED,
} from '@/constants/Theme';
import { CATEGORY_STYLES, getCategoryStyle } from '@/constants/Categories';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/utils/api';

const IS_WEB = Platform.OS === 'web';

interface Props {
    visible: boolean;
    /** Called when the user cancels or closes */
    onClose: () => void;
    /** Called after a successful submission — parent should refresh its list */
    onSuccess: () => void;
    /** Async function to create the transaction; should throw on failure */
    onCreate: (payload: { name: string; amount: number; category: number }) => Promise<void>;
}

export function NewTransactionModal({ visible, onClose, onSuccess, onCreate }: Props) {
    const { getValidToken } = useAuth();
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState<number | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [apiCategories, setApiCategories] = useState<Array<{ id: number; name: string }>>([]);

    useEffect(() => {
        if (visible) {
            apiFetch('/categories/', { getValidToken })
                .then((data: any) => setApiCategories(data.results ?? data ?? []))
                .catch(err => console.error("Could not fetch categories", err));
        }
    }, [visible]);

    // ── Animation ─────────────────────────────────────────────────
    const scaleAnim = useRef(new Animated.Value(0.88)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;
    const bgAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            // Reset form
            setTitle('');
            setAmount('');
            setCategory(null);
            setError(null);

            // Scale-in entrance
            Animated.parallel([
                Animated.spring(scaleAnim, {
                    toValue: 1,
                    useNativeDriver: true,
                    tension: 140,
                    friction: 10,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
                Animated.timing(bgAnim, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: false,
                }),
            ]).start();
        } else {
            // Scale-out exit
            Animated.parallel([
                Animated.spring(scaleAnim, {
                    toValue: 0.88,
                    useNativeDriver: true,
                    tension: 140,
                    friction: 10,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 0,
                    duration: 160,
                    useNativeDriver: true,
                }),
                Animated.timing(bgAnim, {
                    toValue: 0,
                    duration: 160,
                    useNativeDriver: false,
                }),
            ]).start();
        }
    }, [visible]);

    if (!visible) return null;

    const handleSubmit = async () => {
        const trimmedTitle = title.trim();
        const parsedAmount = parseFloat(amount);

        if (!trimmedTitle) { setError('Please enter a title.'); return; }
        if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
            setError('Please enter a valid amount greater than 0.');
            return;
        }

        if (category === null) {
            setError('Please pick a category.');
            return;
        }

        try {
            setError(null);
            setSubmitting(true);
            await onCreate({
                name: trimmedTitle,
                amount: parsedAmount,
                category: category,
            });
            onSuccess();
            onClose();
        } catch (e: any) {
            setError('Failed to add transaction. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const backdropBg = bgAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['rgba(0,0,0,0)', 'rgba(0,0,0,0.70)'],
    });

    return (
        <Animated.View
            style={[
                st.backdrop,
                IS_WEB ? ({ backgroundColor: backdropBg } as any) : { backgroundColor: 'rgba(0,0,0,0.70)' },
            ]}
            pointerEvents="box-none"
        >
            {/* Tap backdrop to close */}
            <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={st.centerer}
                pointerEvents="box-none"
            >
                <Animated.View
                    style={[
                        st.card,
                        { opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
                    ]}
                >
                    {/* ── Header ─────────────────────────────── */}
                    <View style={st.header}>
                        <Text style={st.title}>New Transaction</Text>
                        <Pressable onPress={onClose} style={st.closeBtn} hitSlop={8}>
                            <Ionicons name="close" size={22} color={COLORS.textSecondary} />
                        </Pressable>
                    </View>
                    <View style={st.divider} />

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{ paddingBottom: 8 }}
                    >
                        {/* ── Title field ─────────────────────── */}
                        <Text style={st.label}>Title</Text>
                        <View style={st.inputWrap}>
                            <TextInput
                                id="new-tx-title"
                                style={st.input as any}
                                placeholder="e.g. Coffee, Rent..."
                                placeholderTextColor={COLORS.textTertiary}
                                value={title}
                                onChangeText={setTitle}
                                returnKeyType="next"
                                autoCapitalize="sentences"
                            />
                        </View>

                        {/* ── Amount field ────────────────────── */}
                        <Text style={[st.label, { marginTop: SPACING.lg }]}>Amount</Text>
                        <View style={[st.inputWrap, st.amountWrap]}>
                            <Text style={st.currencyPrefix}>₹</Text>
                            <TextInput
                                id="new-tx-amount"
                                style={[st.input, st.amountInput] as any}
                                placeholder="0.00"
                                placeholderTextColor={COLORS.textTertiary}
                                value={amount}
                                onChangeText={(v) => setAmount(v.replace(/[^0-9.]/g, ''))}
                                keyboardType="decimal-pad"
                                returnKeyType="done"
                            />
                        </View>

                        {/* ── Category grid ───────────────────── */}
                        <Text style={[st.label, { marginTop: SPACING.lg }]}>Category</Text>
                        <View style={st.categoryGrid}>
                            {apiCategories.map((apiCat) => {
                                const catStyle = getCategoryStyle(apiCat.name);
                                const isActive = category === apiCat.id;

                                return (
                                    <Pressable
                                        key={apiCat.id}
                                        id={`cat-${apiCat.id}`}
                                        style={[
                                            st.catChip,
                                            isActive && { backgroundColor: catStyle.bgColor, borderColor: catStyle.color },
                                        ]}
                                        onPress={() => setCategory(isActive ? null : apiCat.id)}
                                    >
                                        <View style={st.catIconWrap}>
                                            <Image source={catStyle.image} style={{ width: 18, height: 18 }} resizeMode="contain" />
                                        </View>
                                        <Text
                                            style={[
                                                st.catLabel,
                                                isActive && { color: catStyle.color, fontWeight: '600' },
                                            ]}
                                            numberOfLines={1}
                                        >
                                            {apiCat.name}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>

                        {/* ── Error message ───────────────────── */}
                        {error && (
                            <View style={st.errorWrap}>
                                <Ionicons name="alert-circle-outline" size={14} color={COLORS.negative} />
                                <Text style={st.errorText}>{error}</Text>
                            </View>
                        )}

                        {/* ── Done button ─────────────────────── */}
                        <Pressable
                            id="new-tx-submit"
                            style={({ pressed }) => [st.submitBtn, pressed && { opacity: 0.85 }]}
                            onPress={handleSubmit}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <>
                                    <Ionicons name="add-circle-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                                    <Text style={st.submitText}>Add Transaction</Text>
                                </>
                            )}
                        </Pressable>
                    </ScrollView>
                </Animated.View>
            </KeyboardAvoidingView>
        </Animated.View>
    );
}

// ─── Styles ─────────────────────────────────────────────────────
const st = StyleSheet.create({
    backdrop: {
        ...(IS_WEB ? { position: 'fixed' } as any : { position: 'absolute' }),
        top: 0, left: 0, right: 0, bottom: 0,
        zIndex: 999,
        justifyContent: 'center',
        alignItems: 'center',
    },
    centerer: {
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: SPACING.xl,
    },
    card: {
        width: '100%',
        maxWidth: 440,
        borderRadius: RADIUS.xl,
        padding: SPACING.xxl,
        ...(IS_WEB ? {
            backgroundColor: 'rgba(18, 16, 38, 0.92)',
            backdropFilter: 'blur(32px) saturate(1.8)',
            WebkitBackdropFilter: 'blur(32px) saturate(1.8)',
            borderWidth: 1,
            borderColor: 'rgba(187, 134, 252, 0.22)',
            borderTopColor: 'rgba(255, 255, 255, 0.18)',
            borderLeftColor: 'rgba(255, 255, 255, 0.12)',
            boxShadow: '0 24px 80px rgba(0,0,0,0.65), 0 0 40px rgba(187,134,252,0.12), inset 0 1px 0 rgba(255,255,255,0.10)',
        } as any : {
            backgroundColor: COLORS.bgCard,
            borderWidth: 1,
            borderColor: COLORS.borderAccent,
        }),
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.md,
    },
    title: {
        fontSize: FONT.lg,
        fontWeight: '700',
        color: COLORS.textPrimary,
        fontFamily: FONT_FAMILY,
        letterSpacing: -0.3,
    },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.06)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.07)',
        marginBottom: SPACING.xl,
    },

    label: {
        fontSize: FONT.sm,
        fontWeight: '500',
        color: COLORS.textSecondary,
        fontFamily: FONT_FAMILY,
        marginBottom: SPACING.sm,
        letterSpacing: 0.3,
    },

    inputWrap: {
        borderRadius: RADIUS.md,
        height: 50,
        justifyContent: 'center',
        ...(IS_WEB ? {
            backgroundColor: 'rgba(255,255,255,0.04)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.10)',
        } as any : {
            backgroundColor: COLORS.bgInput,
            borderWidth: 1,
            borderColor: COLORS.border,
        }),
    },
    amountWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: SPACING.md,
    },
    currencyPrefix: {
        fontSize: FONT.md,
        fontWeight: '600',
        color: COLORS.accent,
        fontFamily: FONT_FAMILY,
        marginRight: 4,
    },
    input: {
        flex: 1,
        paddingHorizontal: SPACING.md,
        fontSize: FONT.md,
        color: COLORS.textPrimary,
        fontFamily: FONT_FAMILY,
        ...(IS_WEB ? { outlineStyle: 'none' } as any : {}),
    },
    amountInput: {
        paddingHorizontal: 0,
        fontSize: FONT.lg,
        fontWeight: '600',
    },

    categoryGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SPACING.sm,
        marginTop: 2,
    },
    catChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: RADIUS.pill,
        gap: 7,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.09)',
        backgroundColor: 'rgba(255,255,255,0.04)',
    },
    catIconWrap: {
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    catLabel: {
        fontSize: FONT.sm,
        color: COLORS.textSecondary,
        fontFamily: FONT_FAMILY,
        maxWidth: 80,
    },

    errorWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: SPACING.md,
        backgroundColor: 'rgba(207,102,121,0.12)',
        borderRadius: RADIUS.sm,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderWidth: 1,
        borderColor: 'rgba(207,102,121,0.25)',
    },
    errorText: {
        fontSize: FONT.sm,
        color: COLORS.negative,
        fontFamily: FONT_FAMILY,
    },

    submitBtn: {
        marginTop: SPACING.xl,
        height: 52,
        borderRadius: RADIUS.pill,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        ...(IS_WEB ? {
            backgroundImage: 'linear-gradient(135deg, #BB86FC 0%, #9C45FC 60%, #7C3AED 100%)',
            boxShadow: '0 4px 24px rgba(187,134,252,0.35), 0 1px 0 rgba(255,255,255,0.15) inset',
        } as any : {
            backgroundColor: COLORS.accent,
        }),
    },
    submitText: {
        fontSize: FONT.md,
        fontWeight: '700',
        color: '#fff',
        fontFamily: FONT_FAMILY,
        letterSpacing: 0.3,
    },
});
