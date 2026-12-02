import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountHeader } from '@/features/account/components/AccountHeader';
import { theme } from '@/shared/theme/tokens';
import { CatalogState } from './CatalogState';
import { catalogFailure } from '../model';

export function ProducerPage({ children }: PropsWithChildren) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <View style={styles.page}>
        <AccountHeader fallback="/(cliente)/catalogo" />
        {children}
      </View>
    </SafeAreaView>
  );
}

export function DiscoveryFeedback({
  pending = false,
  error,
  message,
  retry,
}: {
  pending?: boolean;
  error?: unknown;
  message: string;
  retry: () => void;
}) {
  const failure = error ? catalogFailure(error) : null;
  return (
    <CatalogState
      loading={pending}
      message={
        pending
          ? 'Carregando…'
          : failure
            ? failure.kind === 'auth'
              ? 'Entre novamente para consultar este estabelecimento.'
              : failure.kind === 'missing'
                ? 'Este estabelecimento ou produto não está mais disponível.'
                : failure.kind === 'forbidden'
                  ? 'Sua conta não tem acesso a este conteúdo.'
                  : 'Não foi possível carregar os dados. Verifique sua conexão e tente novamente.'
            : message
      }
      action={
        !pending && failure?.canRetry
          ? { label: 'Tentar novamente', run: retry }
          : undefined
      }
    />
  );
}

export const producerStyles = StyleSheet.create({
  content: { paddingBottom: 24, gap: 24 },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 24,
  },
  title: {
    fontFamily: theme.fonts.semibold,
    fontSize: 18,
    lineHeight: 27,
    color: theme.colors.heading,
    flexShrink: 1,
  },
  secondary: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.textSecondary,
  },
  description: { paddingHorizontal: 24, marginTop: 4, marginBottom: 16 },
  link: {
    minWidth: 48,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  linkText: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    color: theme.colors.primary,
  },
  carousel: { paddingHorizontal: 24, alignItems: 'stretch' },
  gap: { width: 12 },
  pressed: { opacity: 0.65 },
  error: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.error,
  },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.profileBackground },
  page: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
});
