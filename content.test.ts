import frontmatter, { FrontMatterResult } from 'front-matter';
import fs from 'fs';
import { promisify } from 'util';
import glob from 'glob';
import path from 'path';

const globAsync = promisify(glob);
const readFileAsync = promisify(fs.readFile);
const readdirAsync = promisify(fs.readdir);
const statAsync = promisify(fs.stat);

describe('Codecademy Docs Content', () => {
  it('adheres to content file structure', async () => {
    const validateName = (pathName: string, name: string) => {
      if (name.match(/[^A-Za-z0-9.-]/g)) {
        expect(
          `${pathName} - file name must only include alphanumerics or -`
        ).toBe('');
      }
    };

    const checkNode = async (nodePath: string) => {
      const children = await readdirAsync(nodePath);
      await Promise.all(children.map(async (child) => {
        const childPath = path.join(nodePath, child);
        validateName(childPath, child);
        const stat = await statAsync(childPath);
        if (stat.isDirectory()) {
          await checkChild(childPath);
        } else {
          const nodeName = nodePath.split(path.sep).slice(-1)[0];
          expect(childPath).toBe(path.join(nodePath, `${nodeName}.md`));
        }
      }));
    };

    const checkChild = async (childPath: string) => {
      const nodes = await readdirAsync(childPath);
      await Promise.all(nodes.map(async (node) => {
        const nodePath = path.join(childPath, node);
        validateName(nodePath, node);
        const stat = await statAsync(nodePath);
        if (!stat.isDirectory()) {
          expect(`${nodePath} - expected a directory but got a file`).toBe('');
        }
        await checkNode(nodePath);
      }));
    };

    await checkChild(path.join(__dirname, 'content'));
  });
});

describe('Markdown file validation', () => {
  let markdownFiles: string[] = [];
  
  beforeAll(async () => {
    markdownFiles = await globAsync('content/**/*.md');
  });

  it('should have loaded markdown files', () => {
    expect(markdownFiles.length).toBeGreaterThan(0);
  });

  it('should validate all markdown files', async () => {
    const BATCH_SIZE = 50;
    const results = [];
    
    for (let i = 0; i < markdownFiles.length; i += BATCH_SIZE) {
      const batch = markdownFiles.slice(i, i + BATCH_SIZE);
      
      const batchPromises = batch.map(async (file) => {
        type FrontMatterAttributes = {
          Title: string;
          Description?: string;
          'Codecademy Hub Page'?: string;
          CatalogContent?: string[];
          Subjects?: string[];
          Tags?: string[];
        };

        const fileContent = await readFileAsync(file, 'utf8');
        const { attributes }: FrontMatterResult<FrontMatterAttributes> = frontmatter(fileContent);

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
          throw new Error(`Invalid metadata keys in ${file}: ${invalidKeys.join(', ')}`);
        }

        const testOptionalStringArray = (key: string, val?: string[]) => {
          if (
            val !== undefined &&
            (!Array.isArray(val) || val.some((item) => typeof item !== 'string'))
          ) {
            throw new Error(`Expected ${key} to be a string array or undefined but got ${typeof val} in ${file}`);
          }
        };

        if (typeof attributes.Title !== 'string') {
          throw new Error(`Title must be a string in ${file}`);
        }
        
        if (typeof attributes.Description !== 'string') {
          throw new Error(`Description must be a string in ${file}`);
        }

        if (
          attributes['Codecademy Hub Page'] !== undefined &&
          typeof attributes['Codecademy Hub Page'] !== 'string'
        ) {
          throw new Error(`Expected "Codecademy Hub Page" to be a string or undefined in ${file}`);
        }

        testOptionalStringArray('CatalogContent', attributes.CatalogContent);
        testOptionalStringArray('Subjects', attributes.Subjects);
        testOptionalStringArray('Tags', attributes.Tags);
        
        return { file, valid: true };
      });
      
      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);
    }
    
    expect(results.length).toBe(markdownFiles.length);
    expect(results.every(r => r.valid)).toBe(true);
  });
});
