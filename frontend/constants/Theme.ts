// ─── ClearTab Design Tokens ─────────────────────────────────────
// Shared across all screens for consistency

import { Platform } from 'react-native';

// ─── Font Family ────────────────────────────────────────────────
export const FONT_FAMILY = Platform.select({
    web: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
    default: undefined,
});

const IS_WEB = Platform.OS === 'web';

export const COLORS = {
    // Backgrounds — deep, cool dark palette
    bg: '#08080D',
    bgCard: '#12121A',
    bgCardHover: '#1A1A26',
    bgElevated: '#1A1A24',
    bgInput: '#14141E',
    bgSidebar: '#0E0E16',

    // Glass effect
    glassBg: 'rgba(18, 18, 30, 0.55)',
    glassBorder: 'rgba(255, 255, 255, 0.08)',
    glassHighlight: 'rgba(255, 255, 255, 0.04)',

    // Accent
    accent: '#BB86FC',
    accentDim: 'rgba(187, 134, 252, 0.15)',
    accentMid: 'rgba(187, 134, 252, 0.35)',
    accentGlow: 'rgba(187, 134, 252, 0.08)',

    // Secondary accent
    teal: '#03DAC6',
    tealDim: 'rgba(3, 218, 198, 0.15)',

    // Semantic
    positive: '#4CAF50',
    positiveDim: 'rgba(76, 175, 80, 0.15)',
    negative: '#CF6679',
    negativeDim: 'rgba(207, 102, 121, 0.15)',
    warning: '#FFB74D',
    warningDim: 'rgba(255, 183, 77, 0.15)',

    // Text
    textPrimary: '#F0F0F5',
    textSecondary: '#9E9EA8',
    textTertiary: '#5A5A6E',

    // Border
    border: 'rgba(255, 255, 255, 0.07)',
    borderLight: 'rgba(255, 255, 255, 0.04)',
    borderAccent: 'rgba(187, 134, 252, 0.18)',
};

export const SPACING = {
    xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 36,
};

export const RADIUS = {
    sm: 8, md: 12, lg: 16, xl: 20, pill: 100,
};

export const FONT = {
    xs: 11, sm: 13, md: 15, lg: 18, xl: 22, xxl: 28, hero: 42,
};

// Glassmorphism card — low-opacity bg lets colored background blur show through
export const GLASS_CARD = IS_WEB ? {
    backgroundColor: 'rgba(22, 20, 40, 0.45)',
    backdropFilter: 'blur(20px) saturate(1.6)',
    WebkitBackdropFilter: 'blur(20px) saturate(1.6)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderTopColor: 'rgba(255, 255, 255, 0.22)',
    borderLeftColor: 'rgba(255, 255, 255, 0.16)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255,255,255,0.04) inset, 0 1px 0 rgba(255,255,255,0.10) inset',
} as any : {
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
};

// Elevated glass card — strongest glossy effect with purple glow
export const GLASS_CARD_ELEVATED = IS_WEB ? {
    backgroundColor: 'rgba(30, 25, 55, 0.40)',
    backdropFilter: 'blur(24px) saturate(1.8)',
    WebkitBackdropFilter: 'blur(24px) saturate(1.8)',
    borderWidth: 1,
    borderColor: 'rgba(187, 134, 252, 0.20)',
    borderTopColor: 'rgba(255, 255, 255, 0.28)',
    borderLeftColor: 'rgba(255, 255, 255, 0.18)',
    boxShadow: '0 16px 48px rgba(0, 0, 0, 0.45), 0 0 24px rgba(187, 134, 252, 0.12), 0 1px 0 rgba(255,255,255,0.12) inset',
} as any : {
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.borderAccent,
};

// Glass shadow for elevated cards
export const GLASS_SHADOW = IS_WEB ? {
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255,255,255,0.06)',
} as any : {};

// Category config with premium Material 3D icons
export const CATEGORIES: Record<string, { icon: string; image: any; color: string; bgColor: string }> = {
    food: {
        icon: 'restaurant',
        image: require('../assets/images/cat_food.png'),
        color: '#FF7043',
        bgColor: 'rgba(255, 112, 67, 0.15)'
    },
    groceries: {
        icon: 'cart',
        image: require('../assets/images/cat_groceries.png'),
        color: '#66BB6A',
        bgColor: 'rgba(102, 187, 106, 0.15)'
    },
    transport: {
        icon: 'car-sport',
        image: require('../assets/images/cat_transport.png'),
        color: '#42A5F5',
        bgColor: 'rgba(66, 165, 245, 0.15)'
    },
    movies: {
        icon: 'film',
        image: require('../assets/images/cat_entertainment.png'),
        color: '#AB47BC',
        bgColor: 'rgba(171, 71, 188, 0.15)'
    },
    shopping: {
        icon: 'bag-handle',
        image: require('../assets/images/cat_shopping.png'),
        color: '#FFB74D',
        bgColor: 'rgba(255, 183, 77, 0.15)'
    },
    utilities: {
        icon: 'flash',
        image: require('../assets/images/cat_utilities.png'),
        color: '#26C6DA',
        bgColor: 'rgba(38, 198, 218, 0.15)'
    },
    entertainment: {
        icon: 'game-controller',
        image: require('../assets/images/cat_entertainment.png'),
        color: '#EC407A',
        bgColor: 'rgba(236, 64, 122, 0.15)'
    },
    health: {
        icon: 'medkit',
        image: require('../assets/images/cat_health.png'),
        color: '#4CAF50',
        bgColor: 'rgba(76, 175, 80, 0.15)'
    },
    other: {
        icon: 'ellipsis-horizontal-circle',
        image: require('../assets/images/cat_other.png'),
        color: '#9E9E9E',
        bgColor: 'rgba(158, 158, 158, 0.15)'
    },
};
