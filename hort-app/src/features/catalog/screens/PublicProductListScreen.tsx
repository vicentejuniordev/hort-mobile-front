import { useLocalSearchParams } from 'expo-router';
import { FlatList, Text, useWindowDimensions } from 'react-native';
import { CatalogState } from '../components/CatalogState';
import { PublicProductCard } from '../components/PublicProductCard';
import {
  DiscoveryFeedback,
  ProducerPage,
  producerStyles as styles,
} from '../components/ProducerUI';
import { catalogFailure } from '../model';
import { catalogId } from '../presentation';
import { usePublicProducts } from '../useDiscovery';

export default function PublicProductListScreen() {
  const { produtorId } = useLocalSearchParams<{
    produtorId?: string | string[];
  }>();
  const id = catalogId(produtorId);
  const query = usePublicProducts(id);
  const { width, fontScale } = useWindowDimensions();
  const columns = fontScale > 1.3 ? 1 : 2;
  const cardWidth = (Math.min(width, 480) - 48 - (columns - 1) * 12) / columns;
  const failure = query.error ? catalogFailure(query.error) : null;
  const rows =
    failure && !failure.canRetry
      ? []
      : [
          ...new Map(
            (query.data?.pages ?? [])
              .flatMap((p) => p.results)
              .map((p) => [p.id, p]),
          ).values(),
        ];
  if (id === null)
    return (
      <ProducerPage>
        <CatalogState message="Este link não identifica uma horta válida." />
      </ProducerPage>
    );
  return (
    <ProducerPage>
      <FlatList
        testID="producer-products-list"
        key={columns}
        data={rows}
        numColumns={columns}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <PublicProductCard product={item} producerId={id} width={cardWidth} />
        )}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingBottom: 24,
          gap: 12,
        }}
        columnWrapperStyle={columns === 2 ? { gap: 12 } : undefined}
        ListHeaderComponent={
          <Text
            accessibilityRole="header"
            style={[styles.title, { marginBottom: 12 }]}
          >
            Produtos da horta
          </Text>
        }
        refreshing={query.isRefetching}
        onRefresh={() => {
          if (!query.isFetching) void query.refetch({ cancelRefetch: false });
        }}
        ListEmptyComponent={
          <DiscoveryFeedback
            pending={query.isPending}
            error={query.error}
            message="Ainda não há produtos disponíveis."
            retry={() => void query.refetch({ cancelRefetch: false })}
          />
        }
        ListFooterComponent={
          rows.length ? (
            query.error ? (
              <DiscoveryFeedback
                error={query.error}
                message=""
                retry={() =>
                  void (query.isFetchNextPageError
                    ? query.fetchNextPage({ cancelRefetch: false })
                    : query.refetch({ cancelRefetch: false }))
                }
              />
            ) : query.hasNextPage ? (
              <CatalogState
                loading={query.isFetchingNextPage}
                message="Há mais produtos disponíveis."
                action={{
                  label: 'Carregar mais produtos',
                  run: () => {
                    if (!query.isFetching)
                      void query.fetchNextPage({ cancelRefetch: false });
                  },
                }}
              />
            ) : undefined
          ) : undefined
        }
      />
    </ProducerPage>
  );
}
