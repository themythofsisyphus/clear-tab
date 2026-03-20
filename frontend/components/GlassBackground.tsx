import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { COLORS } from '@/constants/Theme';

const IS_WEB = Platform.OS === 'web';

/**
 * Wraps screen content with an opaque background + gradient glow blobs.
 * The blobs sit BEHIND the content so cards with `backdrop-filter: blur()`
 * can blur the colorful glow — creating the frosted-glass effect.
 *
 * Keeps the screen's root background OPAQUE so React Navigation tab
 * switching works correctly (no overlap between inactive/active tabs).
 */
export function GlassBackground({ children }: { children: React.ReactNode }) {
    if (!IS_WEB) {
        return <View style={styles.container}>{children}</View>;
    }

    return (
        <View style={styles.container}>
            {/* Gradient glow blobs — these are what cards blur */}
            <View style={styles.blob1} />
            <View style={styles.blob2} />
            <View style={styles.blob3} />
            <View style={styles.blob4} />
            {/* Screen content on top */}
            <View style={styles.content}>{children}</View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.bg,
        ...(IS_WEB ? { position: 'relative', overflow: 'hidden' } as any : {}),
    },
    content: {
        flex: 1,
        backgroundColor: 'transparent',
        ...(IS_WEB ? { position: 'relative', zIndex: 1 } as any : {}),
    },
    blob1: {
        ...(IS_WEB ? {
            position: 'absolute', top: '-15%', left: '5%', width: '50%', height: '55%',
            borderRadius: 9999, backgroundColor: 'rgba(139, 92, 246, 0.14)',
            filter: 'blur(80px)', pointerEvents: 'none', zIndex: 0,
        } as any : {}),
    },
    blob2: {
        ...(IS_WEB ? {
            position: 'absolute', bottom: '0%', right: '5%', width: '45%', height: '50%',
            borderRadius: 9999, backgroundColor: 'rgba(6, 182, 212, 0.10)',
            filter: 'blur(80px)', pointerEvents: 'none', zIndex: 0,
        } as any : {}),
    },
    blob3: {
        ...(IS_WEB ? {
            position: 'absolute', top: '25%', right: '20%', width: '35%', height: '40%',
            borderRadius: 9999, backgroundColor: 'rgba(187, 134, 252, 0.09)',
            filter: 'blur(100px)', pointerEvents: 'none', zIndex: 0,
        } as any : {}),
    },
    blob4: {
        ...(IS_WEB ? {
            position: 'absolute', bottom: '15%', left: '25%', width: '30%', height: '35%',
            borderRadius: 9999, backgroundColor: 'rgba(236, 72, 153, 0.06)',
            filter: 'blur(90px)', pointerEvents: 'none', zIndex: 0,
        } as any : {}),
    },
});
