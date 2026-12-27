const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const frontendRoot = path.resolve(projectRoot, '../..');
const config = getDefaultConfig(projectRoot);

// backend/src/shared holds the phrase matcher the web build runs in the browser.
config.watchFolders = [
  path.resolve(frontendRoot, 'packages'),
  path.resolve(frontendRoot, '../backend/src/shared'),
];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(frontendRoot, 'packages/contracts/node_modules'),
];

module.exports = config;
