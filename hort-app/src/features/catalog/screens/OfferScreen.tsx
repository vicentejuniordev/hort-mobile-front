import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/tokens';
import { CatalogState } from '../components/CatalogState';
import { useCatalogOffer } from '../hooks';
import { planFrequency, planPalette } from '../planAppearance';
import {
  basketCount,
  catalogId,
  findBasket,
  itemQuantity,
  offerMoney,
} from '../presentation';

export default function OfferScreen() {
  const params = useLocalSearchParams<{
    id?: string | string[];
    cestaId?: string | string[];
  }>();
  const id = catalogId(params.id);
  const basketId = catalogId(params.cestaId);
  const query = useCatalogOffer(id ?? 0);
  const offer =
    query.failure && !query.failure.canRetry ? undefined : query.data;
  const basket = offer && findBasket(offer, basketId);
  const palette = planPalette(offer?.id ?? 1);
  const basketPage = params.cestaId !== undefined;
  const close = () => {
    if (basketPage && id !== null) {
      router.dismissTo({
        pathname: '/(cliente)/catalogo/[id]',
        params: { id: String(id) },
      });
    } else if (router.canGoBack()) router.back();
    else router.replace('/(cliente)/catalogo');
  };
  const retry = () => void query.refetch({ cancelRefetch: false });
  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      style={styles.overlay}
      accessibilityViewIsModal
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <Pressable
          testID="plan-modal-backdrop"
          accessible={false}
          focusable={false}
          onPress={close}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.container}>
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.background,
                borderColor: palette.border,
              },
            ]}
          >
            <View
              accessible={false}
              style={[styles.accent, { backgroundColor: palette.accent }]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                basketPage ? 'Voltar ao plano' : 'Fechar detalhe do plano'
              }
              onPress={close}
              style={({ pressed }) => [
                styles.close,
                pressed && { opacity: 0.6 },
              ]}
            >
              <Text accessible={false} style={styles.closeText}>
                ×
              </Text>
            </Pressable>
            {id === null || (basketPage && basketId === null) ? (
              <CatalogState message="Este link não identifica uma oferta ou cesta válida." />
            ) : !offer ? (
              <CatalogState
                loading={query.isPending}
                message={
                  query.isPending
                    ? 'Carregando plano…'
                    : (query.failure?.message ?? 'Oferta indisponível.')
                }
                action={
                  query.failure?.canRetry
                    ? { label: 'Tentar novamente', run: retry }
                    : undefined
                }
              />
            ) : basketPage && !basket ? (
              <CatalogState message="Esta cesta não está mais disponível nesta oferta." />
            ) : (
              <>
                <View style={styles.heading}>
                  <Text accessibilityRole="header" style={styles.title}>
                    {basketPage && basket ? basket.nome : offer.nome}
                  </Text>
                </View>
                <Text style={styles.description}>
                  {basketPage ? offer.nome : offer.categoria}
                </Text>
                {!basketPage && (
                  <View
                    style={[styles.pricePanel, { borderColor: palette.border }]}
                  >
                    <Text style={styles.priceLabel}>Valor do plano</Text>
                    <Text style={[styles.price, { color: palette.accent }]}>
                      {offerMoney(offer.valor)}
                    </Text>
                  </View>
                )}
                {query.failure && (
                  <CatalogState
                    message={`Os dados exibidos podem estar desatualizados. ${query.failure.message}`}
                    action={{ label: 'Tentar novamente', run: retry }}
                  />
                )}
                {query.isRefetching && (
                  <CatalogState loading message="Atualizando oferta…" />
                )}
                {basketPage && basket ? (
                  <View style={styles.composition}>
                    <Text style={styles.section}>Composição da cesta</Text>
                    {basket.itens.length ? (
                      basket.itens.map((item) => (
                        <View key={item.id} style={styles.item}>
                          <Text style={styles.itemName}>
                            {item.hortalica.name}
                          </Text>
                          <Text style={styles.quantity}>
                            {itemQuantity(item)}
                          </Text>
                        </View>
                      ))
                    ) : (
                      <Text style={styles.description}>
                        Esta cesta ainda não tem itens informados.
                      </Text>
                    )}
                  </View>
                ) : (
                  <>
                    <View style={styles.facts}>
                      <Fact
                        text={basketCount(offer)}
                        color={palette.accent}
                        background={palette.badge}
                      />
                      <Fact
                        text={planFrequency(offer.periodicidade_semanal)}
                        color={palette.accent}
                        background={palette.badge}
                      />
                    </View>
                    <Text style={styles.section}>Cestas do plano</Text>
                    {offer.cestas.length ? (
                      offer.cestas.map((item) => (
                        <Pressable
                          key={item.id}
                          accessibilityRole="button"
                          accessibilityLabel={`Ver composição de ${item.nome}`}
                          onPress={() =>
                            router.push({
                              pathname:
                                '/(cliente)/catalogo/[id]/cestas/[cestaId]',
                              params: {
                                id: String(offer.id),
                                cestaId: String(item.id),
                              },
                            })
                          }
                          style={({ pressed }) => [
                            styles.basket,
                            pressed && { opacity: 0.6 },
                          ]}
                        >
                          <Text style={styles.itemName}>{item.nome}</Text>
                          <Text style={styles.basketLink}>Ver composição</Text>
                        </Pressable>
                      ))
                    ) : (
                      <Text style={styles.description}>
                        Este plano ainda não tem cestas informadas.
                      </Text>
                    )}
                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        router.push({
                          pathname: '/(cliente)/assinaturas/contratar',
                          params: { plano: offer.id },
                        })
                      }
                      style={({ pressed }) => [
                        styles.subscribeTarget,
                        pressed && { opacity: 0.7 },
                      ]}
                    >
                      <View
                        style={[
                          styles.subscribe,
                          { backgroundColor: palette.accent },
                        ]}
                      >
                        <Text style={styles.subscribeText}>Assinar Plano</Text>
                      </View>
                    </Pressable>
                  </>
                )}
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
function Fact({
  text,
  color,
  background,
}: {
  text: string;
  color: string;
  background: string;
}) {
  return (
    <View style={[styles.fact, { backgroundColor: background }]}>
      <Text style={[styles.factText, { color }]}>{text}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: theme.colors.overlay },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  container: { width: '100%', maxWidth: 336, alignSelf: 'center' },
  close: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    right: 6,
    top: 6,
    borderRadius: 22,
  },
  closeText: {
    fontFamily: theme.fonts.regular,
    fontSize: 30,
    lineHeight: 38,
    color: theme.colors.heading,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: '#AABCA2',
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 20,
  },
  accent: {
    position: 'absolute',
    width: 40,
    height: 5,
    borderRadius: 3,
    top: 24,
    alignSelf: 'center',
  },
  heading: { marginBottom: 4 },
  title: {
    fontFamily: theme.fonts.semibold,
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: 0,
    color: '#1E1E1E',
    textAlign: 'center',
    flexShrink: 1,
    includeFontPadding: false,
  },
  description: {
    marginHorizontal: 0,
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: 4,
    includeFontPadding: false,
  },
  pricePanel: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 18,
    backgroundColor: theme.colors.surface,
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginTop: 12,
    marginBottom: 10,
    alignItems: 'center',
    gap: 2,
  },
  priceLabel: {
    fontFamily: theme.fonts.regular,
    fontSize: 13,
    lineHeight: 20,
    color: theme.colors.textSecondary,
  },
  price: { fontFamily: theme.fonts.semibold, fontSize: 30, lineHeight: 42 },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 4,
  },
  fact: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 },
  factText: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.heading,
    flexShrink: 1,
    includeFontPadding: false,
  },
  section: {
    fontFamily: theme.fonts.semibold,
    fontSize: 14,
    lineHeight: 21,
    color: '#1E1E1E',
    marginTop: 10,
    marginBottom: 8,
  },
  basket: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 10,
    marginBottom: 6,
    gap: 4,
  },
  itemName: {
    fontFamily: theme.fonts.medium,
    fontSize: 14,
    lineHeight: 22,
    color: '#1E1E1E',
    flexShrink: 1,
  },
  basketLink: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.primary,
    textDecorationLine: 'underline',
  },
  subscribeTarget: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  subscribe: {
    width: '100%',
    maxWidth: '100%',
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
    borderRadius: 24,
    backgroundColor: theme.colors.primary,
  },
  subscribeText: {
    fontFamily: theme.fonts.medium,
    fontSize: 15,
    lineHeight: 19,
    color: '#FFFFFF',
    includeFontPadding: false,
  },
  composition: { gap: 4 },
  item: {
    borderTopWidth: 1,
    borderColor: '#AABCA2',
    paddingVertical: 12,
    gap: 4,
  },
  quantity: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.primary,
  },
});
