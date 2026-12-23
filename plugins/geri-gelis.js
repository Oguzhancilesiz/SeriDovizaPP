const { withMainActivity } = require('expo/config-plugins');

// Android rebuilds a closed app with the intent that first opened it. After opening from the icon menu
// ("Ara", "Yol tarifi al") the next opening went to the dialer or the map again, so a rebuilt app starts plain.
const ANCHOR = 'super.onCreate(null)';
const CODE = `if (savedInstanceState != null) {
      intent = android.content.Intent(android.content.Intent.ACTION_MAIN)
        .addCategory(android.content.Intent.CATEGORY_LAUNCHER)
        .setClass(this, MainActivity::class.java)
    }
    `;

module.exports = (config) =>
  withMainActivity(config, (c) => {
    const text = c.modResults.contents;
    if (text.includes(CODE)) return c;
    if (!text.includes(ANCHOR)) throw new Error('geri-gelis: MainActivity.onCreate has changed');
    c.modResults.contents = text.replace(ANCHOR, CODE + ANCHOR);
    return c;
  });
