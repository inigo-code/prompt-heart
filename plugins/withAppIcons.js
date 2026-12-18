// Premium: the note icon on other grounds (the board's I). Android has no API to swap an app's icon, so the launcher
// entry moves from MainActivity to activity-aliases, one per icon, and the app turns one alias on at a time
// (modules/app-icon). Every icon is the same mint note (the adaptive icon's foreground and monochrome layers) on a
// different background colour, so each one is a small adaptive-icon XML; nothing else is drawn.
//
// The names here must match ICONS in modules/app-icon/index.ts and in AppIconModule.kt.
const { withAndroidColors, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const ICONS = {
  Ink: null, // the app.json icon, on its own iconBackground colour
  Butter: '#F7D774',
  Coral: '#F6A488',
  Lilac: '#CDBDF5',
};

const alias = (name) => `.MainActivity${name}`;
const res = (name) => `ic_launcher_${name.toLowerCase()}`;

function withIconColors(config) {
  return withAndroidColors(config, (cfg) => {
    const colors = cfg.modResults.resources.color ?? [];
    for (const [name, color] of Object.entries(ICONS)) {
      if (!color) continue;
      const key = `iconBackground${name}`;
      const found = colors.find((c) => c.$.name === key);
      if (found) found._ = color;
      else colors.push({ $: { name: key }, _: color });
    }
    cfg.modResults.resources.color = colors;
    return cfg;
  });
}

function withIconFiles(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const resDir = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
      const adaptiveDir = path.join(resDir, 'mipmap-anydpi-v26');
      const valuesDir = path.join(resDir, 'values');
      fs.mkdirSync(adaptiveDir, { recursive: true });
      fs.mkdirSync(valuesDir, { recursive: true });
      const fallbacks = [];
      for (const [name, color] of Object.entries(ICONS)) {
        if (!color) continue;
        const xml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/iconBackground${name}"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
`;
        fs.writeFileSync(path.join(adaptiveDir, `${res(name)}.xml`), xml);
        // Below Android 8 there are no adaptive icons: every alias shows the ordinary icon there.
        fallbacks.push(`    <item name="${res(name)}" type="mipmap">@mipmap/ic_launcher</item>`);
      }
      fs.writeFileSync(path.join(valuesDir, 'app_icons.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n${fallbacks.join('\n')}\n</resources>\n`);
      return cfg;
    },
  ]);
}

function withIconAliases(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    const main = app?.activity?.find((a) => a.$['android:name'] === '.MainActivity');
    if (!app || !main) throw new Error('withAppIcons: MainActivity not found');
    const isLauncher = (f) =>
      f.action?.some((a) => a.$['android:name'] === 'android.intent.action.MAIN') && f.category?.some((c) => c.$['android:name'] === 'android.intent.category.LAUNCHER');
    const launcher = (main['intent-filter'] ?? []).find(isLauncher);
    // Already moved (the plugin can run twice): the aliases are there.
    if (!launcher) return cfg;
    main['intent-filter'] = main['intent-filter'].filter((f) => f !== launcher);
    app['activity-alias'] = (app['activity-alias'] ?? []).filter((a) => !Object.keys(ICONS).some((n) => a.$['android:name'] === alias(n)));
    for (const [name, color] of Object.entries(ICONS)) {
      app['activity-alias'].push({
        $: {
          'android:name': alias(name),
          'android:targetActivity': '.MainActivity',
          'android:enabled': color ? 'false' : 'true',
          'android:exported': 'true',
          'android:icon': color ? `@mipmap/${res(name)}` : '@mipmap/ic_launcher',
          'android:roundIcon': color ? `@mipmap/${res(name)}` : '@mipmap/ic_launcher_round',
        },
        'intent-filter': [{ action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }], category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }] }],
      });
    }
    return cfg;
  });
}

module.exports = function withAppIcons(config) {
  return withIconAliases(withIconFiles(withIconColors(config)));
};
