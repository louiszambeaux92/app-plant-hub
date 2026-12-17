// Règles de la sauvegarde automatique d'Android.
// Le cloud est limité à 25 Mo : au-delà, plus rien n'est sauvegardé. Les photos en sont donc exclues
// pour que la base parte toujours. Elles restent dans le transfert d'un téléphone à l'autre.
const fs = require('node:fs/promises');
const path = require('node:path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const exclude = '<exclude domain="file" path="photos/" />';

const files = {
  // Android 12 et plus. Sans section device-transfer, le transfert emporte tout.
  'data_extraction_rules.xml': `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup>
    ${exclude}
  </cloud-backup>
</data-extraction-rules>
`,
  // Android 11 et moins : une seule règle pour le cloud et le transfert.
  'backup_rules.xml': `<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
  ${exclude}
</full-backup-content>
`,
};

module.exports = function withBackupRules(config) {
  config = withAndroidManifest(config, (mod) => {
    const application = mod.modResults.manifest.application[0];
    application.$['android:dataExtractionRules'] = '@xml/data_extraction_rules';
    application.$['android:fullBackupContent'] = '@xml/backup_rules';
    return mod;
  });
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const folder = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      await fs.mkdir(folder, { recursive: true });
      for (const [name, content] of Object.entries(files)) {
        await fs.writeFile(path.join(folder, name), content);
      }
      return mod;
    },
  ]);
};
