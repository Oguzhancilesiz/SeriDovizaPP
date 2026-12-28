const { withMainActivity } = require('expo/config-plugins');

// Android rebuilds a closed app with the intent that first opened it. After opening from the icon menu
// ("Ara", "Yol tarifi al") the next opening went to the dialer or the map again, so a rebuilt app starts plain.
const ANCHOR = 'super.onCreate(null)\n  }\n';
const PLAIN_START = `if (savedInstanceState != null) {
      intent = android.content.Intent(android.content.Intent.ACTION_MAIN)
        .addCategory(android.content.Intent.CATEGORY_LAUNCHER)
        .setClass(this, MainActivity::class.java)
    }
    `;

// The shortcut or link that caused the rebuild arrives here before React runs, and Expo drops it then.
// Keep it as the first one; once React runs, Expo's own listeners do the work. The context object exists
// a moment before React runs, so checking it for null is not enough.
const NEW_INTENT = `
  override fun onNewIntent(intent: android.content.Intent) {
    if ((application as com.facebook.react.ReactApplication).reactHost?.currentReactContext?.hasActiveReactInstance() != true) {
      setIntent(intent)
      expo.modules.linking.ExpoLinkingModule.initialURL = intent.data
      expo.modules.quickactions.QuickActionsSingleton.launchAction =
        expo.modules.quickactions.ExpoQuickActionsModule.convertShortcutIntent(intent)
    }
    super.onNewIntent(intent)
  }
`;

module.exports = (config) =>
  withMainActivity(config, (c) => {
    const text = c.modResults.contents;
    if (text.includes(NEW_INTENT)) return c;
    if (!text.includes(ANCHOR)) throw new Error('geri-gelis: MainActivity.onCreate has changed');
    c.modResults.contents = text.replace(ANCHOR, PLAIN_START + ANCHOR + NEW_INTENT);
    return c;
  });
