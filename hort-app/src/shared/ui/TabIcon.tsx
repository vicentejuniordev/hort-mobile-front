import { Image, type ImageProps, type ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';

export function TabIcon({
  source,
  focused,
  color,
  width = 24,
  height = 24,
  testID,
}: {
  source: ImageSource;
  focused: boolean;
  color: ImageProps['tintColor'];
  width?: number;
  height?: number;
  testID?: string;
}) {
  return (
    <View
      testID={focused ? testID : undefined}
      style={[styles.indicator, focused && styles.selected]}
    >
      <Image
        source={source}
        contentFit="contain"
        tintColor={color}
        style={{ width, height }}
        accessible={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  indicator: {
    width: 64,
    height: 32,
    borderRadius: 999,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: '#64A249' },
});
