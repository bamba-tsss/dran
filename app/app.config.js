// Your own Expo account (slug, owner, projectId, updates url) lives in app.local.json, which git ignores.
// Without that file the app builds and runs all the same, only without updates over the internet.
const fs = require('node:fs');
const path = require('node:path');

module.exports = ({ config }) => {
  const file = path.join(__dirname, 'app.local.json');
  return fs.existsSync(file) ? { ...config, ...JSON.parse(fs.readFileSync(file, 'utf8')) } : config;
};
