import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/tokens';
import { DiscoveryFeedback } from '../components/ProducerUI';
import {
  productArtwork,
  publicProductUnit,
} from '../components/PublicProductCard';
import { CatalogState } from '../components/CatalogState';
import { catalogFailure } from '../model';
import { catalogId, offerMoney } from '../presentation';
import { usePublicProduct } from '../useDiscovery';

export default function PublicProductScreen() {
  const params = useLocalSearchParams<{
    produtorId?: string | string[];
    produtoId?: string | string[];
  }>();
  const producer = catalogId(params.produtorId);
  const id = catalogId(params.produtoId);
  const query = usePublicProduct(producer, id);
  const failure = query.error ? catalogFailure(query.error) : null;
  const product = failure && !failure.canRetry ? undefined : query.data;
  const close = () =>
    router.canGoBack()
      ? router.back()
      : router.replace(
          producer
            ? {
                pathname: '/(cliente)/catalogo/hortas/[produtorId]',
                params: { produtorId: String(producer) },
              }
            : '/(cliente)/catalogo',
        );
  return (
    <SafeAreaView style={styles.overlay} accessibilityViewIsModal>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fechar detalhe do produto"
            onPress={close}
            style={styles.close}
          >
            <Text style={styles.link}>Fechar</Text>
          </Pressable>
          {producer === null || id === null ? (
            <CatalogState message="Este link não identifica um produto válido." />
          ) : !product ? (
            <DiscoveryFeedback
              pending={query.isPending}
              error={query.error}
              message="Produto indisponível."
              retry={() => void query.refetch({ cancelRefetch: false })}
            />
          ) : (
            <>
              <View style={styles.imageWell}>
                <Image
                  source={productArtwork(product.name)}
                  contentFit="contain"
                  style={styles.image}
                  accessible={false}
                />
              </View>
              <Text accessibilityRole="header" style={styles.title}>
                {product.name}
              </Text>
              <Text style={styles.price}>
                {offerMoney(product.price)}
                <Text style={styles.unit}>
                  {' '}
                  /{publicProductUnit(product.unit)}
                </Text>
              </Text>
              <Text style={styles.description}>
                {product.description ||
                  'O produtor ainda não informou uma descrição para este produto.'}
              </Text>
              {query.error && (
                <DiscoveryFeedback
                  error={query.error}
                  message=""
                  retry={() => void query.refetch({ cancelRefetch: false })}
                />
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: theme.colors.overlay },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    padding: 20,
    borderRadius: 24,
    backgroundColor: theme.colors.surface,
    gap: 16,
  },
  close: {
    minHeight: 44,
    minWidth: 48,
    alignSelf: 'flex-end',
    justifyContent: 'center',
  },
  link: {
    fontFamily: theme.fonts.medium,
    fontSize: 14,
    color: theme.colors.primary,
  },
  imageWell: {
    backgroundColor: theme.colors.successBackground,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  image: { width: 132, height: 90 },
  title: {
    fontFamily: theme.fonts.semibold,
    fontSize: 20,
    lineHeight: 28,
    color: theme.colors.heading,
  },
  price: {
    fontFamily: theme.fonts.semibold,
    fontSize: 24,
    lineHeight: 34,
    color: theme.colors.primary,
  },
  unit: { fontFamily: theme.fonts.regular, fontSize: 14 },
  description: {
    fontFamily: theme.fonts.regular,
    fontSize: 14,
    lineHeight: 22,
    color: theme.colors.textSecondary,
  },
});
