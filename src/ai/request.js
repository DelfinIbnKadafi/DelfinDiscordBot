// module
require('dotenv').config();

const fs = require("fs");
const Groq = require("groq-sdk");

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

// config
const config = JSON.parse(fs.readFileSync("config.json", "utf8"));

// request
async function request(prompt, history = []) {
    if (typeof prompt !== "string" || prompt.length === 0) {
        throw new TypeError("prompt must be a non-empty string");
    }

    const conversation = Array.isArray(history)
        ? history
            .filter(message =>
                message &&
                (message.role === "user" || message.role === "assistant") &&
                typeof message.content === "string"
            )
            .map(message => ({ role: message.role, content: message.content }))
        : [];

    const response = await groq.chat.completions.create({
        model: config.ai.model,
        messages: [
            {
                role: "system",
                content: config.ai.systemPrompt
            },
            ...conversation,
            { role: "user", content: prompt }
        ],
        max_completion_tokens: 1024
    });

    return response;
}

module.exports = request;