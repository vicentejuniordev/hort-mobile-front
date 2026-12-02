import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { catalogId, itemQuantity } from '@/features/catalog/presentation';
import { theme } from '@/shared/theme/tokens';
import { useSubscription } from '../hooks';
import { weekday } from '../presentation';
import {
  ReadFeedback,
  styles,
  SubscriptionPage,
  SubscriptionStatus,
} from '../components/SubscriptionUI';

export default function CustomerBasketScreen() {
  const params = useLocalSearchParams<{
    id?: string | string[];
    cestaId?: string | string[];
  }>();
  const id = catalogId(params.id);
  const basketId = catalogId(params.cestaId);
  const valid = id !== null && basketId !== null;
  const query = useSubscription(valid ? id : null);
  const data =
    query.failure && !query.failure.canRetry ? undefined : query.data;
  const schedule = data?.programacoes.find((entry) => entry.cesta === basketId);
  const basket =
    schedule && data?.plano_atual.cestas.find((entry) => entry.id === basketId);
  const retry = () => {
    if (!query.isFetching) void query.refetch({ cancelRefetch: false });
  };
  return (
    <SubscriptionPage back>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          valid ? (
            <RefreshControl refreshing={query.isRefetching} onRefresh={retry} />
          ) : undefined
        }
      >
        <Text accessibilityRole="header" style={styles.heading}>
          Minha cesta
        </Text>
        {!valid ? (
          <ReadFeedback message="Este link não identifica uma cesta válida." />
        ) : !data ? (
          <ReadFeedback
            loading={query.isPending}
            message={query.failure?.message ?? 'Carregando cesta…'}
            retry={query.failure?.canRetry ? retry : undefined}
          />
        ) : !schedule ? (
          <ReadFeedback message="Esta cesta não está programada nesta assinatura." />
        ) : (
          <>
            {query.failure && (
              <ReadFeedback
                message={query.failure.message}
                retry={query.failure.canRetry ? retry : undefined}
              />
            )}
            <View style={ui.card}>
              <View style={ui.heading}>
                <Text
                  accessibilityRole="header"
                  style={[styles.title, { flex: 1 }]}
                >
                  {basket?.nome ?? `Cesta #${basketId}`}
                </Text>
                <SubscriptionStatus status={data.status} />
              </View>
              <Text style={styles.text}>
                {data.status === 'ativa'
                  ? 'Programação semanal'
                  : 'Programação anterior'}{' '}
                · {weekday(schedule.dia_semana)}
              </Text>
              <Text style={styles.muted}>{data.plano_atual.nome}</Text>
            </View>
            <Text accessibilityRole="header" style={styles.heading}>
              Itens da cesta
            </Text>
            {!basket ? (
              <ReadFeedback message="Esta cesta não está mais na composição atual do plano." />
            ) : !basket.itens.length ? (
              <ReadFeedback message="O produtor ainda não informou itens nesta cesta." />
            ) : (
              <View style={ui.card}>
                {basket.itens.map((item) => (
                  <View key={item.id} style={ui.item}>
                    <Text style={[styles.text, { flex: 1 }]}>
                      {item.hortalica.name}
                    </Text>
                    <Text style={styles.text}>{itemQuantity(item)}</Text>
                  </View>
                ))}
              </View>
            )}
            <Text style={styles.muted}>
              Composição atual informada pelo produtor.
            </Text>
          </>
        )}
      </ScrollView>
    </SubscriptionPage>
  );
}
const ui = StyleSheet.create({
  card: {
    backgroundColor: '#F9F9F9',
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#AABCA2',
    gap: 12,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  item: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: theme.colors.divider,
  },
});
