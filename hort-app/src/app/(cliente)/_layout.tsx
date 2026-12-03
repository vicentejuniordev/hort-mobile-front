import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/tokens';
import { TabIcon } from '@/shared/ui/TabIcon';
import { getTabBarOptions } from '@/shared/ui/tabBarOptions';
export const unstable_settings = { anchor: 'catalogo' };
export default function Layout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      backBehavior="history"
      screenOptions={getTabBarOptions(insets.bottom)}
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
