import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const baseUrl = (process.env.FREELLM_BASE_URL || 'http://localhost:3001/v1').replace(/\/+$/, '');
const apiKey = process.env.FREELLM_API_KEY || 'freellmapi-local';
const model = process.env.FREELLM_MODEL || 'auto';

const args = process.argv.slice(2);
const shouldSave = args.includes('--save');
const termQuery = args.filter((a) => a !== '--save').join(' ').trim();

if (!termQuery) {
  console.log('Usage: node scripts/generate-term.js "<Academic Term>" [--save]');
  console.log('Example: node scripts/generate-term.js "Consistent Hashing" --save');
  console.log('\nEnvironment variables (optional):');
  console.log('  FREELLM_BASE_URL  (default: http://localhost:3001/v1)');
  console.log('  FREELLM_API_KEY   (default: freellmapi-local)');
  console.log('  FREELLM_MODEL     (default: auto)');
  process.exit(1);
}

const systemPrompt = `You are an educational curriculum designer for OpenEdu Hub.
Return ONLY valid JSON (no markdown fences) matching this exact schema:
{
  "id": "kebab-case-id",
  "term": "Exact Term Name",
  "category": "Computer Science | Machine Learning | Distributed Systems | Cybersecurity | Mathematics",
  "difficulty": "Beginner | Intermediate | Advanced",
  "formalDefinition": "Concise textbook definition.",
  "eli5": "Clear plain-English explanation a curious student can grasp immediately.",
  "analogy": "Concrete real-world metaphor.",
  "keyTakeaway": "Why this matters in practice.",
  "tags": ["tag1", "tag2", "tag3"]
}`;

async function main() {
  console.log(`🤖 Querying FreeLLMAPI (${baseUrl}) for: "${termQuery}"...\n`);

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Generate an OpenEdu Hub entry for: ${termQuery}` },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`FreeLLMAPI returned HTTP ${response.status}: ${errText}`);
  }

  const data = await response.json();
  const rawContent = data?.choices?.[0]?.message?.content?.trim();
  if (!rawContent) {
    throw new Error('Empty response received from FreeLLMAPI.');
  }

  const cleaned = rawContent.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const entry = JSON.parse(cleaned);

  console.log('Generated Entry:\n');
  console.log(JSON.stringify(entry, null, 2));

  if (shouldSave) {
    const termsPath = path.join(rootDir, 'data', 'terms.json');
    const existing = JSON.parse(fs.readFileSync(termsPath, 'utf8'));
    if (existing.some((t) => t.id === entry.id)) {
      console.error(`\n⚠️ Term with id "${entry.id}" already exists in data/terms.json. Skipping save.`);
      process.exit(1);
    }
    existing.push(entry);
    fs.writeFileSync(termsPath, JSON.stringify(existing, null, 2) + '\n', 'utf8');
    console.log(`\n✅ Saved "${entry.term}" to data/terms.json! Run "npm test && npm run generate:docs" next.`);
  }
}

main().catch((err) => {
  console.error(`\n❌ Failed: ${err.message}`);
  console.error('Make sure your FreeLLMAPI gateway is running (e.g. http://localhost:3001/v1).');
  process.exit(1);
});
