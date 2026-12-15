# Intelligent SQL Query Generator

1. Install Node.js 18 or newer (nodejs.org).
2. Open this folder in VS Code (File > Open Folder).
3. Copy `.env.example` to `.env` and paste your key (Gemini: aistudio.google.com, OpenAI: platform.openai.com).
4. In the terminal (Ctrl+`): `npm start`
5. Open http://localhost:3000 (not Live Server, and not by double-clicking the HTML).

Excel files: each sheet becomes a table, and the first row must be the column headers.

No `npm install` is needed. Restart the server after editing `.env`.
Your question and the table/column names are sent to the LLM; row data is not.
