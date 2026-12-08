#!/usr/bin/env python3
# Finds words that were separate in base and are glued together in candidate
# across an inline tag, e.g. `<mark>database</mark>which`. Reads the output of
# scripts/compare-upgrade.sh (`base/` and `candidate/` with one file per page).
#
#   python3 -I node_modules/dastro/scripts/find-glued-words.py /tmp/dastro-compare/<project>/out
#
# Block tags and <br> count as word separators, inline tags do not. Expected
# false positives: `m<sup>2</sup>`-style superscripts.
import sys, re, os, difflib, html, collections
if len(sys.argv) != 2:
    sys.exit('usage: find-glued-words.py <compare-out-dir>')
root = sys.argv[1]
def text(path):
    s = open(path, encoding='utf-8', errors='replace').read()
    s = re.sub(r'<(script|style)\b.*?</\1>', ' ', s, flags=re.S)
    s = re.sub(r'<!--.*?-->', ' ', s, flags=re.S)
    blocks = r'br|p|div|li|ul|ol|h[1-6]|section|article|header|footer|nav|main|aside|table|tr|td|th|dl|dt|dd|blockquote|figure|figcaption|button|option|select|label|address|hr|img|svg|source|picture|video|iframe|form|input|textarea|title|meta|link|head|body|html'
    s = re.sub(r'</?(?:%s)\b[^>]*>' % blocks, ' ', s, flags=re.I)  # block tags separate words
    s = re.sub(r'<[^>]+>', '', s)            # inline tags removed without inserting space
    return html.unescape(s).split()
glued = []; fixes = collections.Counter(); other = 0
for f in sorted(os.listdir(f'{root}/base')):
    b, c = text(f'{root}/base/{f}'), text(f'{root}/candidate/{f}')
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, b, c, autojunk=False).get_opcodes():
        if op == 'equal': continue
        bs, cs = b[i1:i2], c[j1:j2]
        if ''.join(bs) == ''.join(cs):
            # find join points that lost a space
            joins = []; pos = 0
            for t in bs[:-1]:
                pos += len(t); joins.append(pos)
            cpos = set(); p = 0
            for t in cs[:-1]:
                p += len(t); cpos.add(p)
            s = ''.join(bs)
            for j in joins:
                if j in cpos: continue
                l, r = s[j-1], s[j]
                if l.isalnum() and r.isalnum(): glued.append((f, s[max(0,j-30):j+30]))
                else: fixes[f'{l!r}|{r!r}'] += 1
        else:
            other += 1
            if other <= 5: print('  non-ws change', f, bs[:6], '->', cs[:6])
print(f'glued words: {len(glued)}'); [print('  ', g) for g in glued[:15]]
print('removed spaces by neighbours (top):', fixes.most_common(12))
print('other token changes:', other)
