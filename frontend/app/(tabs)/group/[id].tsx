import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '@/utils/api';
import { useAuth } from '@/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { COLORS, FONT, FONT_FAMILY, RADIUS, SPACING, GLASS_CARD } from '@/constants/Theme';
import { GlassBackground } from '@/components/GlassBackground';
import NewGroupTransactionModal from '@/components/NewGroupTransactionModal';
import ManageGroupModal from '@/components/ManageGroupModal';

const IS_WEB = Platform.OS === 'web';

export default function GroupDetailsScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { isLoggedIn } = useAuth();
    const { request, loading: apiLoading, error } = useApi();

    const [group, setGroup] = useState<any>(null);
    const [transactions, setTransactions] = useState<any[]>([]);
    const [settlements, setSettlements] = useState<any[]>([]);
    const [members, setMembers] = useState<any[]>([]);

    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [manageModalVisible, setManageModalVisible] = useState(false);

    useEffect(() => {
        if (isLoggedIn && id) {
            loadGroupData();
        }
    }, [isLoggedIn, id]);

    const loadGroupData = async () => {
        try {
            const [grpData, tnxData, stlData, memData] = await Promise.all([
                request(`/groups/${id}/`),
                request(`/groups/${id}/transactions/`),
                request(`/groups/${id}/settlements/`),
                request(`/groups/${id}/members/`)
            ]);

            setGroup(grpData);
            setTransactions(tnxData.results ?? tnxData ?? []);
            setSettlements(stlData.results ?? stlData ?? []);
            setMembers(memData.results ?? memData ?? []);

        } catch (e) {
            // error handled by hook
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <GlassBackground>
                <View style={[styles.container, styles.center]}>
                    <ActivityIndicator size="large" color={COLORS.accent} />
                </View>
            </GlassBackground>
        );
    }

    return (
        <GlassBackground>
            <ScrollView style={styles.container} contentContainerStyle={styles.content}>
                {/* Header */}
                <View style={styles.headerRow}>
                    <View style={styles.headerTitleContainer}>
                        <Pressable onPress={() => router.back()} style={styles.backBtn}>
                            <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
                        </Pressable>
                        <View>
                            <Text style={styles.pageLabel}>Group Details</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Text style={styles.headerTitle}>{group?.name || 'Loading...'}</Text>
                                <Pressable
                                    onPress={() => setManageModalVisible(true)}
                                    style={({ pressed }) => [styles.settingsBtn, pressed && { opacity: 0.7 }]}
                                >
                                    <Ionicons name="settings-outline" size={20} color={COLORS.textTertiary} />
                                </Pressable>
                            </View>
                        </View>
                    </View>
                    <Pressable style={styles.newBtn} onPress={() => setModalVisible(true)}>
                        <Ionicons name="add" size={20} color="#fff" />
                        <Text style={styles.newBtnText}>Add Expense</Text>
                    </Pressable>
                </View>

                {/* Settlements / Who owes whom */}
                {settlements.length > 0 && (
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Balances</Text>
                    </View>
                )}
                {settlements.length > 0 && (
                    <View style={styles.settlementsGrid}>
                        {settlements.map((settlement, i) => (
                            <View key={i} style={styles.settlementCard}>
                                <View style={styles.settlementUsers}>
                                    <Text style={styles.settlementPayer}>{settlement.payer_name}</Text>
                                    <Ionicons name="arrow-forward" size={16} color={COLORS.textTertiary} style={{ marginHorizontal: 8 }} />
                                    <Text style={styles.settlementPayee}>{settlement.payee_name}</Text>
                                </View>
                                <Text style={styles.settlementAmount}>₹{Number(settlement.amount).toFixed(2)}</Text>
                            </View>
                        ))}
                    </View>
                )}

                {/* Transactions List */}
                <View style={[styles.sectionHeader, { marginTop: 32 }]}>
                    <Text style={styles.sectionTitle}>Recent Activity</Text>
                </View>

                <View style={styles.detailSection}>
                    {transactions.length > 0 ? (
                        transactions.map((gtx: any) => (
                            <Pressable
                                key={gtx.id}
                                style={({ pressed }) => [styles.gtxRow, pressed && { opacity: 0.7 }]}
                                onPress={() => router.push(`/(tabs)/edit-group-transaction/${gtx.id}` as any)}
                            >
                                <View style={styles.iconBox}>
                                    <Ionicons name="receipt-outline" size={20} color={COLORS.accent} />
                                </View>
                                <View style={styles.gtxInfo}>
                                    <Text style={styles.gtxName}>{gtx.name}</Text>
                                    <Text style={styles.gtxPaidBy}>Paid by {gtx.paid_by.name}</Text>
                                </View>
                                <View style={styles.gtxAmounts}>
                                    <Text style={styles.gtxTotal}>₹{gtx.amount}</Text>
                                    {gtx.transactions && (
                                        <Text style={styles.gtxSplit}>{gtx.transactions.length} split{gtx.transactions.length !== 1 ? 's' : ''}</Text>
                                    )}
                                </View>
                                <Ionicons name="chevron-forward" size={16} color={COLORS.textTertiary} style={{ marginLeft: 8 }} />
                            </Pressable>
                        ))
                    ) : (
                        <View style={styles.emptyState}>
                            <Ionicons name="receipt-outline" size={48} color={COLORS.textTertiary} />
                            <Text style={styles.emptyTitle}>No expenses yet</Text>
                            <Text style={styles.emptySubtitle}>Be the first to add a group expense!</Text>
                        </View>
                    )}
                </View>

            </ScrollView>

            {/* New Group Transaction overlay modal */}
            <NewGroupTransactionModal
                visible={modalVisible}
                groupId={Number(id)}
                members={members}
                onClose={() => setModalVisible(false)}
                onSuccess={() => {
                    setModalVisible(false);
                    loadGroupData();
                }}
            />

            <ManageGroupModal
                visible={manageModalVisible}
                group={group}
                members={members}
                onClose={() => setManageModalVisible(false)}
                onUpdate={loadGroupData}
            />
        </GlassBackground>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: IS_WEB ? 'transparent' : COLORS.bg },
    content: { padding: IS_WEB ? 32 : SPACING.xl, paddingBottom: 40, maxWidth: IS_WEB ? 1000 : undefined, alignSelf: IS_WEB ? 'center' : 'auto', width: '100%' },
    center: { justifyContent: 'center', alignItems: 'center' },

    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 },
    headerTitleContainer: { flexDirection: 'row', alignItems: 'center' },
    backBtn: { marginRight: 16, padding: 8 },
    pageLabel: { fontSize: FONT.sm, fontWeight: '500', color: COLORS.textTertiary, fontFamily: FONT_FAMILY, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 4 },
    headerTitle: { fontSize: FONT.xxl, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, letterSpacing: -0.5 },
    settingsBtn: { padding: 4, borderRadius: RADIUS.sm, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center' },

    newBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.accent, paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADIUS.pill, gap: 6 },
    newBtnText: { fontSize: FONT.sm, fontWeight: '600', color: '#fff', fontFamily: FONT_FAMILY },

    sectionHeader: { marginBottom: 16 },
    sectionTitle: { fontSize: FONT.lg, fontWeight: '600', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },

    settlementsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    settlementCard: { backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: COLORS.borderLight, borderRadius: RADIUS.lg, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minWidth: 250, flexGrow: 1 },
    settlementUsers: { flexDirection: 'row', alignItems: 'center' },
    settlementPayer: { fontSize: FONT.md, fontWeight: '500', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    settlementPayee: { fontSize: FONT.md, fontWeight: '500', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    settlementAmount: { fontSize: FONT.lg, fontWeight: '700', color: '#4ADE80', fontFamily: FONT_FAMILY }, // Green indicating debt to be paid

    detailSection: { borderRadius: RADIUS.lg, ...GLASS_CARD, padding: 8 },
    gtxRow: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
    iconBox: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.accentDim, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
    gtxInfo: { flex: 1 },
    gtxName: { fontSize: FONT.md, fontWeight: '600', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    gtxPaidBy: { fontSize: FONT.xs, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, marginTop: 4 },
    gtxAmounts: { alignItems: 'flex-end' },
    gtxTotal: { fontSize: FONT.md, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    gtxSplit: { fontSize: FONT.xs, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, marginTop: 4 },

    emptyState: { alignItems: 'center', paddingVertical: 60, flex: 1, justifyContent: 'center' },
    emptyTitle: { fontSize: FONT.lg, fontWeight: '600', color: COLORS.textSecondary, fontFamily: FONT_FAMILY, marginTop: 12, marginBottom: 4 },
    emptySubtitle: { fontSize: FONT.sm, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, textAlign: 'center' },
});
