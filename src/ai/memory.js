const fs = require("node:fs/promises");
const path = require("node:path");

const MEMORY_FILE = path.join(__dirname, "../../data/memory.json");
const USERS_FILE = path.join(__dirname, "../../data/users.json");
const DEFAULT_MAX_MEMORY = 3;

async function readJson(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === "ENOENT") return fallback;
    throw new Error(`Failed to read ${path.basename(filePath)}: ${error.message}`);
  }
}

async function writeJson(filePath, value) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(value, null, 2), "utf8");
}

async function getMaxMemory(userId) {
  const users = await readJson(USERS_FILE, {});
  const maxMemory = Number(users?.[userId]?.max_memory_ai);

  if (Number.isInteger(maxMemory) && maxMemory >= 0) {
    return maxMemory;
  }

  return DEFAULT_MAX_MEMORY;
}

async function getHistory(userId) {
  if (!userId) throw new TypeError("userId is required");

  const memory = await readJson(MEMORY_FILE, {});
  const history = Array.isArray(memory[userId]) ? memory[userId] : [];
  const maxMemory = await getMaxMemory(userId);

  const validHistory = history
    .filter(message =>
      message &&
      (message.role === "user" || message.role === "assistant") &&
      typeof message.content === "string"
    )
    .map(message => ({ role: message.role, content: message.content }));

  const limitedHistory = maxMemory === 0
    ? []
    : validHistory.slice(-(maxMemory * 2));

  if (limitedHistory.length !== history.length || limitedHistory.length === 0) {
    if (limitedHistory.length === 0) {
      delete memory[userId];
    } else {
      memory[userId] = limitedHistory;
    }
    await writeJson(MEMORY_FILE, memory);
  }

  return limitedHistory;
}

async function addExchange(userId, prompt, answer) {
  if (!userId) throw new TypeError("userId is required");
  if (typeof prompt !== "string" || typeof answer !== "string") {
    throw new TypeError("prompt and answer must be strings");
  }

  const memory = await readJson(MEMORY_FILE, {});
  const history = Array.isArray(memory[userId]) ? memory[userId] : [];
  const maxMemory = await getMaxMemory(userId);

  if (maxMemory === 0) {
    delete memory[userId];
  } else {
    memory[userId] = [
      ...history,
      { role: "user", content: prompt },
      { role: "assistant", content: answer },
    ].slice(-(maxMemory * 2));
  }

  await writeJson(MEMORY_FILE, memory);
  return memory[userId] ?? [];
}

async function clearMemory(userId) {
  if (!userId) throw new TypeError("userId is required");

  const memory = await readJson(MEMORY_FILE, {});
  delete memory[userId];
  await writeJson(MEMORY_FILE, memory);
}

module.exports = {
  getHistory,
  addExchange,
  clearMemory,
  getMaxMemory,
};