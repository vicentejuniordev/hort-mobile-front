import { Image } from 'expo-image';
import { Pressable, StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/tokens';
import type { Producer } from '../discovery';
import { useFavoriteProducer } from '../useDiscovery';

export function FavoriteProducerButton({
  producer,
  rounded = false,
  onError,
}: {
  producer: Producer;
  rounded?: boolean;
  onError: (message: string) => void;
}) {
  const favorite = useFavoriteProducer();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${producer.favorito ? 'Remover' : 'Adicionar'} ${producer.nome} ${producer.favorito ? 'dos' : 'aos'} favoritos`}
      accessibilityState={{
        selected: producer.favorito,
        disabled: favorite.isPending,
        busy: favorite.isPending,
      }}
      disabled={favorite.isPending}
      onPress={() => {
        onError('');
        favorite.mutate(
          { id: producer.id, selected: !producer.favorito },
          {
            onError: () =>
              onError(
                'Não foi possível atualizar o favorito. Tente novamente.',
              ),
          },
        );
      }}
      style={({ pressed }) => [
        styles.button,
        rounded && styles.rounded,
        (pressed || favorite.isPending) && styles.pressed,
      ]}
    >
      <Image
        source={
          producer.favorito
            ? require('../../../../assets/home/heart-filled.svg')
            : require('../../../../assets/home/heart-outline.svg')
        }
        contentFit="contain"
        style={styles.icon}
        accessible={false}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rounded: {
    minHeight: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  icon: { width: 20, height: 19 },
  pressed: { opacity: 0.6 },
});
