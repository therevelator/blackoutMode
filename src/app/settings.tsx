import { Alert, View } from 'react-native';

import { Btn, Card, Row, Screen, Toggle } from '@/components/form';
import { unload } from '@/services/llm';
import { ThemedText } from '@/components/themed-text';
import { formatGb, totalBytes } from '@/core/models';
import { NotEnoughSpaceError } from '@/services/model-download';
import { useModel } from '@/state/model';
import { useSettings } from '@/state/settings';

export default function SettingsScreen() {
  const { t, m: more, lang, setLang, voice, setVoice, lowPower, setLowPower } = useSettings();
  const model = useModel();

  const download = async (id: string) => {
    try {
      await model.download(id);
    } catch (e) {
      if (e instanceof NotEnoughSpaceError) Alert.alert(`${t.settings.noSpace} ${formatGb(e.neededBytes)}`);
      else if ((e as Error)?.name !== 'AbortError') Alert.alert(t.settings.failed, String(e));
    }
  };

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
      <Card>
        <Toggle
          label={`🔋 ${more.settings.lowPower}`}
          value={lowPower}
          onChange={(v) => {
            setLowPower(v);
            if (v) unload().catch(() => {});
          }}
        />
        <ThemedText type="small" themeColor="textSecondary">{more.settings.lowPowerHint}</ThemedText>
      </Card>
      <Card title={t.settings.model}>
        <ThemedText type="small" themeColor="textSecondary">
          {t.settings.modelHint} {t.settings.wifi}
        </ThemedText>
        {model.catalogue.map((m) => {
          const installed = model.installed[m.id];
          const isActive = model.active?.id === m.id;
          const dl = model.downloading?.id === m.id ? model.downloading.progress : null;
          return (
            <View key={m.id} style={{ gap: 4, paddingTop: 8 }}>
              <Row label={m.name} value={formatGb(totalBytes(m))} />
              <Row label={t.settings.ram} value={`${m.minRamGb} GB+`} />
              <Row label={t.settings.license} value={m.license} />
              {installed ? (
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <ThemedText type="smallBold">{isActive ? t.settings.active : t.settings.installed}</ThemedText>
                  {!isActive ? <Btn label={t.settings.use} onPress={() => model.setActive(m.id)} /> : null}
                  <Btn label={t.settings.remove} onPress={() => model.remove(m.id)} />
                </View>
              ) : dl ? (
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <ThemedText type="smallBold">
                    {Math.floor((dl.bytes / dl.total) * 100)}% · {formatGb(dl.bytes)}
                  </ThemedText>
                  <Btn label={t.settings.cancel} onPress={model.cancel} />
                </View>
              ) : (
                <Btn label={t.settings.download} onPress={() => download(m.id)} disabled={!!model.downloading} />
              )}
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}
