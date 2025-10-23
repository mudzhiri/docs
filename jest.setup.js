// Jest setup file for performance optimizations

// Increase timeout for file operations
jest.setTimeout(30000);

// Mock heavy operations in tests if needed
jest.mock('fs', () => {
  const originalFs = jest.requireActual('fs');
  return {
    ...originalFs,
    // Add any fs mocks here if needed for performance
  };
});

// Global test optimizations
beforeAll(() => {
  // Disable console.log in tests for better performance
  if (process.env.NODE_ENV === 'test') {
    console.log = jest.fn();
  }
});

afterAll(() => {
  // Cleanup after all tests
  jest.clearAllMocks();
});