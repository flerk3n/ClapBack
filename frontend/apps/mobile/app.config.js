// app.json holds the config. This only lets the website build choose where the web app is served from.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: process.env.CLAPBACK_APP_BASE ?? '' },
});
