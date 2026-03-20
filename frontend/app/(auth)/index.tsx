import React from 'react';
import {
    View, Text, Pressable, StyleSheet, ActivityIndicator, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { COLORS, FONT_FAMILY, RADIUS, SPACING, FONT, GLASS_CARD } from '@/constants/Theme';

const IS_WEB = Platform.OS === 'web';

export default function LoginScreen() {
    const { signIn, isLoading, request } = useAuth();

    return (
        <View style={l.container}>
            <View style={l.blobTopRight} />
            <View style={l.blobBottomLeft} />
            {IS_WEB && <View style={l.blobCenter as any} />}

            <View style={l.content}>
                {/* Logo */}
                <View style={l.logoOuter}>
                    <View style={l.logoInner}>
                        <Text style={l.logoText}>CT</Text>
                    </View>
                </View>

                <Text style={l.title}>ClearTab</Text>
                <Text style={l.subtitle}>Split bills, track spending,{'\n'}and settle up — effortlessly.</Text>

                {/* Feature pills */}
                <View style={l.features}>
                    {[
                        { icon: 'bar-chart' as const, label: 'Track Expenses' },
                        { icon: 'people' as const, label: 'Group Splits' },
                        { icon: 'flash' as const, label: 'Instant Settle' },
                    ].map((f, i) => (
                        <View key={i} style={l.featurePill}>
                            <Ionicons name={f.icon} size={14} color={COLORS.textSecondary} style={{ marginRight: 6 }} />
                            <Text style={l.featureLabel}>{f.label}</Text>
                        </View>
                    ))}
                </View>

                {/* Sign-in */}
                <Pressable
                    style={({ pressed }) => [l.signInBtn, pressed && l.signInBtnPressed, !request && l.signInBtnDisabled]}
                    onPress={signIn}
                    disabled={!request || isLoading}
                >
                    {isLoading ? (
                        <ActivityIndicator color="#000" />
                    ) : (
                        <>
                            <Text style={l.googleIcon}>G</Text>
                            <Text style={l.signInText}>Sign in with Google</Text>
                        </>
                    )}
                </Pressable>

                <Text style={l.terms}>
                    By continuing, you agree to our{' '}
                    <Text style={l.termsLink}>Terms</Text> &{' '}
                    <Text style={l.termsLink}>Privacy Policy</Text>
                </Text>
            </View>
        </View>
    );
}

const l = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },

    blobTopRight: { position: 'absolute', top: -80, right: -80, width: 280, height: 280, borderRadius: 140, backgroundColor: 'rgba(187, 134, 252, 0.07)' },
    blobBottomLeft: { position: 'absolute', bottom: -100, left: -100, width: 340, height: 340, borderRadius: 170, backgroundColor: 'rgba(3, 218, 198, 0.05)' },
    blobCenter: { position: 'absolute', top: '40%', left: '50%', width: 500, height: 500, borderRadius: 250, backgroundColor: 'rgba(187, 134, 252, 0.03)', transform: [{ translateX: -250 }, { translateY: -250 }] } as any,

    content: { width: '85%', maxWidth: 400, alignItems: 'center' },

    logoOuter: { width: 100, height: 100, borderRadius: 28, backgroundColor: COLORS.accentDim, justifyContent: 'center', alignItems: 'center', marginBottom: 28, borderWidth: 1, borderColor: COLORS.borderAccent },
    logoInner: { width: 64, height: 64, borderRadius: 18, backgroundColor: COLORS.accent, justifyContent: 'center', alignItems: 'center' },
    logoText: { fontSize: 24, fontWeight: '800', color: '#fff', fontFamily: FONT_FAMILY, letterSpacing: -1 },

    title: { fontSize: 42, fontWeight: '800', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, letterSpacing: -1, marginBottom: 12 },
    subtitle: { fontSize: 16, fontWeight: '400', color: COLORS.textSecondary, fontFamily: FONT_FAMILY, textAlign: 'center', lineHeight: 24, marginBottom: 36 },

    features: { flexDirection: 'row', gap: 10, marginBottom: 48, flexWrap: 'wrap', justifyContent: 'center' },
    featurePill: {
        flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20,
        ...GLASS_CARD,
    },
    featureLabel: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500', fontFamily: FONT_FAMILY },

    signInBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', height: 54, borderRadius: 14, backgroundColor: '#FFFFFF', gap: 10,
        ...Platform.select({
            web: { boxShadow: '0 4px 24px rgba(187, 134, 252, 0.2)', cursor: 'pointer', transition: 'all 0.15s ease' } as any,
            ios: { shadowColor: '#BB86FC', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12 },
            android: { elevation: 8 },
        }),
    },
    signInBtnPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
    signInBtnDisabled: { opacity: 0.5 },
    googleIcon: { fontSize: 22, fontWeight: '700', color: '#4285F4', fontFamily: FONT_FAMILY },
    signInText: { fontSize: 16, fontWeight: '600', color: '#1A1A1A', fontFamily: FONT_FAMILY },

    terms: { marginTop: 24, fontSize: 12, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, textAlign: 'center' },
    termsLink: { color: COLORS.accent, textDecorationLine: 'underline' },
});
