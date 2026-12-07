module.exports = {
  rootDir: '.',
  displayName: 'paridade',
  roots: ['<rootDir>/test/paridade'],
  testRegex: '\\.spec\\.ts$',
  transform: { '^.+\\.ts$': ['@swc/jest'] },
  moduleFileExtensions: ['js', 'json', 'ts'],
  testTimeout: 60_000,
};
