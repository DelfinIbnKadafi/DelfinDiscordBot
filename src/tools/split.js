// split message if lengt is more than 2000 char
function splitMessage(content, maxLength = 2000) {
  const chunks = [];

  for (let start = 0; start < content.length;) {
    let end = Math.min(start + maxLength, content.length);

    if (end < content.length) {
      for (let i = end; i >= start + 1910; i--) {
        if (content[i] === " ") {
          end = i;
          break;
        }
      }
    }

    if (
      end < content.length &&
      content.charCodeAt(end - 1) >= 0xD800 &&
      content.charCodeAt(end - 1) <= 0xDBFF &&
      content.charCodeAt(end) >= 0xDC00 &&
      content.charCodeAt(end) <= 0xDFFF
    ) {
      end--;
    }

    chunks.push(content.slice(start, end).trimEnd());
    start = end;

    while (content[start] === " ") start++;
  }

  return chunks;
}

module.exports = {
    splitMessage
}