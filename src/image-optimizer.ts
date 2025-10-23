import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';

const readdir = promisify(fs.readdir);
const stat = promisify(fs.stat);
const mkdir = promisify(fs.mkdir);

export interface OptimizationOptions {
  quality?: {
    jpeg: number;
    png: number;
    webp: number;
  };
  webp?: boolean;
  resize?: {
    maxWidth: number;
    maxHeight: number;
  };
}

export class ImageOptimizer {
  private defaultOptions: OptimizationOptions = {
    quality: {
      jpeg: 85,
      png: 90,
      webp: 85
    },
    webp: false,
    resize: {
      maxWidth: 1920,
      maxHeight: 1080
    }
  };

  async optimizeImage(
    inputPath: string, 
    outputPath: string, 
    options: OptimizationOptions = {}
  ): Promise<{ originalSize: number; optimizedSize: number; savings: number }> {
    const opts = { ...this.defaultOptions, ...options };
    const { size } = await stat(inputPath);
    
    let sharpInstance = sharp(inputPath);
    
    // Resize if needed
    if (opts.resize) {
      sharpInstance = sharpInstance.resize(opts.resize.maxWidth, opts.resize.maxHeight, { 
        fit: 'inside',
        withoutEnlargement: true 
      });
    }
    
    // Apply format-specific optimizations
    const ext = path.extname(inputPath).toLowerCase();
    if (ext === '.png') {
      sharpInstance = sharpInstance.png({ 
        quality: opts.quality!.png,
        compressionLevel: 9,
        progressive: true
      });
    } else if (ext === '.jpg' || ext === '.jpeg') {
      sharpInstance = sharpInstance.jpeg({ 
        quality: opts.quality!.jpeg,
        progressive: true,
        mozjpeg: true
      });
    }
    
    // Generate WebP version if requested
    if (opts.webp) {
      const webpPath = outputPath.replace(/\.[^.]+$/, '.webp');
      await sharpInstance
        .webp({ quality: opts.quality!.webp })
        .toFile(webpPath);
    }
    
    // Generate optimized original
    await sharpInstance.toFile(outputPath);
    
    const newStats = await stat(outputPath);
    const savings = ((size - newStats.size) / size * 100);
    
    return {
      originalSize: size,
      optimizedSize: newStats.size,
      savings
    };
  }

  async optimizeDirectory(
    inputDir: string, 
    outputDir: string, 
    options: OptimizationOptions = {}
  ): Promise<{ totalOriginalSize: number; totalOptimizedSize: number; processedCount: number }> {
    await mkdir(outputDir, { recursive: true });
    
    const items = await readdir(inputDir);
    let totalOriginalSize = 0;
    let totalOptimizedSize = 0;
    let processedCount = 0;
    
    for (const item of items) {
      const inputPath = path.join(inputDir, item);
      const outputPath = path.join(outputDir, item);
      const stats = await stat(inputPath);
      
      if (stats.isDirectory()) {
        const subDirStats = await this.optimizeDirectory(inputPath, outputPath, options);
        totalOriginalSize += subDirStats.totalOriginalSize;
        totalOptimizedSize += subDirStats.totalOptimizedSize;
        processedCount += subDirStats.processedCount;
      } else if (stats.isFile()) {
        const ext = path.extname(item).toLowerCase();
        if (['.png', '.jpg', '.jpeg'].includes(ext)) {
          try {
            const result = await this.optimizeImage(inputPath, outputPath, options);
            totalOriginalSize += result.originalSize;
            totalOptimizedSize += result.optimizedSize;
            processedCount++;
          } catch (error) {
            console.error(`Error processing ${item}:`, error);
          }
        } else {
          // Copy non-image files as-is
          fs.copyFileSync(inputPath, outputPath);
        }
      }
    }
    
    return { totalOriginalSize, totalOptimizedSize, processedCount };
  }
}