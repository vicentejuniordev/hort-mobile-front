import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/tokens';
import type { Producer } from '../discovery';
import { useFavoriteProducer } from '../useDiscovery';

export function ProducerRow({ producer }: { producer: Producer }) {
  const favorite = useFavoriteProducer();
  const [failedPhoto, setFailedPhoto] = useState(false);
  const photo = producer.foto_url && !failedPhoto;
  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ver planos de ${producer.nome}`}
          onPress={() =>
            router.push({
              pathname: '/(cliente)/catalogo/planos',
              params: { produtor: String(producer.id), nome: producer.nome },
            })
          }
          style={({ pressed }) => [styles.business, pressed && styles.pressed]}
        >
          <View style={[styles.photo, !photo && styles.placeholder]}>
            <Image
              source={
                photo
                  ? { uri: producer.foto_url }
                  : producer.tipo_estabelecimento === 'horta'
                    ? require('../../../../assets/home/category-garden.svg')
                    : require('../../../../assets/home/category-market.svg')
              }
              contentFit={photo ? 'cover' : 'contain'}
              style={photo ? styles.photo : styles.placeholderIcon}
              onError={() => setFailedPhoto(true)}
              accessible={false}
            />
          </View>
          <Text style={styles.name}>{producer.nome}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${producer.favorito ? 'Remover' : 'Adicionar'} ${producer.nome} ${producer.favorito ? 'dos' : 'aos'} favoritos`}
          accessibilityState={{
            selected: producer.favorito,
            disabled: favorite.isPending,
            busy: favorite.isPending,
          }}
          disabled={favorite.isPending}
          onPress={() =>
            favorite.mutate({ id: producer.id, selected: !producer.favorito })
          }
          style={({ pressed }) => [
            styles.favorite,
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
            style={styles.heart}
            accessible={false}
          />
        </Pressable>
      </View>
      {favorite.isError && (
        <Text accessibilityRole="alert" style={styles.error}>
          Não foi possível atualizar o favorito. Tente novamente.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 24, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 4 },
  business: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    gap: 16,
  },
  photo: { width: 56, height: 48, borderRadius: 10, flexShrink: 0 },
  placeholder: {
    backgroundColor: '#EDF6EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: { width: 24, height: 24 },
  name: {
    flex: 1,
    fontFamily: theme.fonts.bold,
    fontSize: 12,
    lineHeight: 20,
    color: '#2C2C2C',
  },
  favorite: {
    minWidth: 44,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heart: { width: 20, height: 19 },
  pressed: { opacity: 0.6 },
  error: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    color: theme.colors.error,
    marginTop: 4,
  },
});
