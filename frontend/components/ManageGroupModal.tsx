import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    Pressable,
    StyleSheet,
    Animated,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    ScrollView,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, FONT, FONT_FAMILY, GLASS_CARD } from '../constants/Theme';
import { apiFetch } from '../utils/api';
import { useAuth } from '../contexts/AuthContext';

const IS_WEB = Platform.OS === 'web';

interface Props {
    visible: boolean;
    group: any;
    members: any[];
    onClose: () => void;
    onUpdate: () => void;
}

export default function ManageGroupModal({ visible, group, members, onClose, onUpdate }: Props) {
    const { getValidToken, user: currentUser } = useAuth();
    const [activeTab, setActiveTab] = useState<'general' | 'members'>('general');

    // General Tab State
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');

    // Members Tab State
    const [newMemberEmail, setNewMemberEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const scaleAnim = useRef(new Animated.Value(0.95)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            setName(group?.name || '');
            setDescription(group?.description || '');
            setNewMemberEmail('');
            setError(null);

            Animated.parallel([
                Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 100, friction: 10 }),
                Animated.timing(opacityAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.spring(scaleAnim, { toValue: 0.95, useNativeDriver: true }),
                Animated.timing(opacityAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
            ]).start();
        }
    }, [visible, group]);

    if (!visible) return null;

    const handleUpdateGroup = async () => {
        try {
            setLoading(true);
            setError(null);
            await apiFetch(`/groups/${group.id}/`, {
                method: 'PATCH',
                body: JSON.stringify({ name, description }),
                getValidToken
            });
            onUpdate();
            // We don't necessarily close here if user wants to do more?
            // But let's show success
        } catch (e: any) {
            setError('Failed to update group details');
        } finally {
            setLoading(false);
        }
    };

    const handleAddMember = async () => {
        if (!newMemberEmail.trim()) return;
        try {
            setLoading(true);
            setError(null);
            await apiFetch(`/groups/${group.id}/add_member/`, {
                method: 'POST',
                body: JSON.stringify({ email: newMemberEmail.trim() }),
                getValidToken
            });
            setNewMemberEmail('');
            onUpdate(); // Reload members
        } catch (e: any) {
            setError(e.message || 'Failed to add member. Is the email correct?');
        } finally {
            setLoading(false);
        }
    };

    const handleRemoveMember = async (userId: number, userName: string) => {
        const confirmResult = IS_WEB ? window.confirm(`Remove ${userName} from group?`) : true; // In native we usually use Alert.alert

        if (!confirmResult) return;

        try {
            setLoading(true);
            await apiFetch(`/groups/${group.id}/remove_member/`, {
                method: 'POST',
                body: JSON.stringify({ user_id: userId }),
                getValidToken
            });
            onUpdate(); // Reload members
        } catch (e: any) {
            setError('Failed to remove member');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Animated.View style={[st.backdrop, { opacity: opacityAnim }]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={st.centerer}>
                <Animated.View style={[st.card, { transform: [{ scale: scaleAnim }] }]}>
                    <View style={st.header}>
                        <Text style={st.title}>Manage Group</Text>
                        <Pressable onPress={onClose} style={st.closeBtn}>
                            <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                        </Pressable>
                    </View>

                    {/* Tabs */}
                    <View style={st.tabsRow}>
                        <Pressable
                            style={[st.tab, activeTab === 'general' && st.tabActive]}
                            onPress={() => setActiveTab('general')}
                        >
                            <Text style={[st.tabText, activeTab === 'general' && st.tabTextActive]}>General</Text>
                        </Pressable>
                        <Pressable
                            style={[st.tab, activeTab === 'members' && st.tabActive]}
                            onPress={() => setActiveTab('members')}
                        >
                            <Text style={[st.tabText, activeTab === 'members' && st.tabTextActive]}>Members</Text>
                        </Pressable>
                    </View>

                    <ScrollView style={st.scroll} showsVerticalScrollIndicator={false}>
                        {activeTab === 'general' ? (
                            <View style={st.tabContent}>
                                <Text style={st.label}>Group Name</Text>
                                <View style={st.inputWrap}>
                                    <TextInput
                                        style={st.input as any}
                                        value={name}
                                        onChangeText={setName}
                                        placeholderTextColor={COLORS.textTertiary}
                                    />
                                </View>

                                <Text style={[st.label, { marginTop: 20 }]}>Description</Text>
                                <View style={[st.inputWrap, { height: 80, alignItems: 'flex-start', paddingVertical: 10 }]}>
                                    <TextInput
                                        style={[st.input, { height: '100%' }] as any}
                                        value={description}
                                        onChangeText={setDescription}
                                        multiline
                                        placeholder="Optional description..."
                                        placeholderTextColor={COLORS.textTertiary}
                                    />
                                </View>

                                {error && activeTab === 'general' && <Text style={st.errorText}>{error}</Text>}

                                <Pressable style={st.saveBtn} onPress={handleUpdateGroup} disabled={loading}>
                                    {loading ? <ActivityIndicator color="#fff" /> : <Text style={st.saveBtnText}>Save Changes</Text>}
                                </Pressable>
                            </View>
                        ) : (
                            <View style={st.tabContent}>
                                <Text style={st.label}>Add New Member</Text>
                                <View style={st.addMemberRow}>
                                    <View style={[st.inputWrap, { flex: 1, marginRight: 10 }]}>
                                        <TextInput
                                            style={st.input as any}
                                            value={newMemberEmail}
                                            onChangeText={setNewMemberEmail}
                                            placeholder="User email..."
                                            placeholderTextColor={COLORS.textTertiary}
                                            autoCapitalize="none"
                                        />
                                    </View>
                                    <Pressable style={st.addBtn} onPress={handleAddMember} disabled={loading}>
                                        <Ionicons name="add" size={24} color="#fff" />
                                    </Pressable>
                                </View>

                                {error && activeTab === 'members' && <Text style={[st.errorText, { marginBottom: 15 }]}>{error}</Text>}

                                <Text style={[st.label, { marginTop: 10, marginBottom: 10 }]}>Current Members ({members.length})</Text>
                                <View style={st.memberList}>
                                    {members.map((m) => (
                                        <View key={m.id} style={st.memberItem}>
                                            <View style={st.memberInfo}>
                                                <View style={st.avatar}>
                                                    <Text style={st.avatarText}>{(m.name?.[0] || 'U').toUpperCase()}</Text>
                                                </View>
                                                <View>
                                                    <Text style={st.memberName}>{m.name || 'Unknown'} {m.id === currentUser?.id ? '(You)' : ''}</Text>
                                                    <Text style={st.memberEmail}>{m.email}</Text>
                                                </View>
                                            </View>
                                            {m.id !== currentUser?.id && (
                                                <Pressable style={st.removeBtn} onPress={() => handleRemoveMember(m.id, m.name)}>
                                                    <Ionicons name="trash-outline" size={18} color={COLORS.negative} />
                                                </Pressable>
                                            )}
                                        </View>
                                    ))}
                                </View>
                            </View>
                        )}
                    </ScrollView>
                </Animated.View>
            </KeyboardAvoidingView>
        </Animated.View>
    );
}

const st = StyleSheet.create({
    backdrop: {
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 1000,
        justifyContent: 'center', alignItems: 'center',
    },
    centerer: { width: '100%', alignItems: 'center' },
    card: {
        width: '90%', maxWidth: 500, borderRadius: RADIUS.xl, padding: 24,
        backgroundColor: COLORS.bgCard, borderWidth: 1, borderColor: COLORS.borderLight,
        ...(IS_WEB ? { backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' } as any : {}),
    },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    title: { fontSize: FONT.xl, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    closeBtn: { padding: 4 },

    tabsRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: COLORS.border, marginBottom: 20 },
    tab: { paddingVertical: 10, paddingHorizontal: 20, borderBottomWidth: 2, borderBottomColor: 'transparent' },
    tabActive: { borderBottomColor: COLORS.accent },
    tabText: { fontSize: FONT.md, fontWeight: '600', color: COLORS.textTertiary, fontFamily: FONT_FAMILY },
    tabTextActive: { color: COLORS.accent },

    scroll: { maxHeight: 450 },
    tabContent: { paddingVertical: 10 },
    label: { fontSize: FONT.sm, fontWeight: '600', color: COLORS.textSecondary, fontFamily: FONT_FAMILY, marginBottom: 8 },
    inputWrap: {
        height: 48, borderRadius: RADIUS.md, backgroundColor: 'rgba(255,255,255,0.05)',
        borderWidth: 1, borderColor: COLORS.border, justifyContent: 'center'
    },
    input: { flex: 1, paddingHorizontal: 15, color: COLORS.textPrimary, fontSize: FONT.md, fontFamily: FONT_FAMILY },

    saveBtn: {
        backgroundColor: COLORS.accent, height: 48, borderRadius: RADIUS.pill,
        justifyContent: 'center', alignItems: 'center', marginTop: 30
    },
    saveBtnText: { color: '#fff', fontSize: FONT.md, fontWeight: '700', fontFamily: FONT_FAMILY },

    addMemberRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    addBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.accent, justifyContent: 'center', alignItems: 'center' },

    memberList: { gap: 12 },
    memberItem: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        padding: 12, borderRadius: RADIUS.lg, backgroundColor: 'rgba(255,255,255,0.03)',
        borderWidth: 1, borderColor: COLORS.borderLight
    },
    memberInfo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: {
        width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.accentDim,
        justifyContent: 'center', alignItems: 'center'
    },
    avatarText: { color: COLORS.accent, fontWeight: '700', fontSize: 14 },
    memberName: { fontSize: FONT.md, fontWeight: '600', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    memberEmail: { fontSize: FONT.xs, color: COLORS.textTertiary, fontFamily: FONT_FAMILY },
    removeBtn: { padding: 8, borderRadius: RADIUS.sm, backgroundColor: 'rgba(207,102,121,0.1)' },

    errorText: { color: COLORS.negative, fontSize: FONT.sm, marginTop: 8, fontFamily: FONT_FAMILY },
});
