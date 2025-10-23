import frontmatter, { FrontMatterResult } from 'front-matter';
import fs from 'fs';
import { promisify } from 'util';
import glob from 'glob';

const globAsync = promisify(glob);
const readFileAsync = promisify(fs.readFile);

export interface FrontMatterAttributes {
  Title: string;
  Description?: string;
  'Codecademy Hub Page'?: string;
  CatalogContent?: string[];
  Subjects?: string[];
  Tags?: string[];
}

export class ContentProcessor {
  private markdownFiles: string[] = [];

  async loadMarkdownFiles(contentDir: string = 'content'): Promise<string[]> {
    this.markdownFiles = await globAsync(`${contentDir}/**/*.md`);
    return this.markdownFiles;
  }

  async processMarkdownFile(filePath: string): Promise<FrontMatterResult<FrontMatterAttributes>> {
    const fileContent = await readFileAsync(filePath, 'utf8');
    return frontmatter<FrontMatterAttributes>(fileContent);
  }

  async processAllFiles(contentDir: string = 'content'): Promise<FrontMatterResult<FrontMatterAttributes>[]> {
    const files = await this.loadMarkdownFiles(contentDir);
    const results = await Promise.all(
      files.map(file => this.processMarkdownFile(file))
    );
    return results;
  }

  validateMetadata(attributes: FrontMatterAttributes, filePath: string): string[] {
    const errors: string[] = [];
    
    const validKeys: Record<string, string> = {
      CatalogContent: 'CatalogContent',
      'Codecademy Hub Page': 'Codecademy Hub Page',
      Description: 'Description',
      Subjects: 'Subjects',
      Tags: 'Tags',
      Title: 'Title',
    };

    const invalidKeys = Object.keys(attributes).filter(key => !validKeys[key]);
    if (invalidKeys.length > 0) {
      errors.push(`Invalid metadata keys in ${filePath}: ${invalidKeys.join(', ')}`);
    }

    if (typeof attributes.Title !== 'string') {
      errors.push(`Title must be a string in ${filePath}`);
    }
    
    if (typeof attributes.Description !== 'string') {
      errors.push(`Description must be a string in ${filePath}`);
    }

    if (
      attributes['Codecademy Hub Page'] !== undefined &&
      typeof attributes['Codecademy Hub Page'] !== 'string'
    ) {
      errors.push(`Expected "Codecademy Hub Page" to be a string or undefined in ${filePath}`);
    }

    const testOptionalStringArray = (key: string, val?: string[]) => {
      if (
        val !== undefined &&
        (!Array.isArray(val) || val.some((item) => typeof item !== 'string'))
      ) {
        errors.push(`Expected ${key} to be a string array or undefined but got ${typeof val} in ${filePath}`);
      }
    };

    testOptionalStringArray('CatalogContent', attributes.CatalogContent);
    testOptionalStringArray('Subjects', attributes.Subjects);
    testOptionalStringArray('Tags', attributes.Tags);

    return errors;
  }
}