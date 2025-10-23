module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  clearMocks: true,
  testMatch: ['**/*test.ts'],
  testPathIgnorePatterns: ['<rootDir>/[/\\\\]node_modules[/\\\\]'],
  
  // Performance optimizations
  maxWorkers: '50%', // Use half of available CPU cores
  cache: true,
  cacheDirectory: '<rootDir>/.jest-cache',
  
  // Parallel test execution
  testTimeout: 30000,
  
  // Coverage optimizations
  collectCoverageFrom: [
    '**/*.ts',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/dist/**',
    '!**/coverage/**'
  ],
  
  // Transform optimizations
  transform: {
    '^.+\\.ts$': ['ts-jest', {
      isolatedModules: true,
      tsconfig: {
        target: 'es2020',
        module: 'commonjs'
      }
    }]
  },
  
  // Setup files
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js']
};
