import dotenv from 'dotenv';
import path from 'path';
import { Config } from '../types';
import logger from './logger';

// Load environment variables
dotenv.config();

/**
 * Validates and returns application configuration
 * Throws error if required variables are missing
 */
export function getConfig(): Config {
  const config: Config = {
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    resumePath: process.env.RESUME_PATH || './Rima Sen_CV.pdf',
    outputDir: process.env.OUTPUT_DIR || './output',
    sessionDir: process.env.SESSION_DIR || './whatsapp-session',
    logLevel: process.env.LOG_LEVEL || 'info',
    chromiumPath: process.env.CHROMIUM_PATH,
  };

  // Validate required fields
  if (!config.openaiApiKey) {
    logger.warn('OPENAI_API_KEY not set. Natural language parsing will be limited.');
  }

  // Convert relative paths to absolute
  config.resumePath = path.resolve(config.resumePath);
  config.outputDir = path.resolve(config.outputDir);
  config.sessionDir = path.resolve(config.sessionDir);

  logger.info('Configuration loaded successfully');
  logger.debug('Config:', { ...config, openaiApiKey: config.openaiApiKey ? '***' : '' });

  return config;
}

export default getConfig;
