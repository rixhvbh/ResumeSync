import fs from 'fs/promises';
import pdfParse from 'pdf-parse';
import { ParsedResume, ResumeSection } from '../types';
import logger from '../utils/logger';

/**
 * PDF Parser Service
 * Extracts text and structure from PDF resumes
 */
export class PDFParser {
  /**
   * Parse PDF file and extract structured data
   */
  async parsePDF(filePath: string): Promise<ParsedResume> {
    try {
      logger.info(`Parsing PDF: ${filePath}`);

      // Read PDF file
      const dataBuffer = await fs.readFile(filePath);
      const pdfData = await pdfParse(dataBuffer);

      logger.info(`PDF parsed successfully. Pages: ${pdfData.numpages}`);

      // Extract text content
      const text = pdfData.text;

      // Parse sections
      const sections = this.extractSections(text);

      return {
        text,
        sections,
        metadata: {
          numPages: pdfData.numpages,
          info: pdfData.info,
        },
      };
    } catch (error) {
      logger.error('Error parsing PDF:', error);
      throw new Error(`Failed to parse PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Extract resume sections from text
   * Common sections: Education, Experience, Skills, Projects, etc.
   */
  private extractSections(text: string): ResumeSection[] {
    const sections: ResumeSection[] = [];

    // Common resume section headers (case-insensitive)
    const sectionPatterns = [
      /^(PROFESSIONAL\s+SUMMARY|SUMMARY|PROFILE|OBJECTIVE)/im,
      /^(WORK\s+EXPERIENCE|EXPERIENCE|EMPLOYMENT\s+HISTORY|PROFESSIONAL\s+EXPERIENCE)/im,
      /^(EDUCATION|ACADEMIC\s+BACKGROUND|QUALIFICATIONS)/im,
      /^(SKILLS|TECHNICAL\s+SKILLS|CORE\s+COMPETENCIES|EXPERTISE)/im,
      /^(PROJECTS|KEY\s+PROJECTS|NOTABLE\s+PROJECTS)/im,
      /^(CERTIFICATIONS|CERTIFICATES|LICENSES)/im,
      /^(AWARDS|ACHIEVEMENTS|HONORS)/im,
      /^(PUBLICATIONS|RESEARCH)/im,
      /^(LANGUAGES|LANGUAGE\s+PROFICIENCY)/im,
      /^(INTERESTS|HOBBIES)/im,
      /^(REFERENCES)/im,
    ];

    const lines = text.split('\n');
    let currentSection: ResumeSection | null = null;
    let currentSectionStartIndex = 0;

    for (let index = 0; index < lines.length; index++) {
      const line = lines[index];
      const trimmedLine = line.trim();

      // Check if line is a section header
      const matchedPattern = sectionPatterns.find(pattern => pattern.test(trimmedLine));

      if (matchedPattern) {
        // Save previous section
        if (currentSection !== null) {
          currentSection.endIndex = index - 1;
          sections.push(currentSection);
        }

        // Start new section
        currentSection = {
          title: trimmedLine,
          content: [],
          startIndex: index,
        };
        currentSectionStartIndex = index;
      } else if (currentSection !== null && trimmedLine) {
        // Add content to current section
        currentSection.content.push(trimmedLine);
      }
    }

    // Add last section
    if (currentSection !== null) {
      currentSection.endIndex = lines.length - 1;
      sections.push(currentSection);
    }

    logger.debug(`Extracted ${sections.length} sections from resume`);
    return sections;
  }

  /**
   * Find specific section by name
   */
  findSection(parsedResume: ParsedResume, sectionName: string): ResumeSection | undefined {
    const normalized = sectionName.toLowerCase().trim();

    return parsedResume.sections.find(section => {
      const sectionTitle = section.title.toLowerCase();
      return (
        sectionTitle.includes(normalized) ||
        normalized.includes(sectionTitle.split(/\s+/)[0]) // Match first word
      );
    });
  }
}

export default new PDFParser();
