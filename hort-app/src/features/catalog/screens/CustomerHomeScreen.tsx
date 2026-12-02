import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountHeader } from '@/features/account/components/AccountHeader';
import { theme } from '@/shared/theme/tokens';
import { CatalogState } from '../components/CatalogState';
import { ProducerRow } from '../components/ProducerRow';
import { catalogFailure } from '../model';
import type { DiscoveryPage, Producer } from '../discovery';
import { useDiscovery, useHomeAddress } from '../useDiscovery';

const categories = [
  {
    key: 'horta',
    label: 'Hortas',
    icon: require('../../../../assets/home/category-garden.svg'),
    width: 13,
    height: 13,
  },
  {
    key: 'hortifruti',
    label: 'Hortifrútis',
    icon: require('../../../../assets/home/category-market.svg'),
    width: 18,
    height: 18,
  },
  {
    key: 'organico',
    label: 'Orgânicos',
    icon: require('../../../../assets/home/category-organic.svg'),
    width: 20,
    height: 20,
  },
] as const;
type Category = (typeof categories)[number]['key'] | 'all';
const producers = (pages?: DiscoveryPage[]) => [
  ...new Map(
    (pages ?? []).flatMap((p) => p.results).map((p) => [p.id, p]),
  ).values(),
];

export default function CustomerHomeScreen() {
  const [category, setCategory] = useState<Category>('all');
  const address = useHomeAddress();
  const location = address.data?.results[0];
  const filters = {
    cidade: location?.cidade,
    estado: location?.estado,
    organico: category === 'organico' || undefined,
  };
  const ready = !address.isPending;
  const gardens = useDiscovery(
    { ...filters, tipo: 'horta' },
    ready && category !== 'hortifruti',
  );
  const markets = useDiscovery(
    { ...filters, tipo: 'hortifruti' },
    ready && category !== 'horta',
  );
  const gardenRows = useMemo(
    () => producers(gardens.data?.pages),
    [gardens.data],
  );
  const marketRows = useMemo(
    () => producers(markets.data?.pages),
    [markets.data],
  );
  const sections = [
    ...(category !== 'hortifruti'
      ? [
          {
            key: 'horta',
            title: location ? 'Hortas perto de você' : 'Hortas para conhecer',
            data: gardenRows,
            query: gardens,
          },
        ]
      : []),
    ...(category !== 'horta'
      ? [
          {
            key: 'hortifruti',
            title: location
              ? 'Hortifrútis perto de você'
              : 'Hortifrútis para conhecer',
            data: marketRows,
            query: markets,
          },
        ]
      : []),
  ];
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <SectionList
        style={styles.page}
        sections={sections}
        keyExtractor={(item: Producer) => String(item.id)}
        renderItem={({ item }) => <ProducerRow producer={item} />}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.content}
        refreshing={gardens.isRefetching || markets.isRefetching}
        onRefresh={() => {
          if (category !== 'hortifruti' && !gardens.isFetching)
            void gardens.refetch();
          if (category !== 'horta' && !markets.isFetching)
            void markets.refetch();
          if (address.isError) void address.refetch();
        }}
        ListHeaderComponent={
          <>
            <View>
              <AccountHeader back={false} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Abrir meu perfil"
                onPress={() => router.push('/(cliente)/perfil')}
                style={styles.avatarTarget}
              >
                <Image
                  source={require('../../../../assets/home/avatar.png')}
                  style={styles.avatar}
                  accessible={false}
                />
              </Pressable>
            </View>
            <View style={styles.toolbar}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Gerenciar meus endereços"
                onPress={() => router.push('/enderecos')}
                style={styles.address}
              >
                <Text numberOfLines={2} style={styles.addressText}>
                  {address.isPending
                    ? 'Carregando endereço…'
                    : location?.rua || 'Escolha seu endereço'}
                </Text>
                <Image
                  source={require('../../../../assets/home/address-chevron.svg')}
                  style={styles.chevron}
                  contentFit="contain"
                  accessible={false}
                />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ver minha agenda de entregas"
                onPress={() => router.push('/(cliente)/agenda')}
                style={styles.action}
              >
                <Image
                  source={require('../../../../assets/home/notification.svg')}
                  style={styles.actionIcon}
                  contentFit="contain"
                  accessible={false}
                />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ver minhas assinaturas"
                onPress={() => router.push('/(cliente)/assinaturas')}
                style={styles.action}
              >
                <Image
                  source={require('../../../../assets/home/cart.svg')}
                  style={styles.actionIcon}
                  contentFit="contain"
                  accessible={false}
                />
              </Pressable>
            </View>
            {address.isError && (
              <Text accessibilityRole="alert" style={styles.locationNotice}>
                Não foi possível consultar seu endereço. Exibindo todas as
                cidades.
              </Text>
            )}
            <View style={styles.categories}>
              {categories.map((item) => (
                <Pressable
                  key={item.key}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected: category === item.key }}
                  onPress={() =>
                    setCategory((current) =>
                      current === item.key ? 'all' : item.key,
                    )
                  }
                  style={({ pressed }) => [
                    styles.category,
                    category === item.key && styles.categorySelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.categoryIcon}>
                    <Image
                      source={item.icon}
                      style={{ width: item.width, height: item.height }}
                      contentFit="contain"
                      accessible={false}
                    />
                  </View>
                  <Text style={styles.categoryLabel}>{item.label}</Text>
                </Pressable>
              ))}
            </View>
          </>
        }
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            {section.title}
          </Text>
        )}
        renderSectionFooter={({ section }) => {
          const query = section.query;
          const failure = query.error ? catalogFailure(query.error) : null;
          if (address.isPending || query.isPending)
            return (
              <CatalogState loading message="Buscando estabelecimentos…" />
            );
          if (failure)
            return (
              <CatalogState
                message={failure.message.replace('planos', 'estabelecimentos')}
                action={
                  failure.canRetry
                    ? {
                        label: 'Tentar novamente',
                        run: () => void query.refetch(),
                      }
                    : undefined
                }
              />
            );
          if (!section.data.length)
            return (
              <CatalogState
                message={
                  location
                    ? 'Ainda não há estabelecimentos com planos disponíveis nessa cidade.'
                    : 'Ainda não há estabelecimentos com planos disponíveis.'
                }
              />
            );
          if (query.isFetchingNextPage)
            return (
              <CatalogState
                loading
                message="Carregando mais estabelecimentos…"
              />
            );
          if (query.hasNextPage)
            return (
              <CatalogState
                message="Há mais estabelecimentos disponíveis."
                action={{
                  label: 'Carregar mais',
                  run: () => {
                    if (!query.isFetching) void query.fetchNextPage();
                  },
                }}
              />
            );
          return null;
        }}
        ListFooterComponent={
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(cliente)/catalogo/planos')}
            style={({ pressed }) => [
              styles.catalogLink,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.catalogLinkText}>
              Ver todos os planos disponíveis
            </Text>
          </Pressable>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.profileBackground },
  page: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
  content: { paddingBottom: 24 },
  avatarTarget: {
    position: 'absolute',
    top: 13,
    left: 20,
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 30,
    borderColor: '#AABCA2',
    borderWidth: 1,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 24,
    paddingRight: 12,
    marginTop: 8,
    minHeight: 48,
  },
  address: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
    paddingRight: 8,
  },
  addressText: {
    fontFamily: theme.fonts.regular,
    fontSize: 18,
    color: '#1B5E20',
    flexShrink: 1,
  },
  chevron: { width: 10, height: 10, transform: [{ rotate: '90deg' }] },
  action: {
    minWidth: 44,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIcon: { width: 24, height: 24 },
  locationNotice: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    color: theme.colors.muted,
    paddingHorizontal: 24,
  },
  categories: {
    flexDirection: 'row',
    gap: 15,
    paddingHorizontal: 24,
    marginTop: 36,
  },
  category: {
    flex: 1,
    minWidth: 0,
    minHeight: 76,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#AABCA2',
    backgroundColor: '#FCFCFC',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    gap: 5,
  },
  categorySelected: {
    backgroundColor: '#EDF6EC',
    borderColor: theme.colors.primary,
  },
  categoryIcon: { height: 22, justifyContent: 'center' },
  categoryLabel: {
    fontFamily: theme.fonts.footer,
    fontSize: 12,
    color: theme.colors.text,
    textAlign: 'center',
  },
  sectionTitle: {
    fontFamily: theme.fonts.semibold,
    fontSize: 16,
    lineHeight: 24,
    color: '#1B5E20',
    marginTop: 28,
    marginBottom: 12,
    paddingHorizontal: 24,
  },
  catalogLink: {
    marginTop: 16,
    marginHorizontal: 24,
    minHeight: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#AABCA2',
  },
  catalogLinkText: {
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    color: '#1B5E20',
    textAlign: 'center',
  },
  pressed: { opacity: 0.65 },
});
