import { togglePin } from '@/data/prefs';
import { t } from '@/lib/i18n';

import { tapFeedback, toast } from './kit';

export function pinWithToast(code: string, haptic = true) {
  const done = togglePin(code);
  if (haptic) tapFeedback();
  toast(done === 'full' ? t.pinFull : done === 'pinned' ? t.pinnedToast : t.unpinnedToast);
}
