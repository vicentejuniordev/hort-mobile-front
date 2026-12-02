import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/tokens';
import { TabIcon } from '@/shared/ui/TabIcon';
export const unstable_settings = { anchor: 'catalogo' };
export default function Layout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.primary,
          borderTopWidth: 0,
          height: 68 + Math.max(insets.bottom, 16),
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 16),
          paddingHorizontal: 12,
        },
        tabBarActiveTintColor: theme.colors.surface,
        tabBarInactiveTintColor: '#E5EAE3',
        tabBarLabelPosition: 'below-icon',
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
      }}
    >
      <Tabs.Screen
        name="catalogo"
        options={{
          title: 'Início',
          tabBarButtonTestID: 'customer-home-tab',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon
              testID="customer-home-indicator"
              focused={focused}
              color={typeof color === 'string' ? color : theme.colors.surface}
              source={require('../../../assets/account/tab-home.svg')}
              width={22.1495}
              height={22.1495}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="assinaturas"
        options={{
          title: 'Cestas',
          tabBarAccessibilityLabel: 'Minhas cestas',
          tabBarButtonTestID: 'customer-baskets-tab',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon
              focused={focused}
              color={typeof color === 'string' ? color : theme.colors.surface}
              source={require('../../../assets/subscriptions/tab-basket.svg')}
              width={23.65}
              height={20}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="agenda"
        options={{
          title: 'Agenda',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon
              focused={focused}
              color={typeof color === 'string' ? color : theme.colors.surface}
              source={require('../../../assets/account/tab-calendar.svg')}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarButtonTestID: 'customer-profile-tab',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon
              focused={focused}
              color={typeof color === 'string' ? color : theme.colors.surface}
              source={require('../../../assets/account/tab-account.svg')}
              width={22.1495}
              height={22.1495}
            />
          ),
        }}
      />
    </Tabs>
  );
}
