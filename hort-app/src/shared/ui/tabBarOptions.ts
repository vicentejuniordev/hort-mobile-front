import { theme } from '@/shared/theme/tokens';

export function getTabBarOptions(bottomInset: number) {
  return {
    headerShown: false,
    tabBarStyle: {
      backgroundColor: theme.colors.primary,
      borderTopWidth: 0,
      height: 68 + Math.max(bottomInset, 16),
      paddingTop: 8,
      paddingBottom: Math.max(bottomInset, 16),
      paddingHorizontal: 12,
    },
    tabBarActiveTintColor: theme.colors.surface,
    tabBarInactiveTintColor: theme.colors.divider,
    tabBarLabelPosition: 'below-icon' as const,
    tabBarIconStyle: { width: 64, height: 32 },
    tabBarLabelStyle: {
      fontFamily: theme.fonts.medium,
      fontSize: 11,
      lineHeight: 16,
      marginTop: 4,
    },
    tabBarItemStyle: {
      backgroundColor: 'transparent',
      minHeight: 56,
    },
    tabBarHideOnKeyboard: true,
  };
}
