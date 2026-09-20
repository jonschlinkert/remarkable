// Strip event-handler attributes from raw HTML tags (`html: true`).
//
// Attribute names matching /^on/i (`onerror`, `onclick`, `ONLOAD`, …) are
// removed; every other attribute is left intact. Comments, declarations,
// CDATA and processing instructions are not rewritten.

var EVENT_ATTR_NAME_RE = /^on/i;

// Same shape as the attribute matcher in lib/common/html_re.js.
var ATTR_RE = /(?:\s+)([a-zA-Z_:][a-zA-Z0-9:._-]*)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g;


function isSpecialMarkup(html) {
  var ch = html.charCodeAt(1);
  return ch === 0x21 /* ! */ || ch === 0x3F /* ? */;
}


export function sanitizeHtmlTag(html) {
  if (!html || html.charCodeAt(0) !== 0x3C /* < */ || isSpecialMarkup(html)) {
    return html;
  }

  ATTR_RE.lastIndex = 0;
  return html.replace(ATTR_RE, function (match, name) {
    return EVENT_ATTR_NAME_RE.test(name) ? '' : match;
  });
}


function findTagEnd(html, start) {
  var quote = 0;
  var i, ch, len = html.length;

  for (i = start + 1; i < len; i++) {
    ch = html.charCodeAt(i);
    if (quote) {
      if (ch === quote) { quote = 0; }
      continue;
    }
    if (ch === 0x22 /* " */ || ch === 0x27 /* ' */) {
      quote = ch;
      continue;
    }
    if (ch === 0x3E /* > */) { return i; }
  }
  return -1;
}


export default function sanitizeRawHtml(html) {
  var out, i, lt, end, len;

  if (!html || html.indexOf('<') === -1) { return html; }

  out = '';
  i = 0;
  len = html.length;

  while (i < len) {
    lt = html.indexOf('<', i);
    if (lt === -1) {
      out += html.slice(i);
      break;
    }

    out += html.slice(i, lt);

    if (html.charCodeAt(lt + 1) === 0x21 /* ! */ && html.slice(lt, lt + 4) === '<!--') {
      end = html.indexOf('-->', lt + 4);
      if (end === -1) {
        out += html.slice(lt);
        break;
      }
      out += html.slice(lt, end + 3);
      i = end + 3;
      continue;
    }

    end = findTagEnd(html, lt);
    if (end === -1) {
      out += html.slice(lt);
      break;
    }

    out += sanitizeHtmlTag(html.slice(lt, end + 1));
    i = end + 1;
  }

  return out;
}
