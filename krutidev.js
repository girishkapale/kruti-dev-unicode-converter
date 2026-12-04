/*!
 * krutidev.js - legacy Devanagari font <-> Unicode conversion engine.
 * Ships with the Kruti Dev 010 table. Works for Hindi and Marathi.
 * Fully client-side, no dependencies. UMD: window.KrutiDev or require('./krutidev.js').
 *
 * Plugging in another legacy font (DevLys, Shree Lipi ...):
 *   KrutiDev.registerFont('devlys010', {
 *     consonants: [[unicode, fullGlyph, halfGlyph|null], ...],
 *     forward:  [[legacy, unicode], ...],   // extras: vowels, matras, ligatures, punctuation
 *     reverse:  [[unicode, legacy], ...],   // extras / overrides for Unicode -> legacy
 *     iMatra: 'f',        // glyph for pre-base chhoti i (typed before the consonant)
 *     reph: 'Z',          // glyph for reph (typed after the syllable)
 *     aaBar: 'k',         // half glyph + aaBar = full consonant (Kruti style), or null
 *     halant: '~', nukta: '+', raSub: 'z',
 *     legacyDigits: '0123456789-equivalents (10 chars) or null'
 *   });
 *   KrutiDev.toUnicode(text, {font: 'devlys010'});
 * Use KrutiDev.REPH / KrutiDev.IPRE markers inside tables when a glyph contains a reph.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.KrutiDev = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var IPRE = '\uE002', REPH = '\uE001';
  var HAL = '\u094D', NUK = '\u093C', I = '\u093F';
  var SIGNS = 'ािीुूृॄेैोौॅॉंँ़';
  var C = '\u0915-\u0939\u0958-\u095F';
  var MAT = 'ािीुूृॄेैोौॅॉ';
  var DEV = '०१२३४५६७८९';
  var RE_REPH = new RegExp('(?<!' + HAL + ')र' + HAL + '((?:[' + C + ']' + NUK + '?' + HAL + ')*[' + C + ']' + NUK + '?)([' + MAT + ']*)', 'g');
  var RE_I = new RegExp('((?:[' + C + ']' + NUK + '?' + HAL + ')*[' + C + ']' + NUK + '?)' + I, 'g');
  var fonts = {};

  function isCons(ch) {
    if (!ch) return false;
    var x = ch.charCodeAt(0);
    return (x >= 0x0915 && x <= 0x0939) || (x >= 0x0958 && x <= 0x095F);
  }
  function matcher(pairs) {
    var map = Object.create(null), max = 1;
    for (var i = 0; i < pairs.length; i++) {
      map[pairs[i][0]] = pairs[i][1];
      if (pairs[i][0].length > max) max = pairs[i][0].length;
    }
    return { map: map, max: max };
  }
  function greedy(text, m) {
    var out = '', i = 0, n = text.length;
    while (i < n) {
      var l = Math.min(m.max, n - i), hit = false;
      for (; l > 0; l--) {
        var k = text.substr(i, l);
        if (k in m.map) { out += m.map[k]; i += l; hit = true; break; }
      }
      if (!hit) { out += text[i]; i++; }
    }
    return out;
  }

  function registerFont(name, d) {
    var halant = d.halant || '~', nukta = d.nukta || '+', raSub = d.raSub || 'z';
    var fw = [], rv = [];
    d.consonants.forEach(function (c) {
      var u = c[0], full = c[1], half = c[2];
      fw.push([full, u]);
      if (half) {
        fw.push([half, u + HAL]);
        if (d.aaBar) fw.push([half + d.aaBar, u]);
      }
      rv.push([u, full]);
      rv.push([u + HAL, half || full + halant]);
      rv.push([u + NUK + HAL, half ? half + nukta : full + nukta + halant]);
      rv.push([u + HAL + 'र', full + raSub]);
    });
    fw = fw.concat(d.forward || []);
    fw.push([d.iMatra, IPRE], [d.reph, REPH]);
    rv = rv.concat(d.reverse || []);
    rv.push([IPRE, d.iMatra], [REPH, d.reph]);
    if (d.legacyDigits) for (var i = 0; i < 10; i++) fw.push([d.legacyDigits[i], DEV[i]]);
    fonts[name] = { def: d, fw: matcher(fw), rv: matcher(rv) };
  }

  function font(o) {
    var f = fonts[(o && o.font) || 'krutidev010'];
    if (!f) throw new Error('Unknown font: ' + (o && o.font));
    return f;
  }

  // Legacy (ASCII-encoded) -> Unicode
  function toUnicode(text, o) {
    o = o || {};
    var f = font(o);
    var s = greedy(String(text), f.fw);
    s = s.replace(/्ा/g, '').replace(/़्/g, '़्').replace(/ाॉ/g, 'ॉ');
    // chhoti i: typed before the consonant cluster, goes after it in Unicode
    var p;
    while ((p = s.indexOf(IPRE)) !== -1) {
      var j = p + 1;
      if (isCons(s[j])) {
        j++;
        if (s[j] === NUK) j++;
        while (s[j] === HAL && isCons(s[j + 1])) { j += 2; if (s[j] === NUK) j++; }
        s = s.slice(0, p) + s.slice(p + 1, j) + I + s.slice(j);
      } else {
        s = s.slice(0, p) + I + s.slice(p + 1);
      }
    }
    // reph: typed after the syllable, goes before the cluster in Unicode
    while ((p = s.indexOf(REPH)) !== -1) {
      var k = p - 1;
      while (k >= 0 && SIGNS.indexOf(s[k]) !== -1) k--;
      if (k >= 0 && isCons(s[k])) {
        for (;;) {
          if (s[k - 1] === HAL && isCons(s[k - 2])) k -= 2;
          else if (s[k - 1] === HAL && s[k - 2] === NUK && isCons(s[k - 3])) k -= 3;
          else break;
        }
        s = s.slice(0, k) + 'र' + HAL + s.slice(k, p) + s.slice(p + 1);
      } else {
        s = s.slice(0, p) + 'र' + HAL + s.slice(p + 1);
      }
    }
    if (o.devanagariDigits) s = s.replace(/[0-9]/g, function (d) { return DEV[+d]; });
    return s;
  }

  // Unicode -> Legacy
  function fromUnicode(text, o) {
    o = o || {};
    var f = font(o), d = f.def;
    var s = String(text).normalize('NFD').replace(/[\u200C\u200D]/g, '');
    s = s.replace(RE_REPH, '$1$2' + REPH);
    s = s.replace(RE_I, IPRE + '$1');
    s = greedy(s, f.rv);
    s = s.replace(/[०-९]/g, function (ch) {
      var n = DEV.indexOf(ch);
      return (o.digits === 'ascii' || !d.legacyDigits) ? String(n) : d.legacyDigits[n];
    });
    return s;
  }

  // ---------------- Kruti Dev 010 table ----------------
  registerFont('krutidev010', {
    iMatra: 'f', reph: 'Z', aaBar: 'k', halant: '~', nukta: '+', raSub: 'z',
    legacyDigits: 'åƒ„…†‡ˆ‰Š‹',
    consonants: [
      ['क', 'd', 'D'], ['ख', '[k', '['], ['ग', 'x', 'X'], ['घ', '?k', '?'], ['ङ', '³', null],
      ['च', 'p', 'P'], ['छ', 'N', null], ['ज', 't', 'T'], ['झ', '>', '÷'], ['ञ', '¥', null],
      ['ट', 'V', null], ['ठ', 'B', null], ['ड', 'M', null], ['ढ', '<', null], ['ण', '.k', '.'],
      ['त', 'r', 'R'], ['थ', 'Fk', 'F'], ['द', 'n', null], ['ध', '/k', '/'], ['न', 'u', 'U'],
      ['प', 'i', 'I'], ['फ', 'Q', '¶'], ['ब', 'c', 'C'], ['भ', 'Hk', 'H'], ['म', 'e', 'E'],
      ['य', ';', '¸'], ['र', 'j', null], ['ल', 'y', 'Y'], ['ळ', 'G', null], ['व', 'o', 'O'],
      ['श', "'k", "'"], ['ष', '"k', '"'], ['स', 'l', 'L'], ['ह', 'g', 'º']
    ],
    forward: [
      // vowels
      ['v', 'अ'], ['vk', 'आ'], ['vks', 'ओ'], ['vkS', 'औ'], ['v‚', 'ऑ'], ['vW', 'ॲ'],
      ['b', 'इ'], ['bZ', 'ई'], ['Ã', 'ई'], ['b±', 'ईं'], ['m', 'उ'], ['Å', 'ऊ'], ['_', 'ऋ'],
      [',', 'ए'], [',s', 'ऐ'],
      // matras & signs
      ['k', 'ा'], ['h', 'ी'], ['q', 'ु'], ['w', 'ू'], ['`', 'ृ'], ['s', 'े'], ['S', 'ै'],
      ['ks', 'ो'], ['kS', 'ौ'], ['‚', 'ॉ'], ['k‚', 'ॉ'], ['W', 'ॅ'], ['a', 'ं'], ['¡', 'ँ'],
      ['%', 'ः'], ['+', '़'], ['~', '्'], ['z', '्र'], ['ª', '्र'], ['î', '्य'],
      ['È', 'ीं'], ['Ê', 'ी' + REPH], ['±', REPH + 'ं'],
      // ligatures / conjunct glyphs
      ['Ä', 'घ'], ['Ò', 'भ'], ['ô', 'क्क'], ['ä', 'क्त'], ['–', 'दृ'], ['—', 'कृ'], ['Ñ', 'कृ'],
      ['é', 'न्न'], ['™', 'न्न्'], ['à', 'ह्न'], ['Ü', 'ह्न'], ['á', 'ह्य'], ['â', 'हृ'], ['ã', 'ह्म'],
      ['ºz', 'ह्र'], ['í', 'द्द'], ['Ì', 'द्द'], ['{', 'क्ष्'], ['{k', 'क्ष'], ['=', 'त्र'], ['«', 'त्र्'],
      ['K', 'ज्ञ'], ['}', 'द्व'], ['J', 'श्र'], ['|', 'द्य'], [')', 'द्ध'], ['Ø', 'क्र'],
      ['Ý', 'फ्र'], ['Ú', 'फ्र'], ['æ', 'द्र'], ['ç', 'प्र'], ['Á', 'प्र'], ['#', 'रु'], [':', 'रू'],
      ['Ù', 'त्त्'], ['Ùk', 'त्त'], ['ê', 'ट्ट'], ['Í', 'ट्ट'], ['ë', 'ट्ठ'], ['Î', 'ट्ठ'],
      ['ì', 'ड्ड'], ['Ô', 'ड्ड'], ['ï', 'ड्ढ'], ['Ï', 'ड्ढ'], ['è', 'ध्'], ['èk', 'ध'], ['Ë', 'ध्'], ['Ö', 'झ्'],
      // punctuation
      ['A', '।'], ['AA', '॥'], ['·', 'ऽ'], ['•', 'ऽ'], ['ñ', '॰'], ['-', '.'], ['&', '-'],
      [']', ','], ['@', '/'], ['¼', '('], ['½', ')'], ['¿', '{'], ['À', '}'], ['¾', '='],
      ['(', ';'], ['\\', '?'], ['^', '‘'], ['*', '’'], ['Þ', '“'], ['ß', '”']
    ],
    reverse: [
      ['अ', 'v'], ['आ', 'vk'], ['ओ', 'vks'], ['औ', 'vkS'], ['ऑ', 'v‚'], ['ॲ', 'vW'], ['अॅ', 'vW'],
      ['इ', 'b'], ['ई', 'bZ'], ['उ', 'm'], ['ऊ', 'Å'], ['ऋ', '_'], ['ए', ','], ['ऐ', ',s'],
      ['ा', 'k'], ['ी', 'h'], ['ु', 'q'], ['ू', 'w'], ['ृ', '`'], ['े', 's'], ['ै', 'S'],
      ['ो', 'ks'], ['ौ', 'kS'], ['ॉ', '‚'], ['ॅ', 'W'], ['ं', 'a'], ['ँ', '¡'], ['ः', '%'],
      ['़', '+'], ['्', '~'],
      ['क्ष', '{k'], ['क्ष्', '{'], ['त्र', '='], ['त्र्', '«'], ['ज्ञ', 'K'], ['श्र', 'J'],
      ['द्ध', ')'], ['द्य', '|'], ['द्व', '}'], ['द्द', 'í'], ['ट्ट', 'ê'], ['ट्ठ', 'ë'],
      ['ड्ड', 'ì'], ['ड्ढ', 'ï'], ['ट्र', 'Vª'], ['ड्र', 'Mª'], ['ढ्र', '<ª'], ['छ्र', 'Nª'],
      ['द्र', 'æ'], ['क्र', 'Ø'], ['ह्र', 'ºz'], ['ह्म', 'ã'], ['ह्य', 'á'], ['ह्न', 'à'],
      ['न्न', 'é'], ['न्न्', '™'], ['त्त', 'Ùk'], ['त्त्', 'Ù'], ['क्त', 'ä'], ['क्क', 'ô'],
      ['ट्य', 'Vî'], ['ठ्य', 'Bî'], ['ड्य', 'Mî'], ['ढ्य', '<î'], ['छ्य', 'Nî'],
      ['रु', '#'], ['रू', ':'], ['र्', 'j~'],
      ['।', 'A'], ['॥', 'AA'], ['ऽ', '·'], ['॰', 'ñ'], ['.', '-'], ['-', '&'], [',', ']'],
      ['/', '@'], ['(', '¼'], [')', '½'], ['{', '¿'], ['}', 'À'], ['=', '¾'], [';', '('],
      ['?', '\\'], ['‘', '^'], ['’', '*'], ['“', 'Þ'], ['”', 'ß'], ["'", '*'], ['"', 'ß']
    ]
  });

  return {
    toUnicode: toUnicode,
    fromUnicode: fromUnicode,
    registerFont: registerFont,
    fonts: function () { return Object.keys(fonts); },
    REPH: REPH, IPRE: IPRE
  };
});
