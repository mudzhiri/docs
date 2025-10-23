#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { promisify } = require('util');

const readdir = promisify(fs.readdir);
const stat = promisify(fs.stat);
const mkdir = promisify(fs.mkdir);

const MEDIA_DIR = path.join(__dirname, '..', 'media');
const OPTIMIZED_DIR = path.join(__dirname, '..', 'media-optimized');

// Quality settings
const QUALITY = {
  jpeg: 85,
  png: 90,
  webp: 85
};

// Size thresholds for different optimization levels
const SIZE_THRESHOLDS = {
  small: 50 * 1024,    // 50KB
  medium: 200 * 1024,  // 200KB
  large: 500 * 1024    // 500KB
};

async function ensureDir(dir) {
  try {
    await mkdir(dir, { recursive: true });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
}

async function getFileStats(filePath) {
  const stats = await stat(filePath);
  return {
    size: stats.size,
    ext: path.extname(filePath).toLowerCase()
  };
}

async function optimizeImage(inputPath, outputPath, options = {}) {
  const { size, ext } = await getFileStats(inputPath);
  
  console.log(`Optimizing ${path.basename(inputPath)} (${(size / 1024).toFixed(1)}KB)`);
  
  let sharpInstance = sharp(inputPath);
  
  // Resize large images
  if (size > SIZE_THRESHOLDS.large) {
    sharpInstance = sharpInstance.resize(1920, 1080, { 
      fit: 'inside',
      withoutEnlargement: true 
    });
  } else if (size > SIZE_THRESHOLDS.medium) {
    sharpInstance = sharpInstance.resize(1280, 720, { 
      fit: 'inside',
      withoutEnlargement: true 
    });
  }
  
  // Apply format-specific optimizations
  if (ext === '.png') {
    sharpInstance = sharpInstance.png({ 
      quality: QUALITY.png,
      compressionLevel: 9,
      progressive: true
    });
  } else if (ext === '.jpg' || ext === '.jpeg') {
    sharpInstance = sharpInstance.jpeg({ 
      quality: QUALITY.jpeg,
      progressive: true,
      mozjpeg: true
    });
  }
  
  // Generate WebP version if requested
  if (options.webp) {
    const webpPath = outputPath.replace(/\.[^.]+$/, '.webp');
    await sharpInstance
      .webp({ quality: QUALITY.webp })
      .toFile(webpPath);
    console.log(`  → Generated WebP: ${path.basename(webpPath)}`);
  }
  
  // Generate optimized original
  await sharpInstance.toFile(outputPath);
  
  const newStats = await getFileStats(outputPath);
  const savings = ((size - newStats.size) / size * 100).toFixed(1);
  console.log(`  → Optimized: ${(newStats.size / 1024).toFixed(1)}KB (${savings}% reduction)`);
  
  return {
    originalSize: size,
    optimizedSize: newStats.size,
    savings: parseFloat(savings)
  };
}

async function processDirectory(dir, outputDir, options = {}) {
  await ensureDir(outputDir);
  
  const items = await readdir(dir);
  let totalOriginalSize = 0;
  let totalOptimizedSize = 0;
  let processedCount = 0;
  
  for (const item of items) {
    const inputPath = path.join(dir, item);
    const outputPath = path.join(outputDir, item);
    const stats = await stat(inputPath);
    
    if (stats.isDirectory()) {
      const subDirStats = await processDirectory(inputPath, outputPath, options);
      totalOriginalSize += subDirStats.totalOriginalSize;
      totalOptimizedSize += subDirStats.totalOptimizedSize;
      processedCount += subDirStats.processedCount;
    } else if (stats.isFile()) {
      const ext = path.extname(item).toLowerCase();
      if (['.png', '.jpg', '.jpeg'].includes(ext)) {
        try {
          const result = await optimizeImage(inputPath, outputPath, options);
          totalOriginalSize += result.originalSize;
          totalOptimizedSize += result.optimizedSize;
          processedCount++;
        } catch (error) {
          console.error(`Error processing ${item}:`, error.message);
        }
      } else {
        // Copy non-image files as-is
        fs.copyFileSync(inputPath, outputPath);
      }
    }
  }
  
  return { totalOriginalSize, totalOptimizedSize, processedCount };
}

async function main() {
  const args = process.argv.slice(2);
  const webp = args.includes('--webp');
  
  console.log('🖼️  Starting image optimization...');
  console.log(`📁 Source: ${MEDIA_DIR}`);
  console.log(`📁 Output: ${OPTIMIZED_DIR}`);
  console.log(`🎨 WebP generation: ${webp ? 'enabled' : 'disabled'}`);
  console.log('');
  
  const startTime = Date.now();
  
  try {
    const results = await processDirectory(MEDIA_DIR, OPTIMIZED_DIR, { webp });
    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(1);
    
    console.log('');
    console.log('✅ Optimization complete!');
    console.log(`📊 Processed: ${results.processedCount} images`);
    console.log(`📦 Original size: ${(results.totalOriginalSize / 1024 / 1024).toFixed(1)}MB`);
    console.log(`📦 Optimized size: ${(results.totalOptimizedSize / 1024 / 1024).toFixed(1)}MB`);
    console.log(`💾 Total savings: ${((results.totalOriginalSize - results.totalOptimizedSize) / results.totalOriginalSize * 100).toFixed(1)}%`);
    console.log(`⏱️  Duration: ${duration}s`);
    
  } catch (error) {
    console.error('❌ Optimization failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { optimizeImage, processDirectory };