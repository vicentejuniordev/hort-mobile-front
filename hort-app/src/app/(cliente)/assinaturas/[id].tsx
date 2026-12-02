import { Redirect, useLocalSearchParams } from 'expo-router';
export default function SubscriptionRedirect() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return (
    <Redirect
      href={{
        pathname: '/(cliente)/perfil/assinaturas/[id]',
        params: { id: id ?? 'invalid' },
      }}
    />
  );
}
