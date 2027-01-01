// Bei aufeinanderfolgenden Abschnitten desselben Buches genügt die erneute Kapitelangabe.
export function compactReference(text) {
  let previousBook = '';
  return text.split('; ').map(part => {
    const match = part.match(/^(.+?) (\d+)(?=,|$)/);
    if (!match) {
      previousBook = '';
      return part;
    }
    const book = match[1];
    const compact = book === previousBook ? part.slice(book.length + 1) : part;
    previousBook = book;
    return compact;
  }).join('; ');
}