// utility to inject chatbot configuration into every HTML file under the workspace
// run with `node inject-chatbot.js`

const fs = require('fs');
const path = require('path');

const snippet = `
  <!-- RVIT AI Assistant chatbot configuration -->
  <script>
    window.USE_PROXY = true;
    window.OPENROUTER_API_KEY = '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';
    window.BRAIN = 'rvit-website';
  </script>
  <script src="rvit-chatbot.js"></script>
`;

function recurse(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(ent => {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      recurse(full);
    } else if (ent.isFile() && full.endsWith('.html')) {
      let content = fs.readFileSync(full, 'utf8');
      if (content.includes('RVIT AI Assistant chatbot configuration')) {
        // already injected
        return;
      }
      if (content.includes('</body>')) {
        content = content.replace(/<\/body>/i, snippet + '</body>');
        fs.writeFileSync(full, content, 'utf8');
        console.log('injected', full);
      }
    }
  });
}

recurse(path.resolve(__dirname));
console.log('done');
