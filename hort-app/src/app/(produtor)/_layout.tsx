import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/tokens';
import { TabIcon } from '@/shared/ui/TabIcon';
import { getTabBarOptions } from '@/shared/ui/tabBarOptions';
export const unstable_settings = { anchor: 'resumo' };
const icons = {
  resumo: {
    source: require('../../../assets/account/tab-home.svg'),
    width: 22.1495,
    height: 22.1495,
  },
  produtos: {
    source: require('../../../assets/producer-account/tab-products.svg'),
    width: 28,
    height: 22.2077,
  },
  planos: {
    source: require('../../../assets/account/subscriptions.svg'),
    width: 24,
    height: 24,
  },
  perfil: {
    source: require('../../../assets/account/tab-account.svg'),
    width: 22.1495,
    height: 22.1495,
  },
};
export default function Layout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={getTabBarOptions(insets.bottom)}
    >
      {(['resumo', 'produtos', 'planos', 'perfil'] as const).map((name) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: {
              resumo: 'Início',
              produtos: 'Produtos',
              planos: 'Planos',
              perfil: 'Perfil',
            }[name],
            tabBarAccessibilityLabel: {
              resumo: 'Resumo do produtor',
              produtos: 'Produtos',
              planos: 'Planos',
              perfil: 'Conta do produtor',
            }[name],
            tabBarButtonTestID: `producer-${name}-tab`,
            tabBarIcon: ({ focused, color }) => (
              <TabIcon
                testID={`producer-${name}-indicator`}
                focused={focused}
                color={typeof color === 'string' ? color : theme.colors.surface}
                source={icons[name].source}
                width={icons[name].width}
                height={icons[name].height}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
