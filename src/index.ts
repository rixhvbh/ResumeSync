import getConfig from './utils/config';
import logger from './utils/logger';
import WhatsAppBot from './services/whatsappBot';
import fs from 'fs/promises';

/**
 * Main application entry point
 */
async function main() {
  try {
    // Display banner
    console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║            📱 ResumeSync WhatsApp Bot 📄              ║
║                                                       ║
║     Update your resume via WhatsApp messages!        ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
    `);

    // Load configuration
    logger.info('Loading configuration...');
    const config = getConfig();

    // Validate resume file exists
    try {
      await fs.access(config.resumePath);
      logger.info(`Resume file found: ${config.resumePath}`);
    } catch (error) {
      logger.error(`Resume file not found: ${config.resumePath}`);
      console.error(`\n❌ Error: Resume file not found at ${config.resumePath}`);
      console.error('Please update the RESUME_PATH in your .env file\n');
      process.exit(1);
    }

    // Create output directory if it doesn't exist
    await fs.mkdir(config.outputDir, { recursive: true });
    logger.info(`Output directory ready: ${config.outputDir}`);

    // Create session directory if it doesn't exist
    await fs.mkdir(config.sessionDir, { recursive: true });
    logger.info(`Session directory ready: ${config.sessionDir}`);

    // Display configuration
    console.log('\n📋 Configuration:');
    console.log(`   Resume: ${config.resumePath}`);
    console.log(`   Output: ${config.outputDir}`);
    console.log(`   NLP: ${config.openaiApiKey ? '✅ OpenAI' : '⚠️  Pattern Matching (Set OPENAI_API_KEY for better results)'}`);
    console.log(`   Log Level: ${config.logLevel}`);

    // Initialize WhatsApp bot
    logger.info('Initializing WhatsApp bot...');
    const bot = new WhatsAppBot(config);

    // Start the bot
    await bot.start();

    // Log successful startup
    logger.info('Application started successfully');

  } catch (error) {
    logger.error('Fatal error during startup:', error);
    console.error('\n❌ Fatal Error:', error instanceof Error ? error.message : 'Unknown error');
    console.error('\nPlease check the logs for more details.\n');
    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Start the application
main().catch((error) => {
  logger.error('Application failed to start:', error);
  process.exit(1);
});
