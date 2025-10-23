import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

export interface PerformanceMetrics {
  testDuration?: number;
  compileDuration?: number;
  buildDuration?: number;
  bundleSize?: number;
  mediaSize?: number;
  imageCount?: number;
}

export class PerformanceMonitor {
  private logFile: string;

  constructor(logFile: string = 'performance.log') {
    this.logFile = logFile;
  }

  log(message: string): void {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] ${message}\n`;
    console.log(message);
    fs.appendFileSync(this.logFile, logMessage);
  }

  measureCommand(command: string, description: string): { success: boolean; duration: number; output?: string; error?: string } {
    this.log(`🔄 Running: ${description}`);
    const startTime = process.hrtime.bigint();
    
    try {
      const output = execSync(command, { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1000000; // Convert to milliseconds
      
      this.log(`✅ ${description} completed in ${duration.toFixed(2)}ms`);
      return { success: true, duration, output };
    } catch (error: any) {
      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - startTime) / 1000000;
      this.log(`❌ ${description} failed after ${duration.toFixed(2)}ms: ${error.message}`);
      return { success: false, duration, error: error.message };
    }
  }

  analyzeBundleSize(distPath: string = 'dist'): { totalSize: number; files: Array<{ name: string; size: number }> } {
    if (!fs.existsSync(distPath)) {
      this.log('⚠️  No dist directory found. Run build first.');
      return { totalSize: 0, files: [] };
    }
    
    const files = fs.readdirSync(distPath);
    let totalSize = 0;
    const fileStats: Array<{ name: string; size: number }> = [];
    
    this.log('📦 Bundle Analysis:');
    files.forEach(file => {
      const filePath = path.join(distPath, file);
      const stats = fs.statSync(filePath);
      const sizeKB = stats.size / 1024;
      totalSize += stats.size;
      fileStats.push({ name: file, size: sizeKB });
      this.log(`  ${file}: ${sizeKB.toFixed(2)}KB`);
    });
    
    const totalSizeMB = totalSize / 1024 / 1024;
    this.log(`  Total bundle size: ${totalSizeMB.toFixed(2)}MB`);
    
    return { totalSize, files: fileStats };
  }

  analyzeMediaAssets(mediaPath: string = 'media'): { totalSize: number; imageCount: number; largeFiles: Array<{ name: string; size: string }> } {
    if (!fs.existsSync(mediaPath)) {
      this.log('⚠️  No media directory found.');
      return { totalSize: 0, imageCount: 0, largeFiles: [] };
    }
    
    const files = fs.readdirSync(mediaPath);
    let totalSize = 0;
    let imageCount = 0;
    const largeFiles: Array<{ name: string; size: string }> = [];
    
    files.forEach(file => {
      const filePath = path.join(mediaPath, file);
      const stats = fs.statSync(filePath);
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
    });
    
    const totalSizeMB = totalSize / 1024 / 1024;
    this.log('🖼️  Media Assets Analysis:');
    this.log(`  Total images: ${imageCount}`);
    this.log(`  Total media size: ${totalSizeMB.toFixed(2)}MB`);
    
    if (largeFiles.length > 0) {
      this.log('  Large files (>100KB):');
      largeFiles.forEach(file => {
        this.log(`    ${file.name}: ${file.size}`);
      });
    }
    
    return { totalSize, imageCount, largeFiles };
  }

  async runFullAnalysis(): Promise<PerformanceMetrics> {
    this.log('🚀 Starting performance monitoring...');
    
    const metrics: PerformanceMetrics = {};
    
    // Test performance
    const testResult = this.measureCommand('yarn test', 'Test Suite');
    if (testResult.success) {
      metrics.testDuration = testResult.duration;
    }
    
    // Compilation performance
    const compileResult = this.measureCommand('yarn compile', 'TypeScript Compilation');
    if (compileResult.success) {
      metrics.compileDuration = compileResult.duration;
    }
    
    // Build performance
    const buildResult = this.measureCommand('yarn build', 'Webpack Build');
    if (buildResult.success) {
      metrics.buildDuration = buildResult.duration;
    }
    
    // Analyze assets
    const mediaAnalysis = this.analyzeMediaAssets();
    metrics.mediaSize = mediaAnalysis.totalSize;
    metrics.imageCount = mediaAnalysis.imageCount;
    
    const bundleAnalysis = this.analyzeBundleSize();
    metrics.bundleSize = bundleAnalysis.totalSize;
    
    // Performance summary
    this.log('\n📊 Performance Summary:');
    if (metrics.testDuration) {
      this.log(`  Tests: ${metrics.testDuration.toFixed(2)}ms`);
    }
    if (metrics.compileDuration) {
      this.log(`  Compilation: ${metrics.compileDuration.toFixed(2)}ms`);
    }
    if (metrics.buildDuration) {
      this.log(`  Build: ${metrics.buildDuration.toFixed(2)}ms`);
    }
    
    this.log('✅ Performance monitoring complete!');
    
    return metrics;
  }
}