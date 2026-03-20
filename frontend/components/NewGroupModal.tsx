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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, FONT, FONT_FAMILY } from '../constants/Theme';

const IS_WEB = Platform.OS === 'web';

interface Props {
    visible: boolean;
    onClose: () => void;
    onSuccess: () => void;
    onCreate: (payload: { name: string; description?: string; member_emails: string[] }) => Promise<void>;
}

export function NewGroupModal({ visible, onClose, onSuccess, onCreate }: Props) {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [emails, setEmails] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const scaleAnim = useRef(new Animated.Value(0.88)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;
    const bgAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            setName('');
            setDescription('');
            setEmails('');
            setError(null);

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
        const trimmedName = name.trim();
        const trimmedDesc = description.trim();

        if (!trimmedName) {
            setError('Please enter a group name.');
            return;
        }

        // Split emails by comma and clean whitespace
        const memberEmails = emails
            .split(',')
            .map(e => e.trim())
            .filter(e => e.length > 0);

        try {
            setError(null);
            setSubmitting(true);
            await onCreate({
                name: trimmedName,
                description: trimmedDesc,
                member_emails: memberEmails,
            });
            onSuccess();
            onClose();
        } catch (e: any) {
            setError('Failed to create group. Are the emails correct?');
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
                    <View style={st.header}>
                        <Text style={st.title}>New Group</Text>
                        <Pressable onPress={onClose} style={st.closeBtn} hitSlop={8}>
                            <Ionicons name="close" size={22} color={COLORS.textSecondary} />
                        </Pressable>
                    </View>
                    <View style={st.divider} />

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
                        <Text style={st.label}>Group Name</Text>
                        <View style={st.inputWrap}>
                            <TextInput
                                style={st.input as any}
                                placeholder="e.g. Miami Trip"
                                placeholderTextColor={COLORS.textTertiary}
                                value={name}
                                onChangeText={setName}
                            />
                        </View>

                        <Text style={[st.label, { marginTop: SPACING.lg }]}>Description (Optional)</Text>
                        <View style={st.inputWrap}>
                            <TextInput
                                style={st.input as any}
                                placeholder="What is this group for?"
                                placeholderTextColor={COLORS.textTertiary}
                                value={description}
                                onChangeText={setDescription}
                            />
                        </View>

                        <Text style={[st.label, { marginTop: SPACING.lg }]}>Members (Email addresses)</Text>
                        <View style={[st.inputWrap, { height: 80, alignItems: 'flex-start', paddingVertical: 12 }]}>
                            <TextInput
                                style={[st.input, { height: '100%', textAlignVertical: 'top' }] as any}
                                placeholder="alice@example.com, bob@example.com"
                                placeholderTextColor={COLORS.textTertiary}
                                value={emails}
                                onChangeText={setEmails}
                                multiline
                            />
                        </View>
                        <Text style={st.hint}>Separate multiple emails with commas. Users must be registered.</Text>

                        {error && (
                            <View style={st.errorWrap}>
                                <Ionicons name="alert-circle-outline" size={14} color={COLORS.negative} />
                                <Text style={st.errorText}>{error}</Text>
                            </View>
                        )}

                        <Pressable
                            style={({ pressed }) => [st.submitBtn, pressed && { opacity: 0.85 }]}
                            onPress={handleSubmit}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <>
                                    <Ionicons name="add-circle-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                                    <Text style={st.submitText}>Create Group</Text>
                                </>
                            )}
                        </Pressable>
                    </ScrollView>
                </Animated.View>
            </KeyboardAvoidingView>
        </Animated.View>
    );
}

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
            borderWidth: 1,
            borderColor: 'rgba(187, 134, 252, 0.22)',
            boxShadow: '0 24px 80px rgba(0,0,0,0.65), 0 0 40px rgba(187,134,252,0.12)',
        } as any : {
            backgroundColor: COLORS.bgCard,
            borderWidth: 1,
            borderColor: COLORS.borderAccent,
        }),
    },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
    title: { fontSize: FONT.lg, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.06)', justifyContent: 'center', alignItems: 'center' },
    divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.07)', marginBottom: SPACING.xl },
    label: { fontSize: FONT.sm, fontWeight: '500', color: COLORS.textSecondary, fontFamily: FONT_FAMILY, marginBottom: SPACING.sm },
    hint: { fontSize: FONT.xs, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, marginTop: SPACING.sm, marginBottom: SPACING.sm },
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
    input: { flex: 1, paddingHorizontal: SPACING.md, fontSize: FONT.md, color: COLORS.textPrimary, fontFamily: FONT_FAMILY, ...(IS_WEB ? { outlineStyle: 'none' } as any : {}) },
    errorWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.md, backgroundColor: 'rgba(207,102,121,0.12)', borderRadius: RADIUS.sm, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: 'rgba(207,102,121,0.25)' },
    errorText: { fontSize: FONT.sm, color: COLORS.negative, fontFamily: FONT_FAMILY },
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
});
