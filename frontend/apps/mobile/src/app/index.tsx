import { demoBounties } from '@clapback/demo-data';
import { colors, shadows, spacing } from '@clapback/ui';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { BountyArt } from '@/components/bounty-art';
import { BrandMark } from '@/components/brand-mark';
import { Screen } from '@/components/screen';
import { useMockApp } from '@/state/mock-app-provider';

const artOf = (brandName: string) => demoBounties.find((bounty) => bounty.brandName === brandName)!.id;

function CardArtwork() {
  return (
    <View style={styles.artwork}>
      <BountyArt bountyId={artOf('Aster Run')} style={[styles.artCard, styles.backCard]} />
      <BountyArt bountyId={artOf('Nori House')} style={[styles.artCard, styles.middleCard]} />
      <BountyArt bountyId={artOf('GlowPop')} style={styles.artCard} />
      <View style={styles.floatHeart}><Ionicons name="heart" size={24} color={colors.coral} /></View>
    </View>
  );
}

export default function WelcomeScreen() {
  const { creator, isHydrated, isAuthenticated, loginDemo } = useMockApp();
  // Creators who already picked niches go straight to their deck.
  const onboarded = creator.allNiches || creator.niches.length > 0;
  const [loading, setLoading] = useState<'instagram' | 'demo' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isHydrated && isAuthenticated) router.replace(onboarded ? '/(tabs)/discover' : '/onboarding/profile');
  }, [isAuthenticated, isHydrated, onboarded]);

  const continueWithDemo = async (source: 'instagram' | 'demo') => {
    setLoading(source);
    setError(null);
    try {
      await loginDemo();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Could not sign you in. Try again.');
    } finally {
      setLoading(null);
    }
  };

  if (!isHydrated || isAuthenticated) {
    return <View style={styles.loader}><ActivityIndicator color={colors.coral} /></View>;
  }

  return (
    <Screen style={styles.screen}>
      <View style={styles.header}><BrandMark /></View>
      <CardArtwork />
      <View style={styles.copy}>
        <AppText variant="display">Your next paid idea starts here.</AppText>
        <AppText variant="bodyLarge" tone="soft">
          Swipe into brand Bounties, make the content your way, and let the crowd pick what lands.
        </AppText>
      </View>
      <View style={styles.actions}>
        <AppButton
          label="Continue with Instagram"
          icon="logo-instagram"
          loading={loading === 'instagram'}
          onPress={() => continueWithDemo('instagram')}
        />
        <AppButton
          label="Explore as Guest Creator"
          variant="secondary"
          loading={loading === 'demo'}
          onPress={() => continueWithDemo('demo')}
        />
        {error ? <AppText variant="caption" style={styles.error}>{error}</AppText> : null}
        <AppText variant="caption" tone="muted" style={styles.note}>
          Preview build. Both options open a sample creator profile.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: spacing[1], paddingBottom: spacing[2], justifyContent: 'space-between' },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas },
  header: { height: 44, justifyContent: 'center' },
  artwork: { flex: 1, minHeight: 180, maxHeight: 250, alignItems: 'center', justifyContent: 'center', marginVertical: spacing[1] },
  artCard: { position: 'absolute', width: 170, height: 220, borderRadius: 24, overflow: 'hidden', ...shadows.card },
  backCard: { transform: [{ translateX: -50 }, { rotate: '-13deg' }, { scale: 0.9 }] },
  middleCard: { transform: [{ translateX: 46 }, { rotate: '12deg' }, { scale: 0.93 }] },
  floatHeart: { position: 'absolute', right: 24, bottom: 28, width: 46, height: 46, borderRadius: 23, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadows.floating },
  copy: { gap: spacing[2], marginBottom: spacing[3] },
  actions: { gap: spacing[2] },
  error: { textAlign: 'center', color: colors.crimson },
  note: { textAlign: 'center', paddingHorizontal: spacing[4], fontSize: 11 },
});
