import fs from 'fs/promises';
import path from 'path';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { UpdateCommand, UpdateResult, ParsedResume } from '../types';
import logger from '../utils/logger';
import pdfParser from './pdfParser';

/**
 * PDF Updater Service
 * Updates PDF content while attempting to preserve formatting
 */
export class PDFUpdater {
  private outputDir: string;

  constructor(outputDir: string) {
    this.outputDir = outputDir;
  }

  /**
   * Apply update command to PDF resume
   */
  async updateResume(
    resumePath: string,
    command: UpdateCommand,
    parsedResume: ParsedResume
  ): Promise<UpdateResult> {
    try {
      logger.info('Applying update to resume:', { command });

      // Check confidence threshold
      if (command.confidence < 0.5) {
        return {
          success: false,
          message: `Low confidence (${command.confidence.toFixed(2)}). Please rephrase your request more clearly.`,
        };
      }

      // Find the section to update
      const section = pdfParser.findSection(parsedResume, command.section);

      if (!section && command.section !== 'unknown') {
        return {
          success: false,
          message: `Section "${command.section}" not found in resume. Available sections: ${parsedResume.sections.map(s => s.title).join(', ')}`,
        };
      }

      // Create backup
      const backupPath = await this.createBackup(resumePath);
      logger.info(`Backup created: ${backupPath}`);

      // Generate updated PDF
      const outputPath = await this.generateUpdatedPDF(
        resumePath,
        parsedResume,
        section,
        command
      );

      return {
        success: true,
        message: this.getSuccessMessage(command),
        updatedPath: outputPath,
      };
    } catch (error) {
      logger.error('Error updating resume:', error);
      return {
        success: false,
        message: 'Failed to update resume',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Create backup of original PDF
   */
  private async createBackup(filePath: string): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = filePath.replace('.pdf', `.backup.${timestamp}.pdf`);

    await fs.copyFile(filePath, backupPath);
    return backupPath;
  }

  /**
   * Generate updated PDF
   * Note: This is a simplified implementation that adds a new page with updates
   * For production, you'd want more sophisticated PDF editing
   */
  private async generateUpdatedPDF(
    originalPath: string,
    parsedResume: ParsedResume,
    section: any,
    command: UpdateCommand
  ): Promise<string> {
    // Load original PDF
    const existingPdfBytes = await fs.readFile(originalPath);
    const pdfDoc = await PDFDocument.load(existingPdfBytes);

    // Generate updated content text
    const updatedContent = this.generateUpdatedContent(parsedResume, section, command);

    // Add update summary page
    const page = pdfDoc.addPage();
    const { width, height } = page.getSize();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const fontSize = 12;
    const lineHeight = fontSize * 1.5;
    let yPosition = height - 50;

    // Title
    page.drawText('Resume Update Summary', {
      x: 50,
      y: yPosition,
      size: 18,
      font: boldFont,
      color: rgb(0, 0, 0),
    });

    yPosition -= lineHeight * 2;

    // Update details
    const lines = [
      `Action: ${command.action.toUpperCase()}`,
      `Section: ${command.section}`,
      command.content ? `New Content: ${command.content}` : '',
      command.oldContent ? `Old Content: ${command.oldContent}` : '',
      '',
      'Updated Resume Content:',
      '------------------------',
      ...this.wrapText(updatedContent, 80),
    ].filter(Boolean);

    for (const line of lines) {
      if (yPosition < 50) {
        // Start new page if we run out of space
        const newPage = pdfDoc.addPage();
        yPosition = newPage.getHeight() - 50;
      }

      page.drawText(line, {
        x: 50,
        y: yPosition,
        size: fontSize,
        font: line.includes(':') || line.includes('-') ? boldFont : font,
        color: rgb(0, 0, 0),
        maxWidth: width - 100,
      });

      yPosition -= lineHeight;
    }

    // Save updated PDF
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outputPath = path.join(
      this.outputDir,
      `resume_updated_${timestamp}.pdf`
    );

    // Ensure output directory exists
    await fs.mkdir(this.outputDir, { recursive: true });

    const pdfBytes = await pdfDoc.save();
    await fs.writeFile(outputPath, pdfBytes);

    logger.info(`Updated PDF saved to: ${outputPath}`);
    return outputPath;
  }

  /**
   * Generate updated content based on command
   */
  private generateUpdatedContent(
    parsedResume: ParsedResume,
    section: any,
    command: UpdateCommand
  ): string {
    if (!section) {
      return `Update applied: ${command.action} - ${command.content || ''}`;
    }

    const sectionContent = section.content.join('\n');

    switch (command.action) {
      case 'add':
        return `${section.title}\n\n${sectionContent}\n• ${command.content}`;

      case 'delete':
        const filteredContent = section.content.filter(
          (line: string) =>
            !line.toLowerCase().includes((command.content || '').toLowerCase())
        );
        return `${section.title}\n\n${filteredContent.join('\n')}`;

      case 'replace':
        const replacedContent = section.content.map((line: string) =>
          line.replace(
            new RegExp(command.oldContent || '', 'gi'),
            command.content || ''
          )
        );
        return `${section.title}\n\n${replacedContent.join('\n')}`;

      case 'update':
      default:
        return `${section.title}\n\n${sectionContent}\n\nUpdated: ${command.content}`;
    }
  }

  /**
   * Wrap text to specified width
   */
  private wrapText(text: string, maxLength: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      if ((currentLine + ' ' + word).trim().length <= maxLength) {
        currentLine = (currentLine + ' ' + word).trim();
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }

    if (currentLine) lines.push(currentLine);
    return lines;
  }

  /**
   * Get success message based on command
   */
  private getSuccessMessage(command: UpdateCommand): string {
    const messages = {
      add: `Successfully added "${command.content}" to ${command.section} section`,
      update: `Successfully updated ${command.section} section`,
      delete: `Successfully removed "${command.content}" from ${command.section} section`,
      replace: `Successfully replaced "${command.oldContent}" with "${command.content}" in ${command.section} section`,
    };

    return messages[command.action] || 'Resume updated successfully';
  }
}

export default PDFUpdater;
