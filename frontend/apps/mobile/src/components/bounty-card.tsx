import type { Bounty } from '@clapback/contracts';
import { colors, formatCurrency, radii, shadows, spacing } from '@clapback/ui';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useMemo, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { AppText } from './app-text';
import { BountyArt } from './bounty-art';

const SWIPE_THRESHOLD = 105;

type BountyCardProps = {
  bounty: Bounty;
  active?: boolean;
  cardHeight?: number;
  onAccept: () => void;
  onSkip: () => void;
  onOpenDetails: () => void;
};

export function BountyCard({
  bounty,
  active = true,
  cardHeight: customCardHeight,
  onAccept,
  onSkip,
  onOpenDetails,
}: BountyCardProps) {
  // Dragging can only be driven from JS, and one value cannot switch drivers, so nothing here uses the native one.
  const [position] = useState(() => new Animated.ValueXY());
  // In a browser the end of a drag also arrives as a click, which would open the brief.
  const [dragging, setDragging] = useState(false);
  const { height } = useWindowDimensions();
  const cardHeight = customCardHeight ?? Math.max(420, Math.min(560, height - 315));

  const completeSwipe = useCallback(
    (direction: 'left' | 'right') => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      Animated.timing(position, {
        toValue: { x: direction === 'right' ? 520 : -520, y: 12 },
        duration: 260,
        useNativeDriver: false,
      }).start(() => {
        if (direction === 'right') {
          onAccept();
        } else {
          onSkip();
        }
        position.setValue({ x: 0, y: 0 });
      });
    },
    [onAccept, onSkip, position],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        // Capture, so a horizontal drag wins over the Pressable that opens the brief.
        onMoveShouldSetPanResponderCapture: (_, gesture) =>
          active && Math.abs(gesture.dx) > 8 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderGrant: () => setDragging(true),
        onPanResponderMove: Animated.event([null, { dx: position.x, dy: position.y }], {
          useNativeDriver: false,
        }),
        onPanResponderRelease: (_, gesture) => {
          setTimeout(() => setDragging(false), 250);
          if (gesture.dx > SWIPE_THRESHOLD) return completeSwipe('right');
          if (gesture.dx < -SWIPE_THRESHOLD) return completeSwipe('left');
          Animated.spring(position, {
            toValue: { x: 0, y: 0 },
            damping: 18,
            stiffness: 170,
            useNativeDriver: false,
          }).start();
        },
        onPanResponderTerminate: () => {
          setDragging(false);
          Animated.spring(position, { toValue: { x: 0, y: 0 }, damping: 18, stiffness: 170, useNativeDriver: false }).start();
        },
      }),
    [active, completeSwipe, position],
  );

  const rotate = position.x.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: ['-7deg', '0deg', '7deg'],
    extrapolate: 'clamp',
  });
  const acceptOpacity = position.x.interpolate({ inputRange: [20, 110], outputRange: [0, 1], extrapolate: 'clamp' });
  const skipOpacity = position.x.interpolate({ inputRange: [-110, -20], outputRange: [1, 0], extrapolate: 'clamp' });

  const isInfluencer = bounty.type === 'INFLUENCER';

  return (
    <Animated.View
      aria-hidden={!active}
      {...(active ? panResponder.panHandlers : {})}
      style={[
        styles.card,
        { height: cardHeight },
        active
          ? { transform: [...position.getTranslateTransform(), { rotate }] }
          : { transform: [{ scale: 0.965 }, { translateY: 10 }] },
      ]}>
      <Pressable style={styles.cardPressable} onPress={onOpenDetails} disabled={!active || dragging}>
        <BountyArt bountyId={bounty.id} style={StyleSheet.absoluteFill} />

        {/* Top Badges Row */}
        <View style={styles.topRow}>
          <View style={[styles.badge, styles.typeBadge, isInfluencer && styles.influencerBadge]}>
            <Ionicons
              name={isInfluencer ? 'sparkles' : 'videocam-outline'}
              size={13}
              color={colors.white}
              style={{ marginRight: 4 }}
            />
            <AppText variant="eyebrow" tone="inverse">
              {bounty.type}
            </AppText>
          </View>

          <View style={styles.badge}>
            <AppText variant="caption" tone="inverse" style={styles.nicheLabel}>
              {bounty.niches[0]?.label}
            </AppText>
          </View>

          {isInfluencer && bounty.creatorClapScore ? (
            <View style={[styles.badge, styles.multiplierBadge]}>
              <Ionicons name="flash" size={10} color="#FFD166" style={{ marginRight: 2 }} />
              <AppText variant="eyebrow" style={{ color: '#FFD166', fontSize: 9.5 }}>
                {bounty.creatorClapScore}x Boost
              </AppText>
            </View>
          ) : null}
        </View>

        {/* Swipe Decision Stamps */}
        <Animated.View style={[styles.decisionBadge, styles.acceptDecision, { opacity: acceptOpacity }]}>
          <Ionicons name="heart" size={18} color={colors.eucalyptus} />
          <AppText variant="eyebrow" style={{ color: colors.eucalyptus }}>ACCEPT</AppText>
        </Animated.View>
        <Animated.View style={[styles.decisionBadge, styles.skipDecision, { opacity: skipOpacity }]}>
          <Ionicons name="close" size={19} color={colors.crimson} />
          <AppText variant="eyebrow" style={{ color: colors.crimson }}>SKIP</AppText>
        </Animated.View>

        {/* Bottom scrim */}
        <LinearGradient
          colors={['rgba(15,14,12,0)', 'rgba(15,14,12,0.62)', colors.mediaScrimBottom]}
          locations={[0, 0.42, 1]}
          style={styles.bottomScrim}>
          <View style={styles.brandRow}>
            <View style={styles.brandPill}>
              <AppText variant="eyebrow" tone="inverse" style={styles.brandName}>
                {bounty.brandName}
              </AppText>
              <Ionicons name="checkmark-circle" size={14} color="#6EE7B7" />
            </View>
            <View style={styles.infoPill}>
              <AppText variant="caption" tone="inverse" style={{ fontSize: 11, opacity: 0.85 }}>Tap for brief</AppText>
              <Ionicons name="chevron-forward" size={12} color="rgba(255,255,255,0.7)" />
            </View>
          </View>

          <AppText variant="title" tone="inverse" numberOfLines={1} style={styles.productTitle}>
            {bounty.productName}
          </AppText>
          <AppText variant="body" tone="inverse" numberOfLines={2} style={styles.brief}>
            {bounty.brief}
          </AppText>

          <View style={styles.payoutRow}>
            <View>
              <AppText variant="eyebrow" tone="inverse" style={styles.payoutCaption}>
                YOUR PAYOUT
              </AppText>
              <AppText variant="numberHero" tone="inverse" style={styles.payoutAmount}>
                {formatCurrency(bounty.creatorPayoutCents)}
              </AppText>
            </View>
            <View style={styles.deadlineContainer}>
              <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.9)" />
              <AppText variant="caption" tone="inverse" style={styles.deadlineText}>
                {bounty.displayDeadline}
              </AppText>
            </View>
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    width: '100%',
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: colors.inkSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    ...shadows.card,
  },
  cardPressable: { flex: 1 },
  topRow: {
    position: 'absolute',
    top: spacing[3],
    left: spacing[3],
    right: spacing[3],
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    minHeight: 26,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20,18,16,0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  typeBadge: { backgroundColor: 'rgba(20,18,16,0.68)' },
  influencerBadge: {
    backgroundColor: colors.eucalyptus,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  multiplierBadge: {
    backgroundColor: 'rgba(30,24,18,0.82)',
    borderColor: 'rgba(255,209,102,0.5)',
    marginLeft: 'auto',
    paddingHorizontal: 7,
  },
  nicheLabel: { fontSize: 11, letterSpacing: 0.3 },
  decisionBadge: {
    position: 'absolute',
    top: 75,
    zIndex: 5,
    paddingHorizontal: spacing[4],
    height: 42,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    borderWidth: 1.5,
    ...shadows.floating,
  },
  acceptDecision: {
    left: spacing[4],
    borderColor: colors.eucalyptus,
    transform: [{ rotate: '-7deg' }],
  },
  skipDecision: {
    right: spacing[4],
    borderColor: colors.crimson,
    transform: [{ rotate: '7deg' }],
  },

  // Bottom Scrim & Typography
  bottomScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing[4],
    paddingTop: 85,
    paddingBottom: spacing[4],
    gap: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(20,18,16,0.4)',
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  brandName: { opacity: 0.95, fontSize: 11 },
  infoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  productTitle: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '700',
    color: colors.white,
    letterSpacing: -0.4,
  },
  brief: {
    opacity: 0.9,
    maxWidth: '96%',
    fontSize: 14,
    lineHeight: 19,
    color: 'rgba(255,255,255,0.92)',
  },
  payoutRow: {
    marginTop: spacing[2],
    paddingTop: spacing[2],
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  payoutCaption: {
    fontSize: 10,
    letterSpacing: 1.2,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 1,
  },
  payoutAmount: {
    fontSize: 32,
    lineHeight: 34,
    letterSpacing: -1,
    color: colors.white,
  },
  deadlineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: spacing[3],
    paddingVertical: 5,
    borderRadius: radii.pill,
    marginBottom: 3,
  },
  deadlineText: {
    fontSize: 11,
    letterSpacing: 0.2,
    fontWeight: '600',
  },
});
