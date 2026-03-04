# RVIT Website Mirror with AI Chatbot

This workspace contains a local mirror of the RV Institute of Technology website
and a chatbot widget to answer questions about the site via the OpenRouter API.

## Getting started

1. **Install dependencies**:
   ```powershell
   cd "C:\My Web Sites\COLLAGE"
   npm install
   ```

2. **Set your OpenRouter key** (you can keep the sample key for testing but
   it is visible in repository and should not be used in production):
   ```powershell
   set OPENROUTER_API_KEY=sk-or-...   # Windows
   export OPENROUTER_API_KEY=sk-or-...  # macOS/Linux
   ```

3. **Start the server**:
   ```powershell
   npm start
   ```
   The site will be available at <http://localhost:8080>.

4. **(Optional) Inject the chatbot snippet** into all HTML files
   ```powershell
   node inject-chatbot.js
   ```
   This step is only required if you want the snippet permanently baked into
the mirrored files. Otherwise the server will automatically inject it on the
fly when a page is served.

5. **Open the website** in your browser and click the floating 🤖 icon to chat.

## Design notes

-  The chatbot UI has been redesigned with a dark theme, larger button, and
   friendly style.
-  Client fetches from `/api/chat`; the server proxies the request to
   OpenRouter so the API key does not appear in client code (when using proxy
   mode).
-  A `USE_PROXY` flag controls whether the client hits the local endpoint or
   calls OpenRouter directly.

## Development tips

-  To change the assistant style, edit `rvit-chatbot.js` and refresh the page.
-  To add the widget to future mirrored pages, run `node inject-chatbot.js` or
   rely on the server's injection middleware.
-  For production deployment host the static files and proxy on any Node-capable server and set `OPENROUTER_API_KEY` via environment.

## Troubleshooting

-  If you see "Network error, please try again later" the browser is probably
   blocking the request because you're loading the page via `file://`. Use the
   HTTP server instead.
-  Ensure `OPENROUTER_API_KEY` is defined for the server.

Have fun exploring the RVIT site with your new AI assistant!