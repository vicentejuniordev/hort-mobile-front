import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountHeader } from '@/features/account/components/AccountHeader';
import { Button } from '@/shared/ui/Button';
import { theme } from '@/shared/theme/tokens';
import { useSubscriptions } from '../hooks';
import { orderedSchedules, weekday } from '../presentation';
import { ReadFeedback, ReadFooter } from '../components/SubscriptionUI';

export default function SubscriptionListScreen() {
  const query = useSubscriptions({ ordering: 'status' });
  const subscriptions =
    query.failure && !query.failure.canRetry ? [] : query.subscriptions;
  const rows = subscriptions.flatMap((subscription) =>
    orderedSchedules(subscription).map((schedule) => ({
      subscription,
      schedule,
      basket: subscription.plano_atual.cestas.find(
        (basket) => basket.id === schedule.cesta,
      ),
    })),
  );
  const retry = () => {
    if (!query.isFetching) void query.refetch({ cancelRefetch: false });
  };
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
      <View style={ui.page}>
        <AccountHeader fallback="/(cliente)/catalogo" />
        <FlatList
          testID="customer-baskets-list"
          data={rows}
          keyExtractor={({ subscription, schedule }) =>
            `${subscription.id}:${schedule.id}`
          }
          contentContainerStyle={ui.content}
          refreshing={query.isRefetching && !query.isFetchingNextPage}
          onRefresh={retry}
          ListHeaderComponent={
            <View style={ui.header}>
              <Text accessibilityRole="header" style={ui.heading}>
                Minhas Cestas
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Atualizar cestas"
                accessibilityState={{
                  disabled: query.isFetching,
                  busy: query.isFetching,
                }}
                disabled={query.isFetching}
                onPress={retry}
                style={ui.refresh}
              >
                <Image
                  source={require('../../../../assets/baskets/refresh.svg')}
                  style={ui.refreshIcon}
                  accessible={false}
                />
              </Pressable>
            </View>
          }
          ListEmptyComponent={
            <View style={ui.empty}>
              <ReadFeedback
                loading={query.isPending}
                message={
                  query.isPending
                    ? 'Carregando cestas…'
                    : (query.failure?.message ??
                      (query.hasNextPage
                        ? 'Não há cestas nesta página. Carregue mais para continuar.'
                        : 'Você ainda não tem cestas programadas.'))
                }
                retry={
                  query.failure?.canRetry && !query.isFetching
                    ? retry
                    : undefined
                }
              />
              {!query.isPending && !query.failure && (
                <Button
                  compact
                  label={
                    subscriptions.length
                      ? 'Consultar minhas assinaturas'
                      : 'Explorar planos'
                  }
                  onPress={() =>
                    router.push(
                      subscriptions.length
                        ? '/(cliente)/perfil/assinaturas'
                        : '/(cliente)/catalogo',
                    )
                  }
                />
              )}
            </View>
          }
          renderItem={({ item: { subscription, schedule, basket } }) => (
            <View
              testID={`customer-basket-${subscription.id}-${schedule.cesta}`}
              style={ui.card}
            >
              <View style={ui.cardHeader}>
                <Image
                  source={require('../../../../assets/auth/produce-basket.png')}
                  style={ui.basketIcon}
                  accessible={false}
                />
                <Text style={ui.name}>
                  {basket?.nome ?? `Cesta #${schedule.cesta}`}
                </Text>
                <Text
                  style={[
                    ui.status,
                    subscription.status === 'cancelada' && ui.cancelled,
                  ]}
                >
                  {subscription.status === 'ativa' ? 'Ativa' : 'Cancelada'}
                </Text>
              </View>
              <View style={ui.divider}>
                <Image
                  source={require('../../../../assets/baskets/divider.svg')}
                  style={ui.dividerImage}
                  accessible={false}
                />
              </View>
              <Text style={ui.text}>
                🚚{' '}
                <Text style={ui.muted}>
                  {subscription.status === 'ativa'
                    ? 'Programação'
                    : 'Histórico'}
                </Text>{' '}
                · {weekday(schedule.dia_semana)}
              </Text>
              <Text style={ui.itemCount}>
                🥦{' '}
                {basket
                  ? `${basket.itens.length} ${basket.itens.length === 1 ? 'item' : 'itens'} na cesta`
                  : 'Composição indisponível'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ver cesta ${basket?.nome ?? schedule.cesta}, ${weekday(schedule.dia_semana)}`}
                onPress={() =>
                  router.push({
                    pathname: '/(cliente)/assinaturas/[id]/cestas/[cestaId]',
                    params: {
                      id: String(subscription.id),
                      cestaId: String(schedule.cesta),
                    },
                  })
                }
                style={({ pressed }) => [
                  ui.button,
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Text style={ui.buttonText}>Ver cesta</Text>
              </Pressable>
            </View>
          )}
          ListFooterComponent={
            <ReadFooter
              failure={query.failure}
              hasData={rows.length > 0}
              fetching={query.isFetching}
              hasNextPage={!!query.hasNextPage}
              retry={() => {
                if (query.isFetchNextPageError) void query.loadMore();
                else retry();
              }}
              loadMore={() => void query.loadMore()}
            />
          }
        />
      </View>
    </SafeAreaView>
  );
}
const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.surface },
  page: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
  content: { paddingHorizontal: 24, paddingBottom: 24, gap: 16, flexGrow: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginLeft: 12,
    height: 24,
  },
  heading: {
    fontFamily: theme.fonts.semibold,
    fontSize: 15,
    lineHeight: 23,
    color: '#1B5E20',
  },
  refresh: {
    position: 'absolute',
    right: 0,
    top: -10,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshIcon: { width: 21, height: 18 },
  empty: { gap: 16 },
  card: {
    width: '100%',
    maxWidth: 315,
    alignSelf: 'center',
    padding: 16,
    gap: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#AABCA2',
    backgroundColor: '#F9F9F9',
    boxShadow: '0px 3px 3px rgba(0,0,0,0.15)',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  basketIcon: { width: 32, height: 32 },
  name: {
    fontFamily: theme.fonts.semibold,
    fontSize: 17,
    lineHeight: 26,
    color: '#3F3F3F',
    flex: 1,
  },
  status: {
    fontFamily: theme.fonts.semibold,
    fontSize: 10,
    lineHeight: 16,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
    overflow: 'hidden',
    color: theme.colors.surface,
    backgroundColor: theme.colors.primary,
  },
  cancelled: { backgroundColor: theme.colors.error },
  divider: { height: 1, overflow: 'hidden' },
  dividerImage: { width: 277, height: 1 },
  text: {
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    lineHeight: 21,
    color: theme.colors.label,
  },
  muted: { color: theme.colors.textSecondary },
  itemCount: {
    fontFamily: theme.fonts.semibold,
    fontSize: 13,
    lineHeight: 21,
    color: theme.colors.label,
  },
  button: {
    minHeight: 44,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  buttonText: {
    fontFamily: theme.fonts.semibold,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.surface,
  },
});
