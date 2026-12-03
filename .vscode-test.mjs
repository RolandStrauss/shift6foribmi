import { fileURLToPath } from 'node:url';
import { defineConfig } from '@vscode/test-cli';

const rpgleLanguageStub = fileURLToPath(new URL('./test-fixtures/rpgle-language', import.meta.url));

export default defineConfig({
  files: 'out/test/suite/**/*.test.js',
  version: 'stable',
  // Shift6 contributes no language; load a stub so `rpgle` documents exist.
  launchArgs: [`--extensionDevelopmentPath=${rpgleLanguageStub}`],
  mocha: { ui: 'tdd', timeout: 20000 }
});
