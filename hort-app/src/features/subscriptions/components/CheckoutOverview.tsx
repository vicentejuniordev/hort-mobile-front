import { StyleSheet, Text, View } from 'react-native';
import type { Offer } from '@/features/catalog/model';
import { basketCount, offerMoney } from '@/features/catalog/presentation';
import { planFrequency, planPalette } from '@/features/catalog/planAppearance';
import { theme } from '@/shared/theme/tokens';

export function CheckoutProgress({ step }: { step: 1 | 2 | 3 }) {
  return (
    <View
      style={ui.steps}
      accessible
      accessibilityLabel={`Etapa ${step} de 3: ${['Escolher dias', 'Revisar', 'Concluir'][step - 1]}`}
    >
      {['Dias', 'Revisão', 'Conclusão'].map((label, index) => (
        <View key={label} style={ui.step}>
          <View style={[ui.stepLine, index + 1 <= step && ui.activeLine]} />
          <Text style={[ui.stepLabel, index + 1 === step && ui.activeLabel]}>
            {index + 1}. {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function CheckoutOverview({ offer }: { offer: Offer }) {
  const palette = planPalette(offer.id);
  return (
    <View
      style={[
        ui.summary,
        { backgroundColor: palette.background, borderColor: palette.border },
      ]}
    >
      <Text style={[ui.eyebrow, { color: palette.accent }]}>SEU PLANO</Text>
      <Text style={ui.name}>{offer.nome}</Text>
      <Text style={ui.category}>{offer.categoria}</Text>
      <View style={ui.facts}>
        {[basketCount(offer), planFrequency(offer.periodicidade_semanal)].map(
          (text) => (
            <Text
              key={text}
              style={[
                ui.badge,
                { backgroundColor: palette.badge, color: palette.accent },
              ]}
            >
              {text}
            </Text>
          ),
        )}
      </View>
      <View style={[ui.priceRow, { borderColor: palette.border }]}>
        <Text style={ui.priceLabel}>Valor atual do plano</Text>
        <Text style={[ui.price, { color: palette.accent }]}>
          {offerMoney(offer.valor)}
        </Text>
      </View>
    </View>
  );
}

const ui = StyleSheet.create({
  steps: { flexDirection: 'row', gap: 8 },
  step: { flex: 1, gap: 6 },
  stepLine: {
    height: 4,
    backgroundColor: theme.colors.divider,
    borderRadius: 2,
  },
  activeLine: { backgroundColor: theme.colors.primary },
  stepLabel: {
    fontFamily: theme.fonts.regular,
    fontSize: 11,
    lineHeight: 17,
    color: theme.colors.textSecondary,
  },
  activeLabel: {
    fontFamily: theme.fonts.semibold,
    color: theme.colors.heading,
  },
  summary: { borderWidth: 1, borderRadius: 22, padding: 18, gap: 6 },
  eyebrow: {
    fontFamily: theme.fonts.semibold,
    fontSize: 10,
    lineHeight: 16,
    letterSpacing: 1.2,
  },
  name: {
    fontFamily: theme.fonts.semibold,
    fontSize: 18,
    lineHeight: 27,
    color: theme.colors.heading,
  },
  category: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.textSecondary,
  },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 6 },
  badge: {
    fontFamily: theme.fonts.medium,
    fontSize: 11,
    lineHeight: 17,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  priceRow: { borderTopWidth: 1, paddingTop: 12, gap: 2 },
  priceLabel: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.textSecondary,
  },
  price: { fontFamily: theme.fonts.semibold, fontSize: 28, lineHeight: 40 },
});
