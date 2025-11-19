import { Client, LocalAuth, Message } from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import { ChatContext, Config } from '../types';
import logger from '../utils/logger';
import NLPParser from './nlpParser';
import pdfParser from './pdfParser';
import { PDFUpdater } from './pdfUpdater';

/**
 * WhatsApp Bot Service
 * Handles WhatsApp connection and message processing
 */
export class WhatsAppBot {
  private client: Client;
  private nlpParser: NLPParser;
  private pdfUpdater: PDFUpdater;
  private config: Config;
  private chatContexts: Map<string, ChatContext> = new Map();
  private isReady: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;

  constructor(config: Config) {
    this.config = config;
    this.nlpParser = new NLPParser(config.openaiApiKey);
    this.pdfUpdater = new PDFUpdater(config.outputDir);

    // Initialize WhatsApp client with LocalAuth
    const clientOptions: any = {
      authStrategy: new LocalAuth({
        dataPath: config.sessionDir,
      }),
      puppeteer: {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
        ],
      },
    };

    // Use custom Chromium path if provided
    if (config.chromiumPath) {
      clientOptions.puppeteer.executablePath = config.chromiumPath;
      logger.info(`Using custom Chromium path: ${config.chromiumPath}`);
    }

    this.client = new Client(clientOptions);

    this.setupEventHandlers();
  }

  /**
   * Setup WhatsApp client event handlers
   */
  private setupEventHandlers(): void {
    // QR code generation for authentication
    this.client.on('qr', (qr) => {
      logger.info('QR Code received. Scan with WhatsApp:');
      console.log('\n📱 Scan this QR code with WhatsApp:\n');
      qrcode.generate(qr, { small: true });
      console.log('\n');
    });

    // Client ready
    this.client.on('ready', () => {
      this.isReady = true;
      this.reconnectAttempts = 0;
      logger.info('✅ WhatsApp client is ready!');
      console.log('\n✅ WhatsApp bot is ready! Send messages to interact.\n');
    });

    // Authentication success
    this.client.on('authenticated', () => {
      logger.info('WhatsApp authenticated successfully');
    });

    // Authentication failure
    this.client.on('auth_failure', (msg) => {
      logger.error('WhatsApp authentication failed:', msg);
      console.error('❌ Authentication failed. Please try again.');
    });

    // Disconnection
    this.client.on('disconnected', (reason) => {
      this.isReady = false;
      logger.warn('WhatsApp client disconnected:', reason);
      this.handleReconnection();
    });

    // Message received
    this.client.on('message', async (message: Message) => {
      await this.handleMessage(message);
    });

    // Loading screen updates
    this.client.on('loading_screen', (percent, message) => {
      logger.debug(`Loading: ${percent}% - ${message}`);
    });

    // Error handling
    this.client.on('error', (error) => {
      logger.error('WhatsApp client error:', error);
    });
  }

  /**
   * Handle reconnection with exponential backoff
   */
  private async handleReconnection(): Promise<void> {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      logger.error('Max reconnection attempts reached. Please restart the application.');
      console.error('❌ Connection lost. Please restart the application.');
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);

    logger.info(`Attempting to reconnect in ${delay / 1000} seconds... (Attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

    setTimeout(() => {
      logger.info('Reconnecting...');
      this.client.initialize();
    }, delay);
  }

  /**
   * Handle incoming messages
   */
  private async handleMessage(message: Message): Promise<void> {
    try {
      // Ignore group messages and own messages
      if (message.from.includes('@g.us') || message.fromMe) {
        return;
      }

      const userId = message.from;
      const messageBody = message.body.trim();

      logger.info(`Message from ${userId}: ${messageBody}`);

      // Get or create chat context
      let context = this.chatContexts.get(userId);
      if (!context) {
        context = {
          userId,
          conversationHistory: [],
          currentResumePath: this.config.resumePath,
        };
        this.chatContexts.set(userId, context);
      }

      // Add message to history
      context.conversationHistory.push({
        role: 'user',
        content: messageBody,
        timestamp: new Date(),
      });

      // Handle special commands
      if (messageBody.toLowerCase() === 'help') {
        await this.sendHelpMessage(message);
        return;
      }

      if (messageBody.toLowerCase() === 'status') {
        await this.sendStatusMessage(message);
        return;
      }

      // Check if it's an update command
      if (!this.nlpParser.isUpdateCommand(messageBody)) {
        await message.reply(
          '🤔 I\'m not sure I understand. I can help you update your resume.\n\n' +
          'Try commands like:\n' +
          '• "Add Python to my skills"\n' +
          '• "Update my email to john@example.com"\n' +
          '• "Remove the internship at ABC Corp"\n\n' +
          'Type "help" for more information.'
        );
        return;
      }

      // Show typing indicator
      await message.reply('⏳ Processing your request...');

      // Parse the resume
      const resumePath = context.currentResumePath || this.config.resumePath;
      const parsedResume = await pdfParser.parsePDF(resumePath);

      // Parse the command
      const resumeContext = parsedResume.sections
        .map(s => `${s.title}: ${s.content.slice(0, 3).join(', ')}`)
        .join('\n');

      const command = await this.nlpParser.parseCommand(messageBody, resumeContext);

      logger.info('Parsed command:', command);

      // Apply the update
      const result = await this.pdfUpdater.updateResume(
        resumePath,
        command,
        parsedResume
      );

      // Send response
      if (result.success) {
        await message.reply(
          `✅ ${result.message}\n\n` +
          `📄 Updated resume saved to: ${result.updatedPath}\n\n` +
          `Confidence: ${(command.confidence * 100).toFixed(0)}%`
        );

        // Update context
        context.conversationHistory.push({
          role: 'assistant',
          content: result.message,
          timestamp: new Date(),
        });
      } else {
        await message.reply(
          `❌ ${result.message}\n\n` +
          (result.error ? `Error: ${result.error}\n\n` : '') +
          'Please try rephrasing your request or type "help" for assistance.'
        );
      }
    } catch (error) {
      logger.error('Error handling message:', error);
      await message.reply(
        '❌ An error occurred while processing your request.\n' +
        'Please try again or contact support if the issue persists.'
      );
    }
  }

  /**
   * Send help message
   */
  private async sendHelpMessage(message: Message): Promise<void> {
    const helpText = `
📋 *ResumeSync - WhatsApp Resume Assistant*

I can help you update your resume using natural language commands!

*Available Commands:*
• *Add* - Add new content
  Example: "Add Python to my skills"

• *Update* - Modify existing content
  Example: "Update my email to john@example.com"

• *Delete/Remove* - Remove content
  Example: "Remove the internship at ABC Corp"

• *Replace* - Replace content
  Example: "Replace Java with Kotlin in skills"

*Resume Sections:*
Skills, Experience, Education, Projects, Certifications, Summary, Contact, Languages, Awards

*Special Commands:*
• "help" - Show this message
• "status" - Check bot status

*Tips:*
✓ Be specific about what you want to change
✓ Mention the section name when possible
✓ Use natural language - I'll understand!

*Examples:*
"Add machine learning to my skills"
"Change my phone number to +1234567890"
"Remove my old job at XYZ Company"
"Update my education with Master's degree"
`;

    await message.reply(helpText);
  }

  /**
   * Send status message
   */
  private async sendStatusMessage(message: Message): Promise<void> {
    const status = `
📊 *Bot Status*

✅ Connected: ${this.isReady ? 'Yes' : 'No'}
📁 Resume Path: ${this.config.resumePath}
🤖 NLP: ${this.config.openaiApiKey ? 'OpenAI Enabled' : 'Pattern Matching'}
💬 Active Chats: ${this.chatContexts.size}

Last updated: ${new Date().toLocaleString()}
`;

    await message.reply(status);
  }

  /**
   * Start the WhatsApp bot
   */
  async start(): Promise<void> {
    try {
      logger.info('Starting WhatsApp bot...');
      console.log('\n🚀 Starting WhatsApp bot...\n');

      await this.client.initialize();

      // Keep process alive
      process.on('SIGINT', async () => {
        logger.info('Shutting down gracefully...');
        await this.stop();
        process.exit(0);
      });
    } catch (error) {
      logger.error('Failed to start WhatsApp bot:', error);
      throw error;
    }
  }

  /**
   * Stop the WhatsApp bot
   */
  async stop(): Promise<void> {
    logger.info('Stopping WhatsApp bot...');
    await this.client.destroy();
    this.isReady = false;
  }

  /**
   * Get bot status
   */
  getStatus(): { ready: boolean; activeChats: number } {
    return {
      ready: this.isReady,
      activeChats: this.chatContexts.size,
    };
  }
}

export default WhatsAppBot;
