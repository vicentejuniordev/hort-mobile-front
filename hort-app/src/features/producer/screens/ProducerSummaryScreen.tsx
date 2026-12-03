import { Image, type ImageSource } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountHeader } from '@/features/account/components/AccountHeader';
import { CatalogState } from '@/features/catalog/components/CatalogState';
import { offerMoney } from '@/features/catalog/presentation';
import { useSession } from '@/shared/session/SessionProvider';
import { theme } from '@/shared/theme/tokens';
import { Button } from '@/shared/ui/Button';
import { NoticeDialog } from '@/shared/ui/NoticeDialog';
import { WeeklyScheduleChart } from '../components/WeeklyScheduleChart';
import {
  useProducerActivePlans,
  useProducerSummary,
  type ActiveProducerPlan,
} from '../hooks';

const assets = {
  garden: require('../../../../assets/producer-account/garden-default.jpg'),
  earnings: require('../../../../assets/producer-summary/earnings.png'),
  basket: require('../../../../assets/producer-summary/basket.png'),
  delivery: require('../../../../assets/producer-summary/delivery.png'),
  plan: require('../../../../assets/account/subscriptions.svg'),
  add: require('../../../../assets/producer-summary/add.svg'),
  notification: require('../../../../assets/producer-summary/notification.svg'),
};

function Metric({
  icon,
  value,
  label,
  actionLabel,
  onPress,
  disabled,
  featured = false,
}: {
  icon: ImageSource;
  value: string;
  label: string;
  actionLabel: string;
  onPress: () => void;
  disabled?: boolean;
  featured?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.metric,
        featured && styles.featuredMetric,
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${actionLabel}: ${value}`}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
    >
      <View
        style={[styles.metricIconWrap, featured && styles.featuredIconWrap]}
      >
        <Image
          source={icon}
          contentFit="contain"
          style={styles.metricIcon}
          accessible={false}
        />
      </View>
      <View style={styles.metricCopy}>
        <Text style={[styles.metricLabel, featured && styles.featuredLabel]}>
          {label}
        </Text>
        <Text style={[styles.metricValue, featured && styles.featuredValue]}>
          {value}
        </Text>
      </View>
    </Pressable>
  );
}

function PlanCard({ plan }: { plan: ActiveProducerPlan }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Gerenciar plano ${plan.nome}`}
      onPress={() =>
        router.push({
          pathname: '/(produtor)/planos/[id]',
          params: { id: plan.id },
        })
      }
      style={({ pressed }) => [styles.planCard, pressed && styles.pressed]}
    >
      <View style={styles.planIdentity}>
        <View style={styles.planIconWrap}>
          <Image
            source={assets.plan}
            style={styles.planIcon}
            contentFit="contain"
            accessible={false}
          />
        </View>
        <View style={styles.planCopy}>
          <Text style={styles.planName}>{plan.nome}</Text>
          <Text style={styles.planCategory}>{plan.categoria}</Text>
        </View>
        <Text style={styles.planStatus}>Ativo</Text>
      </View>
      <View style={styles.planFooter}>
        <Text style={styles.planPrice}>{offerMoney(plan.valor)}</Text>
        <Text style={styles.manageText}>Gerenciar plano</Text>
      </View>
    </Pressable>
  );
}

export default function ProducerSummaryScreen() {
  const { session } = useSession();
  const query = useProducerSummary();
  const plansQuery = useProducerActivePlans();
  const plans = plansQuery.isError ? undefined : plansQuery.data;
  const data = query.isError ? undefined : query.data;
  const [showInfo, setShowInfo] = useState(false);
  const refresh = () => {
    if (!query.isFetching) void query.refetch({ cancelRefetch: false });
    if (!plansQuery.isFetching)
      void plansQuery.refetch({ cancelRefetch: false });
  };
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching || plansQuery.isRefetching}
            onRefresh={refresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        <View>
          <AccountHeader back={false} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Abrir perfil do produtor"
            onPress={() => router.navigate('/(produtor)/perfil')}
            style={styles.avatarTarget}
          >
            <Image
              source={data?.foto_url ? { uri: data.foto_url } : assets.garden}
              contentFit="cover"
              style={styles.avatar}
              accessible={false}
            />
          </Pressable>
        </View>
        <View style={styles.content}>
          <View style={styles.greetingRow}>
            <View style={styles.greetingCopy}>
              <Text accessibilityRole="header" style={styles.greeting}>
                Olá, {data?.nome_produtor ?? session?.user.nome ?? 'produtor'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sobre os indicadores do produtor"
              onPress={() => setShowInfo(true)}
              style={styles.iconButton}
            >
              <Image
                source={assets.notification}
                tintColor={theme.colors.primary}
                contentFit="contain"
                style={styles.notification}
                accessible={false}
              />
            </Pressable>
          </View>
          <View style={styles.overview}>
            <Text style={styles.overviewTitle}>Resumo de hoje</Text>
            <View style={styles.metrics}>
              <Metric
                featured
                icon={assets.earnings}
                value={
                  data?.ganhos_hoje == null ? '—' : offerMoney(data.ganhos_hoje)
                }
                label="Ganhos de hoje"
                actionLabel="Ver ganhos de hoje"
                disabled={!data}
                onPress={() =>
                  router.push({
                    pathname: '/(produtor)/resumo/entregas',
                    params: {
                      aba: 'recebimentos',
                      data: data?.data_referencia,
                    },
                  })
                }
              />
              <Metric
                icon={assets.basket}
                value={data ? String(data.cestas_pendentes_hoje) : '—'}
                label="Cestas para enviar"
                actionLabel="Ver cestas pendentes de hoje"
                disabled={!data}
                onPress={() =>
                  router.push({
                    pathname: '/(produtor)/resumo/entregas',
                    params: {
                      aba: 'entregas',
                      situacao: 'pendentes',
                      data: data?.data_referencia,
                    },
                  })
                }
              />
              <Metric
                icon={assets.delivery}
                value={
                  data?.entregas_concluidas_hoje == null
                    ? '—'
                    : String(data.entregas_concluidas_hoje)
                }
                label="Entregas concluídas"
                actionLabel="Ver entregas concluídas de hoje"
                disabled={!data}
                onPress={() =>
                  router.push({
                    pathname: '/(produtor)/resumo/entregas',
                    params: {
                      aba: 'entregas',
                      situacao: 'concluidas',
                      data: data?.data_referencia,
                    },
                  })
                }
              />
            </View>
            <Text style={styles.availability}>
              Ganhos correspondem aos recebimentos confirmados pelo produtor.
            </Text>
          </View>

          {query.isPending || query.isError ? (
            <CatalogState
              loading={query.isPending}
              message={
                query.isPending
                  ? 'Carregando o resumo da sua produção…'
                  : 'Não foi possível carregar o resumo da sua produção.'
              }
              action={
                query.isError
                  ? { label: 'Tentar novamente', run: refresh }
                  : undefined
              }
            />
          ) : (
            data && (
              <>
                <View style={styles.section}>
                  <View style={styles.sectionHeading}>
                    <Text
                      accessibilityRole="header"
                      style={styles.sectionTitle}
                    >
                      Planos ativos
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Ver todos os planos"
                      onPress={() => router.navigate('/(produtor)/planos')}
                      style={styles.textButton}
                    >
                      <Text style={styles.link}>Ver planos</Text>
                    </Pressable>
                  </View>
                  {plansQuery.isPending || plansQuery.isError ? (
                    <CatalogState
                      loading={plansQuery.isPending}
                      message={
                        plansQuery.isPending
                          ? 'Carregando seus planos ativos…'
                          : 'Não foi possível carregar seus planos ativos.'
                      }
                      action={
                        plansQuery.isError
                          ? {
                              label: 'Tentar carregar planos',
                              run: () => {
                                void plansQuery.refetch({
                                  cancelRefetch: false,
                                });
                              },
                            }
                          : undefined
                      }
                    />
                  ) : plans?.results.length ? (
                    <View style={styles.planList}>
                      {plans.results.map((plan) => (
                        <PlanCard key={plan.id} plan={plan} />
                      ))}
                    </View>
                  ) : (
                    <View style={styles.empty}>
                      <Text style={styles.emptyTitle}>
                        Seu próximo plano começa aqui
                      </Text>
                      <Text style={styles.emptyText}>
                        Publique um plano para que ele apareça neste espaço.
                      </Text>
                    </View>
                  )}
                  {plans && plans.count > plans.results.length && (
                    <Text style={styles.availability}>
                      Exibindo {plans.results.length} de {plans.count} planos
                      ativos. Consulte os demais em Ver planos.
                    </Text>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Adicionar novo plano"
                    onPress={() => router.push('/(produtor)/planos/novo')}
                    style={({ pressed }) => [
                      styles.addButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Image
                      source={assets.add}
                      tintColor={theme.colors.primary}
                      style={styles.addIcon}
                      contentFit="contain"
                      accessible={false}
                    />
                    <Text style={styles.addText}>Adicionar novo plano</Text>
                  </Pressable>
                </View>
                <View style={styles.section}>
                  <View>
                    <Text
                      accessibilityRole="header"
                      style={styles.sectionTitle}
                    >
                      Relatório de entregas
                    </Text>
                    <Text style={styles.sectionSubtitle}>
                      Acompanhe o ritmo da sua semana.
                    </Text>
                  </View>
                  <WeeklyScheduleChart schedule={data.relatorio_semanal} />
                </View>
              </>
            )
          )}
          <View style={styles.shortcuts}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              Gerenciar produção
            </Text>
            <Button
              compact
              label="Entregas e ganhos"
              onPress={() => router.push('/(produtor)/resumo/entregas')}
            />
            <View style={styles.shortcutButtons}>
              <Button
                compact
                label="Ver produtos"
                onPress={() => router.navigate('/(produtor)/produtos')}
                style={styles.shortcut}
                labelStyle={styles.shortcutLabel}
              />
              <Button
                compact
                label="Ver planos"
                onPress={() => router.navigate('/(produtor)/planos')}
                style={styles.shortcut}
                labelStyle={styles.shortcutLabel}
              />
            </View>
          </View>
        </View>
      </ScrollView>
      <NoticeDialog
        visible={showInfo}
        title="Indicadores do produtor"
        message="Ganhos de hoje somam os recebimentos confirmados pelo produtor nesta data. Conclua cada entrega e registre o valor recebido em Entregas e ganhos. O gráfico organiza as entregas concluídas e pendentes da semana pela data prevista."
        onClose={() => setShowInfo(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.profileBackground },
  scroll: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingBottom: 28,
  },
  avatarTarget: {
    position: 'absolute',
    left: 20,
    top: 13,
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: theme.colors.surface,
  },
  content: { paddingHorizontal: 20, paddingTop: 8 },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  greetingCopy: { flex: 1, gap: 4 },
  greeting: {
    fontFamily: theme.fonts.semibold,
    fontSize: 15.531,
    lineHeight: 24,
    color: theme.colors.heading,
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notification: { width: 20, height: 20 },
  overview: {
    padding: 12,
    borderRadius: 18,
    backgroundColor: theme.colors.successBackground,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  overviewTitle: {
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: theme.colors.heading,
    marginBottom: 12,
  },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 0,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    backgroundColor: theme.colors.surface,
  },
  featuredMetric: {
    flexBasis: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  metricIconWrap: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: theme.colors.successBackground,
  },
  metricIcon: { width: 28, height: 28 },
  metricCopy: { flexShrink: 1, gap: 3 },
  metricValue: {
    fontFamily: theme.fonts.footer,
    fontSize: 18,
    lineHeight: 24,
    color: theme.colors.heading,
    flexShrink: 1,
  },
  metricLabel: {
    fontFamily: theme.fonts.semibold,
    fontSize: 11,
    lineHeight: 16,
    color: theme.colors.textSecondary,
  },
  featuredLabel: { color: theme.colors.heading },
  featuredValue: { color: theme.colors.primary, fontSize: 24, lineHeight: 30 },
  availability: {
    fontFamily: theme.fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: theme.colors.textSecondary,
    marginTop: 10,
  },
  section: { marginTop: 28, gap: 14 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: {
    flex: 1,
    fontFamily: theme.fonts.semibold,
    fontSize: 15.33,
    lineHeight: 24,
    color: theme.colors.heading,
  },
  sectionSubtitle: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    lineHeight: 20,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  textButton: { minHeight: 48, paddingHorizontal: 4, justifyContent: 'center' },
  link: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.primary,
  },
  planList: { gap: 12 },
  planCard: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
    padding: 14,
    gap: 14,
  },
  planIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  planIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: theme.colors.successBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planIcon: { width: 24, height: 24 },
  planCopy: { flex: 1, gap: 4 },
  planName: {
    fontFamily: theme.fonts.semibold,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.heading,
  },
  planCategory: {
    fontFamily: theme.fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: theme.colors.textSecondary,
  },
  planStatus: {
    fontFamily: theme.fonts.footer,
    fontSize: 11,
    lineHeight: 18,
    color: theme.colors.primary,
    backgroundColor: theme.colors.successBackground,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  planFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.divider,
    paddingTop: 10,
  },
  planPrice: {
    fontFamily: theme.fonts.footer,
    fontSize: 16,
    lineHeight: 22,
    color: theme.colors.heading,
  },
  manageText: {
    fontFamily: theme.fonts.footer,
    fontSize: 11,
    lineHeight: 18,
    color: theme.colors.primary,
  },
  addButton: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.surface,
  },
  addIcon: { width: 14, height: 14 },
  addText: {
    fontFamily: theme.fonts.footer,
    fontSize: 12,
    lineHeight: 20,
    color: theme.colors.primary,
  },
  empty: {
    padding: 20,
    gap: 8,
    borderRadius: 18,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  emptyTitle: {
    fontFamily: theme.fonts.medium,
    fontSize: 14,
    lineHeight: 22,
    color: theme.colors.heading,
  },
  emptyText: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    lineHeight: 20,
    color: theme.colors.textSecondary,
  },
  shortcuts: {
    marginTop: 28,
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  shortcutButtons: { flexDirection: 'row', gap: 12 },
  shortcut: {
    flex: 1,
    backgroundColor: theme.colors.successBackground,
    borderRadius: 12,
  },
  shortcutLabel: { color: theme.colors.primary, fontSize: 12 },
  pressed: { opacity: 0.7 },
});
