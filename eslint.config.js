const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');
const prettier = require('eslint-config-prettier');

module.exports = defineConfig([
  expo,
  prettier,
  { ignores: ['dist/*', '.expo/*'] },
  {
    // Le domaine reste du TypeScript pur : ni React, ni Expo, ni base de données.
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            'react',
            'react-native',
            'expo*',
            'drizzle-orm*',
            '@/db/*',
            '../db/*',
            '@/features/*',
            '@/ui/*',
          ],
        },
      ],
    },
  },
]);
