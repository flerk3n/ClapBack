import { UNIQLO_MENS_OUTFIT_HAUL_BOUNTY_ID, bountyVisuals } from '@clapback/demo-data';
import { colors } from '@clapback/ui';
import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

const art: Record<string, number> = {
  'b4fd66c8-8434-4a12-814b-b9c04f835900': require('../../assets/bounties/serum.webp'),
  'ccfbe460-c852-49f8-a2fd-0032e7553f61': require('../../assets/bounties/trainer.webp'),
  '4cd42158-b24b-493b-b945-87385627a735': require('../../assets/bounties/onigiri.webp'),
  '8b0cce8a-761e-40e4-930e-1941a670f920': require('../../assets/bounties/mic.webp'),
  '195509a2-2a00-4ba5-bf4a-383599e5cc64': require('../../assets/bounties/tote.webp'),
  [UNIQLO_MENS_OUTFIT_HAUL_BOUNTY_ID]: require('../../assets/bounties/tees.webp'),
};

/** The product shot for a bounty, filling whatever frame it is given. */
export function BountyArt({ bountyId, style }: { bountyId: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[styles.frame, { backgroundColor: bountyVisuals[bountyId]?.field ?? colors.inkSoft }, style]}>
      <Image source={art[bountyId]} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={{ top: '6%', left: '50%' }} />
    </View>
  );
}

const styles = StyleSheet.create({ frame: { overflow: 'hidden' } });
