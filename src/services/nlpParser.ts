import OpenAI from 'openai';
import { UpdateCommand } from '../types';
import logger from '../utils/logger';

/**
 * Natural Language Parser Service
 * Uses OpenAI to parse user commands into structured update instructions
 */
export class NLPParser {
  private openai: OpenAI | null = null;

  constructor(apiKey?: string) {
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
      logger.info('OpenAI NLP Parser initialized');
    } else {
      logger.warn('OpenAI API key not provided. Using fallback pattern matching.');
    }
  }

  /**
   * Parse natural language command into structured update command
   */
  async parseCommand(userMessage: string, resumeContext?: string): Promise<UpdateCommand> {
    try {
      if (this.openai) {
        return await this.parseWithOpenAI(userMessage, resumeContext);
      } else {
        return this.parseWithPatternMatching(userMessage);
      }
    } catch (error) {
      logger.error('Error parsing command:', error);
      // Fallback to pattern matching if OpenAI fails
      logger.info('Falling back to pattern matching');
      return this.parseWithPatternMatching(userMessage);
    }
  }

  /**
   * Parse using OpenAI GPT model
   */
  private async parseWithOpenAI(userMessage: string, resumeContext?: string): Promise<UpdateCommand> {
    const systemPrompt = `You are a resume update assistant. Parse user commands into structured actions.

Available actions: add, update, delete, replace
Common resume sections: Education, Experience, Skills, Projects, Certifications, Summary, Contact, Languages, Awards

Return a JSON object with:
- action: one of [add, update, delete, replace]
- section: the resume section to modify
- content: new content to add/update (if applicable)
- oldContent: content to replace (for replace action)
- confidence: confidence score 0-1

Examples:
User: "Add Python to my skills"
Response: {"action":"add","section":"Skills","content":"Python","confidence":0.95}

User: "Change my email to john@example.com"
Response: {"action":"update","section":"Contact","content":"john@example.com","confidence":0.9}

User: "Remove the internship at ABC Corp"
Response: {"action":"delete","section":"Experience","content":"internship at ABC Corp","confidence":0.85}

User: "Replace Java with Kotlin in skills"
Response: {"action":"replace","section":"Skills","content":"Kotlin","oldContent":"Java","confidence":0.9}`;

    const userPrompt = resumeContext
      ? `Resume context:\n${resumeContext}\n\nUser command: ${userMessage}`
      : `User command: ${userMessage}`;

    const response = await this.openai!.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    logger.info('OpenAI parsed command:', result);

    return {
      action: result.action || 'update',
      section: result.section || 'unknown',
      content: result.content,
      oldContent: result.oldContent,
      confidence: result.confidence || 0.7,
    };
  }

  /**
   * Fallback pattern matching for when OpenAI is not available
   */
  private parseWithPatternMatching(userMessage: string): UpdateCommand {
    const msg = userMessage.toLowerCase().trim();

    // Detect action
    let action: 'add' | 'update' | 'delete' | 'replace' = 'update';
    let confidence = 0.6;

    if (/^(add|insert|include|append)/.test(msg)) {
      action = 'add';
      confidence = 0.75;
    } else if (/^(remove|delete|drop|eliminate)/.test(msg)) {
      action = 'delete';
      confidence = 0.75;
    } else if (/(replace|change|swap|substitute).*with/.test(msg)) {
      action = 'replace';
      confidence = 0.7;
    } else if (/^(update|modify|edit|change)/.test(msg)) {
      action = 'update';
      confidence = 0.7;
    }

    // Detect section
    const sectionKeywords: { [key: string]: string[] } = {
      Skills: ['skill', 'technology', 'language', 'tool', 'expertise'],
      Experience: ['experience', 'work', 'job', 'position', 'employment', 'company'],
      Education: ['education', 'degree', 'university', 'college', 'school'],
      Projects: ['project', 'portfolio'],
      Summary: ['summary', 'profile', 'objective', 'about'],
      Contact: ['contact', 'email', 'phone', 'address', 'linkedin'],
      Certifications: ['certification', 'certificate', 'license'],
      Languages: ['language proficiency'],
      Awards: ['award', 'achievement', 'honor'],
    };

    let section = 'unknown';
    for (const [sectionName, keywords] of Object.entries(sectionKeywords)) {
      if (keywords.some(keyword => msg.includes(keyword))) {
        section = sectionName;
        break;
      }
    }

    // Extract content
    let content = userMessage;
    let oldContent: string | undefined;

    // For "replace X with Y" pattern
    const replaceMatch = msg.match(/(replace|change|swap)\s+(.+?)\s+(with|to)\s+(.+)/);
    if (replaceMatch && action === 'replace') {
      oldContent = replaceMatch[2].trim();
      content = replaceMatch[4].trim();
    }

    logger.info('Pattern matched command:', { action, section, content, confidence });

    return {
      action,
      section,
      content,
      oldContent,
      confidence,
    };
  }

  /**
   * Validate if message is a resume update command
   */
  isUpdateCommand(message: string): boolean {
    const msg = message.toLowerCase();
    const commandIndicators = [
      'add', 'update', 'change', 'modify', 'remove', 'delete',
      'replace', 'insert', 'edit', 'include', 'append',
      'my resume', 'my cv', 'skill', 'experience', 'education'
    ];

    return commandIndicators.some(indicator => msg.includes(indicator));
  }
}

export default NLPParser;
