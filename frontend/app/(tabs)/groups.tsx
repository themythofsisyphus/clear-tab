import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/utils/api';
import { COLORS, SPACING, RADIUS, FONT, FONT_FAMILY, GLASS_CARD, GLASS_SHADOW } from '@/constants/Theme';
import { GlassBackground } from '@/components/GlassBackground';
import { NewGroupModal } from '@/components/NewGroupModal';

const IS_WEB = Platform.OS === 'web';

interface GroupItem { id: number; name: string; description?: string | null; }

const GROUP_COLORS = [
    { bg: 'rgba(187, 134, 252, 0.10)', accent: '#BB86FC', border: 'rgba(187, 134, 252, 0.20)' },
    { bg: 'rgba(3, 218, 198, 0.10)', accent: '#03DAC6', border: 'rgba(3, 218, 198, 0.20)' },
    { bg: 'rgba(255, 183, 77, 0.10)', accent: '#FFB74D', border: 'rgba(255, 183, 77, 0.20)' },
    { bg: 'rgba(236, 64, 122, 0.10)', accent: '#EC407A', border: 'rgba(236, 64, 122, 0.20)' },
    { bg: 'rgba(66, 165, 245, 0.10)', accent: '#42A5F5', border: 'rgba(66, 165, 245, 0.20)' },
    { bg: 'rgba(102, 187, 106, 0.10)', accent: '#66BB6A', border: 'rgba(102, 187, 106, 0.20)' },
];

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];
const GROUP_ICONS: IoniconsName[] = ['home', 'pizza', 'airplane', 'game-controller', 'business', 'gift', 'briefcase', 'school'];

import { useRouter } from 'expo-router';

export default function GroupsScreen() {
    const { getValidToken, isLoggedIn } = useAuth();
    const router = useRouter();
    const [groups, setGroups] = useState<GroupItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);

    useEffect(() => { if (isLoggedIn) loadGroups(); }, [isLoggedIn]);

    const loadGroups = async () => {
        try { setLoading(true); const data = await apiFetch('/groups/', { getValidToken }); setGroups(data.results ?? data ?? []); }
        catch { /* API unavailable — show empty state */ }
        finally { setLoading(false); }
    };

    const handleCreateGroup = async (payload: { name: string; description?: string; member_emails: string[] }) => {
        await apiFetch('/groups/', {
            getValidToken,
            method: 'POST',
            body: JSON.stringify(payload),
        });
    };

    if (loading) return (<GlassBackground><View style={[g.container, g.center]}><ActivityIndicator size="large" color={COLORS.accent} /></View></GlassBackground>);

    return (
        <GlassBackground>
            <ScrollView style={g.container} contentContainerStyle={g.content}>
                <View style={g.headerRow}>
                    <View>
                        <Text style={g.pageLabel}>Manage</Text>
                        <Text style={g.headerTitle}>Groups</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={g.countBadge}><Text style={g.countBadgeText}>{groups.length} groups</Text></View>
                        <Pressable style={g.newBtn} onPress={() => setModalVisible(true)}>
                            <Ionicons name="add" size={20} color="#fff" />
                            <Text style={g.newBtnText}>New</Text>
                        </Pressable>
                    </View>
                </View>

                <View style={g.grid}>
                    {groups.map((group, i) => {
                        const colorSet = GROUP_COLORS[i % GROUP_COLORS.length];
                        const icon = GROUP_ICONS[i % GROUP_ICONS.length];

                        return (
                            <Pressable key={group.id} style={[g.card, { backgroundColor: colorSet.bg, borderColor: colorSet.border }]} onPress={() => router.push(`/group/${group.id}`)}>
                                <View style={g.cardHeader}>
                                    <View style={[g.iconBox, { backgroundColor: colorSet.bg }]}>
                                        <Ionicons name={icon} size={24} color={colorSet.accent} />
                                    </View>
                                    <View style={[g.statusDot, { backgroundColor: colorSet.accent }]} />
                                </View>
                                <Text style={g.groupName}>{group.name}</Text>
                                {group.description && <Text style={g.groupDesc} numberOfLines={1}>{group.description}</Text>}
                                <View style={g.cardFooter}>
                                    <Ionicons name="checkmark-circle" size={14} color={colorSet.accent} />
                                    <Text style={[g.groupBalance, { color: colorSet.accent }]}>Active</Text>
                                </View>
                            </Pressable>
                        );
                    })}
                </View>

                {groups.length === 0 && (
                    <View style={g.emptyState}>
                        <Ionicons name="people-outline" size={48} color={COLORS.textTertiary} />
                        <Text style={g.emptyTitle}>No groups yet</Text>
                        <Text style={g.emptySubtitle}>Create a group to start splitting expenses</Text>
                    </View>
                )}
            </ScrollView>

            <NewGroupModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onSuccess={loadGroups}
                onCreate={handleCreateGroup}
            />
        </GlassBackground>
    );
}

const g = StyleSheet.create({
    container: { flex: 1, backgroundColor: IS_WEB ? 'transparent' : COLORS.bg },
    content: {
        padding: IS_WEB ? 32 : SPACING.xl,
        paddingBottom: 40,
        maxWidth: IS_WEB ? 1000 : undefined,
        alignSelf: IS_WEB ? 'center' : 'auto',
        width: '100%',
    },
    center: { justifyContent: 'center', alignItems: 'center' },

    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 20 },
    pageLabel: { fontSize: FONT.sm, fontWeight: '500', color: COLORS.textTertiary, fontFamily: FONT_FAMILY, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 4 },
    headerTitle: { fontSize: FONT.xxl, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, letterSpacing: -0.5 },
    countBadge: { backgroundColor: COLORS.accentDim, paddingHorizontal: 12, paddingVertical: 4, borderRadius: RADIUS.pill, borderWidth: 1, borderColor: COLORS.borderAccent },
    countBadgeText: { fontSize: FONT.xs, fontWeight: '600', color: COLORS.accent, fontFamily: FONT_FAMILY },
    newBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.accent, paddingHorizontal: 14, paddingVertical: 6, borderRadius: RADIUS.pill, gap: 4 },
    newBtnText: { fontSize: FONT.sm, fontWeight: '600', color: '#fff', fontFamily: FONT_FAMILY },

    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
    card: {
        borderRadius: RADIUS.lg, padding: 20, minWidth: 220, flexGrow: 1, flexBasis: '45%', borderWidth: 1.5,
        ...(IS_WEB ? { backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', boxShadow: '0 4px 24px rgba(0,0,0,0.2)' } as any : {}),
    },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    iconBox: { width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    groupName: { fontSize: FONT.xl, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, marginBottom: 4 },
    groupDesc: { fontSize: FONT.sm, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, marginBottom: 12 },
    cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
    groupBalance: { fontSize: FONT.sm, fontWeight: '600', fontFamily: FONT_FAMILY },

    detailSection: { marginTop: 24, borderRadius: RADIUS.lg, padding: 20, ...GLASS_CARD },
    detailHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    sectionTitle: { fontSize: FONT.lg, fontWeight: '600', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, letterSpacing: -0.2 },

    gtxRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
    gtxInfo: { flex: 1 },
    gtxName: { fontSize: FONT.md, fontWeight: '600', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    gtxPaidBy: { fontSize: FONT.xs, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, marginTop: 2 },
    gtxAmounts: { alignItems: 'flex-end' },
    gtxTotal: { fontSize: FONT.md, fontWeight: '700', color: COLORS.accent, fontFamily: FONT_FAMILY },
    gtxSplit: { fontSize: FONT.xs, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, marginTop: 2 },

    emptyState: { alignItems: 'center', paddingVertical: 40 },
    emptyTitle: { fontSize: FONT.lg, fontWeight: '600', color: COLORS.textSecondary, fontFamily: FONT_FAMILY, marginTop: 12, marginBottom: 4 },
    emptySubtitle: { fontSize: FONT.sm, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, textAlign: 'center' },
});
