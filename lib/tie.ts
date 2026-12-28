// Short words never end a line: "I", "a" and "an" hold on to the next word
// (a no-break space), whatever the width.
// (Hyphenated words stay whole too: a word joiner after the hyphen.)
export const tie = (text: string) =>
  text
    .replace(/\b(I|a|A|an|An) /g, "$1\u00a0")
    .replace(/(\w)-(?=\w)/g, "$1-\u2060");

// Nor is a paragraph's last word left alone on its line: the last ones hold
// together until they make up some length.
export const tieEnd = (text: string) => {
  const words = tie(text).split(" ");
  while (words.length > 2 && words[words.length - 1].length < 12) {
    const last = words.pop();
    words[words.length - 1] += `\u00a0${last}`;
  }
  return words.join(" ");
};
