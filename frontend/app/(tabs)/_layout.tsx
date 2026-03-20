import React from 'react';
import { Tabs, usePathname, router } from 'expo-router';
import { Pressable, Text, View, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useClientOnlyValue } from '@/components/useClientOnlyValue';
import { useAuth } from '@/contexts/AuthContext';
import { COLORS, FONT_FAMILY, RADIUS, SPACING, FONT } from '@/constants/Theme';

const IS_WEB = Platform.OS === 'web';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

const NAV_ITEMS: { icon: IoniconsName; iconActive: IoniconsName; label: string; route: string; matchPath: string }[] = [
  { icon: 'home-outline', iconActive: 'home', label: 'Home', route: '/(tabs)', matchPath: '/' },
  { icon: 'wallet-outline', iconActive: 'wallet', label: 'Transactions', route: '/(tabs)/transactions', matchPath: '/transactions' },
  { icon: 'people-outline', iconActive: 'people', label: 'Groups', route: '/(tabs)/groups', matchPath: '/groups' },
  { icon: 'bar-chart-outline', iconActive: 'bar-chart', label: 'Analytics', route: '/(tabs)/analytics', matchPath: '/analytics' },
  { icon: 'person-outline', iconActive: 'person', label: 'Profile', route: '/(tabs)/profile', matchPath: '/profile' },
];

function WebSidebar() {
  const { signOut, user } = useAuth();
  const pathname = usePathname();

  return (
    <View style={sb.sidebar}>
      <View style={sb.logoRow}>
        <View style={sb.logoBox}><Text style={sb.logoLetters}>CT</Text></View>
        <Text style={sb.logoName}>ClearTab</Text>
      </View>
      <View style={sb.navList}>
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.matchPath;
          return (
            <Pressable key={item.matchPath} onPress={() => router.push(item.route as any)}
              style={[sb.navItem, active && sb.navItemActive]}>
              {active && <View style={sb.activeBar} />}
              <Ionicons name={active ? item.iconActive : item.icon} size={20} color={active ? COLORS.accent : COLORS.textTertiary} />
              <Text style={[sb.navLabel, active && sb.navLabelActive]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={sb.bottom}>
        <View style={sb.sep} />
        {user && (
          <View style={sb.userRow}>
            <View style={sb.avatar}>
              <Text style={sb.avatarLetter}>{(user.name?.[0] ?? user.email?.[0] ?? 'U').toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={sb.userName} numberOfLines={1}>{user.name || 'User'}</Text>
              <Text style={sb.userEmail} numberOfLines={1}>{user.email}</Text>
            </View>
          </View>
        )}
        <Pressable onPress={signOut} style={sb.logoutBtn}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.negative} />
          <Text style={sb.logoutLabel}>Log out</Text>
        </Pressable>
      </View>
    </View>
  );
}

function TabIcon({ name, nameActive, focused }: { name: IoniconsName; nameActive: IoniconsName; focused: boolean }) {
  return (
    <View style={[tb.iconWrap, focused && tb.iconWrapActive]}>
      <Ionicons name={focused ? nameActive : name} size={20} color={focused ? COLORS.accent : COLORS.textTertiary} />
    </View>
  );
}

export default function TabLayout() {
  const { signOut } = useAuth();

  const tabs = (
    <Tabs
      tabBar={IS_WEB ? () => null : undefined}
      screenOptions={{
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: COLORS.textTertiary,
        tabBarStyle: {
          backgroundColor: COLORS.bgCard,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 64, paddingBottom: 8, paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', fontFamily: FONT_FAMILY },
        headerStyle: { backgroundColor: COLORS.bg, borderBottomWidth: 0, shadowOpacity: 0, elevation: 0 },
        headerTitleStyle: { color: COLORS.textPrimary, fontWeight: '700', fontSize: 18, fontFamily: FONT_FAMILY },
        headerShown: IS_WEB ? false : useClientOnlyValue(false, true),
        headerRight: IS_WEB ? undefined : () => (
          <Pressable onPress={signOut}
            style={({ pressed }) => ({ marginRight: 15, opacity: pressed ? 0.5 : 1, backgroundColor: COLORS.accentDim, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 })}>
            <Text style={{ color: COLORS.accent, fontSize: 14, fontWeight: '600', fontFamily: FONT_FAMILY }}>Log out</Text>
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', headerTitle: 'ClearTab', tabBarIcon: ({ focused }) => <TabIcon name="home-outline" nameActive="home" focused={focused} /> }} />
      <Tabs.Screen name="transactions" options={{ title: 'Transactions', tabBarIcon: ({ focused }) => <TabIcon name="wallet-outline" nameActive="wallet" focused={focused} /> }} />
      <Tabs.Screen name="groups" options={{ title: 'Groups', tabBarIcon: ({ focused }) => <TabIcon name="people-outline" nameActive="people" focused={focused} /> }} />
      <Tabs.Screen name="analytics" options={{ title: 'Analytics', tabBarIcon: ({ focused }) => <TabIcon name="bar-chart-outline" nameActive="bar-chart" focused={focused} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ focused }) => <TabIcon name="person-outline" nameActive="person" focused={focused} /> }} />
      <Tabs.Screen name="group/[id]" options={{ href: null, title: 'Group Details' }} />
      <Tabs.Screen name="edit-transaction/[id]" options={{ href: null, title: 'Edit Transaction' }} />
      <Tabs.Screen name="edit-group-transaction/[id]" options={{ href: null, title: 'Edit Expense' }} />
    </Tabs>
  );

  if (IS_WEB) {
    return (
      <View style={sb.root}>
        <WebSidebar />
        <View style={sb.contentArea}>{tabs}</View>
      </View>
    );
  }
  return tabs;
}

const sb = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
    ...(IS_WEB ? { height: '100vh' } as any : {}),
  },
  contentArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
    ...(IS_WEB ? { overflow: 'auto' } as any : {}),
  },
  sidebar: {
    width: 260,
    backgroundColor: COLORS.bgSidebar,
    paddingVertical: 24,
    paddingHorizontal: 16,
    ...(IS_WEB ? {
      backdropFilter: 'blur(24px) saturate(1.8)',
      WebkitBackdropFilter: 'blur(24px) saturate(1.8)',
      borderRightWidth: 1,
      borderRightColor: 'rgba(255, 255, 255, 0.08)',
      boxShadow: '4px 0 32px rgba(0,0,0,0.4)',
    } as any : {
      borderRightWidth: 1,
      borderRightColor: COLORS.border,
    }),
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingBottom: 24, marginBottom: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  logoBox: { width: 38, height: 38, borderRadius: 10, backgroundColor: COLORS.accent, justifyContent: 'center', alignItems: 'center' },
  logoLetters: { fontSize: 15, fontWeight: '800', color: '#fff', fontFamily: FONT_FAMILY, letterSpacing: -0.5 },
  logoName: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary, fontFamily: FONT_FAMILY, letterSpacing: -0.3 },
  navList: { flex: 1, paddingTop: 8, gap: 2 },
  navItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 12, borderRadius: 10, position: 'relative' as const },
  navItemActive: { backgroundColor: COLORS.accentDim },
  activeBar: { position: 'absolute', left: 0, top: '20%', width: 3, height: '60%', backgroundColor: COLORS.accent, borderRadius: 2 },
  navLabel: { fontSize: 15, fontWeight: '500', color: COLORS.textSecondary, fontFamily: FONT_FAMILY },
  navLabelActive: { color: COLORS.accent, fontWeight: '600' },
  bottom: { paddingTop: 12 },
  sep: { height: 1, backgroundColor: COLORS.border, marginBottom: 16 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, marginBottom: 14 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.accentMid, justifyContent: 'center', alignItems: 'center' },
  avatarLetter: { fontSize: 13, fontWeight: '700', color: '#fff', fontFamily: FONT_FAMILY },
  userName: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary, fontFamily: FONT_FAMILY },
  userEmail: { fontSize: 11, color: COLORS.textTertiary, fontFamily: FONT_FAMILY },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  logoutLabel: { fontSize: 13, fontWeight: '500', color: COLORS.negative, fontFamily: FONT_FAMILY },
});

const tb = StyleSheet.create({
  iconWrap: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  iconWrapActive: { backgroundColor: COLORS.accentDim },
});
