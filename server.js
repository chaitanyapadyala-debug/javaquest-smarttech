const express = require('express');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const CUSTOM_Q_FILE = path.join(DATA_DIR, 'custom_questions.json');

// Auto-create data directory so ENOENT never happens
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(CUSTOM_Q_FILE)) {
  fs.writeFileSync(CUSTOM_Q_FILE, JSON.stringify([], null, 2), 'utf8');
}

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function readCustomQuestions() {
  try {
    return JSON.parse(fs.readFileSync(CUSTOM_Q_FILE, 'utf8'));
  } catch (e) {
    return [];
  }
}

function writeCustomQuestions(list) {
  fs.writeFileSync(CUSTOM_Q_FILE, JSON.stringify(list, null, 2), 'utf8');
}

// Get all community-contributed questions
app.get('/api/custom-questions', (req, res) => {
  res.json(readCustomQuestions());
});

// Add a new question & answer from any user on the network
app.post('/api/custom-questions', (req, res) => {
  const { id, unit, topic, priority, marks, xp, text, snippet, boilerplate, answer, author } = req.body;
  if (!text || !text.trim() || !answer || !answer.trim()) {
    return res.status(400).json({ error: 'Question text and official answer are required.' });
  }

  const list = readCustomQuestions();
  const newId = (id && id.trim()) ? id.trim() : `C-${list.length + 1}`;

  if (list.some(q => q.id.toLowerCase() === newId.toLowerCase())) {
    return res.status(409).json({ error: `Question ID "${newId}" already exists. Choose a unique ID.` });
  }

  const entry = {
    id: newId,
    unit: unit || 'Unit 1',
    topic: topic && topic.trim() ? topic.trim() : 'Community Contributed',
    priority: priority || 'MEDIUM',
    marks: marks || '5/10',
    xp: Math.min(Math.max(parseInt(xp, 10) || 120, 20), 500),
    text: text.trim(),
    snippet: snippet ? snippet.trim() : '',
    boilerplate: boilerplate && boilerplate.trim()
      ? boilerplate
      : 'public class Solution {\n    public static void main(String[] args) {\n        // Write your solution here\n    }\n}',
    answer: answer.trim(),
    author: author && author.trim() ? author.trim() : 'Anonymous Coder',
    isCommunity: true,
    createdAt: new Date().toISOString()
  };

  list.push(entry);
  writeCustomQuestions(list);
  res.status(201).json({ ok: true, question: entry });
});

// Real Java Compiler & Execution Sandbox
app.post('/api/run-java', (req, res) => {
  const code = req.body.code || '';
  if (!code.trim()) {
    return res.json({ success: false, output: 'Error: Code editor is empty.' });
  }

  const classMatch = code.match(/public\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/);
  const mainMatch = code.match(/class\s+([A-Za-z_][A-Za-z0-9_]*)/);
  const className = classMatch ? classMatch[1] : (mainMatch ? mainMatch[1] : 'Main');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'javaquest-'));
  const filePath = path.join(tmpDir, `${className}.java`);
  fs.writeFileSync(filePath, code, 'utf8');

  exec(`javac "${filePath}"`, { timeout: 8000 }, (compileErr, compileOut, compileStderr) => {
    if (compileErr) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      const msg = compileStderr || compileErr.message;
      if (msg.includes('not recognized') || msg.includes('not found')) {
        return res.json({
          success: false,
          output: '⚠️ JDK (javac) is not installed on the host server.\nYou can still write your code, compare it with the Official Solution tab, and claim XP!'
        });
      }
      return res.json({ success: false, output: `❌ Compilation Error:\n${msg}` });
    }

    exec(`java -cp "${tmpDir}" ${className}`, { timeout: 6000 }, (runErr, runOut, runStderr) => {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      if (runErr) {
        return res.json({
          success: false,
          output: `❌ Runtime Error:\n${runStderr || runErr.message}\n${runOut || ''}`
        });
      }
      return res.json({
        success: true,
        output: `✅ Executed Successfully:\n\n${runOut || '(Program finished with no console output)'}`
      });
    });
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 JavaQuest Smart-Tech Collaborative Hub live at http://localhost:${PORT}`);
});
