import { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import { Button, Switch } from 'react-native-paper';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { TennisRatingSlider } from '../navigation/screens/onboarding/TennisRatingSlider';
import { useMatchRating } from '../hooks/useMatchRating';
import { AppAlert, SwingError, userService } from '../services';
import { formatRating, type Rating } from '../services/ratings';
import Theme from '../theme';
import type { Sport } from '../types';
import { RatingField } from './RatingField';

type Props = {
  sport: Sport;
  shareRating: boolean;
  onShareChange: (share: boolean) => void;
};

export function MatchRatingControl({ sport, shareRating, onShareChange }: Props) {
  const client = useQueryClient();
  const [editing, setEditing] = useState(false);
  const {
    userId,
    profile,
    saved: rating,
    draft,
    invalid,
    tennis,
    setTennis,
    system,
    text,
    setText,
  } = useMatchRating(sport);

  useEffect(() => {
    if (!rating && shareRating) onShareChange(false);
  }, [rating, onShareChange, shareRating]);

  const save = useMutation({
    mutationFn: (entry: Rating) => userService.addRating(userId!, sport, entry),
    onSuccess: async () => {
      setEditing(false);
      await Promise.all(
        ['profile', 'loadInitialUser'].map((key) =>
          client.invalidateQueries({ queryKey: [key, userId] }),
        ),
      );
    },
    onError: (error) => {
      void profile.refetch();
      SwingError.showAlert(error);
    },
  });

  const confirmSave = () => {
    if (!draft || !userId || save.isPending) return;
    Keyboard.dismiss();
    AppAlert.alert(
      'Save rating to your profile?',
      `Save ${formatRating(draft)} to your Swing profile? You can choose whether to show it on this match after saving.`,
      [
        { text: 'Save to profile', onPress: () => save.mutate(draft) },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  const unavailable = profile.isError || !profile.data;
  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <View style={styles.copy}>
          <Text style={styles.title}>Show my rating on this match</Text>
          <Text style={styles.caption} accessibilityLiveRegion="polite">
            {rating
              ? `${formatRating(rating)} · ${shareRating ? 'Visible to everyone' : 'Hidden on this match'}`
              : profile.isLoading
                ? 'Loading rating…'
                : unavailable
                  ? 'Couldn’t load your profile.'
                  : 'No rating saved for this sport.'}
          </Text>
        </View>
        <Switch
          accessibilityLabel="Show my rating on this match"
          value={!!rating && shareRating}
          disabled={!rating}
          onValueChange={onShareChange}
          color={Theme.PRIMARY}
        />
      </View>
      {!rating &&
        !profile.isLoading &&
        (unavailable ? (
          <Button onPress={() => void profile.refetch()}>Try again</Button>
        ) : !editing ? (
          <Button mode="outlined" onPress={() => setEditing(true)}>
            Add rating
          </Button>
        ) : (
          <>
            {sport === 'tennis' && <TennisRatingSlider value={tennis} onChange={setTennis} />}
            <RatingField system={system} value={text} invalid={invalid} onChangeText={setText} />
            <View style={styles.actions}>
              <Button disabled={save.isPending} onPress={() => setEditing(false)}>
                Cancel
              </Button>
              <Button
                mode="contained"
                disabled={!draft || save.isPending}
                loading={save.isPending}
                onPress={confirmSave}
              >
                Save rating
              </Button>
            </View>
          </>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 16, padding: 14, gap: 12, backgroundColor: Theme.PRIMARY_LIGHT },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  copy: { flex: 1, gap: 4 },
  title: { color: Theme.PRIMARY, fontSize: 15, fontWeight: '700' },
  caption: { color: Theme.SUB_TEXT_COLOR, fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 },
});
