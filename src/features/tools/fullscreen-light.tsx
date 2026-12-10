import * as Brightness from 'expo-brightness';
import { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, Text } from 'react-native';

/** Full-screen colour (mirror, red night light, screen strobe). Tap anywhere to close. */
export function FullscreenLight({
  visible,
  color,
  lit = true,
  brightness = 1,
  hint,
  onClose,
}: {
  visible: boolean;
  color: string;
  lit?: boolean;
  brightness?: number;
  hint: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!visible) return;
    let before: number | null = null;
    Brightness.getBrightnessAsync()
      .then((b) => {
        before = b;
        return Brightness.setBrightnessAsync(brightness);
      })
      .catch(() => {});
    return () => {
      if (before !== null) Brightness.setBrightnessAsync(before).catch(() => {});
    };
  }, [visible, brightness]);

  return (
    <Modal visible={visible} animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={[styles.fill, { backgroundColor: lit ? color : '#000' }]} onPress={onClose}>
        <Text style={[styles.hint, { color: lit && color === '#ffffff' ? '#999' : '#555' }]}>{hint}</Text>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 48 },
  hint: { fontSize: 14 },
});
