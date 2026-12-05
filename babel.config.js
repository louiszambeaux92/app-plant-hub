module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Les migrations .sql sont intégrées au bundle sous forme de texte.
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
