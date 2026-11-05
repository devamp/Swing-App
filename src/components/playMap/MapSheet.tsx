import type { PropsWithChildren } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import GlassSurface from '../GlassSurface';
import type { PlayMapColors } from '../../hooks/usePlayMapAppearance';

export default function MapSheet({
  visible,
  title,
  onClose,
  colors,
  children,
  scrollable = true,
}: PropsWithChildren<{
  visible: boolean;
  title: string;
  onClose: () => void;
  colors: PlayMapColors;
  scrollable?: boolean;
}>) {
  const { height } = useWindowDimensions();
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel={`Close ${title}`}
          accessibilityRole="button"
        />
        <SafeAreaView
          edges={['bottom', 'left', 'right']}
          style={[styles.sheet, { backgroundColor: colors.surface, maxHeight: height * 0.85 }]}
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
        >
          <GlassSurface
            style={[
              styles.heading,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Close ${title}`}
              onPress={onClose}
              style={styles.close}
            >
              <MaterialCommunityIcons name="close" size={24} color={colors.accent} />
            </Pressable>
          </GlassSurface>
          {scrollable ? (
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
              {children}
            </ScrollView>
          ) : (
            <View style={[styles.content, { flexShrink: 1 }]}>{children}</View>
          )}
        </SafeAreaView>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#00000055', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 20,
    paddingRight: 8,
    borderBottomWidth: 1,
    minHeight: 60,
  },
  title: { flex: 1, fontSize: 20, fontWeight: '800' },
  close: { minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 20, paddingBottom: 30, gap: 16 },
});
