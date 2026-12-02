import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/tokens';
import type { Offer } from '../model';
import { basketCount, offerMoney } from '../presentation';

export function ProducerPlanCard({
  offer,
  width,
}: {
  offer: Offer;
  width: number;
}) {
  return (
    <View style={[styles.card, { width }]}>
      <View style={styles.heading}>
        <Text style={styles.name}>{offer.nome}</Text>
        <View style={styles.badge}>
          <Text style={styles.frequency}>
            {offer.periodicidade_semanal === 7
              ? 'Todos os dias'
              : `${offer.periodicidade_semanal}x / semana`}
          </Text>
        </View>
      </View>
      <View>
        <Text numberOfLines={2} style={styles.description}>
          {offer.categoria}
        </Text>
        <Text style={styles.description}>{basketCount(offer)}</Text>
      </View>
      <View style={styles.priceRow}>
        <Text style={styles.price}>{offerMoney(offer.valor)}</Text>
        <Text style={styles.description}>por plano</Text>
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
        style={({ pressed }) => [styles.button, pressed && { opacity: 0.65 }]}
      >
        <Text style={styles.buttonLabel}>Ver plano</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 208,
    padding: 16,
    gap: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    justifyContent: 'space-between',
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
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
    fontSize: 10,
    lineHeight: 15,
    color: theme.colors.primary,
  },
  description: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.textSecondary,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  price: {
    fontFamily: theme.fonts.semibold,
    fontSize: 24,
    lineHeight: 34,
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
});
