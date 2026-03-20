import React, { useEffect, useState, useMemo } from 'react';
import {
    View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, Pressable, Dimensions, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { COLORS, SPACING, RADIUS, FONT, FONT_FAMILY, GLASS_CARD } from '@/constants/Theme';
import { GlassBackground } from '@/components/GlassBackground';
import { getCategoryStyle, CATEGORY_STYLES } from '@/constants/Categories';

const IS_WEB = Platform.OS === 'web';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Mock LinearGradient
const LinearGradient = ({ colors, style, children }: any) => (
    <View style={[{ backgroundColor: colors[0] }, style]}>{children}</View>
);

/**
 * A beautiful, glossy SVG-based Pie Chart for category distribution.
 */
function PieChart({ data, size = 200 }: { data: { name: string, total: number, color: string }[], size?: number }) {
    const total = data.reduce((s, x) => s + x.total, 0);
    if (total === 0) return <View style={[s.pieEmpty, { width: size, height: size }]}><Text style={s.pieEmptyText}>No data</Text></View>;

    let cumulativePercent = 0;

    function getCoordinatesForPercent(percent: number) {
        const x = Math.cos(2 * Math.PI * percent);
        const y = Math.sin(2 * Math.PI * percent);
        return [x, y];
    }

    return (
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            <svg viewBox="-1 -1 2 2" style={{ transform: 'rotate(-90deg)', width: size, height: size }}>
                {data.map((slice, i) => {
                    const [startX, startY] = getCoordinatesForPercent(cumulativePercent);
                    const slicePercent = slice.total / total;
                    const finalPercent = slicePercent === 1 ? 0.9999 : slicePercent;
                    cumulativePercent += finalPercent;
                    const [endX, endY] = getCoordinatesForPercent(cumulativePercent);
                    const largeArcFlag = slicePercent > 0.5 ? 1 : 0;
                    const pathData = [
                        `M ${startX} ${startY}`,
                        `A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY}`,
                        `L 0 0`,
                    ].join(' ');
                    return <path key={i} d={pathData} fill={slice.color} />;
                })}
                {/* Center hole for Donut style */}
                <circle cx="0" cy="0" r="0.65" fill={COLORS.bgCard} />
            </svg>
            <View style={s.pieCenter}>
                <Text style={s.pieCenterLabel}>Total</Text>
                <Text style={s.pieCenterValue}>₹{total.toLocaleString()}</Text>
            </View>
        </View>
    );
}

// React Native SVG Fallback (for mobile, but in this environment we primarily target web/glossy)
// Note: In a real Expo app, we'd use react-native-svg. Here we use web standard <svg> for maximum gloss.
const PieChartComponent = IS_WEB ? PieChart : ({ size }: any) => <View style={{ width: size, height: size, borderRadius: size / 2, borderColor: COLORS.accent, borderWidth: 2 }} />;

export default function AnalyticsScreen() {
    const { isLoggedIn } = useAuth();
    const { request, loading, data: rawData } = useApi();
    const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month');
    const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);

    useEffect(() => {
        if (isLoggedIn) loadData();
    }, [isLoggedIn, period, selectedCategoryId]);

    const loadData = async () => {
        let url = `/transactions/analytics/?period=${period}`;
        if (selectedCategoryId) url += `&category=${selectedCategoryId}`;
        await request(url);
    };

    const displayData = useMemo(() => {
        if (!rawData) return null;
        return {
            ...rawData,
            categories: rawData.categories.map((c: any) => ({
                ...c,
                color: getCategoryStyle(c.name).color
            }))
        };
    }, [rawData]);

    if (loading && !displayData) {
        return (
            <GlassBackground>
                <View style={[s.container, s.center]}>
                    <ActivityIndicator size="large" color={COLORS.accent} />
                </View>
            </GlassBackground>
        );
    }

    return (
        <GlassBackground>
            <ScrollView style={s.container} contentContainerStyle={s.content}>
                {/* Header Section */}
                <View style={s.headerRow}>
                    <View>
                        <Text style={s.pageLabel}>Financial Intelligence</Text>
                        <Text style={s.pageTitle}>Analytics</Text>
                    </View>
                    <View style={s.periodSelector}>
                        {(['week', 'month', 'year'] as const).map((p) => (
                            <Pressable
                                key={p}
                                style={[s.periodBtn, period === p && s.periodBtnActive]}
                                onPress={() => setPeriod(p)}
                            >
                                <Text style={[s.periodText, period === p && s.periodTextActive]}>
                                    {p.charAt(0).toUpperCase() + p.slice(1)}
                                </Text>
                            </Pressable>
                        ))}
                    </View>
                </View>

                {/* Top Insights Grid */}
                <View style={s.insightGrid}>
                    <View style={[s.insightCard, { borderBottomWidth: 3, borderBottomColor: COLORS.accent }]}>
                        <Text style={s.insightLabel}>Projected Spend</Text>
                        <Text style={s.insightValue}>₹{displayData?.forecast?.toLocaleString()}</Text>
                        <Text style={s.insightSub}>End of {period}</Text>
                    </View>
                    <View style={[s.insightCard, { borderBottomWidth: 3, borderBottomColor: (displayData?.comparison_delta ?? 0) > 0 ? COLORS.negative : COLORS.teal }]}>
                        <Text style={s.insightLabel}>vs Last {period}</Text>
                        <View style={s.deltaRow}>
                            <Ionicons
                                name={(displayData?.comparison_delta ?? 0) > 0 ? "arrow-up" : "arrow-down"}
                                size={14}
                                color={(displayData?.comparison_delta ?? 0) > 0 ? COLORS.negative : COLORS.teal}
                            />
                            <Text style={[s.deltaText, { color: (displayData?.comparison_delta ?? 0) > 0 ? COLORS.negative : COLORS.teal }]}>
                                {Math.abs(Math.round(displayData?.comparison_delta ?? 0))}%
                            </Text>
                        </View>
                        <Text style={s.insightSub}>Total variance</Text>
                    </View>
                    <View style={[s.insightCard, { borderBottomWidth: 3, borderBottomColor: COLORS.teal }]}>
                        <Text style={s.insightLabel}>Daily Average</Text>
                        <Text style={s.insightValue}>₹{Math.round(displayData?.insights?.daily_average ?? 0)}</Text>
                        <Text style={s.insightSub}>Spending pace</Text>
                    </View>
                </View>

                {/* Main Distribution - Pie Chart Row */}
                <View style={s.chartSection}>
                    <View style={s.pieWrapper}>
                        <Text style={s.sectionTitle}>Category Distribution</Text>
                        <View style={s.pieContainer}>
                            <PieChartComponent data={displayData?.categories || []} size={220} />
                        </View>
                    </View>

                    <View style={s.legendWrapper}>
                        {displayData?.categories?.slice(0, 5).map((cat: any) => {
                            const meta = getCategoryStyle(cat.name);
                            return (
                                <View key={cat.id || cat.name} style={s.legendItem}>
                                    <View style={{ width: 24, height: 24, marginRight: 4 }}>
                                        <Image source={meta.image} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={s.legendName}>{cat.name}</Text>
                                        <Text style={s.legendAmount}>₹{cat.total.toLocaleString()}</Text>
                                    </View>
                                    <Text style={s.legendPct}>{Math.round((cat.total / (displayData?.total || 1)) * 100)}%</Text>
                                </View>
                            );
                        })}
                    </View>
                </View>

                {/* Subscription / Recurring Detective */}
                <View style={s.detectiveCard}>
                    <View style={s.detectiveHeader}>
                        <Ionicons name="search" size={20} color={COLORS.accent} />
                        <Text style={s.detectiveTitle}>Subscription Detective</Text>
                    </View>
                    <Text style={s.detectiveIntro}>We've identified potential recurring costs:</Text>
                    <View style={s.recurringList}>
                        {displayData?.predictions?.map((p: any, i: number) => (
                            <View key={i} style={s.recurringItem}>
                                <View style={s.recurringInfo}>
                                    <Text style={s.recurringName}>{p.name}</Text>
                                    <Text style={s.recurringMeta}>{p.count} times this {period}</Text>
                                </View>
                                <Text style={s.recurringTotal}>₹{p.total}</Text>
                            </View>
                        ))}
                        {(!displayData?.predictions || displayData.predictions.length === 0) && (
                            <Text style={s.emptySmall}>No recurring patterns yet.</Text>
                        )}
                    </View>
                </View>

                {/* Creative Insight: Savings Roadmaps */}
                <View style={s.roadmapCard}>
                    <View style={s.roadmapIcon}>
                        <Ionicons name="rocket" size={24} color="#fff" />
                    </View>
                    <View style={s.roadmapContent}>
                        <Text style={s.roadmapTitle}>Savings Roadmap</Text>
                        <Text style={s.roadmapText}>
                            Redirecting 10% of your <Text style={{ fontWeight: '700', color: COLORS.accent }}>{displayData?.insights?.top_category}</Text> spend to a savings goal could yield <Text style={{ fontWeight: '700', color: COLORS.teal }}>₹{displayData?.insights?.savings_potential?.toLocaleString()}</Text> by next year.
                        </Text>
                        <Pressable style={s.roadmapBtn}>
                            <Text style={s.roadmapBtnText}>Set Savings Target</Text>
                        </Pressable>
                    </View>
                </View>

                {/* Trend Analysis */}
                <View style={s.chartCard}>
                    <Text style={s.sectionTitle}>Spending Velocity</Text>
                    <View style={s.trendContainer}>
                        {displayData?.trend?.map((point: any, i: number) => {
                            const max = Math.max(...displayData.trend.map((p: any) => p.amount), 1);
                            const h = (point.amount / max) * 100;
                            return (
                                <View key={i} style={s.trendBar}>
                                    <View style={[s.trendFill, { height: `${Math.max(h, 4)}%`, opacity: 0.5 + (h / 200) }]} />
                                    <Text style={s.trendLabel}>{point.label}</Text>
                                </View>
                            );
                        })}
                    </View>
                </View>
            </ScrollView>
        </GlassBackground>
    );
}

const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: 'transparent' },
    content: {
        padding: IS_WEB ? 32 : SPACING.xl,
        paddingBottom: 80,
        maxWidth: 1000,
        alignSelf: 'center',
        width: '100%'
    },
    center: { justifyContent: 'center', alignItems: 'center' },

    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24, gap: 16, flexWrap: 'wrap' },
    pageLabel: { fontSize: FONT.sm, fontWeight: '500', color: COLORS.textTertiary, fontFamily: FONT_FAMILY, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 4 },
    pageTitle: { fontSize: FONT.xxl, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, letterSpacing: -0.5 },

    periodSelector: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: RADIUS.pill, padding: 4, borderWidth: 1, borderColor: COLORS.borderLight },
    periodBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: RADIUS.pill },
    periodBtnActive: { backgroundColor: 'rgba(255,255,255,0.08)' },
    periodText: { fontSize: FONT.xs, fontWeight: '600', color: COLORS.textTertiary, fontFamily: FONT_FAMILY },
    periodTextActive: { color: COLORS.accent },

    insightGrid: { flexDirection: 'row', gap: 12, marginBottom: 24, flexWrap: 'wrap' },
    insightCard: { flex: 1, minWidth: 150, padding: 18, borderRadius: RADIUS.lg, ...GLASS_CARD },
    insightLabel: { fontSize: 10, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.8 },
    insightValue: { fontSize: FONT.xl, fontWeight: '800', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, marginBottom: 4 },
    insightSub: { fontSize: 10, color: COLORS.textTertiary, fontFamily: FONT_FAMILY },
    deltaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
    deltaText: { fontSize: FONT.md, fontWeight: '700', fontFamily: FONT_FAMILY },

    chartSection: { flexDirection: IS_WEB ? 'row' : 'column', gap: 24, marginBottom: 24 },
    pieWrapper: { flex: 1.2, padding: 24, borderRadius: RADIUS.xl, ...GLASS_CARD, alignItems: 'center' },
    pieContainer: { marginTop: 20, position: 'relative' },
    pieCenter: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
    pieCenterLabel: { fontSize: 12, color: COLORS.textTertiary, fontFamily: FONT_FAMILY },
    pieCenterValue: { fontSize: FONT.lg, fontWeight: '800', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    pieEmpty: { backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: 100, justifyContent: 'center', alignItems: 'center', borderStyle: 'dashed', borderWidth: 1, borderColor: COLORS.border },
    pieEmptyText: { color: COLORS.textTertiary, fontSize: 12 },

    legendWrapper: { flex: 1, gap: 12, justifyContent: 'center' },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: RADIUS.lg, backgroundColor: 'rgba(255,255,255,0.02)' },
    legendDot: { width: 8, height: 8, borderRadius: 4 },
    legendName: { fontSize: FONT.sm, fontWeight: '600', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    legendAmount: { fontSize: FONT.xs, color: COLORS.textTertiary, fontFamily: FONT_FAMILY },
    legendPct: { fontSize: FONT.md, fontWeight: '700', color: COLORS.textSecondary, fontFamily: FONT_FAMILY },

    detectiveCard: { padding: 20, borderRadius: RADIUS.xl, marginBottom: 24, ...GLASS_CARD },
    detectiveHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
    detectiveTitle: { fontSize: FONT.md, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    detectiveIntro: { fontSize: FONT.sm, color: COLORS.textSecondary, fontFamily: FONT_FAMILY, marginBottom: 16 },
    recurringList: { gap: 12 },
    recurringItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
    recurringInfo: { flex: 1 },
    recurringName: { fontSize: FONT.sm, fontWeight: '600', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
    recurringMeta: { fontSize: 11, color: COLORS.textTertiary, fontFamily: FONT_FAMILY },
    recurringTotal: { fontSize: FONT.md, fontWeight: '700', color: COLORS.accent, fontFamily: FONT_FAMILY },

    roadmapCard: { flexDirection: 'row', padding: 22, borderRadius: RADIUS.xl, backgroundColor: '#1A1A1A', marginBottom: 24, gap: 18, borderLeftWidth: 4, borderLeftColor: COLORS.accent },
    roadmapIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.accent, justifyContent: 'center', alignItems: 'center' },
    roadmapContent: { flex: 1 },
    roadmapTitle: { fontSize: FONT.md, fontWeight: '700', color: '#fff', fontFamily: FONT_FAMILY, marginBottom: 6 },
    roadmapText: { fontSize: FONT.sm, color: 'rgba(255,255,255,0.7)', fontFamily: FONT_FAMILY, lineHeight: 20, marginBottom: 16 },
    roadmapBtn: { alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 8, borderRadius: RADIUS.pill, backgroundColor: 'rgba(255,255,255,0.1)' },
    roadmapBtnText: { fontSize: 12, fontWeight: '700', color: '#fff', fontFamily: FONT_FAMILY },

    chartCard: { padding: 24, borderRadius: RADIUS.xl, ...GLASS_CARD },
    sectionTitle: { fontSize: FONT.lg, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, letterSpacing: -0.3 },
    trendContainer: { flexDirection: 'row', alignItems: 'flex-end', height: 160, gap: 8, marginTop: 24 },
    trendBar: { flex: 1, alignItems: 'center' },
    trendFill: { width: '80%', backgroundColor: COLORS.accent, borderRadius: 3, minHeight: 4 },
    trendLabel: { fontSize: 8, color: COLORS.textTertiary, marginTop: 8, textAlign: 'center' },
    emptySmall: { fontSize: 12, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, fontStyle: 'italic' },
});
