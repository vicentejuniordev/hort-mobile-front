import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { theme } from '@/shared/theme/tokens';
import { CatalogState } from '../components/CatalogState';
import { FavoriteProducerButton } from '../components/FavoriteProducerButton';
import { ProducerPlanCard } from '../components/ProducerPlanCard';
import { PublicProductCard } from '../components/PublicProductCard';
import {
  DiscoveryFeedback,
  ProducerPage,
  producerStyles as shared,
} from '../components/ProducerUI';
import type { Producer } from '../discovery';
import { useCatalog } from '../hooks';
import { catalogFailure } from '../model';
import { catalogId } from '../presentation';
import { useProducer, usePublicProducts } from '../useDiscovery';

function Cover({ producer }: { producer: Producer }) {
  const [failed, setFailed] = useState(false);
  if (producer.foto_url && !failed)
    return (
      <Image
        source={{ uri: producer.foto_url }}
        contentFit="cover"
        style={styles.cover}
        onError={() => setFailed(true)}
        accessibilityLabel={`Foto de ${producer.nome}`}
      />
    );
  return (
    <View style={[styles.cover, styles.placeholder]}>
      <Image
        source={
          producer.tipo_estabelecimento === 'horta'
            ? require('../../../../assets/home/category-garden.svg')
            : require('../../../../assets/home/category-market.svg')
        }
        contentFit="contain"
        style={styles.placeholderIcon}
        accessible={false}
      />
    </View>
  );
}

export default function ProducerDetailScreen() {
  const { produtorId } = useLocalSearchParams<{
    produtorId?: string | string[];
  }>();
  const id = catalogId(produtorId);
  const query = useProducer(id);
  const failure = query.error ? catalogFailure(query.error) : null;
  const producer = failure && !failure.canRetry ? undefined : query.data;
  const catalog = useCatalog(
    { produtor: id ?? undefined },
    !!producer && id !== null,
  );
  const products = usePublicProducts(id, !!producer);
  const [favoriteError, setFavoriteError] = useState('');
  const { width, fontScale } = useWindowDimensions();
  const cardWidth = Math.min(
    fontScale > 1.3 ? 320 : 264,
    Math.min(width, 480) - 48,
  );
  const productFailure = products.error ? catalogFailure(products.error) : null;
  const productRows =
    productFailure && !productFailure.canRetry
      ? []
      : [
          ...new Map(
            (products.data?.pages ?? [])
              .flatMap((p) => p.results)
              .map((p) => [p.id, p]),
          ).values(),
        ];
  const offers =
    catalog.failure && !catalog.failure.canRetry ? [] : catalog.offers;
  const count = catalog.data?.pages[0]?.count;
  const retry = () => void query.refetch({ cancelRefetch: false });
  if (id === null)
    return (
      <ProducerPage>
        <CatalogState message="Este link não identifica uma horta válida." />
      </ProducerPage>
    );
  if (!producer)
    return (
      <ProducerPage>
        <DiscoveryFeedback
          pending={query.isPending}
          error={query.error}
          message="Horta indisponível."
          retry={retry}
        />
      </ProducerPage>
    );
  const garden = producer.tipo_estabelecimento === 'horta';
  return (
    <ProducerPage>
      <ScrollView
        contentContainerStyle={shared.content}
        refreshControl={
          <RefreshControl
            refreshing={
              query.isRefetching ||
              catalog.isRefetching ||
              products.isRefetching
            }
            onRefresh={() => {
              if (!query.isFetching) retry();
              if (!catalog.isFetching)
                void catalog.refetch({ cancelRefetch: false });
              if (!products.isFetching)
                void products.refetch({ cancelRefetch: false });
            }}
          />
        }
      >
        <View style={styles.identity}>
          <Cover
            key={`${producer.id}:${producer.foto_url}`}
            producer={producer}
          />
          <View style={styles.nameRow}>
            <Text accessibilityRole="header" style={styles.name}>
              {producer.nome}
            </Text>
            <FavoriteProducerButton
              producer={producer}
              rounded
              onError={setFavoriteError}
            />
          </View>
          <Text style={styles.location}>
            {[producer.cidade, producer.estado].filter(Boolean).join(' · ') ||
              (garden ? 'Horta local' : 'Hortifrúti local')}
            {producer.organico ? ' · Orgânicos' : ''}
          </Text>
          {!!favoriteError && (
            <Text accessibilityRole="alert" style={shared.error}>
              {favoriteError}
            </Text>
          )}
        </View>
        {query.error && (
          <DiscoveryFeedback error={query.error} message="" retry={retry} />
        )}
        <View>
          <View style={shared.sectionHeading}>
            <Text accessibilityRole="header" style={shared.title}>
              {garden ? 'Planos da horta' : 'Planos do hortifrúti'}
            </Text>
            {count !== undefined && (
              <Text style={shared.secondary}>
                {count} {count === 1 ? 'opção' : 'opções'}
              </Text>
            )}
          </View>
          <Text style={[shared.secondary, shared.description]}>
            Escolha a frequência que combina com você.
          </Text>
          {!!offers.length && (
            <FlatList
              horizontal
              data={offers}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <ProducerPlanCard offer={item} width={cardWidth} />
              )}
              ItemSeparatorComponent={() => <View style={shared.gap} />}
              contentContainerStyle={shared.carousel}
              showsHorizontalScrollIndicator={false}
            />
          )}
          {(catalog.isPending || catalog.error || !offers.length) && (
            <DiscoveryFeedback
              pending={catalog.isPending}
              error={catalog.error}
              message="Ainda não há planos disponíveis."
              retry={() => void catalog.refetch({ cancelRefetch: false })}
            />
          )}
          {catalog.hasNextPage && !catalog.error && (
            <CatalogState
              loading={catalog.isFetchingNextPage}
              message="Há mais planos disponíveis."
              action={{
                label: 'Carregar mais planos',
                run: () => void catalog.loadMore(),
              }}
            />
          )}
        </View>
        <View>
          <View style={shared.sectionHeading}>
            <Text accessibilityRole="header" style={shared.title}>
              {garden ? 'Produtos da horta' : 'Produtos do hortifrúti'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ver todos os produtos"
              onPress={() =>
                router.push({
                  pathname: '/(cliente)/catalogo/hortas/[produtorId]/produtos',
                  params: { produtorId: String(id) },
                })
              }
              style={shared.link}
            >
              <Text style={shared.linkText}>Ver todos</Text>
            </Pressable>
          </View>
          {!!productRows.length && (
            <FlatList
              horizontal
              data={productRows}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <PublicProductCard product={item} producerId={id} />
              )}
              ItemSeparatorComponent={() => <View style={shared.gap} />}
              contentContainerStyle={shared.carousel}
              showsHorizontalScrollIndicator={false}
            />
          )}
          {(products.isPending || products.error || !productRows.length) && (
            <DiscoveryFeedback
              pending={products.isPending}
              error={products.error}
              message="Ainda não há produtos disponíveis."
              retry={() => void products.refetch({ cancelRefetch: false })}
            />
          )}
        </View>
      </ScrollView>
    </ProducerPage>
  );
}

const styles = StyleSheet.create({
  identity: { paddingHorizontal: 24, gap: 8 },
  cover: { width: '100%', height: 128, borderRadius: 20, marginBottom: 8 },
  placeholder: {
    backgroundColor: theme.colors.successBackground,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderIcon: { width: 48, height: 48 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
  },
  name: {
    flex: 1,
    fontFamily: theme.fonts.semibold,
    fontSize: 20,
    lineHeight: 28,
    color: theme.colors.heading,
  },
  location: {
    fontFamily: theme.fonts.regular,
    fontSize: 13,
    lineHeight: 20,
    color: theme.colors.textSecondary,
  },
});
