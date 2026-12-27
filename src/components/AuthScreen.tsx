import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { TextInput } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import BrandButton from './BrandButton';
import Theme from '../theme';

type Props = {
  title: string;
  children: ReactNode;
  submitLabel: string;
  onSubmit: () => void;
  loading: boolean;
  prompt: string;
  linkLabel: string;
  onLink: () => void;
};

export function AuthScreen({
  title,
  children,
  submitLabel,
  onSubmit,
  loading,
  prompt,
  linkLabel,
  onLink,
}: Props) {
  const navigation = useNavigation();
  const focused = useIsFocused();
  const { width } = useWindowDimensions();
  const swingLogo = require('../../assets/swing-logo.png');
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {focused && <StatusBar barStyle="light-content" />}
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        bounces={false}
      >
        <SafeAreaView edges={['left', 'right']} style={styles.hero}>
          <View style={styles.column}>
            <View style={styles.navRow}>
              <Pressable
                onPress={() => navigation.goBack()}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={({ pressed }) => [styles.back, pressed && styles.pressed]}
              >
                <MaterialCommunityIcons name="arrow-left" size={23} color={Theme.IVORY} />
              </Pressable>
              <Image source={swingLogo} style={styles.logo} accessible accessibilityLabel="Swing" />
            </View>
            <View style={styles.eyebrowRow}>
              <View style={styles.rule} />
              <Text style={styles.eyebrow}>YOUR COURTSIDE CLUB</Text>
            </View>
            <Text
              accessibilityRole="header"
              style={[styles.header, { fontSize: Math.min(46, (width - 48) * 0.13) }]}
            >
              {title}
              <Text style={styles.period}>.</Text>
            </Text>
          </View>
        </SafeAreaView>

        <SafeAreaView edges={['left', 'right', 'bottom']}>
          <View style={[styles.column, styles.form]}>
            {children}
            <BrandButton
              label={submitLabel}
              onPress={onSubmit}
              loading={loading}
              style={styles.submitButton}
            />
            <View style={styles.linkRow}>
              <Text style={styles.prompt}>{prompt}</Text>
              <Pressable onPress={onLink} accessibilityRole="link" hitSlop={8}>
                <Text style={styles.linkText}>{linkLabel}</Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </ScrollView>
    </SafeAreaView>
  );
}

type FieldProps = Omit<ComponentProps<typeof TextInput>, 'label' | 'error'> & {
  label: string;
  error: string;
};

export function AuthField({ label, error, ...props }: FieldProps) {
  return (
    <>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        mode="outlined"
        accessibilityLabel={label}
        autoCapitalize="none"
        autoCorrect={false}
        outlineColor={Theme.PRIMARY_BORDER}
        activeOutlineColor={Theme.PRIMARY}
        textColor={Theme.EVERGREEN}
        error={Boolean(error)}
        style={styles.input}
        outlineStyle={styles.inputOutline}
        {...props}
      />
      {error ? (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {error}
        </Text>
      ) : null}
    </>
  );
}

export function PasswordField(props: Omit<FieldProps, 'label'>) {
  const [visible, setVisible] = useState(false);
  return (
    <AuthField
      {...props}
      label="Password"
      secureTextEntry={!visible}
      right={
        <TextInput.Icon
          icon={visible ? 'eye-off-outline' : 'eye-outline'}
          onPress={() => setVisible((current) => !current)}
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.EVERGREEN },
  scroll: { flex: 1, backgroundColor: Theme.IVORY },
  column: { width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 24 },
  hero: { backgroundColor: Theme.EVERGREEN, paddingTop: 8, paddingBottom: 32 },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.PRIMARY,
  },
  pressed: { opacity: 0.75 },
  logo: { width: 60, height: 60, tintColor: Theme.SURFACE, marginRight: -8 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  rule: { width: 30, height: 2, backgroundColor: Theme.GOLD },
  eyebrow: { ...Theme.styles.brandEyebrow, flexShrink: 1 },
  header: { color: Theme.IVORY, fontWeight: '800', letterSpacing: -1.6 },
  period: { color: Theme.GOLD },
  form: { paddingTop: 12, paddingBottom: 32 },
  fieldLabel: {
    marginTop: 20,
    marginBottom: 8,
    fontSize: 15,
    fontWeight: '700',
    color: Theme.PRIMARY,
  },
  input: { backgroundColor: Theme.WARM_WHITE },
  inputOutline: { borderRadius: 16 },
  errorText: { color: Theme.DANGER, fontSize: 13, marginTop: 6 },
  submitButton: { marginTop: 28 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 24,
  },
  prompt: { color: Theme.SUB_TEXT_COLOR, fontSize: 15 },
  linkText: { color: Theme.PRIMARY, fontSize: 15, fontWeight: '700' },
});
