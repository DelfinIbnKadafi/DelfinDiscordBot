const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { Collection } = require('discord.js');
const { startBot, loadCommands, loadEvents } = require('../src/main');

async function run() {
  await assert.rejects(startBot(''), {
    message: 'DISCORD_TOKEN is required. Add it to your .env file.',
  });

  const client = new EventEmitter();
  client.commands = new Collection();

  loadCommands(client);
  loadEvents(client);

  assert.equal(client.commands.has('ask'), true);
  assert.equal(typeof require('../src/ai/request'), 'function');
  const [promptOption] = client.commands.get('ask').data.toJSON().options;
  assert.equal(promptOption.name, 'prompt');
  assert.equal(promptOption.description, 'The question you want to ask');
  assert.equal(promptOption.required, true);

  const { splitMessage } = require('../src/tools/split');
  const longAnswer = 'a'.repeat(2001);
  const chunks = splitMessage(longAnswer);
  assert.deepEqual(chunks.map(chunk => chunk.length), [2000, 1]);
  assert.equal(chunks.join(''), longAnswer);
  assert.ok(chunks.every(chunk => chunk.length <= 2000));

  const emojiAnswer = 'a'.repeat(1999) + '😀';
  const emojiChunks = splitMessage(emojiAnswer);
  assert.equal(emojiChunks[0].length, 1999);
  assert.equal(emojiChunks.join(''), emojiAnswer);
  assert.equal(client.listenerCount('interactionCreate'), 1);

  const { undeployCommands } = require('../src/commands/deploy');
  assert.equal(typeof undeployCommands, 'function');

  const memory = require('../src/ai/memory');
  assert.equal(typeof memory.getHistory, 'function');
  assert.equal(typeof memory.addExchange, 'function');
  assert.equal(typeof memory.clearMemory, 'function');

  const testUserId = 'memory-test-user';
  await memory.clearMemory(testUserId);
  await memory.addExchange(testUserId, 'Pertanyaan 1', 'Jawaban 1');
  await memory.addExchange(testUserId, 'Pertanyaan 2', 'Jawaban 2');
  await memory.addExchange(testUserId, 'Pertanyaan 3', 'Jawaban 3');
  await memory.addExchange(testUserId, 'Pertanyaan 4', 'Jawaban 4');

  const history = await memory.getHistory(testUserId);
  assert.equal(history.length, 6);
  assert.deepEqual(history[0], { role: 'user', content: 'Pertanyaan 2' });
  await memory.clearMemory(testUserId);
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});