import { Btn, Card, Row, Screen, Toggle } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { formatGb, MODEL_CATALOGUE, totalBytes } from '@/core/models';
import { useSettings } from '@/state/settings';
import { View } from 'react-native';

export default function SettingsScreen() {
  const { t, lang, setLang, voice, setVoice } = useSettings();
  return (
    <Screen title={t.tabs.settings}>
      <Card title={t.settings.language}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn label={lang === 'ro' ? '• Română' : 'Română'} onPress={() => setLang('ro')} />
          <Btn label={lang === 'en' ? '• English' : 'English'} onPress={() => setLang('en')} />
        </View>
      </Card>
      <Card>
        <Toggle label={t.settings.voice} value={voice} onChange={setVoice} />
      </Card>
      <Card title={t.settings.model}>
        <ThemedText type="small" themeColor="textSecondary">
          {t.settings.modelHint}
        </ThemedText>
        {MODEL_CATALOGUE.map((m) => (
          <View key={m.id} style={{ gap: 4 }}>
            <Row label={m.name} value={formatGb(totalBytes(m))} />
            <Row label={t.settings.ram} value={`${m.minRamGb} GB+`} />
            <Row label={t.settings.license} value={m.license} />
            <Btn label={`${t.settings.download} (${t.map.soon})`} onPress={() => {}} disabled />
          </View>
        ))}
      </Card>
    </Screen>
  );
}
