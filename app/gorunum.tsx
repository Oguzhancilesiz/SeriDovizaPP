import { useRouter } from 'expo-router';

import { prefsStore, setTheme, type Theme } from '@/data/prefs';
import { useStore } from '@/data/store';
import { t } from '@/lib/i18n';
import { Icon } from '@/ui/Icon';
import { Sheet, tapFeedback, Tap } from '@/ui/kit';
import { Text } from '@/ui/Text';
import { useColors } from '@/ui/theme';

const choices: Theme[] = ['system', 'light', 'dark'];

export default function Appearance() {
  const c = useColors();
  const router = useRouter();
  const theme = useStore(prefsStore, s => s.theme);
  return (
    <Sheet>
      <Text w="bold" size={22} style={{ marginBottom: 8 }}>{t.appearance}</Text>
      {choices.map(k => (
        <Tap key={k} accessibilityState={{ selected: k === theme }} onPress={() => { tapFeedback(); setTheme(k); router.back(); }} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderColor: c.line }}>
          <Text w="semibold" style={{ flex: 1 }}>{t[k]}</Text>
          {k === theme && <Icon name="check" color={c.accent} />}
        </Tap>
      ))}
    </Sheet>
  );
}
