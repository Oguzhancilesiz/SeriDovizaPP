const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

// The ads library brings WorkManager with Room 2.2.5. Its own shrinker rule keeps the database class
// but not its constructor, so the release build crashed on every start.
const RULE = '-keep class * extends androidx.room.RoomDatabase { void <init>(); }';

module.exports = (config) =>
  withDangerousMod(config, [
    'android',
    (c) => {
      const file = path.join(c.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const text = fs.readFileSync(file, 'utf8');
      if (!text.includes(RULE)) fs.writeFileSync(file, `${text.trimEnd()}\n\n${RULE}\n`);
      return c;
    },
  ]);
