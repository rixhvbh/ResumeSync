# ResumeSync 📱📄

A powerful WhatsApp chatbot that updates your resume content using natural language commands. Simply send a message like "Add Python to my skills" and let ResumeSync handle the rest!

## ✨ Features

- **Natural Language Processing**: Use everyday language to update your resume
- **WhatsApp Integration**: Update your resume directly from WhatsApp
- **PDF Support**: Works with existing PDF resumes
- **Smart Parsing**: Automatically detects resume sections (Skills, Experience, Education, etc.)
- **Backup System**: Creates backups before each update
- **Error Handling**: Robust error handling for worst-case scenarios
- **Confidence Scoring**: Shows confidence level for each update
- **Multi-User Support**: Handle multiple users simultaneously

## 🚀 Quick Start

### Prerequisites

- **Node.js** (v16 or higher)
- **npm** (v7 or higher)
- **Chromium** (already installed on your system)
- **WhatsApp Account** (for scanning QR code)
- **OpenAI API Key** (optional, for better NLP - recommended)

### Installation

1. **Clone the repository** (already done)
   ```bash
   cd ResumeSync
   ```

2. **Install dependencies**
   ```bash
   PUPPETEER_SKIP_DOWNLOAD=true npm install
   ```

3. **Setup environment variables**
   ```bash
   cp .env.example .env
   ```

4. **Edit `.env` file** with your settings:
   ```env
   # Required: Your OpenAI API key (get from https://platform.openai.com/api-keys)
   OPENAI_API_KEY=sk-your-key-here

   # Optional: Path to your resume (default: ./Rima Sen_CV.pdf)
   RESUME_PATH=./Rima Sen_CV.pdf

   # Optional: Output directory (default: ./output)
   OUTPUT_DIR=./output

   # Optional: WhatsApp session directory (default: ./whatsapp-session)
   SESSION_DIR=./whatsapp-session

   # Optional: Log level (default: info)
   LOG_LEVEL=info

   # Optional: Custom Chromium path (if needed)
   # CHROMIUM_PATH=/usr/bin/chromium
   ```

5. **Build the project**
   ```bash
   npm run build
   ```

6. **Start the bot**
   ```bash
   npm start
   ```

7. **Scan QR code** with WhatsApp
   - Open WhatsApp on your phone
   - Go to Settings > Linked Devices
   - Tap "Link a Device"
   - Scan the QR code shown in terminal

## 📱 Usage

Once connected, send messages to the bot from WhatsApp:

### Example Commands

| Command | Description |
|---------|-------------|
| `Add Python to my skills` | Adds Python to your Skills section |
| `Update my email to john@example.com` | Updates your contact email |
| `Remove the internship at ABC Corp` | Removes specific experience |
| `Replace Java with Kotlin in skills` | Replaces one skill with another |
| `Change my phone number to +1234567890` | Updates contact information |
| `Add Master's degree in Computer Science` | Adds to Education section |
| `help` | Shows help message |
| `status` | Shows bot status |

### Supported Resume Sections

- **Summary** / Professional Summary / Profile / Objective
- **Experience** / Work Experience / Employment History
- **Education** / Academic Background / Qualifications
- **Skills** / Technical Skills / Core Competencies
- **Projects** / Key Projects / Notable Projects
- **Certifications** / Certificates / Licenses
- **Awards** / Achievements / Honors
- **Publications** / Research
- **Languages** / Language Proficiency
- **Contact** / Contact Information

## 🛠️ Development

### Project Structure

```
ResumeSync/
├── src/
│   ├── services/          # Core services
│   │   ├── whatsappBot.ts    # WhatsApp bot logic
│   │   ├── nlpParser.ts      # Natural language parser
│   │   ├── pdfParser.ts      # PDF parsing
│   │   └── pdfUpdater.ts     # PDF updating
│   ├── utils/             # Utilities
│   │   ├── config.ts         # Configuration loader
│   │   └── logger.ts         # Logging utility
│   ├── types/             # TypeScript types
│   │   └── index.ts          # Type definitions
│   └── index.ts           # Main entry point
├── output/                # Generated updated resumes
├── logs/                  # Application logs
├── whatsapp-session/      # WhatsApp session data
├── .env                   # Environment variables
├── package.json           # Dependencies
└── tsconfig.json          # TypeScript config
```

### Available Scripts

```bash
# Build TypeScript
npm run build

# Start the bot (production)
npm start

# Development mode with ts-node
npm run dev

# Watch mode for development
npm run watch
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `OPENAI_API_KEY` | OpenAI API key for NLP | - | No (recommended) |
| `RESUME_PATH` | Path to resume PDF | `./Rima Sen_CV.pdf` | No |
| `OUTPUT_DIR` | Output directory | `./output` | No |
| `SESSION_DIR` | WhatsApp session directory | `./whatsapp-session` | No |
| `LOG_LEVEL` | Logging level | `info` | No |
| `CHROMIUM_PATH` | Custom Chromium path | Auto-detect | No |

### Without OpenAI API Key

The bot will work without an OpenAI API key, but will use simpler pattern matching for command parsing. For best results, we recommend getting a free API key from [OpenAI](https://platform.openai.com/api-keys).

## 🛡️ Error Handling & Worst-Case Scenarios

The bot includes robust error handling for:

- **Network Issues**: Auto-reconnection with exponential backoff
- **Invalid Commands**: Helpful error messages and suggestions
- **PDF Parsing Errors**: Graceful fallbacks and error reporting
- **File System Errors**: Proper validation and error messages
- **Authentication Failures**: Clear instructions for re-authentication
- **Low Confidence Commands**: Requests clarification before making changes
- **Missing Sections**: Lists available sections for user guidance
- **Corrupted Files**: Backup system prevents data loss

### Backup System

Every update creates a timestamped backup:
```
Rima Sen_CV.backup.2025-11-19T12-30-45-123Z.pdf
```

## 📝 Logs

Logs are stored in the `logs/` directory:

- `combined.log` - All logs
- `error.log` - Error logs only

## 🔒 Security

- WhatsApp session data is stored locally in `whatsapp-session/`
- API keys are loaded from environment variables (never committed)
- All sensitive files are gitignored
- Backups prevent accidental data loss

## 🐛 Troubleshooting

### QR Code Not Showing

- Make sure port is not blocked
- Check firewall settings
- Try restarting the bot

### Authentication Failed

- Delete `whatsapp-session/` directory
- Restart the bot
- Scan new QR code

### PDF Not Found

- Check `RESUME_PATH` in `.env`
- Ensure file exists at specified path
- Use absolute or relative path correctly

### Chromium Issues

- Set `CHROMIUM_PATH` in `.env` to your Chromium installation
- Common paths:
  - Linux: `/usr/bin/chromium` or `/usr/bin/chromium-browser`
  - macOS: `/Applications/Chromium.app/Contents/MacOS/Chromium`
  - Windows: `C:\Program Files\Chromium\Application\chromium.exe`

### Low Confidence Updates

If the bot shows low confidence:
- Be more specific in your command
- Mention the section name explicitly
- Use clearer language
- Check the help command for examples

## 🤝 Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## 📄 License

MIT

## 🙏 Acknowledgments

- **whatsapp-web.js** - WhatsApp Web API wrapper
- **pdf-lib** - PDF manipulation library
- **OpenAI** - Natural language processing
- **pdf-parse** - PDF text extraction

## 📞 Support

If you encounter any issues:
1. Check the logs in `logs/` directory
2. Review this README for troubleshooting
3. Check existing GitHub issues
4. Create a new issue with details

---

**Made with ❤️ for easy resume management**
