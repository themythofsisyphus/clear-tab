import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { useTransactions } from '@/hooks/useTransactions';
import { useSpending } from '@/hooks/useSpending';
import { COLORS, SPACING, RADIUS, FONT, FONT_FAMILY, GLASS_CARD, GLASS_CARD_ELEVATED, GLASS_SHADOW } from '@/constants/Theme';
import { GlassBackground } from '@/components/GlassBackground';
import { getCategoryStyle } from '@/constants/Categories';

const IS_WEB = Platform.OS === 'web';

export default function DashboardScreen() {
  const { user, isLoggedIn } = useAuth();
  const { transactions, loading: txLoading, loadTransactions } = useTransactions();
  const { total: spending, loading: spLoading, loadSummary } = useSpending();

  useEffect(() => {
    if (isLoggedIn) {
      loadTransactions();
      loadSummary();
    }
  }, [isLoggedIn, loadTransactions, loadSummary]);

  const loading = txLoading || spLoading;

  const categoryTotals = transactions.reduce<Record<string, number>>(
    (acc, tx) => {
      const catKey = getCategoryStyle(tx.category_name ?? 'other').key;
      acc[catKey] = (acc[catKey] ?? 0) + tx.amount;
      return acc;
    },
    {},
  );
  const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

  if (loading) {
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
      <ScrollView style={s.container} contentContainerStyle={s.scroll}>
        <Text style={s.breadcrumb}>Home / Dashboard</Text>
        <Text style={s.greeting}>Welcome back, {user?.name?.split(' ')[0] || 'there'}</Text>

        {/* ── Spending Card (Glassmorphism) ── */}
        <View style={s.spendCard}>
          <View style={s.spendContent}>
            <Text style={s.spendLabel}>Current spending</Text>
            <Text style={s.spendAmount}>
              ₹{(spending ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </Text>
            <View style={s.progressTrack}>
              <View style={[s.progressFill, { width: '65%' }]} />
            </View>
            <Text style={s.progressHint}>65% of monthly budget</Text>
          </View>
          <View style={s.glowOrb} />
        </View>

        {/* ── Category Cards (Ionicons, 2-col, glossy) ── */}
        <View style={s.catGrid}>
          {sortedCategories.slice(0, 4).map(([catKey, total]) => {
            const meta = getCategoryStyle(catKey);
            return (
              <View key={catKey} style={s.catCard}>
                <View style={s.catIconBox}>
                  <Image source={meta.image} style={{ width: 32, height: 32 }} resizeMode="contain" />
                </View>
                <View style={s.catTextCol}>
                  <Text style={s.catName}>{meta.label}</Text>
                  <Text style={s.catAmount}>₹{total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {sortedCategories.length === 0 && <Text style={s.emptyText}>No transactions yet</Text>}

        {/* ── Recent Transactions ── */}
        <Text style={s.sectionTitle}>Recent Transactions</Text>
        {transactions.slice(0, 6).map((tx) => {
          const meta = getCategoryStyle(tx.category_name ?? 'other');
          return (
            <View key={tx.id} style={s.txRow}>
              <View style={s.txIcon}>
                <Image source={meta.image} style={{ width: 28, height: 28 }} resizeMode="contain" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.txName} numberOfLines={1}>{tx.name}</Text>
                <Text style={{ fontSize: FONT.xs, color: COLORS.textTertiary, fontFamily: FONT_FAMILY }}>{meta.label}</Text>
              </View>
              <Text style={s.txAmt}>-₹{tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
            </View>
          );
        })}
        {transactions.length === 0 && <Text style={s.emptyText}>No transactions yet</Text>}
      </ScrollView>
    </GlassBackground>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  scroll: {
    padding: IS_WEB ? 40 : SPACING.xl,
    paddingBottom: 60,
    maxWidth: IS_WEB ? 1000 : undefined,
    alignSelf: IS_WEB ? 'center' : 'auto',
    width: '100%',
  },
  center: { justifyContent: 'center', alignItems: 'center' },

  breadcrumb: { fontSize: FONT.sm, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, marginBottom: 8 },
  greeting: { fontSize: IS_WEB ? 30 : FONT.xxl, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, letterSpacing: -0.5, marginBottom: 24 },

  /* Spending Card — glassmorphism */
  spendCard: {
    borderRadius: RADIUS.xl,
    padding: IS_WEB ? 28 : SPACING.xl,
    marginBottom: 24,
    overflow: 'hidden',
    position: 'relative' as const,
    ...GLASS_CARD_ELEVATED,
  },
  spendContent: { zIndex: 1 },
  glowOrb: { position: 'absolute', top: -30, right: -30, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(187, 134, 252, 0.1)' },
  spendLabel: { fontSize: FONT.sm, fontWeight: '500', color: COLORS.textSecondary, fontFamily: FONT_FAMILY, marginBottom: 4 },
  spendAmount: { fontSize: IS_WEB ? 44 : FONT.hero, fontWeight: '800', color: COLORS.accent, fontFamily: FONT_FAMILY, letterSpacing: -1.5, marginBottom: 16 },
  progressTrack: { height: 6, backgroundColor: COLORS.accentDim, borderRadius: 3, marginBottom: 8, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: COLORS.accent, borderRadius: 3 },
  progressHint: { fontSize: FONT.xs, color: COLORS.textTertiary, fontFamily: FONT_FAMILY },

  /* Category Cards — glossy */
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 28 },
  catCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    padding: 14,
    gap: 12,
    flexBasis: '48%',
    flexGrow: 1,
    minWidth: 180,
    ...GLASS_CARD,
  },
  catIconBox: { width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  catTextCol: { flex: 1 },
  catName: { fontSize: FONT.sm, color: COLORS.textSecondary, fontFamily: FONT_FAMILY, fontWeight: '500', marginBottom: 2 },
  catAmount: { fontSize: FONT.lg, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },

  /* Section */
  sectionTitle: { fontSize: FONT.lg, fontWeight: '600', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, marginBottom: 14, letterSpacing: -0.2 },

  /* Transaction Rows — glossy */
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
    ...GLASS_CARD,
  },
  txIcon: { width: 38, height: 38, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  txName: { flex: 1, fontSize: FONT.md, fontWeight: '600', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
  txCat: { fontSize: FONT.sm, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, marginRight: 16, minWidth: 70 },
  txAmt: { fontSize: FONT.md, fontWeight: '700', color: COLORS.negative, fontFamily: FONT_FAMILY, minWidth: 80, textAlign: 'right' },

  emptyText: { fontSize: FONT.md, color: COLORS.textTertiary, fontFamily: FONT_FAMILY, textAlign: 'center', paddingVertical: SPACING.xxl },
});
