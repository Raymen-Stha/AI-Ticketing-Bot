# 🤖 Discord Support Bot
A robust, modular Discord bot built with Node.js and PostgreSQL for managing support tickets, automated triage, and business data tracking.

# 🚀 Features
* Modular Command System: Easily extensible via the /commands directory.

* Automated Triage: AI-driven logic for handling and routing tickets.

* Persistent Storage: PostgreSQL database for secure data management.

* Process Management: Built for high availability using PM2.

* Structured Handlers: Separate event, message, and core bot command logic.

# 🛠️ Tech Stack
* Runtime: Node.js

* Database: PostgreSQL

* Process Manager: PM2

* Language: JavaScript

# ⚙️ Installation & Setup
## 1. Prerequisites
Ensure you have the following installed on your local machine:

* Node.js (v16.x or higher recommended)

* PostgreSQL

* PM2 (```npm install pm2 -g```)

* Discord v14

# 🛠️ Local Setup & Installation
Step 1: Install Dependencies

```npm install```

Step 2: .env file Configuration

COPY AND PASTE THE CODE BLOCK HERE  AND ADD IN YOUR OWN ID's
``` 
# Discord Bot Token (From Discord Developer Portal)
DISCORD_TOKEN=

# Discord Client ID (Application ID)
CLIENT_ID=

# PostgreSQL Connection String
# Format: postgres://username:password@localhost:5432/database_name
DATABASE_URL=

# OpenRouter API Key (For the AI Triage)
OPENAI_API_KEY=

# Server Configuration
GUILD_ID=1485622209580892301

# Staff & Department Roles
STAFF_ROLE_ID=
EDM_STAFF_ROLE_ID=

# Creation Categories (Where tickets first appear)
CATEGORY_PLAYER_REPORT=
CATEGORY_BUG_REPORT=
CATEGORY_OTHER=
CATEGORY_EDM=

# Claimed Categories (Where tickets move after /claim)
CLAIMED_PLAYER_CATEGORY=
CLAIMED_BUG_CATEGORY=
CLAIMED_EDM_CATEGORY=
CLAIMED_OTHER_CATEGORY=
```
Step 3: Launch Locally ( Make sure you're in the correct directory in CMD)

``` node index.js ```

# 🚀 Production Deployment (PM2)

* Start the process:

```

pm2 start index.js --name "support-bot"

```
* Check status & health:
```

pm2 status

```
* View live logs:

```

pm2 logs support-bot

```
* Stop or Restart:

```

pm2 restart support-bot
pm2 stop support-bot

```
# 📜 System Rules

AI Logic: Modification of triage behaviour should be done in handlers/rules.md.

New Commands: Add new .js files to commands/ to automatically register them via the command-handler.js.

Database Models: All schema changes must be reflected in models/database.js.
