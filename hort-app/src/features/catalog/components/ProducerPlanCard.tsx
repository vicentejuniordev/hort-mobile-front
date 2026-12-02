import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/tokens';
import type { Offer } from '../model';
import { basketCount, offerMoney } from '../presentation';
import { planFrequency, planPalette } from '../planAppearance';

export function ProducerPlanCard({
  offer,
  width,
}: {
  offer: Offer;
  width: number;
}) {
  const palette = planPalette(offer.id);
  return (
    <View
      style={[
        styles.card,
        {
          width,
          backgroundColor: palette.background,
          borderColor: palette.border,
        },
      ]}
    >
      <View style={styles.heading}>
        <Text style={styles.name}>{offer.nome}</Text>
        <View style={[styles.badge, { backgroundColor: palette.badge }]}>
          <Text style={[styles.frequency, { color: palette.accent }]}>
            {planFrequency(offer.periodicidade_semanal)}
          </Text>
        </View>
      </View>
      <View>
        <Text style={styles.description}>{offer.categoria}</Text>
        <Text style={styles.included}>{basketCount(offer)} no plano</Text>
      </View>
      <View style={[styles.priceRow, { borderColor: palette.border }]}>
        <Text style={styles.description}>Valor do plano</Text>
        <Text style={[styles.price, { color: palette.accent }]}>
          {offerMoney(offer.valor)}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ver plano ${offer.nome}, ${basketCount(offer)}, ${offerMoney(offer.valor)}`}
        onPress={() =>
          router.push({
            pathname: '/(cliente)/catalogo/[id]',
            params: { id: String(offer.id) },
          })
        }
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: palette.accent },
          pressed && { opacity: 0.65 },
        ]}
      >
        <Text style={styles.buttonLabel}>Ver plano</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 264,
    padding: 16,
    gap: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    justifyContent: 'space-between',
  },
  heading: {
    alignItems: 'flex-start',
    gap: 8,
    flexWrap: 'wrap',
  },
  name: {
    fontFamily: theme.fonts.semibold,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.heading,
    flexGrow: 1,
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: theme.colors.successBackground,
  },
  frequency: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.primary,
  },
  description: {
    fontFamily: theme.fonts.regular,
    fontSize: 13,
    lineHeight: 20,
    color: theme.colors.textSecondary,
  },
  priceRow: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 2,
  },
  price: {
    fontFamily: theme.fonts.semibold,
    fontSize: 28,
    lineHeight: 40,
    color: theme.colors.heading,
  },
  button: {
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  buttonLabel: {
    fontFamily: theme.fonts.semibold,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.surface,
  },
  included: {
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: theme.colors.heading,
    marginTop: 4,
  },
});
