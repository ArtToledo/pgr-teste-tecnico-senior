const base = {
  rootDir: '.',
  transform: { '^.+\.(t|j)s$': ['@swc/jest'] },
  moduleFileExtensions: ['js', 'json', 'ts'],
  testRegex: '\\.spec\\.ts$',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@test/(.*)$': '<rootDir>/test/$1',
  },
};

const comBanco = {
  ...base,
  globalSetup: '<rootDir>/test/containers/global-setup.ts',
  globalTeardown: '<rootDir>/test/containers/global-teardown.ts',
  setupFilesAfterEnv: ['<rootDir>/test/containers/jest-setup.ts'],
};

module.exports = {
  projects: [
    { ...base, displayName: 'unit', roots: ['<rootDir>/test/unit'] },
    { ...comBanco, displayName: 'integration', roots: ['<rootDir>/test/integration'] },
    { ...comBanco, displayName: 'e2e', roots: ['<rootDir>/test/e2e'] },
  ],
  collectCoverageFrom: [
    'src/shared/**/*.ts',
    'src/modules/**/domain/**/*.ts',
    'src/modules/**/application/**/*.ts',
  ],
  coverageDirectory: '<rootDir>/coverage',
};
