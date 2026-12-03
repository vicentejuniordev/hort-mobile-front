import { Image, type ImageSource } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/tokens';

export function AccountAction({
  title,
  description,
  href,
  icon,
  onPress,
}: {
  title: string;
  description: string;
  icon: ImageSource;
} & ({ href: Href; onPress?: never } | { href?: never; onPress: () => void })) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      onPress={() => {
        if (onPress) onPress();
        else if (href) router.push(href);
      }}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Image
        source={icon}
        contentFit="contain"
        accessible={false}
        style={styles.icon}
      />
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <Text accessible={false} style={styles.chevron}>
        ›
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 76,
    padding: 16,
    gap: 12,
    borderRadius: 12,
    backgroundColor: '#D9E5D9',
  },
  icon: { width: 22.15, height: 22.15 },
  copy: { flex: 1, gap: 4 },
  title: {
    fontFamily: theme.fonts.medium,
    fontSize: 14,
    lineHeight: 22,
    color: theme.colors.heading,
  },
  description: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.label,
  },
  chevron: { fontSize: 26, lineHeight: 32, color: theme.colors.primary },
  pressed: { opacity: 0.7 },
});
