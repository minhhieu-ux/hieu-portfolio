// Short words never end a line: "I", "a" and "an" hold on to the next word
// (a no-break space), whatever the width.
export const tie = (text: string) =>
  text.replace(/\b(I|a|A|an|An) /g, "$1\u00a0");
