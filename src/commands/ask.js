const { SlashCommandBuilder } = require("discord.js");
const request = require("../ai/request");
const { splitMessage } = require("../tools/split");
const { makeTable } = require("../tools/table");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ask")
    .setDescription("Ask a question to the AI bot")
    .addStringOption(option =>
      option
        .setName("prompt")
        .setDescription("The question you want to ask")
        .setRequired(true)
    ),

  async execute(interaction) {
    const prompt = interaction.options.getString("prompt");
    const response = await request(prompt);
    const answer = response.choices[0].message.content;

    if (typeof answer !== "string" || answer.length === 0) {
      throw new Error("The AI response did not contain any text.");
    }

    const messages = makeTable(answer);
    let firstMessage = true;

    for (const message of messages) {
      const payloads = message.type === "embed"
        ? [{ embeds: [message.content] }]
        : splitMessage(message.content).map(content => ({ content }));

      for (const payload of payloads) {
        if (firstMessage) {
          await interaction.reply(payload);
          firstMessage = false;
        } else {
          await interaction.followUp(payload);
        }
      }
    }
  }
};