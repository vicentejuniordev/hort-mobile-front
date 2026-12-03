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
import { ProducerBasketPlanPicker } from '../components/ProducerBasketPlanPicker';
import { WeeklyScheduleChart } from '../components/WeeklyScheduleChart';
import { useProducerSummary, type ProducerSummary } from '../hooks';

const assets = {
  garden: require('../../../../assets/producer-account/garden-default.png'),
  earnings: require('../../../../assets/producer-summary/earnings.png'),
  basket: require('../../../../assets/producer-summary/basket.png'),
  delivery: require('../../../../assets/producer-summary/delivery.png'),
  produce: require('../../../../assets/producer-summary/produce.png'),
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
}: {
  icon: ImageSource;
  value: string;
  label: string;
  actionLabel: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.metric, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${actionLabel}: ${value}`}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
    >
      <Image
        source={icon}
        contentFit="contain"
        style={styles.metricIcon}
        accessible={false}
      />
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </Pressable>
  );
}

function BasketCard({
  basket,
}: {
  basket: ProducerSummary['cestas_ativas'][number];
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Gerenciar cesta ${basket.nome} do plano ${basket.plano_nome}`}
      onPress={() =>
        router.push({
          pathname: '/(produtor)/planos/[id]/cestas/[cestaId]',
          params: { id: basket.plano, cestaId: basket.id },
        })
      }
      style={({ pressed }) => [styles.basketCard, pressed && styles.pressed]}
    >
      <View style={styles.basketTitleRow}>
        <Image
          source={assets.produce}
          contentFit="contain"
          style={styles.produce}
          accessible={false}
        />
        <Text style={styles.basketName}>{basket.nome}</Text>
      </View>
      <Text style={styles.planName}>{basket.plano_nome}</Text>
      <View style={styles.manage}>
        <Text style={styles.manageText}>Gerenciar</Text>
      </View>
    </Pressable>
  );
}

export default function ProducerSummaryScreen() {
  const { session } = useSession();
  const query = useProducerSummary();
  const data = query.isError ? undefined : query.data;
  const [showInfo, setShowInfo] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const refresh = () => {
    if (!query.isFetching) void query.refetch({ cancelRefetch: false });
  };
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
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
            <Text accessibilityRole="header" style={styles.greeting}>
              Olá, {data?.nome_produtor ?? session?.user.nome ?? 'produtor'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sobre os indicadores do produtor"
              onPress={() => setShowInfo(true)}
              style={styles.iconButton}
            >
              <Image
                source={assets.notification}
                contentFit="contain"
                style={styles.notification}
                accessible={false}
              />
            </Pressable>
          </View>
          <View style={styles.metrics}>
            <Metric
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
                  params: { aba: 'recebimentos', data: data?.data_referencia },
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
                      Suas cestas ativas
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
                  {data.cestas_ativas.length ? (
                    <View style={styles.basketGrid}>
                      {data.cestas_ativas.map((basket) => (
                        <BasketCard key={basket.id} basket={basket} />
                      ))}
                    </View>
                  ) : (
                    <View style={styles.empty}>
                      <Text style={styles.emptyTitle}>
                        Sua próxima colheita começa aqui
                      </Text>
                      <Text style={styles.emptyText}>
                        As cestas dos seus planos publicados aparecerão neste
                        espaço.
                      </Text>
                    </View>
                  )}
                  {data.cestas_ativas_total > data.cestas_ativas.length && (
                    <Text style={styles.availability}>
                      Exibindo {data.cestas_ativas.length} de{' '}
                      {data.cestas_ativas_total} cestas. Consulte as demais em
                      Ver planos.
                    </Text>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Adicionar nova cesta"
                    onPress={() => setShowPicker(true)}
                    style={({ pressed }) => [
                      styles.addButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Image
                      source={assets.add}
                      style={styles.addIcon}
                      contentFit="contain"
                      accessible={false}
                    />
                    <Text style={styles.addText}>Adicionar nova cesta</Text>
                  </Pressable>
                </View>
                <View style={styles.section}>
                  <Text accessibilityRole="header" style={styles.sectionTitle}>
                    Relatório de entregas
                  </Text>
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
              />
              <Button
                compact
                label="Ver planos"
                onPress={() => router.navigate('/(produtor)/planos')}
                style={styles.shortcut}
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
      {showPicker && (
        <ProducerBasketPlanPicker onClose={() => setShowPicker(false)} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.surface },
  scroll: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingBottom: 24,
  },
  avatarTarget: {
    position: 'absolute',
    left: 20,
    top: 21,
    minWidth: 58,
    minHeight: 48,
    justifyContent: 'center',
  },
  avatar: { width: 58, height: 40, borderRadius: 100 },
  content: { paddingHorizontal: 16, paddingTop: 20 },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  greeting: {
    flex: 1,
    fontFamily: theme.fonts.semibold,
    fontSize: 15.531,
    lineHeight: 24,
    color: '#1B5E20',
  },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notification: { width: 20, height: 20 },
  metrics: { flexDirection: 'row', gap: 16 },
  metric: {
    flex: 1,
    minWidth: 0,
    minHeight: 115,
    paddingVertical: 14,
    paddingHorizontal: 5,
    gap: 5,
    borderWidth: 1,
    borderColor: '#AABCA2',
    borderRadius: 10,
    backgroundColor: '#EEF2EE',
    alignItems: 'center',
  },
  metricIcon: { width: 34, height: 34 },
  metricValue: {
    fontFamily: theme.fonts.footer,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    color: theme.colors.text,
  },
  metricLabel: {
    fontFamily: theme.fonts.semibold,
    fontSize: 11,
    lineHeight: 16,
    color: theme.colors.text,
    textAlign: 'center',
  },
  availability: {
    fontFamily: theme.fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: theme.colors.textSecondary,
    marginTop: 10,
  },
  section: { marginTop: 26, gap: 16 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: {
    flex: 1,
    fontFamily: theme.fonts.semibold,
    fontSize: 15.33,
    lineHeight: 24,
    color: '#1B5E20',
  },
  textButton: { minHeight: 48, paddingHorizontal: 4, justifyContent: 'center' },
  link: {
    fontFamily: theme.fonts.medium,
    fontSize: 11,
    lineHeight: 18,
    color: theme.colors.primary,
  },
  basketGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  basketCard: {
    width: '47%',
    flexGrow: 1,
    maxWidth: '49%',
    minHeight: 120,
    borderWidth: 1,
    borderColor: '#AABCA2',
    borderRadius: 12,
    backgroundColor: '#F9F9F9',
    padding: 10,
    gap: 8,
    boxShadow: '0px 3px 4px rgba(0, 0, 0, 0.15)',
  },
  basketTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  produce: { width: 22, height: 22 },
  basketName: {
    flex: 1,
    fontFamily: theme.fonts.semibold,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.text,
  },
  planName: {
    fontFamily: theme.fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    color: theme.colors.textSecondary,
  },
  manage: {
    alignSelf: 'center',
    marginTop: 'auto',
    paddingHorizontal: 16,
    paddingVertical: 7,
    minHeight: 32,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
  },
  manageText: {
    fontFamily: theme.fonts.footer,
    fontSize: 11,
    color: theme.colors.surface,
  },
  addButton: {
    minHeight: 48,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.primary,
  },
  addIcon: { width: 14, height: 14 },
  addText: {
    fontFamily: theme.fonts.footer,
    fontSize: 12,
    lineHeight: 20,
    color: theme.colors.surface,
  },
  empty: { padding: 20, gap: 8, borderRadius: 12, backgroundColor: '#EEF2EE' },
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
  shortcuts: { marginTop: 28, gap: 12 },
  shortcutButtons: { flexDirection: 'row', gap: 12 },
  shortcut: { flex: 1 },
  pressed: { opacity: 0.7 },
});
