import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { accountStyles } from './AccountPage';
import { theme } from '@/shared/theme/tokens';

export function DeletionLink() {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/excluir-conta')}
      style={accountStyles.link}
    >
      <Text style={[accountStyles.linkText, { color: theme.colors.error }]}>
        Excluir minha conta
      </Text>
    </Pressable>
  );
}
