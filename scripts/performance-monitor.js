#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PERFORMANCE_LOG = path.join(__dirname, '..', 'performance.log');

function log(message) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${message}\n`;
  console.log(message);
  fs.appendFileSync(PERFORMANCE_LOG, logMessage);
}

function measureCommand(command, description) {
  log(`🔄 Running: ${description}`);
  const startTime = process.hrtime.bigint();
  
  try {
    const output = execSync(command, { 
      encoding: 'utf8',
      stdio: 'pipe'
    });
    const endTime = process.hrtime.bigint();
    const duration = Number(endTime - startTime) / 1000000; // Convert to milliseconds
    
    log(`✅ ${description} completed in ${duration.toFixed(2)}ms`);
    return { success: true, duration, output };
  } catch (error) {
    const endTime = process.hrtime.bigint();
    const duration = Number(endTime - startTime) / 1000000;
    log(`❌ ${description} failed after ${duration.toFixed(2)}ms: ${error.message}`);
    return { success: false, duration, error: error.message };
  }
}

function getFileStats(filePath) {
  try {
    const stats = fs.statSync(filePath);
    return {
      size: stats.size,
      mtime: stats.mtime
    };
  } catch (error) {
    return null;
  }
}

function analyzeBundleSize() {
  const distPath = path.join(__dirname, '..', 'dist');
  if (!fs.existsSync(distPath)) {
    log('⚠️  No dist directory found. Run build first.');
    return;
  }
  
  const files = fs.readdirSync(distPath);
  let totalSize = 0;
  
  log('📦 Bundle Analysis:');
  files.forEach(file => {
    const filePath = path.join(distPath, file);
    const stats = getFileStats(filePath);
    if (stats) {
      const sizeKB = (stats.size / 1024).toFixed(2);
      totalSize += stats.size;
      log(`  ${file}: ${sizeKB}KB`);
    }
  });
  
  const totalSizeMB = (totalSize / 1024 / 1024).toFixed(2);
  log(`  Total bundle size: ${totalSizeMB}MB`);
}

function analyzeMediaAssets() {
  const mediaPath = path.join(__dirname, '..', 'media');
  if (!fs.existsSync(mediaPath)) {
    log('⚠️  No media directory found.');
    return;
  }
  
  const files = fs.readdirSync(mediaPath);
  let totalSize = 0;
  let imageCount = 0;
  let largeFiles = [];
  
  files.forEach(file => {
    const filePath = path.join(mediaPath, file);
    const stats = getFileStats(filePath);
    if (stats) {
      totalSize += stats.size;
      const ext = path.extname(file).toLowerCase();
      if (['.png', '.jpg', '.jpeg', '.gif'].includes(ext)) {
        imageCount++;
        if (stats.size > 100 * 1024) { // Files larger than 100KB
          largeFiles.push({
            name: file,
            size: (stats.size / 1024).toFixed(1) + 'KB'
          });
        }
      }
    }
  });
  
  const totalSizeMB = (totalSize / 1024 / 1024).toFixed(2);
  log('🖼️  Media Assets Analysis:');
  log(`  Total images: ${imageCount}`);
  log(`  Total media size: ${totalSizeMB}MB`);
  
  if (largeFiles.length > 0) {
    log('  Large files (>100KB):');
    largeFiles.forEach(file => {
      log(`    ${file.name}: ${file.size}`);
    });
  }
}

async function main() {
  log('🚀 Starting performance monitoring...');
  
  // Test performance
  const testResult = measureCommand('yarn test', 'Test Suite');
  
  // Compilation performance
  const compileResult = measureCommand('yarn compile', 'TypeScript Compilation');
  
  // Build performance (if dist exists or we can build)
  const buildResult = measureCommand('yarn build', 'Webpack Build');
  
  // Analyze assets
  analyzeMediaAssets();
  analyzeBundleSize();
  
  // Performance summary
  log('\n📊 Performance Summary:');
  if (testResult.success) {
    log(`  Tests: ${testResult.duration.toFixed(2)}ms`);
  }
  if (compileResult.success) {
    log(`  Compilation: ${compileResult.duration.toFixed(2)}ms`);
  }
  if (buildResult.success) {
    log(`  Build: ${buildResult.duration.toFixed(2)}ms`);
  }
  
  // Recommendations
  log('\n💡 Recommendations:');
  if (testResult.duration > 3000) {
    log('  - Consider optimizing test performance with async operations');
  }
  if (compileResult.duration > 2000) {
    log('  - Consider TypeScript incremental compilation');
  }
  if (buildResult.success && buildResult.duration > 5000) {
    log('  - Consider webpack caching and parallel processing');
  }
  
  log('✅ Performance monitoring complete!');
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { measureCommand, analyzeBundleSize, analyzeMediaAssets };