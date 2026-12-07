const base = {
  rootDir: '.',
  transform: { '^.+\.(t|j)s$': ['@swc/jest'] },
  moduleFileExtensions: ['js', 'json', 'ts'],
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
    { ...base, displayName: 'unit', testMatch: ['<rootDir>/test/unit/**/*.spec.ts'] },
    {
      ...comBanco,
      displayName: 'integration',
      testMatch: ['<rootDir>/test/integration/**/*.spec.ts'],
    },
    { ...comBanco, displayName: 'e2e', testMatch: ['<rootDir>/test/e2e/**/*.spec.ts'] },
  ],
  collectCoverageFrom: [
    'src/shared/**/*.ts',
    'src/modules/**/domain/**/*.ts',
    'src/modules/**/application/**/*.ts',
  ],
  coverageDirectory: '<rootDir>/coverage',
};
