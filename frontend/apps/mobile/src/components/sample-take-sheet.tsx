import type { SampleTake } from '@clapback/demo-data';
import { colors, radii, spacing } from '@clapback/ui';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from './app-text';

type SampleTakeSheetProps = {
  visible: boolean;
  takes: SampleTake[];
  onChoose: (take: SampleTake) => void;
  onClose: () => void;
};

/** Stands in for the phone's video library when the app runs in a browser. */
export function SampleTakeSheet({ visible, takes, onChoose, onClose }: SampleTakeSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close video library" style={styles.scrim} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.copy}>
          <AppText variant="heading">Your takes</AppText>
          <AppText variant="body" tone="soft">Two sample recordings. Try the one that slips up first.</AppText>
        </View>
        {takes.map(take => (
          <Pressable
            key={take.id}
            accessibilityRole="button"
            onPress={() => onChoose(take)}
            style={({ pressed }) => [styles.take, pressed && styles.pressed]}>
            <View style={styles.icon}><Ionicons name="videocam" size={20} color={colors.ink} /></View>
            <View style={styles.takeCopy}>
              <AppText variant="bodyStrong">{take.note}</AppText>
              <AppText variant="caption" tone="muted">{take.fileName}, {take.durationSeconds} seconds</AppText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.inkMuted} />
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl, backgroundColor: colors.canvas, padding: spacing[5], paddingTop: 0, paddingBottom: spacing[8], gap: spacing[3] },
  handle: { width: 38, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, alignSelf: 'center', marginTop: spacing[3] },
  copy: { gap: spacing[1], marginBottom: spacing[1] },
  take: { minHeight: 72, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: spacing[3], flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  pressed: { opacity: 0.84 },
  icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' },
  takeCopy: { flex: 1, gap: 1 },
});
