const { SlashCommandBuilder } = require("discord.js");
const request = require("../ai/request");
const { getHistory, addExchange } = require("../ai/memory");
const { splitMessage } = require("../tools/split");
const { makeTable } = require("../tools/table");
const fs = require("fs/promises");
const path = require("path");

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

    // get user id, and store it into users.json
    const userid = interaction.user.id;
    try {
      const filePath = path.join(__dirname, "../../data/users.json");
      const rawData = await fs.readFile(filePath, "utf8");
      const usersdata = JSON.parse(rawData);

      if (!Object.hasOwn(usersdata, userid)) {
        usersdata[userid] = {
            max_memory_ai: 3
        };
      }

      await fs.writeFile(filePath, JSON.stringify(usersdata, null, 2), "utf8");
    } catch(error) {
      console.log("Failed to check user data\nContinuing without store data...");
    }

    const prompt = interaction.options.getString("prompt");
    await interaction.deferReply();

    const history = await getHistory(userid);
    const response = await request(prompt, history);
    const answer = response.choices[0].message.content;

    if (typeof answer !== "string" || answer.length === 0) {
      throw new Error("The AI response did not contain any text.");
    }

    await addExchange(userid, prompt, answer);

    const messages = makeTable(answer);
    let firstMessage = true;

    for (const message of messages) {
      const payloads = message.type === "embed"
        ? [{ embeds: [message.content] }]
        : splitMessage(message.content).map(content => ({ content }));

      for (const payload of payloads) {
        if (firstMessage) {
          await interaction.editReply(payload);
          firstMessage = false;
        } else {
          await interaction.followUp(payload);
        }
      }
    }
  }
};