import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/tokens';
import type { PublicProduct } from '../discovery';
import { offerMoney } from '../presentation';

// Illustrations from the approved design; never presented as producer photos.
export function productArtwork(name: string) {
  switch (name.trim().toLocaleLowerCase('pt-BR')) {
    case 'cebola':
      return require('../../../../assets/garden/onion.png');
    case 'tomate':
      return require('../../../../assets/garden/tomato.png');
    case 'banana':
      return require('../../../../assets/garden/banana.png');
    default:
      return require('../../../../assets/products/product-illustration.png');
  }
}

export const publicProductUnit = (unit: PublicProduct['unit']) =>
  ({ unidade: 'un.', kg: 'kg', g: 'g', l: 'L', maco: 'maço' })[unit];

export function PublicProductCard({
  product,
  producerId,
  width = 160,
}: {
  product: PublicProduct;
  producerId: number;
  width?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver produto ${product.name}, ${offerMoney(product.price)} por ${publicProductUnit(product.unit)}`}
      onPress={() =>
        router.push({
          pathname:
            '/(cliente)/catalogo/hortas/[produtorId]/produtos/[produtoId]',
          params: {
            produtorId: String(producerId),
            produtoId: String(product.id),
          },
        })
      }
      style={({ pressed }) => [
        styles.card,
        { width },
        pressed && { opacity: 0.65 },
      ]}
    >
      <View style={styles.imageWell}>
        <Image
          source={productArtwork(product.name)}
          contentFit="contain"
          style={styles.image}
          accessible={false}
        />
      </View>
      <Text numberOfLines={2} style={styles.name}>
        {product.name}
      </Text>
      <Text style={styles.price}>
        {offerMoney(product.price)}
        <Text style={styles.unit}> /{publicProductUnit(product.unit)}</Text>
      </Text>
      <Text style={styles.link}>Ver produto</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 192,
    borderRadius: 16,
    padding: 12,
    gap: 8,
    borderColor: theme.colors.border,
    borderWidth: 1,
    backgroundColor: theme.colors.surface,
  },
  imageWell: {
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: theme.colors.successBackground,
  },
  image: { width: 88, height: 60 },
  name: {
    fontFamily: theme.fonts.medium,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.heading,
  },
  price: {
    fontFamily: theme.fonts.semibold,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.primary,
  },
  unit: { fontFamily: theme.fonts.regular, fontSize: 11 },
  link: {
    fontFamily: theme.fonts.medium,
    fontSize: 11,
    lineHeight: 17,
    color: theme.colors.textSecondary,
    marginTop: 'auto',
  },
});
