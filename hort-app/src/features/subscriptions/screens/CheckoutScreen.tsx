import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSession } from '@/shared/session/SessionProvider';
import { privateScope } from '@/shared/query/cache';
import { Button } from '@/shared/ui/Button';
import { theme } from '@/shared/theme/tokens';
import {
  catalogId,
  itemQuantity,
  offerMoney,
} from '@/features/catalog/presentation';
import { useCatalogOffer } from '@/features/catalog/hooks';
import { useSubscriptionCheckout } from '../useSubscriptionCheckout';
import { checkoutFailure, type CheckoutReceipt } from '../checkout';
import {
  checkoutFieldMessages,
  matchesCheckoutBaskets,
  selectCheckoutDays,
  selectionFrom,
} from '../checkoutPresentation';
import { weekday, weekdays } from '../presentation';
import {
  ReadFeedback,
  styles as sharedStyles,
  SubscriptionPage,
} from '../components/SubscriptionUI';
import { SubscriptionConfirmation } from '../components/SubscriptionConfirmation';
import {
  CheckoutOverview,
  CheckoutProgress,
} from '../components/CheckoutOverview';

type Checkout = ReturnType<typeof useSubscriptionCheckout>;
export default function CheckoutScreen() {
  const { plano } = useLocalSearchParams<{ plano?: string | string[] }>();
  const requested = catalogId(plano);
  const checkout = useSubscriptionCheckout();
  const session = useSession();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const planId = requested ?? checkout.intent?.payload.plano ?? null;
  return (
    <SubscriptionPage back>
      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text accessibilityRole="header" style={styles.heading}>
          Contratar plano
        </Text>
        {plano !== undefined && requested === null ? (
          <ReadFeedback message="Identificador de plano inválido." />
        ) : !checkout.loaded ? (
          <ReadFeedback loading message="Recuperando tentativa salva…" />
        ) : checkout.failure && !checkout.intent ? (
          <ReadFeedback
            message={checkout.failure.message}
            retry={() => void checkout.restore()}
          />
        ) : !planId ? (
          <>
            <Text style={styles.text}>
              Você não tem uma contratação salva neste aparelho. Escolha um
              plano no catálogo.
            </Text>
            <Button
              label="Ver catálogo"
              onPress={() => router.navigate('/(cliente)/catalogo')}
            />
          </>
        ) : checkout.intent?.phase === 'uncertain' &&
          checkout.intent.payload.plano !== planId ? (
          <>
            <ReadFeedback message="Existe uma contratação com resultado incerto. Retome essa tentativa antes de iniciar outra." />
            <Button
              label="Retomar tentativa anterior"
              onPress={() =>
                router.replace({
                  pathname: '/(cliente)/assinaturas/contratar',
                  params: { plano: checkout.intent!.payload.plano },
                })
              }
            />
          </>
        ) : (
          <CheckoutFlow
            key={`${privateScope(session)}:${planId}`}
            onStep={() => scroll.current?.scrollTo({ y: 0, animated: false })}
            planId={planId}
            checkout={checkout}
          />
        )}
      </ScrollView>
    </SubscriptionPage>
  );
}
function CheckoutFlow({
  planId,
  checkout,
  onStep,
}: {
  planId: number;
  checkout: Checkout;
  onStep: () => void;
}) {
  const query = useCatalogOffer(planId, true);
  const offer = query.failure ? undefined : query.data;
  const saved =
    checkout.intent?.payload.plano === planId ? checkout.intent : null;
  const [step, setStep] = useState<'days' | 'review'>(
    saved ? 'review' : 'days',
  );
  const [days, setDays] = useState(() => selectionFrom(saved));
  const [newPurchase, setNewPurchase] = useState(false);
  const [again, setAgain] = useState(false);
  const [localError, setLocalError] = useState('');
  const [receipt, setReceipt] = useState<
    (CheckoutReceipt & { saved: boolean }) | null
  >(null);
  const result =
    receipt ??
    (!newPurchase && saved?.phase === 'confirmed' && saved.receipt
      ? { ...saved.receipt, saved: true }
      : null);
  const uncertain = saved?.phase === 'uncertain';
  const reviewing = uncertain || (step === 'review' && !!saved && !newPurchase);
  const retryOffer = () => void query.refetch({ cancelRefetch: false });
  const viewSubscription = (id: number) =>
    router.replace({
      pathname: '/(cliente)/perfil/assinaturas/[id]',
      params: { id },
    });
  async function review() {
    if (!offer || checkout.busy) return;
    try {
      const payload = selectCheckoutDays(offer, days);
      setLocalError('');
      const prepared = await checkout.prepare(
        payload,
        offer.cestas.map((basket) => basket.id),
        newPurchase,
      );
      if (prepared) {
        setNewPurchase(false);
        setStep('review');
        onStep();
      }
    } catch (error) {
      setLocalError(checkoutFailure(error).message);
      onStep();
    }
  }
  async function confirm() {
    if (!saved || checkout.busy) return;
    if (
      !uncertain &&
      (!offer ||
        !matchesCheckoutBaskets(offer, saved.payload) ||
        query.isFetching)
    )
      return;
    const confirmed = await checkout.submit();
    if (confirmed) {
      setReceipt(confirmed);
      onStep();
    }
  }
  if (result)
    return (
      <>
        <CheckoutProgress step={3} />
        <View style={[styles.card, ui.success]}>
          <Text style={ui.successMark} accessible={false}>
            ✓
          </Text>
          <Text accessibilityRole="header" style={styles.heading}>
            Contratação confirmada
          </Text>
          <Text style={styles.text}>Assinatura #{result.id}</Text>
          <Text style={styles.muted}>Valor contratado</Text>
          <Text style={styles.price}>
            {offerMoney(result.valor_contratado)}
          </Text>
          <Text style={styles.text}>
            Sua programação está confirmada. Nenhum pagamento foi realizado
            aqui.
          </Text>
          {!result.saved && (
            <Text accessibilityRole="alert" style={styles.text}>
              A contratação foi confirmada, mas o recibo não pôde ser salvo
              neste aparelho. A tentativa anterior foi preservada para
              recuperação segura.
            </Text>
          )}
        </View>
        <Button
          label={`Ver assinatura #${result.id}`}
          onPress={() => viewSubscription(result.id)}
        />
        <Button
          label="Ver agenda"
          onPress={() => router.navigate('/(cliente)/agenda')}
        />
        {offer && (
          <Button
            label="Contratar este plano novamente"
            onPress={() => setAgain(true)}
          />
        )}
        <SubscriptionConfirmation
          visible={again}
          title="Nova contratação"
          message="Você já confirmou uma contratação deste plano. Deseja iniciar outra assinatura independente?"
          confirmLabel="Escolher dias da nova assinatura"
          onClose={() => setAgain(false)}
          onConfirm={() => {
            setAgain(false);
            setReceipt(null);
            setNewPurchase(true);
            setStep('days');
            onStep();
            setDays({});
          }}
        />
      </>
    );
  return (
    <>
      <CheckoutProgress step={reviewing ? 2 : 1} />
      <View style={ui.intro}>
        <Text accessibilityRole="header" style={styles.title}>
          {reviewing
            ? 'Tudo pronto para confirmar?'
            : 'Sua semana, do seu jeito'}
        </Text>
        <Text style={styles.text}>
          {reviewing
            ? 'Confira os dias escolhidos para cada cesta.'
            : 'Escolha um dia diferente para cada cesta. A programação se repete toda semana.'}
        </Text>
      </View>
      {checkout.failure && (
        <View>
          <ReadFeedback message={checkout.failure.message} />
          {checkoutFieldMessages(checkout.failure.details).map(
            (message, index) => (
              <Text key={index} accessibilityRole="alert" style={ui.error}>
                {message}
              </Text>
            ),
          )}
        </View>
      )}
      {!!localError && (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={ui.error}
        >
          {localError}
        </Text>
      )}
      {reviewing && saved ? (
        <>
          <View style={styles.card}>
            <Text style={styles.title}>
              {offer?.nome ?? `Plano #${planId}`}
            </Text>
            <Text style={styles.muted}>Seus dias da semana</Text>
            {saved.payload.programacoes.map((entry, index) => (
              <View key={entry.cesta} style={ui.line}>
                <Text style={styles.text}>
                  {index + 1}.{' '}
                  {offer?.cestas.find((basket) => basket.id === entry.cesta)
                    ?.nome ?? `Cesta #${entry.cesta}`}
                </Text>
                <Text style={ui.weekday}>{weekday(entry.dia_semana)}</Text>
              </View>
            ))}
          </View>
          {uncertain ? (
            <>
              <Text accessibilityRole="alert" style={styles.text}>
                Ainda não conseguimos confirmar o resultado da sua tentativa.
                Toque em retomar para verificar e concluir sem criar uma
                assinatura duplicada.
              </Text>
              <Button
                label="Retomar mesma tentativa"
                loading={checkout.busy}
                onPress={() => void confirm()}
              />
              <Button
                label="Consultar minhas assinaturas"
                onPress={() => router.navigate('/(cliente)/perfil/assinaturas')}
              />
            </>
          ) : (
            <>
              {!offer ? (
                <ReadFeedback
                  loading={query.isPending}
                  message={
                    query.failure?.message ??
                    'Consultando valor atual da oferta…'
                  }
                  retry={query.failure?.canRetry ? retryOffer : undefined}
                />
              ) : (
                <>
                  <View style={[styles.card, ui.summary]}>
                    <Text style={styles.muted}>Valor atual de referência</Text>
                    <Text style={styles.price}>{offerMoney(offer.valor)}</Text>
                    <Text style={styles.muted}>
                      Este é o valor atual. Se o plano mudar antes da
                      confirmação, o valor final pode ser diferente. Confira o
                      valor contratado ao concluir.
                    </Text>
                  </View>
                  {!matchesCheckoutBaskets(offer, saved.payload) && (
                    <ReadFeedback message="As cestas do plano mudaram. Escolha novamente os dias para revisar a nova composição." />
                  )}
                  <Button
                    label="Confirmar contratação"
                    style={ui.primaryAction}
                    loading={checkout.busy}
                    disabled={
                      query.isFetching ||
                      !matchesCheckoutBaskets(offer, saved.payload)
                    }
                    onPress={() => void confirm()}
                  />
                </>
              )}
              <Button
                label="Alterar dias"
                style={ui.secondaryAction}
                labelStyle={ui.secondaryLabel}
                disabled={checkout.busy}
                onPress={() => {
                  setDays(selectionFrom(saved));
                  setStep('days');
                  onStep();
                }}
              />
            </>
          )}
        </>
      ) : !offer ? (
        <ReadFeedback
          loading={query.isPending}
          message={query.failure?.message ?? 'Carregando oferta…'}
          retry={query.failure?.canRetry ? retryOffer : undefined}
        />
      ) : (
        <>
          <CheckoutOverview offer={offer} />
          <View style={ui.selectionHeader}>
            <Text accessibilityRole="header" style={styles.title}>
              Dias das cestas
            </Text>
            <Text style={styles.muted} accessibilityLiveRegion="polite">
              {offer.cestas.filter((basket) => !!days[basket.id]).length} de{' '}
              {offer.cestas.length} escolhidos
            </Text>
          </View>
          {offer.cestas.map((basket, basketIndex) => (
            <View key={basket.id} style={styles.card}>
              <View style={ui.basketHeading}>
                <Text style={ui.basketNumber}>
                  {String(basketIndex + 1).padStart(2, '0')}
                </Text>
                <Text
                  accessibilityRole="header"
                  style={[styles.title, { flex: 1 }]}
                >
                  {basket.nome}
                </Text>
              </View>
              {basket.itens.map((item) => (
                <Text key={item.id} style={styles.muted}>
                  {item.hortalica.name} · {itemQuantity(item)}
                </Text>
              ))}
              <Text style={ui.dayPrompt}>
                {days[basket.id]
                  ? `Dia escolhido: ${weekday(days[basket.id]!)}`
                  : 'Em qual dia você prefere?'}
              </Text>
              <View
                accessibilityRole="radiogroup"
                accessibilityLabel={`Dia de ${basket.nome}`}
                style={ui.days}
              >
                {weekdays.map((label, index) => {
                  const day = index + 1;
                  const selected = days[basket.id] === day;
                  const used = Object.entries(days).some(
                    ([id, selectedDay]) =>
                      Number(id) !== basket.id &&
                      offer.cestas.some((entry) => entry.id === Number(id)) &&
                      selectedDay === day,
                  );
                  const disabled = checkout.busy || used;
                  return (
                    <Pressable
                      key={day}
                      accessibilityRole="radio"
                      aria-checked={selected}
                      accessibilityLabel={`${basket.nome}: ${label}${used ? ', já escolhido para outra cesta' : ''}`}
                      accessibilityState={{ checked: selected, disabled }}
                      disabled={disabled}
                      onPress={() => {
                        setDays((previous) => ({
                          ...previous,
                          [basket.id]: day,
                        }));
                        setLocalError('');
                      }}
                      style={[
                        ui.day,
                        selected && ui.selected,
                        disabled && ui.disabled,
                      ]}
                    >
                      <Text style={[ui.dayLabel, selected && ui.selectedText]}>
                        {
                          ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'][
                            index
                          ]
                        }
                      </Text>
                      <Text style={[ui.dayState, selected && ui.selectedText]}>
                        {selected ? '✓' : used ? 'Em uso' : ' '}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {!!days[basket.id] && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Limpar dia de ${basket.nome}`}
                  disabled={checkout.busy}
                  onPress={() =>
                    setDays((previous) => ({
                      ...previous,
                      [basket.id]: undefined,
                    }))
                  }
                  style={ui.clearDay}
                >
                  <Text style={ui.clearDayLabel}>Limpar escolha</Text>
                </Pressable>
              )}
            </View>
          ))}
          <Button
            label="Revisar contratação"
            style={ui.primaryAction}
            loading={checkout.busy}
            disabled={
              query.isFetching ||
              offer.cestas.length < 1 ||
              offer.cestas.length > 7
            }
            onPress={() => void review()}
          />
        </>
      )}
      <Text style={styles.muted}>
        Após revisar, sua tentativa fica salva e pode ser retomada no Perfil, em
        Minhas assinaturas. Nenhum pagamento é realizado nesta etapa.
      </Text>
    </>
  );
}
const styles = {
  ...sharedStyles,
  ...StyleSheet.create({
    content: {
      paddingHorizontal: 20,
      paddingBottom: 28,
      paddingTop: 8,
      gap: 18,
      flexGrow: 1,
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
    },
    heading: {
      fontFamily: theme.fonts.semibold,
      fontSize: 22,
      lineHeight: 32,
      color: theme.colors.heading,
    },
    title: {
      fontFamily: theme.fonts.semibold,
      fontSize: 16,
      lineHeight: 24,
      color: theme.colors.heading,
      flexShrink: 1,
    },
    price: {
      fontFamily: theme.fonts.semibold,
      fontSize: 28,
      lineHeight: 40,
      color: theme.colors.heading,
    },
    card: {
      padding: 16,
      gap: 10,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
  }),
};
const ui = StyleSheet.create({
  intro: { gap: 4 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  day: {
    minHeight: 52,
    minWidth: 48,
    flexBasis: '21%',
    flexGrow: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.profileBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayLabel: {
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: theme.colors.heading,
  },
  dayState: {
    fontFamily: theme.fonts.regular,
    fontSize: 10,
    lineHeight: 14,
    color: theme.colors.textSecondary,
  },
  selected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  selectedText: { color: theme.colors.surface },
  disabled: { opacity: 0.5 },
  summary: {
    backgroundColor: theme.colors.successBackground,
    borderStyle: 'dashed',
  },
  line: {
    gap: 4,
    borderTopWidth: 1,
    borderTopColor: theme.colors.divider,
    paddingTop: 12,
  },
  weekday: {
    fontFamily: theme.fonts.medium,
    fontSize: 14,
    lineHeight: 22,
    color: theme.colors.primary,
  },
  basketHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  basketNumber: {
    fontFamily: theme.fonts.semibold,
    fontSize: 12,
    lineHeight: 20,
    color: theme.colors.primary,
    backgroundColor: theme.colors.successBackground,
    borderRadius: 12,
    padding: 8,
    overflow: 'hidden',
  },
  dayPrompt: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  selectionHeader: { gap: 2 },
  clearDay: {
    alignSelf: 'flex-end',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  clearDayLabel: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.primary,
  },
  primaryAction: { borderRadius: 26, minHeight: 52 },
  secondaryAction: {
    borderRadius: 26,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  secondaryLabel: { color: theme.colors.primary },
  success: {
    backgroundColor: theme.colors.successBackground,
    alignItems: 'center',
  },
  successMark: {
    fontFamily: theme.fonts.semibold,
    fontSize: 28,
    lineHeight: 44,
    width: 44,
    textAlign: 'center',
    borderRadius: 22,
    overflow: 'hidden',
    color: theme.colors.surface,
    backgroundColor: theme.colors.primary,
  },
  error: {
    fontFamily: theme.fonts.regular,
    fontSize: 14,
    color: theme.colors.error,
    lineHeight: 22,
  },
});
