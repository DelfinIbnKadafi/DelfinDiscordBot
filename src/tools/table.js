const { EmbedBuilder } = require("discord.js");

// Convert Markdown table into Discord Embed
function makeTable(content) {
  const lines = content.split("\n");
  const messages = [];

  let normalText = [];
  let tableLines = [];

  function flushText() {
    if (normalText.length > 0) {
      messages.push({
        type: "text",
        content: normalText.join("\n").trim()
      });
      normalText = [];
    }
  }

  function flushTable() {
    if (tableLines.length < 3) {
      normalText.push(...tableLines);
      tableLines = [];
      return;
    }

    flushText();

    const headers = tableLines[0]
      .split("|")
      .slice(1, -1)
      .map(value => value.trim());

    const rows = tableLines.slice(2).map(line =>
      line
        .split("|")
        .slice(1, -1)
        .map(value => value.trim())
    );

    const embed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setDescription(
        rows.map(row =>
        headers.map((header, index) =>
            `**${header}:** ${row[index] || "-"}`
        ).join("\n")
        ).join("\n\n")
    );

    messages.push({
      type: "embed",
      content: embed
    });

    tableLines = [];
  }

  for (const line of lines) {
    if (line.trim().startsWith("|") && line.trim().endsWith("|")) {
      tableLines.push(line);
    } else {
      if (tableLines.length > 0) {
        flushTable();
      }

      normalText.push(line);
    }
  }

  if (tableLines.length > 0) {
    flushTable();
  }

  flushText();

  return messages;
}

module.exports = {
    makeTable
}