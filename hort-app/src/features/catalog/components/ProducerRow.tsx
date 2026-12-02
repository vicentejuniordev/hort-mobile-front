import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/tokens';
import type { Producer } from '../discovery';
import { FavoriteProducerButton } from './FavoriteProducerButton';

export function ProducerRow({ producer }: { producer: Producer }) {
  const [favoriteError, setFavoriteError] = useState('');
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
              pathname: '/(cliente)/catalogo/hortas/[produtorId]',
              params: { produtorId: String(producer.id) },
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
        <FavoriteProducerButton
          producer={producer}
          onError={setFavoriteError}
        />
      </View>
      {!!favoriteError && (
        <Text accessibilityRole="alert" style={styles.error}>
          {favoriteError}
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
  pressed: { opacity: 0.6 },
  error: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    color: theme.colors.error,
    marginTop: 4,
  },
});
