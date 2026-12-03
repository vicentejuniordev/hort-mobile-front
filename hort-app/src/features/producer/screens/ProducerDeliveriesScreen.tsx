import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountHeader } from '@/features/account/components/AccountHeader';
import { CatalogState } from '@/features/catalog/components/CatalogState';
import { offerMoney } from '@/features/catalog/presentation';
import { theme } from '@/shared/theme/tokens';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import {
  displayDeliveryDate,
  receiptValue,
  shiftDeliveryDate,
  type DeliverySituation,
  type ProducerDelivery,
} from '../deliveries';
import {
  useProducerDeliveryAction,
  useProducerLedger,
} from '../useProducerLedger';

type Kind = 'entregas' | 'recebimentos';
type Confirmation = {
  delivery: ProducerDelivery;
  kind: 'concluir' | 'receber';
};
const filters: { label: string; value: DeliverySituation }[] = [
  { label: 'Todas', value: 'todas' },
  { label: 'Pendentes', value: 'pendentes' },
  { label: 'Concluídas', value: 'concluidas' },
  { label: 'A receber', value: 'a_receber' },
];

function DeliveryRow({
  delivery,
  receipts,
  busy,
  future,
  onSelect,
}: {
  delivery: ProducerDelivery;
  receipts: boolean;
  busy: boolean;
  future: boolean;
  onSelect: (confirmation: Confirmation) => void;
}) {
  return (
    <View
      style={styles.card}
      testID={`producer-delivery-${delivery.programacao}-${delivery.data_prevista}`}
    >
      <View style={styles.cardHeader}>
        <Text accessibilityRole="header" style={styles.cardTitle}>
          {delivery.cesta_nome}
        </Text>
        <Text
          style={[
            styles.status,
            delivery.status === 'concluida' && styles.statusDone,
          ]}
        >
          {delivery.status === 'concluida' ? 'Concluída' : 'Pendente'}
        </Text>
      </View>
      <Text style={styles.text}>{delivery.plano_nome}</Text>
      <Text style={styles.text}>Cliente: {delivery.cliente_nome}</Text>
      <Text style={styles.caption}>
        Data prevista: {displayDeliveryDate(delivery.data_prevista)}
      </Text>
      {delivery.recebido_em ? (
        <Text style={styles.received}>
          Recebido: {offerMoney(delivery.valor_recebido ?? '0.00')}
        </Text>
      ) : delivery.status === 'concluida' ? (
        <Text style={styles.caption}>Recebimento ainda não registrado.</Text>
      ) : null}
      {!receipts &&
        (delivery.status === 'pendente' ? (
          <>
            {future && (
              <Text style={styles.caption}>
                A conclusão estará disponível na data prevista.
              </Text>
            )}
            <Button
              compact
              label="Concluir entrega"
              disabled={busy || future}
              onPress={() => onSelect({ delivery, kind: 'concluir' })}
            />
          </>
        ) : !delivery.recebido_em ? (
          <Button
            compact
            label="Registrar recebimento"
            disabled={busy}
            onPress={() => onSelect({ delivery, kind: 'receber' })}
          />
        ) : null)}
    </View>
  );
}

export default function ProducerDeliveriesScreen() {
  const params = useLocalSearchParams<{
    aba?: string;
    situacao?: string;
    data?: string;
  }>();
  const [kind, setKind] = useState<Kind>(
    params.aba === 'recebimentos' ? 'recebimentos' : 'entregas',
  );
  const [situation, setSituation] = useState<DeliverySituation>(
    filters.some((filter) => filter.value === params.situacao)
      ? (params.situacao as DeliverySituation)
      : 'todas',
  );
  const [date, setDate] = useState<string | null>(null);
  useFocusEffect(
    useCallback(() => {
      setKind(params.aba === 'recebimentos' ? 'recebimentos' : 'entregas');
      setSituation(
        filters.some((filter) => filter.value === params.situacao)
          ? (params.situacao as DeliverySituation)
          : 'todas',
      );
      const value = params.data;
      const parsed =
        typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
          ? new Date(value + 'T12:00:00Z')
          : null;
      setDate(
        parsed &&
          Number.isFinite(parsed.getTime()) &&
          parsed.toISOString().slice(0, 10) === value
          ? value!
          : null,
      );
    }, [params.aba, params.situacao, params.data]),
  );

  const query = useProducerLedger(kind, date, situation);
  const command = useProducerDeliveryAction();
  const [confirmation, retainConfirmation] = useState<Confirmation | null>(
    null,
  );
  const [confirmVisible, setConfirmVisible] = useState(false);
  function setConfirmation(value: Confirmation | null) {
    if (value) retainConfirmation(value);
    setConfirmVisible(!!value);
  }
  const [amount, setAmount] = useState('');
  const [amountError, setAmountError] = useState('');
  const [success, setSuccess] = useState('');
  const first = query.data?.pages[0];
  const day = date ?? first?.data_consulta;
  const forbidden = (query.error as { status?: number } | null)?.status === 403;
  const rows = forbidden ? [] : query.rows;
  const refresh = () => {
    if (!query.isFetching) void query.refetch({ cancelRefetch: false });
  };
  function select(value: Confirmation) {
    command.clearFailure();
    setSuccess('');
    setAmount('');
    setAmountError('');
    setConfirmation(value);
  }
  async function confirm() {
    if (!confirmVisible || !confirmation || command.busy) return;
    const value =
      confirmation.kind === 'receber' ? receiptValue(amount) : undefined;
    if (value === null) {
      setAmountError(
        'Informe um valor maior que zero, com até duas casas decimais.',
      );
      return;
    }
    const result = await command.run(confirmation.delivery, value);
    if (result) {
      setConfirmation(null);
      setSuccess(
        confirmation.kind === 'receber'
          ? 'Recebimento registrado.'
          : 'Entrega concluída.',
      );
    }
  }
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
      <View style={styles.page} testID="producer-deliveries-screen">
        <AccountHeader fallback="/(produtor)/resumo" />
        <FlatList
          data={rows}
          keyExtractor={(row) => `${row.programacao}:${row.data_prevista}`}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshing={query.isRefetching && !query.isFetchingNextPage}
          onRefresh={refresh}
          ListHeaderComponent={
            <View style={styles.header}>
              <Text accessibilityRole="header" style={styles.heading}>
                Entregas e ganhos
              </Text>
              <View style={styles.tabs}>
                {(['entregas', 'recebimentos'] as const).map((value) => (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: kind === value }}
                    aria-pressed={kind === value}
                    onPress={() => {
                      setKind(value);
                      setSuccess('');
                    }}
                    style={[styles.tab, kind === value && styles.selected]}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        kind === value && styles.selectedText,
                      ]}
                    >
                      {value === 'entregas' ? 'Entregas' : 'Recebimentos'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.dates}>
                <Button
                  compact
                  label="Dia anterior"
                  disabled={!day || command.busy}
                  onPress={() => day && setDate(shiftDeliveryDate(day, -1))}
                  style={styles.dateButton}
                />
                <Button
                  compact
                  label="Próximo dia"
                  disabled={!day || command.busy}
                  onPress={() => day && setDate(shiftDeliveryDate(day, 1))}
                  style={styles.dateButton}
                />
              </View>
              <View style={styles.dateHeading}>
                <Text accessibilityRole="header" style={styles.date}>
                  {day ? displayDeliveryDate(day) : 'Carregando data…'}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setDate(null)}
                  style={styles.today}
                >
                  <Text style={styles.todayText}>Hoje</Text>
                </Pressable>
              </View>
              <Text style={styles.caption}>
                {kind === 'recebimentos'
                  ? 'Data do recebimento'
                  : situation === 'concluidas'
                    ? 'Data da confirmação de entrega'
                    : 'Data prevista de entrega'}
              </Text>
              {kind === 'recebimentos' ? (
                <View style={styles.totalCard}>
                  <Text style={styles.caption}>Total recebido nesta data</Text>
                  <Text style={styles.total}>
                    {first?.total_recebido
                      ? offerMoney(first.total_recebido)
                      : '—'}
                  </Text>
                  <Text style={styles.caption}>
                    Valores confirmados manualmente pelo produtor.
                  </Text>
                </View>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filters}
                >
                  {filters.map((filter) => (
                    <Pressable
                      key={filter.value}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: situation === filter.value,
                      }}
                      aria-pressed={situation === filter.value}
                      onPress={() => setSituation(filter.value)}
                      style={[
                        styles.filter,
                        situation === filter.value && styles.selected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.tabText,
                          situation === filter.value && styles.selectedText,
                        ]}
                      >
                        {filter.label}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
              {!!success && (
                <Text
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  style={styles.received}
                >
                  {success}
                </Text>
              )}
              {query.isError && rows.length > 0 && (
                <CatalogState
                  message="Não foi possível atualizar os registros. Os dados exibidos podem estar desatualizados."
                  action={{ label: 'Tentar novamente', run: refresh }}
                />
              )}
            </View>
          }
          renderItem={({ item }) => (
            <DeliveryRow
              delivery={item}
              receipts={kind === 'recebimentos'}
              busy={command.busy}
              future={!!first && item.data_prevista > first.data_referencia}
              onSelect={select}
            />
          )}
          ListEmptyComponent={
            <CatalogState
              loading={query.isPending}
              message={
                query.isPending
                  ? 'Carregando registros…'
                  : query.isError
                    ? 'Não foi possível consultar os registros.'
                    : kind === 'recebimentos'
                      ? 'Nenhum recebimento registrado nesta data.'
                      : 'Nenhuma entrega encontrada para esta data e filtro.'
              }
              action={
                query.isError
                  ? { label: 'Tentar novamente', run: refresh }
                  : undefined
              }
            />
          }
          ListFooterComponent={
            query.isFetchNextPageError ? (
              <CatalogState
                message="Não foi possível carregar mais registros."
                action={{
                  label: 'Tentar novamente',
                  run: () => void query.fetchNextPage({ cancelRefetch: false }),
                }}
              />
            ) : query.hasNextPage ? (
              <Button
                label="Carregar mais registros"
                loading={query.isFetching}
                onPress={() => {
                  if (!query.isFetching)
                    void query.fetchNextPage({ cancelRefetch: false });
                }}
              />
            ) : undefined
          }
        />
      </View>
      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!command.busy) setConfirmation(null);
        }}
      >
        <KeyboardAvoidingView
          style={styles.overlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            style={styles.dialog}
            accessibilityViewIsModal
            role="dialog"
            aria-modal={true}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.dialogContent}
            >
              <Text accessibilityRole="header" style={styles.heading}>
                {confirmation?.kind === 'receber'
                  ? 'Registrar recebimento'
                  : 'Confirmar entrega'}
              </Text>
              <Text style={styles.text}>
                {confirmation?.delivery.cesta_nome} ·{' '}
                {confirmation?.delivery.cliente_nome}
              </Text>
              <Text style={styles.caption}>
                {confirmation
                  ? displayDeliveryDate(confirmation.delivery.data_prevista)
                  : ''}
              </Text>
              {confirmation?.kind === 'receber' ? (
                <>
                  <Text style={styles.text}>
                    Confirme o valor que você recebeu por esta entrega.
                  </Text>
                  <Input
                    label="Valor recebido (R$)"
                    appearance="outlined"
                    labelGap={8}
                    value={amount}
                    onChangeText={(value) => {
                      setAmount(value);
                      setAmountError('');
                    }}
                    error={amountError}
                    keyboardType="decimal-pad"
                    placeholder="0,00"
                    maxLength={13}
                    editable={!command.busy}
                  />
                  {receiptValue(amount) && (
                    <Text style={styles.received}>
                      Valor confirmado: {offerMoney(receiptValue(amount)!)}
                    </Text>
                  )}
                </>
              ) : (
                <Text style={styles.text}>
                  Confirmar que esta cesta foi entregue ao cliente?
                </Text>
              )}
              {command.failure && (
                <Text accessibilityRole="alert" style={styles.error}>
                  {command.failure.message}
                </Text>
              )}
              {command.failure?.uncertain ? (
                <Button
                  label="Atualizar registros"
                  onPress={() => {
                    setConfirmation(null);
                    refresh();
                  }}
                />
              ) : (
                <Button
                  label={
                    confirmation?.kind === 'receber'
                      ? 'Confirmar recebimento'
                      : 'Confirmar conclusão'
                  }
                  loading={command.busy}
                  onPress={() => void confirm()}
                />
              )}
              <Button
                label="Cancelar"
                disabled={command.busy}
                onPress={() => setConfirmation(null)}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.surface },
  page: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
  content: { paddingHorizontal: 20, paddingBottom: 24, gap: 16, flexGrow: 1 },
  header: { gap: 16 },
  heading: {
    fontFamily: theme.fonts.semibold,
    fontSize: 22,
    lineHeight: 32,
    color: theme.colors.heading,
  },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  tabText: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    lineHeight: 20,
    color: theme.colors.heading,
  },
  selected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  selectedText: { color: theme.colors.surface },
  dates: { flexDirection: 'row', gap: 12 },
  dateButton: { flex: 1 },
  dateHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  date: {
    fontFamily: theme.fonts.semibold,
    fontSize: 18,
    color: theme.colors.heading,
  },
  today: {
    minHeight: 48,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayText: {
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    color: theme.colors.primary,
  },
  filters: { gap: 8 },
  filter: {
    minHeight: 48,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
  },
  card: {
    padding: 16,
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#AABCA2',
    backgroundColor: '#F9F9F9',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    minWidth: 100,
    fontFamily: theme.fonts.semibold,
    fontSize: 15,
    lineHeight: 24,
    color: theme.colors.heading,
  },
  status: {
    fontFamily: theme.fonts.medium,
    fontSize: 11,
    color: '#765000',
    backgroundColor: '#FFF4D6',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusDone: {
    color: theme.colors.primaryPressed,
    backgroundColor: theme.colors.successBackground,
  },
  text: {
    fontFamily: theme.fonts.regular,
    fontSize: 13,
    lineHeight: 22,
    color: theme.colors.heading,
  },
  caption: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    lineHeight: 20,
    color: theme.colors.textSecondary,
  },
  received: {
    fontFamily: theme.fonts.medium,
    fontSize: 14,
    lineHeight: 22,
    color: theme.colors.primaryPressed,
  },
  totalCard: {
    padding: 20,
    gap: 6,
    borderRadius: 12,
    backgroundColor: '#EEF2EE',
  },
  total: {
    fontFamily: theme.fonts.bold,
    fontSize: 28,
    lineHeight: 40,
    color: theme.colors.primaryPressed,
  },
  overlay: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: theme.colors.overlay,
  },
  dialog: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '90%',
    alignSelf: 'center',
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
  },
  dialogContent: { padding: 24, gap: 16 },
  error: {
    fontFamily: theme.fonts.regular,
    fontSize: 13,
    lineHeight: 22,
    color: theme.colors.error,
  },
});
