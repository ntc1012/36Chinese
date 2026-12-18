"""Build the offline Vietnamese HSK index. See public/hsk-sources.txt."""
from collections import defaultdict, Counter
from pathlib import Path
import json, re, unicodedata, urllib.request

def source(repo, sha, path):
    url = f'https://raw.githubusercontent.com/{repo}/{sha}/{path}'
    return urllib.request.urlopen(url, timeout=90).read().decode('utf-8-sig').splitlines()

def plain(s):
    return re.sub('[^a-z]', '', unicodedata.normalize('NFD', s.lower().replace('u:', 'u')))

def tone(s):
    out = ''
    for c in unicodedata.normalize('NFD', s.lower()):
        if c in '\u0304\u0301\u030c\u0300':
            out += str(1+'\u0304\u0301\u030c\u0300'.index(c))
    return out

def gloss(s):
    s = re.sub(r'[\u3400-\u9fff]+[|]([\u3400-\u9fff]+)',r'\1',s)
    s = re.sub(r'\[.*?\]', '',s)
    s = re.sub(r'\((?:LT|lượng từ):[^)]*\)', '', s)
    items = [x.strip() for x in s.strip('/').split('/') if x.strip() and not re.match(r'(?:CL:|LT:|lượng từ:|biến thể|dùng trong|hình thức khác của|cũng viết|cũng đọc|họ |tên riêng|viết tắt của)',x,re.I)]
    return '; '.join(dict.fromkeys(items[:2]))

entries=defaultdict(list)
for line in source('ph0ngp/CVDICT','c379d909e308343a247e51619f7839a2060a271c','CVDICT.u8'):
    match = re.match(r'(\S+) (\S+) \[(.+?)\] (/.+)',line)
    if match:
        trad,h,py,s = match.groups()
        if gloss(s):
            entries[h].append((py,gloss(s),trad))

rows=[]
seen=set()
missing=[]
custom={}
for line in Path('scripts/glosses.txt').read_text(encoding='utf8').splitlines():
    if line.strip():
        word,meaning=line.split(' ',1)
        custom[word]=meaning

for line in source('ayman-ezz/hsk-3.0-word-list','8c79c71915c25a80e5e68aacec940449b36060d8','data/all.jsonl'):
    record=json.loads(line)
    h,pin,band=record['word'],record['pinyin'],record['band']
    key=h if h not in seen else record['id']
    seen.add(h)
    options=[item for item in entries[h] if plain(item[0])==plain(pin)]
    if not options and h.endswith("儿"):
        options=entries[h[:-1]]
    def rank(item):
        py,meaning,_=item
        return (re.sub('[^1-4]','',py)==tone(pin),py[0].islower(),not meaning.startswith('('))
    py,vi,trad=max(options,key=rank,default=('','',h))
    vi=custom.get(key,vi)
    if not vi:
        missing.append(h if key==h else key+':'+h)
    rows.append([h.rstrip("12"),pin,vi,band,key,trad if trad!=h else ''])
print(Counter(row[3] for row in rows),len(seen),'distinct')
print(len(missing),'missing',' '.join(missing))
if missing: raise SystemExit(1)
Path('public/hsk.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')),encoding='utf8')
