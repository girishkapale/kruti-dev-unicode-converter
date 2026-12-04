# Kruti Dev ⇄ Unicode (Mangal) Converter

A tiny, dependency-free JavaScript library to convert **Kruti Dev 010** (legacy, non-Unicode) Hindi/Marathi text to **Unicode (Mangal)** and back.

It runs fully in the browser or Node.js. No server, no upload.

**Live tool:** [Mangal to Kruti Dev Converter](https://typingpariksha.in/mangal-to-kruti-dev/) on [TypingPariksha.in](https://typingpariksha.in/) – free Hindi typing test for SSC, CPCT and RRB exams.

## Why

Old office files, typing-exam passages and DTP work are often in Kruti Dev. That text looks like `Hkkjr ,d fo'kky ns'k gSA` anywhere the font is missing. This library turns it into real Unicode Hindi (`भारत एक विशाल देश है।`) and can convert Unicode back to Kruti Dev for printing.

## Usage

Browser:

```html
<script src="krutidev.js"></script>
<script>
  KrutiDev.toUnicode("Hkkjr ,d fo'kky ns'k gSA");   // "भारत एक विशाल देश है।"
  KrutiDev.fromUnicode("भारत एक विशाल देश है।");     // "Hkkjr ,d fo'kky ns'k gSA"
</script>
```

Node.js:

```js
const KrutiDev = require('./krutidev.js');
console.log(KrutiDev.toUnicode("fgUnh"));  // "हिन्दी"
```

Options: `KrutiDev.fromUnicode(text, {digits: 'ascii'})` keeps digits as 0-9.

## Features

- Kruti Dev 010 → Unicode and Unicode → Kruti Dev
- Handles chhoti i matra, reph (र्), half letters, nukta and conjuncts
- Works for Hindi and Marathi
- Add other legacy fonts (DevLys, Shree Lipi) with `KrutiDev.registerFont()`

## Practise Hindi typing

Preparing for a government typing test? Practise Mangal (InScript / Remington GAIL) and Kruti Dev typing with exam timers at [typingpariksha.in](https://typingpariksha.in/).

## License

MIT © 2026 Girish Kapale
