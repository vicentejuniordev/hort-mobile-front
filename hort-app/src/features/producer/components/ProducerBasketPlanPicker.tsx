import { router } from 'expo-router';
import { FlatList, Modal, StyleSheet, Text, View } from 'react-native';
import { CatalogState } from '@/features/catalog/components/CatalogState';
import { usePlans } from '@/features/plans/hooks';
import { Button } from '@/shared/ui/Button';
import { theme } from '@/shared/theme/tokens';

export function ProducerBasketPlanPicker({ onClose }: { onClose: () => void }) {
  const query = usePlans('');
  const rows = query.failure && !query.failure.canRetry ? [] : query.plans;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card} accessibilityViewIsModal>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              Adicionar nova cesta
            </Text>
            <Text style={styles.text}>
              Escolha o plano que receberá a cesta.
            </Text>
          </View>
          <FlatList
            data={rows}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <Button
                compact
                label={`Adicionar cesta em ${item.nome}`}
                onPress={() => {
                  onClose();
                  router.push({
                    pathname: '/(produtor)/planos/[id]/cestas/nova',
                    params: { id: item.id },
                  });
                }}
              />
            )}
            ListEmptyComponent={
              <CatalogState
                loading={query.isPending}
                message={
                  query.isPending
                    ? 'Carregando planos…'
                    : (query.failure?.message ??
                      'Crie um plano para organizar suas cestas.')
                }
                action={
                  query.failure?.canRetry
                    ? {
                        label: 'Tentar novamente',
                        run: () => void query.refetch(),
                      }
                    : undefined
                }
              />
            }
            ListFooterComponent={
              query.hasNextPage ? (
                <Button
                  compact
                  label="Carregar mais planos"
                  loading={query.isFetching}
                  onPress={() => void query.loadMore()}
                />
              ) : query.failure && rows.length > 0 ? (
                <CatalogState
                  message={query.failure.message}
                  action={
                    query.failure.canRetry
                      ? {
                          label: 'Tentar novamente',
                          run: () => void query.refetch(),
                        }
                      : undefined
                  }
                />
              ) : undefined
            }
          />
          <View style={styles.footer}>
            {!query.isPending && !query.failure && !rows.length && (
              <Button
                label="Criar plano"
                onPress={() => {
                  onClose();
                  router.push('/(produtor)/planos/novo');
                }}
              />
            )}
            <Button label="Voltar" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: theme.colors.overlay,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '85%',
    alignSelf: 'center',
    borderRadius: 24,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden',
  },
  header: { padding: 24, paddingBottom: 12, gap: 8 },
  title: {
    fontFamily: theme.fonts.semibold,
    fontSize: 18,
    lineHeight: 28,
    color: theme.colors.heading,
  },
  text: {
    fontFamily: theme.fonts.regular,
    fontSize: 13,
    lineHeight: 20,
    color: theme.colors.textSecondary,
  },
  list: { paddingHorizontal: 24, paddingBottom: 12, gap: 12 },
  footer: { padding: 24, paddingTop: 12, gap: 12 },
});
