import { StyleSheet, Text, View } from 'react-native';
import type { CanvasProps } from './PlayMapCanvas';
export default function PlayMapCanvas({ colors }: CanvasProps) {
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          justifyContent: 'center',
          alignItems: 'center',
          padding: 24,
          backgroundColor: colors.background,
        },
      ]}
    >
      <Text style={{ color: colors.text }}>
        Interactive maps are available in the iOS and Android app. Use List to explore courts and
        games here.
      </Text>
    </View>
  );
}
