import { View } from 'react-native';

import { configStore } from '@/data/config';
import { movePin, prefsStore, togglePin } from '@/data/prefs';
import { quotesStore } from '@/data/quotes';
import { useStore } from '@/data/store';
import { nameOf, t } from '@/lib/i18n';
import { Icon, type IconName } from '@/ui/Icon';
import { Sheet, tapFeedback, Tap } from '@/ui/kit';
import { Mark } from '@/ui/Mark';
import { Text } from '@/ui/Text';
import { useColors } from '@/ui/theme';

/** Order of the pinned products. */
export default function Arrange() {
  const c = useColors();
  const mine = useStore(prefsStore, s => s.pinned);
  const shopBoard = useStore(configStore, s => s.pinned);
  const byCode = useStore(quotesStore, s => s.byCode);
  const list = (mine ?? shopBoard).filter(code => byCode[code]);
  const button = (icon: IconName, label: string, off: boolean, run: () => void) => (
    <Tap accessibilityLabel={label} accessibilityState={{ disabled: off }} disabled={off} onPress={() => { tapFeedback(); run(); }} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.soft, opacity: off ? 0.35 : 1 }}>
      <Icon name={icon} size={20} color={c.ink} />
    </Tap>
  );
  return (
    <Sheet>
      <Text w="bold" size={22} style={{ marginBottom: 8 }}>{t.arrangeTitle}</Text>
      {!list.length && <Text color={c.muted} style={{ paddingVertical: 16 }}>{t.arrangeEmpty}</Text>}
      {list.map((code, i) => {
        const name = nameOf(byCode[code]!).name;
        return (
          <View key={code} style={{ minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: c.line }}>
            <Mark icon={byCode[code]!.icon} size={30} />
            <Text w="semibold" style={{ flex: 1, marginLeft: 4 }}>{name}</Text>
            {button('up', `${name}: ${t.up}`, i === 0, () => movePin(code, -1))}
            {button('down', `${name}: ${t.downward}`, i === list.length - 1, () => movePin(code, 1))}
            {button('close', `${name}: ${t.unpin}`, false, () => togglePin(code))}
          </View>
        );
      })}
    </Sheet>
  );
}
