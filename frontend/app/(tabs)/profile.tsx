import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    ScrollView,
    Pressable,
    ActivityIndicator,
    Platform,
    Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/utils/api';
import { COLORS, SPACING, RADIUS, FONT, FONT_FAMILY, GLASS_CARD, GLASS_CARD_ELEVATED } from '@/constants/Theme';
import { GlassBackground } from '@/components/GlassBackground';

const IS_WEB = Platform.OS === 'web';

export default function ProfileScreen() {
    const { user, getValidToken, updateUser, signOut } = useAuth();
    const [name, setName] = useState(user?.name || '');
    const [username, setUsername] = useState(user?.username || '');
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    useEffect(() => {
        if (user) {
            setName(user.name || '');
            setUsername(user.username || '');
        }
    }, [user]);

    const handleSave = async () => {
        const trimmedName = name.trim();
        const trimmedUsername = username.trim();

        if (!trimmedName) {
            setError('Display name cannot be empty.');
            return;
        }

        try {
            setSaving(true);
            setError(null);
            setSuccess(null);

            const response = await apiFetch('/users/me/', {
                getValidToken,
                method: 'PATCH',
                body: JSON.stringify({
                    name: trimmedName,
                    ...(trimmedUsername ? { username: trimmedUsername } : {})
                })
            });

            // Update context and local storage
            if (user) {
                await updateUser({ ...user, name: response.name, username: response.username });
            }

            setSuccess('Profile updated successfully.');
        } catch (e: any) {
            console.error(e);
            setError('Failed to update profile. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const executeDelete = async () => {
        try {
            setDeleting(true);
            setError(null);
            await apiFetch('/users/me/', {
                getValidToken,
                method: 'DELETE',
            });
            await signOut();
        } catch (e) {
            console.error(e);
            setError('Failed to delete account.');
            setDeleting(false);
        }
    };

    const handleDeleteAccount = () => {
        if (IS_WEB) {
            const confirmed = window.confirm("Are you sure you want to delete your account? This action is permanent and will delete all your data including transactions and groups.");
            if (confirmed) {
                executeDelete();
            }
        } else {
            Alert.alert(
                "Delete Account",
                "Are you sure you want to delete your account? This action is permanent and will delete all your data including transactions and groups.",
                [
                    { text: "Cancel", style: "cancel" },
                    { text: "Delete", style: "destructive", onPress: executeDelete }
                ]
            );
        }
    };

    return (
        <GlassBackground>
            <ScrollView contentContainerStyle={st.scroll} style={st.container}>
                <View style={st.headerRow}>
                    <View>
                        <Text style={st.pageLabel}>Settings</Text>
                        <Text style={st.headerTitle}>Profile</Text>
                    </View>
                </View>

                <View style={st.card}>
                    <Text style={st.sectionTitle}>Personal Details</Text>

                    {/* Email (Read only) */}
                    <Text style={st.label}>Email Address (Cannot be changed)</Text>
                    <View style={[st.inputWrap, st.inputDisabled]}>
                        <TextInput
                            style={[st.input, { color: COLORS.textTertiary }] as any}
                            value={user?.email || ''}
                            editable={false}
                        />
                    </View>

                    {/* Display Name */}
                    <Text style={st.label}>Display Name</Text>
                    <View style={st.inputWrap}>
                        <TextInput
                            style={st.input as any}
                            placeholder="e.g. John Doe"
                            placeholderTextColor={COLORS.textTertiary}
                            value={name}
                            onChangeText={setName}
                        />
                    </View>

                    {/* Username */}
                    <Text style={st.label}>Username</Text>
                    <View style={st.inputWrap}>
                        <TextInput
                            style={st.input as any}
                            placeholder="e.g. johndoe123"
                            placeholderTextColor={COLORS.textTertiary}
                            value={username}
                            onChangeText={setUsername}
                        />
                    </View>

                    {error && (
                        <View style={st.errorWrap}>
                            <Ionicons name="alert-circle-outline" size={14} color={COLORS.negative} />
                            <Text style={st.errorText}>{error}</Text>
                        </View>
                    )}

                    {success && (
                        <View style={st.successWrap}>
                            <Ionicons name="checkmark-circle-outline" size={14} color={COLORS.positive || '#4CAF50'} />
                            <Text style={st.successText}>{success}</Text>
                        </View>
                    )}

                    <Pressable
                        style={({ pressed }) => [st.submitBtn, pressed && { opacity: 0.85 }]}
                        onPress={handleSave}
                        disabled={saving}
                    >
                        {saving ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            <Text style={st.submitText}>Save Changes</Text>
                        )}
                    </Pressable>
                </View>

                <View style={[st.card, st.dangerZone]}>
                    <Text style={[st.sectionTitle, { color: COLORS.negative }]}>Danger Zone</Text>
                    <Text style={st.hint}>
                        Deleting your account will permanently erase your display name, username, and all dependent data including transactions and group memberships. This cannot be undone.
                    </Text>

                    <Pressable
                        style={({ pressed }) => [st.deleteBtn, pressed && { opacity: 0.85 }]}
                        onPress={handleDeleteAccount}
                        disabled={deleting}
                    >
                        {deleting ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            <>
                                <Ionicons name="trash-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                                <Text style={st.deleteText}>Delete Account</Text>
                            </>
                        )}
                    </Pressable>
                </View>

            </ScrollView>
        </GlassBackground>
    );
}

const st = StyleSheet.create({
    container: { flex: 1, backgroundColor: IS_WEB ? 'transparent' : COLORS.bg },
    scroll: { padding: IS_WEB ? 32 : SPACING.xl, paddingBottom: 60, maxWidth: IS_WEB ? 800 : undefined, alignSelf: IS_WEB ? 'center' : 'auto', width: '100%' },

    headerRow: { marginBottom: 24 },
    pageLabel: { fontSize: FONT.sm, fontWeight: '500', color: COLORS.textTertiary, fontFamily: FONT_FAMILY, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 4 },
    headerTitle: { fontSize: FONT.xxl, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, letterSpacing: -0.5 },

    card: {
        borderRadius: RADIUS.xl,
        padding: SPACING.xxl,
        marginBottom: SPACING.xxl,
        ...(IS_WEB ? {
            backgroundColor: 'rgba(18, 16, 38, 0.4)',
            backdropFilter: 'blur(32px) saturate(1.8)',
            borderWidth: 1,
            borderColor: 'rgba(187, 134, 252, 0.15)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        } as any : {
            backgroundColor: COLORS.bgCard,
            borderWidth: 1,
            borderColor: COLORS.borderAccent,
        }),
    },
    sectionTitle: { fontSize: FONT.lg, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, marginBottom: SPACING.lg },

    label: { fontSize: FONT.sm, fontWeight: '500', color: COLORS.textSecondary, fontFamily: FONT_FAMILY, marginBottom: SPACING.sm, marginTop: SPACING.md },
    inputWrap: {
        borderRadius: RADIUS.md,
        height: 50,
        justifyContent: 'center',
        ...(IS_WEB ? {
            backgroundColor: 'rgba(255,255,255,0.04)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.10)',
        } as any : {
            backgroundColor: COLORS.bgInput,
            borderWidth: 1,
            borderColor: COLORS.border,
        }),
    },
    inputDisabled: {
        backgroundColor: 'rgba(0,0,0,0.2)',
        opacity: 0.7
    },
    input: { flex: 1, paddingHorizontal: SPACING.md, fontSize: FONT.md, color: COLORS.textPrimary, fontFamily: FONT_FAMILY, ...(IS_WEB ? { outlineStyle: 'none' } as any : {}) },

    hint: { fontSize: FONT.sm, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, marginTop: SPACING.sm, marginBottom: SPACING.xl, lineHeight: 22 },

    errorWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.md, backgroundColor: 'rgba(207,102,121,0.12)', borderRadius: RADIUS.sm, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: 'rgba(207,102,121,0.25)' },
    errorText: { flex: 1, fontSize: FONT.sm, color: COLORS.negative, fontFamily: FONT_FAMILY },

    successWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.md, backgroundColor: 'rgba(76, 175, 80, 0.12)', borderRadius: RADIUS.sm, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: 'rgba(76, 175, 80, 0.25)' },
    successText: { flex: 1, fontSize: FONT.sm, color: COLORS.positive || '#4CAF50', fontFamily: FONT_FAMILY },

    submitBtn: {
        marginTop: SPACING.xl,
        height: 52,
        borderRadius: RADIUS.pill,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        ...(IS_WEB ? {
            backgroundImage: 'linear-gradient(135deg, #BB86FC 0%, #9C45FC 60%, #7C3AED 100%)',
        } as any : { backgroundColor: COLORS.accent }),
    },
    submitText: { fontSize: FONT.md, fontWeight: '700', color: '#fff', fontFamily: FONT_FAMILY },

    dangerZone: {
        borderColor: 'rgba(207,102,121,0.3)',
        backgroundColor: 'rgba(207,102,121,0.05)',
    },
    deleteBtn: {
        height: 52,
        borderRadius: RADIUS.pill,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.negative,
    },
    deleteText: { fontSize: FONT.md, fontWeight: '700', color: '#fff', fontFamily: FONT_FAMILY },
});
