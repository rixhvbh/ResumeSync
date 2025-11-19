/**
 * Resume update command parsed from natural language
 */
export interface UpdateCommand {
  action: 'add' | 'update' | 'delete' | 'replace';
  section: string;
  content?: string;
  oldContent?: string;
  confidence: number;
}

/**
 * Resume section structure
 */
export interface ResumeSection {
  title: string;
  content: string[];
  startIndex?: number;
  endIndex?: number;
}

/**
 * Parsed resume data
 */
export interface ParsedResume {
  text: string;
  sections: ResumeSection[];
  metadata?: {
    numPages: number;
    info?: any;
  };
}

/**
 * Update result
 */
export interface UpdateResult {
  success: boolean;
  message: string;
  updatedPath?: string;
  error?: string;
}

/**
 * Configuration interface
 */
export interface Config {
  openaiApiKey: string;
  resumePath: string;
  outputDir: string;
  sessionDir: string;
  logLevel: string;
  chromiumPath?: string;
}

/**
 * Chat message context
 */
export interface ChatContext {
  userId: string;
  conversationHistory: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
  }>;
  currentResumePath?: string;
}
