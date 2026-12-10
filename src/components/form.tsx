import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <ThemedView style={styles.fill}>
      <SafeAreaView style={styles.fill} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <ThemedText type="subtitle">{title}</ThemedText>
          {children}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

/** A screen inside a stack: the native header shows the title and handles the top inset. */
export function Page({ children }: { children: ReactNode }) {
  return (
    <ThemedView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </ThemedView>
  );
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      {title ? <ThemedText type="smallBold">{title}</ThemedText> : null}
      {children}
    </ThemedView>
  );
}

export function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <View style={styles.row}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
        {label}
      </ThemedText>
      {typeof value === 'string' || typeof value === 'number' ? (
        <ThemedText type="smallBold">{value}</ThemedText>
      ) : (
        value
      )}
    </View>
  );
}

export function Stepper({ label, value, onChange, step = 1 }: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
}) {
  return (
    <Row
      label={label}
      value={
        <View style={styles.stepper}>
          <Btn label="−" onPress={() => onChange(Math.max(0, value - step))} />
          <ThemedText type="smallBold" style={styles.stepValue}>
            {value}
          </ThemedText>
          <Btn label="+" onPress={() => onChange(value + step)} />
        </View>
      }
    />
  );
}

export function TextField({ label, value, onChange, placeholder, multiline, keyboardType }: {
  label?: string;
  value: string;
  onChange: (s: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: 'default' | 'phone-pad' | 'numbers-and-punctuation';
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      {label ? (
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
        multiline={multiline}
        keyboardType={keyboardType}
        style={[styles.textField, multiline && styles.multiline, { color: theme.text, borderColor: theme.backgroundSelected }]}
      />
    </View>
  );
}

export function NumberField({ label, value, onChange, suffix }: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  suffix?: string;
}) {
  const theme = useTheme();
  return (
    <Row
      label={label}
      value={
        <View style={styles.stepper}>
          <TextInput
            keyboardType="decimal-pad"
            value={value ? String(value) : ''}
            placeholder="0"
            placeholderTextColor={theme.textSecondary}
            onChangeText={(s) => onChange(Number(s.replace(',', '.')) || 0)}
            style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
          />
          {suffix ? <ThemedText type="small">{suffix}</ThemedText> : null}
        </View>
      }
    />
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return <Row label={label} value={<Switch value={value} onValueChange={onChange} />} />;
}

export function Btn({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [pressed && styles.pressed]}>
      <ThemedView type="backgroundSelected" style={[styles.btn, disabled && styles.disabled]}>
        <ThemedText type="smallBold">{label}</ThemedText>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: 4 },
  textField: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.two, paddingVertical: Spacing.two, fontSize: 16 },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  fill: { flex: 1 },
  scroll: {
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, minHeight: 36 },
  label: { flexShrink: 1 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  stepValue: { minWidth: 24, textAlign: 'center' },
  input: { minWidth: 80, borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one, textAlign: 'right' },
  btn: { borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, alignItems: 'center' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
});
