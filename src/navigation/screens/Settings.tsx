import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { useNavigation } from '@react-navigation/native';
import { useMutation } from '@tanstack/react-query';
import DeleteAccountConfirmation from '../../components/DeleteAccountConfirmation';
import { AppAlert } from '../../services/alertService';
import { authService } from '../../services/authService';
import { SwingError } from '../../services/errorService';
import Theme from '../../theme';

const green = Theme.PRIMARY;

export function Settings() {
  const navigation = useNavigation();
  const email = authService.getCurrentUser()?.email;
  const [confirmingDeletion, setConfirmingDeletion] = useState(false);
  const returnToLanding = () => navigation.reset({ index: 0, routes: [{ name: 'Landing' }] });
  const logout = useMutation({
    mutationFn: () => authService.logout(),
    onSuccess: returnToLanding,
    onError: (error) => SwingError.showAlert(error),
  });

  const confirmLogOut = () => {
    AppAlert.alert('Log out?', 'Are you sure you want to log out now?', [
      { text: 'Log out', style: 'destructive', onPress: () => logout.mutate() },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const confirmDelete = () => {
    AppAlert.alert(
      'Delete account?',
      'This permanently removes your Swing profile and cannot be undone.',
      [
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: () => setConfirmingDeletion(true),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to profile"
          onPress={() =>
            navigation.canGoBack()
              ? navigation.goBack()
              : navigation.navigate('Home', { screen: 'Profile' })
          }
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color={green} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>
          Settings
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.label}>
          YOUR ACCOUNT
        </Text>
        <View style={styles.card}>
          {!!email && (
            <>
              <View style={styles.row}>
                <MaterialCommunityIcons name="account-circle-outline" size={22} color={green} />
                <View style={styles.details}>
                  <Text style={styles.caption}>Signed in as</Text>
                  <Text selectable style={styles.email}>
                    {email}
                  </Text>
                </View>
              </View>
              <View style={styles.divider} />
            </>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: logout.isPending, busy: logout.isPending }}
            disabled={logout.isPending}
            onPress={confirmLogOut}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons name="logout" size={22} color={green} />
            <Text style={styles.action}>Log out</Text>
            {logout.isPending && <ActivityIndicator color={green} />}
          </Pressable>
        </View>
        <Text accessibilityRole="header" style={styles.label}>
          ACCOUNT DELETION
        </Text>
        <View style={styles.card}>
          <Pressable
            accessibilityRole="button"
            disabled={logout.isPending}
            onPress={confirmDelete}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons name="delete-outline" size={22} color={Theme.DANGER} />
            <View style={styles.details}>
              <Text style={styles.danger}>Delete account</Text>
              <Text style={styles.caption}>
                Permanently remove your Swing profile. This cannot be undone.
              </Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>
      {confirmingDeletion && (
        <DeleteAccountConfirmation
          onClose={() => setConfirmingDeletion(false)}
          onDeleted={returnToLanding}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8F6EF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6,
  },
  content: { paddingHorizontal: 20, paddingBottom: 32 },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E4EDDC',
  },
  title: {
    fontWeight: '700',
    fontSize: 25,
    letterSpacing: -0.8,
    color: green,
    flex: 1,
  },
  label: {
    color: '#607570',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.8,
    marginTop: 26,
    marginBottom: 12,
  },
  card: {
    borderRadius: 20,
    backgroundColor: '#FFFEFA',
    borderWidth: 1,
    borderColor: '#E4E3D8',
    paddingHorizontal: 18,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, paddingVertical: 14 },
  action: { color: green, fontSize: 16, fontWeight: '600', flex: 1 },
  details: { flex: 1, gap: 4 },
  email: { color: green, fontSize: 15, fontWeight: '600' },
  caption: { color: '#5A6D65', fontSize: 14, lineHeight: 20 },
  danger: { color: Theme.DANGER, fontSize: 16, fontWeight: '600' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#D6D9CD' },
  pressed: { opacity: 0.65 },
});
