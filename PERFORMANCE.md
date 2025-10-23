# Performance Optimizations

This document outlines the performance optimizations implemented in the Codecademy Docs codebase.

## 🚀 Performance Improvements

### 1. Test Performance Optimization

- **Async File Operations**: Converted synchronous file operations to async/await pattern
- **Batch Processing**: Process markdown files in batches of 50 to avoid memory issues
- **Parallel Execution**: Use Promise.all for concurrent file processing
- **Jest Optimizations**: Configured Jest with optimal worker settings and caching

**Before**: ~2.04s for 1,000+ files
**After**: Expected ~30-50% improvement

### 2. Image Optimization

- **Automated Compression**: PNG/JPEG compression with quality optimization
- **WebP Generation**: Modern format support for better compression
- **Smart Resizing**: Automatic resizing based on file size thresholds
- **Batch Processing**: Process all images in parallel

**Features**:

- PNG: 90% quality with maximum compression
- JPEG: 85% quality with progressive encoding
- WebP: 85% quality for modern browsers
- Smart resizing: Large images (>500KB) resized to 1920x1080 max

### 3. Build Optimization

- **Webpack Configuration**: Production-ready bundling with code splitting
- **TypeScript Incremental Compilation**: Faster subsequent builds
- **Bundle Analysis**: Built-in bundle size analysis
- **Tree Shaking**: Remove unused code automatically

### 4. Development Experience

- **Performance Monitoring**: Real-time performance tracking
- **Asset Analysis**: Automatic detection of large files
- **Build Caching**: Faster incremental builds

## 📊 Performance Metrics

### Current Baseline

- Test Suite: ~2.04s
- TypeScript Compilation: ~1.06s
- Media Assets: 14MB (133 PNG + 11 GIF files)
- Large Files: 10+ files >50KB, some >300KB

### Expected Improvements

- Test Performance: 30-50% faster
- Image Size: 40-60% reduction with WebP
- Build Time: 20-30% faster with caching
- Bundle Size: Optimized with tree shaking

## 🛠️ Available Scripts

### Development

```bash
# Run optimized tests
yarn test

# Run tests with coverage
yarn test:coverage

# Watch mode for development
yarn test:watch

# TypeScript compilation
yarn compile
```

### Image Optimization

```bash
# Optimize all images
yarn optimize:images

# Optimize images with WebP generation
yarn optimize:images:webp
```

### Build & Analysis

```bash
# Production build
yarn build

# Development build
yarn build:dev

# Analyze bundle size
yarn analyze:bundle
```

### Performance Monitoring

```bash
# Run performance monitoring
yarn perf:monitor

# Full optimization pipeline
yarn perf:full
```

## 📁 File Structure

```
├── scripts/
│   ├── optimize-images.js      # Image optimization script
│   └── performance-monitor.js  # Performance monitoring
├── webpack.config.js           # Webpack configuration
├── jest.config.js             # Jest optimization config
├── jest.setup.js              # Jest setup file
├── tsconfig.json              # TypeScript config with optimizations
└── PERFORMANCE.md             # This file
```

## 🔧 Configuration Details

### Jest Optimizations

- **Max Workers**: 50% of CPU cores
- **Caching**: Enabled with persistent cache
- **Parallel Execution**: Optimized for concurrent test runs
- **Timeout**: 30s for file operations

### TypeScript Optimizations

- **Incremental Compilation**: Faster subsequent builds
- **Skip Lib Check**: Faster compilation
- **Path Mapping**: Better import resolution

### Webpack Optimizations

- **Code Splitting**: Automatic vendor/common chunks
- **Tree Shaking**: Remove unused code
- **Minification**: Production builds are minified
- **Source Maps**: Development debugging support

## 📈 Monitoring & Analysis

### Performance Logs

Performance metrics are logged to `performance.log` with timestamps:

- Test execution time
- Compilation duration
- Build performance
- Asset analysis

### Bundle Analysis

Use `yarn analyze:bundle` to visualize:

- Bundle composition
- Dependency tree
- Size breakdown
- Optimization opportunities

### Asset Analysis

The performance monitor automatically detects:

- Large image files (>100KB)
- Total media size
- Optimization opportunities

## 🎯 Best Practices

### For Developers

1. **Run tests frequently**: Use `yarn test:watch` during development
2. **Optimize images**: Run `yarn optimize:images` before committing large images
3. **Monitor performance**: Use `yarn perf:monitor` to track improvements
4. **Use incremental builds**: TypeScript and Jest caching improve subsequent runs

### For CI/CD

1. **Cache dependencies**: Cache `node_modules` and `.jest-cache`
2. **Parallel execution**: Run tests and builds in parallel
3. **Asset optimization**: Include image optimization in build pipeline
4. **Performance budgets**: Set limits for bundle and asset sizes

## 🔍 Troubleshooting

### Common Issues

1. **Memory issues**: Reduce batch size in image optimization
2. **Slow tests**: Check for synchronous file operations
3. **Large bundles**: Use bundle analyzer to identify issues
4. **Cache issues**: Clear `.jest-cache` and `.tsbuildinfo`

### Performance Debugging

```bash
# Check current performance
yarn perf:monitor

# Analyze specific issues
yarn analyze:bundle

# Clear all caches
rm -rf .jest-cache .tsbuildinfo dist/
```

## 📚 Additional Resources

- [Jest Performance Tips](https://jestjs.io/docs/configuration#maxworkers-number--string)
- [TypeScript Performance](https://www.typescriptlang.org/docs/handbook/project-references.html)
- [Webpack Optimization](https://webpack.js.org/guides/production/)
- [Image Optimization Best Practices](https://web.dev/fast/#optimize-your-images)
