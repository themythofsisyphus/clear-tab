import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TextInput, Modal, StyleSheet, Pressable, ScrollView, Animated, KeyboardAvoidingView, Platform, ActivityIndicator, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT, FONT_FAMILY, RADIUS, SPACING } from '@/constants/Theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/utils/api';
import { computeTransactionSplits, SplitType } from '@/utils/transactions';
import { getCategoryStyle } from '@/constants/Categories';

const IS_WEB = Platform.OS === 'web';

interface Member {
    id: number;
    name: string;
    email: string;
}

interface Props {
    visible: boolean;
    groupId: number;
    members: Member[];
    onClose: () => void;
    onSuccess: () => void;
}

export default function NewGroupTransactionModal({ visible, groupId, members, onClose, onSuccess }: Props) {
    const { getValidToken, user } = useAuth();

    const [name, setName] = useState('');
    const [amount, setAmount] = useState('');
    const [paidBy, setPaidBy] = useState<number | null>(null);
    const [splitType, setSplitType] = useState<SplitType>('equal');

    const [selectedMembers, setSelectedMembers] = useState<number[]>([]);
    const [exactAmounts, setExactAmounts] = useState<Record<number, string>>({});
    const [percentages, setPercentages] = useState<Record<number, string>>({});
    const [shares, setShares] = useState<Record<number, string>>({});

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [fadeAnim] = useState(new Animated.Value(0));
    const [slideAnim] = useState(new Animated.Value(50));

    const [category, setCategory] = useState<number | null>(null);
    const [apiCategories, setApiCategories] = useState<Array<{ id: number; name: string }>>([]);

    useEffect(() => {
        if (visible) {
            apiFetch('/categories/', { getValidToken })
                .then((data: any) => setApiCategories(data.results ?? data ?? []))
                .catch(err => console.error("Could not fetch categories", err));
        }
    }, [visible]);

    useEffect(() => {
        if (visible) {
            // Reset state
            setName('');
            setAmount('');
            setError(null);

            // Set initial payer appropriately if user is in group
            const me = members.find(m => m.id === user?.id);
            setPaidBy(me ? me.id : (members.length > 0 ? members[0].id : null));

            // By default select all members for equal split
            setSelectedMembers(members.map(m => m.id));

            Animated.parallel([
                Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
                Animated.timing(slideAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
            ]).start();
        } else {
            Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();
        }
    }, [visible, members]);

    const handleClose = () => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 50, duration: 200, useNativeDriver: true }),
        ]).start(() => onClose());
    };

    const toggleMemberSelection = (id: number) => {
        if (selectedMembers.includes(id)) {
            setSelectedMembers(selectedMembers.filter(mId => mId !== id));
        } else {
            setSelectedMembers([...selectedMembers, id]);
        }
    };

    const handleInputAmount = (type: SplitType, id: number, val: string) => {
        if (type === 'exact') setExactAmounts({ ...exactAmounts, [id]: val });
        if (type === 'percentage') setPercentages({ ...percentages, [id]: val });
        if (type === 'shares') setShares({ ...shares, [id]: val });
    };

    const previewNumAmount = Math.round(parseFloat(amount || '0'));

    const computedSplits = useMemo(() => {
        const activeMembers = splitType === 'equal'
            ? members.filter(m => selectedMembers.includes(m.id))
            : members;

        return computeTransactionSplits(splitType, previewNumAmount, activeMembers, {
            exactAmounts,
            percentages,
            shares,
        });
    }, [splitType, previewNumAmount, members, selectedMembers, exactAmounts, percentages, shares]);

    const handleSubmit = async () => {
        setError(null);
        if (!name.trim()) return setError('Please enter a description');
        if (isNaN(previewNumAmount) || previewNumAmount <= 0) return setError('Invalid amount. Must be larger than 0.');
        if (!paidBy) return setError('Please select who paid');

        // Validation based on split type
        if (splitType === 'exact') {
            const totalExact = computedSplits.reduce((s, x) => s + x.amount, 0);
            if (totalExact !== previewNumAmount) return setError(`Exact amounts (₹${totalExact}) must equal total (₹${previewNumAmount})`);
        } else if (splitType === 'percentage') {
            const totalPct = members.reduce((s, m) => s + parseFloat(percentages[m.id] || '0'), 0);
            if (Math.abs(totalPct - 100) > 0.1) return setError('Percentages must add up to 100%');
        } else if (splitType === 'equal' && selectedMembers.length === 0) {
            return setError('Select at least one member to split with');
        }

        const transactions = computedSplits
            .filter(s => s.amount > 0)
            .map(s => ({
                user: s.id,
                amount: s.amount,
                category: category
            }));

        if (transactions.length === 0) return setError('No valid transactions generated');

        const payload = {
            name: name.trim(),
            amount: previewNumAmount,
            paid_by: paidBy,
            group: groupId,
            transactions
        };

        try {
            setLoading(true);
            await apiFetch('/group-transactions/', {
                getValidToken,
                method: 'POST',
                body: JSON.stringify(payload)
            });
            onSuccess();
            handleClose();
        } catch (e: any) {
            setError(e.message || 'Failed to add expense');
        } finally {
            setLoading(false);
        }
    };

    if (!visible) return null;

    return (
        <Modal transparent visible={visible} animationType="none" onRequestClose={handleClose}>
            <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
                {IS_WEB && <View style={styles.blurBackdrop} />}
                <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />

                <KeyboardAvoidingView behavior={IS_WEB ? 'padding' : (Platform.OS === 'ios' ? 'padding' : undefined)} style={styles.flexCenter}>
                    <Animated.View style={[styles.modalContainer, { transform: [{ translateY: slideAnim }] }]}>
                        <View style={styles.modalHeader}>
                            <Pressable style={styles.headerBtn} onPress={handleClose}><Text style={styles.headerBtnText}>Cancel</Text></Pressable>
                            <Text style={styles.modalTitle}>New Expense</Text>
                            <Pressable style={styles.headerBtn} onPress={handleSubmit}>
                                {loading ? <ActivityIndicator size="small" color={COLORS.accent} /> : <Text style={[styles.headerBtnText, { color: COLORS.accent, fontWeight: '700' }]}>Save</Text>}
                            </Pressable>
                        </View>

                        <ScrollView style={styles.scrollBody} contentContainerStyle={{ paddingBottom: 20 }}>
                            {error && (
                                <View style={styles.errorBox}>
                                    <Ionicons name="alert-circle" size={20} color={COLORS.negative} />
                                    <Text style={styles.errorText}>{error}</Text>
                                </View>
                            )}

                            <Text style={styles.label}>Description</Text>
                            <TextInput
                                style={styles.input}
                                value={name}
                                onChangeText={setName}
                                placeholder="e.g. Dinner"
                                placeholderTextColor={COLORS.textTertiary}
                                autoFocus
                            />

                            <Text style={styles.label}>Amount</Text>
                            <View style={styles.amountInputWrap}>
                                <Text style={styles.currencySymbol}>₹</Text>
                                <TextInput
                                    style={styles.amountInput}
                                    value={amount}
                                    onChangeText={setAmount}
                                    placeholder="0"
                                    placeholderTextColor={COLORS.textTertiary}
                                    keyboardType="numeric"
                                />
                            </View>

                            <Text style={styles.label}>Paid by</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.paidByScroll}>
                                {members.map(m => (
                                    <Pressable
                                        key={`payer-${m.id}`}
                                        style={[styles.memberPill, paidBy === m.id && styles.memberPillActive]}
                                        onPress={() => setPaidBy(m.id)}
                                    >
                                        <View style={[styles.avatarBox, paidBy === m.id && { backgroundColor: COLORS.accent }]}>
                                            <Text style={styles.avatarInitial}>{m.name.charAt(0).toUpperCase()}</Text>
                                        </View>
                                        <Text style={[styles.memberName, paidBy === m.id && { color: '#fff' }]}>
                                            {m.id === user?.id ? 'You' : m.name}
                                        </Text>
                                    </Pressable>
                                ))}
                            </ScrollView>

                            <Text style={[styles.label, { marginTop: SPACING.lg }]}>Category</Text>
                            <View style={styles.categoryGrid}>
                                {apiCategories.map((apiCat) => {
                                    const catStyle = getCategoryStyle(apiCat.name);
                                    const isActive = category === apiCat.id;

                                    return (
                                        <Pressable
                                            key={apiCat.id}
                                            style={[
                                                styles.catChip,
                                                isActive && { backgroundColor: catStyle.bgColor, borderColor: catStyle.color },
                                            ]}
                                            onPress={() => setCategory(isActive ? null : apiCat.id)}
                                        >
                                            <View style={styles.catIconWrap}>
                                                <Image source={catStyle.image} style={{ width: 18, height: 18 }} resizeMode="contain" />
                                            </View>
                                            <Text
                                                style={[
                                                    styles.catLabel,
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

                            <Text style={[styles.label, { marginTop: 16 }]}>Split Options</Text>
                            <View style={styles.tabsRow}>
                                {[
                                    { key: 'equal', title: 'Equally', icon: 'people' },
                                    { key: 'exact', title: 'Exact', icon: 'logo-usd' },
                                    { key: 'percentage', title: '%', icon: 'pie-chart' },
                                    { key: 'shares', title: 'Shares', icon: 'stats-chart' }
                                ].map(tab => (
                                    <Pressable
                                        key={tab.key}
                                        style={[styles.tabBtn, splitType === tab.key && styles.tabBtnActive]}
                                        onPress={() => setSplitType(tab.key as SplitType)}
                                    >
                                        <Ionicons name={tab.icon as any} size={16} color={splitType === tab.key ? '#fff' : COLORS.textTertiary} />
                                        <Text style={[styles.tabText, splitType === tab.key && styles.tabTextActive]}>{tab.title}</Text>
                                    </Pressable>
                                ))}
                            </View>

                            <View style={styles.splitList}>
                                {members.map(m => {
                                    const splitVal = computedSplits.find(s => s.id === m.id)?.amount ?? 0;
                                    return (
                                        <View key={`split-${m.id}`} style={styles.splitUserRow}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                                                {splitType === 'equal' && (
                                                    <Pressable style={styles.checkbox} onPress={() => toggleMemberSelection(m.id)}>
                                                        <Ionicons
                                                            name={selectedMembers.includes(m.id) ? "checkmark-circle" : "ellipse-outline"}
                                                            size={24}
                                                            color={selectedMembers.includes(m.id) ? COLORS.accent : COLORS.borderLight}
                                                        />
                                                    </Pressable>
                                                )}
                                                <View style={[styles.avatarBox, { marginLeft: splitType === 'equal' ? 8 : 0 }]}>
                                                    <Text style={styles.avatarInitial}>{m.name.charAt(0).toUpperCase()}</Text>
                                                </View>
                                                <Text style={styles.splitUserName}>{m.id === user?.id ? 'You' : m.name}</Text>
                                            </View>

                                            {splitType === 'equal' ? (
                                                <Text style={styles.splitValueDesc}>
                                                    ₹{splitVal}
                                                </Text>
                                            ) : (
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                                    <TextInput
                                                        style={styles.splitInput}
                                                        keyboardType="numeric"
                                                        placeholder="0"
                                                        placeholderTextColor={COLORS.textTertiary}
                                                        value={
                                                            splitType === 'exact' ? (exactAmounts[m.id] || '') :
                                                                splitType === 'percentage' ? (percentages[m.id] || '') :
                                                                    splitType === 'shares' ? (shares[m.id] || '') : ''
                                                        }
                                                        onChangeText={val => handleInputAmount(splitType, m.id, val)}
                                                    />
                                                    {splitType !== 'exact' && <Text style={{ color: COLORS.textTertiary, fontSize: FONT.xs }}>{splitType === 'percentage' ? '%' : `sh → ₹${splitVal}`}</Text>}
                                                </View>
                                            )}
                                        </View>
                                    );
                                })}
                            </View>
                        </ScrollView>
                    </Animated.View>
                </KeyboardAvoidingView>
            </Animated.View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
    blurBackdrop: { ...StyleSheet.absoluteFillObject, backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' } as any,
    flexCenter: { flex: 1, justifyContent: 'center', alignItems: 'center', width: '100%' },
    modalContainer: { width: '90%', maxWidth: 500, maxHeight: '85%', backgroundColor: COLORS.bgCard, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.borderLight, overflow: 'hidden' },

    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
    headerBtn: { padding: 4, minWidth: 60, alignItems: 'center' },
    headerBtnText: { fontSize: FONT.md, color: COLORS.textSecondary, fontFamily: FONT_FAMILY },
    modalTitle: { fontSize: FONT.lg, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },

    scrollBody: { padding: 20 },

    errorBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(207,102,121,0.1)', padding: 12, borderRadius: RADIUS.md, marginBottom: 16, gap: 8 },
    errorText: { color: COLORS.negative, fontSize: FONT.sm, fontFamily: FONT_FAMILY, flex: 1 },

    label: { fontSize: FONT.xs, fontWeight: '600', color: COLORS.textTertiary, fontFamily: FONT_FAMILY, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 8, marginTop: 12 },

    input: { backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: COLORS.borderLight, borderRadius: RADIUS.lg, padding: 14, fontSize: FONT.md, color: COLORS.textPrimary, fontFamily: FONT_FAMILY, marginBottom: 8 },

    amountInputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: COLORS.borderLight, borderRadius: RADIUS.lg, paddingHorizontal: 16 },
    currencySymbol: { fontSize: 28, fontWeight: '600', color: COLORS.textSecondary, fontFamily: FONT_FAMILY },
    amountInput: { flex: 1, padding: 16, fontSize: 32, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },

    paidByScroll: { flexDirection: 'row', marginVertical: 4 },
    memberPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: COLORS.borderLight, borderRadius: RADIUS.pill, padding: 6, paddingRight: 16, marginRight: 8 },
    memberPillActive: { backgroundColor: COLORS.accentDim, borderColor: COLORS.accent },
    avatarBox: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center', marginRight: 8 },
    avatarInitial: { fontSize: FONT.xs, fontWeight: '700', color: '#fff' },
    memberName: { fontSize: FONT.sm, fontWeight: '500', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },

    tabsRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: RADIUS.lg, padding: 4, marginBottom: 16 },
    tabBtn: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 10, borderRadius: RADIUS.md, gap: 6 },
    tabBtnActive: { backgroundColor: 'rgba(255,255,255,0.1)' },
    tabText: { fontSize: FONT.xs, fontWeight: '600', color: COLORS.textTertiary, fontFamily: FONT_FAMILY },
    tabTextActive: { color: '#fff' },

    splitList: { backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: RADIUS.lg, padding: 12 },
    splitUserRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
    checkbox: { padding: 4 },
    splitUserName: { fontSize: FONT.md, color: COLORS.textPrimary, fontFamily: FONT_FAMILY, marginLeft: 12 },
    splitValueDesc: { fontSize: FONT.md, fontWeight: '600', color: COLORS.textSecondary, fontFamily: FONT_FAMILY },

    splitInput: { width: 80, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: COLORS.borderLight, borderRadius: RADIUS.md, padding: 8, fontSize: FONT.md, color: '#fff', textAlign: 'right', fontFamily: FONT_FAMILY },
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
});
