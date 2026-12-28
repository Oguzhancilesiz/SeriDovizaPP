import { pinsNow, restorePins, togglePin } from '@/data/prefs';
import { t } from '@/lib/i18n';

import { tapFeedback, toast } from './kit';

export function pinWithToast(code: string, haptic = true) {
  const before = pinsNow();
  const done = togglePin(code);
  if (haptic) tapFeedback();
  if (done === 'unpinned') toast(t.unpinnedToast, { label: t.undo, run: () => restorePins(before) });
  else toast(done === 'full' ? t.pinFull : t.pinnedToast);
}
