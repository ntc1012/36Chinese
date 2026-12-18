"""Regenerate after npm ci and node scripts/writing-data.mjs. Python 3, from the repository root."""
import json, zipfile, urllib.request, tempfile, tarfile
from pathlib import Path

out = Path('public')
cache = Path(tempfile.gettempdir()) / '36han'
cache.mkdir(exist_ok=True)
def source(name, url):
    f = cache/name
    if not f.exists():
        urllib.request.urlretrieve(url, f)
    return f

ucd='https://www.unicode.org/Public/17.0.0/ucd/'
sha='bddc96d41bef78427ed0e034e9f7e31d71fd1b92'
dictionary=source('dict-'+sha+'.txt','https://raw.githubusercontent.com/skishore/makemeahanzi/'+sha+'/dictionary.txt')
archive=source('hanviet-pinyin-words-2.1.7.tgz','https://registry.npmjs.org/hanviet-pinyin-words/-/hanviet-pinyin-words-2.1.7.tgz')
with tarfile.open(archive) as t:
    js=t.extractfile('package/src/hanvietData.js').read().decode()
    hv=json.loads(js[js.index('{'):js.rindex('}')+1])
fields={}
with zipfile.ZipFile(source('u.zip',ucd+'Unihan.zip')) as z:
    for suffix in ['Readings','IRGSources','Variants']:
        for line in z.read('Unihan_'+suffix+'.txt').decode().splitlines():
            if not line.startswith('U+'): continue
            cp,key,value=line.split('\t')
            if key in ('kVietnamese','kMandarin','kRSUnicode','kTraditionalVariant','kTotalStrokes'):
                fields.setdefault(chr(int(cp[2:],16)),{})[key]=value
def dump(name,data):
    (out/name).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
names=Path('scripts/radicals.txt').read_text('utf-8-sig').splitlines()
radicals=[]
for l in source('rad.txt',ucd+'CJKRadicals.txt').read_text('utf8').splitlines():
    if not l.split(';')[0].isdigit():continue
    n,_,cp=l.split(';')
    n=int(n)
    c=chr(int(cp,16))
    name,_,forms=names[n-1].partition('|')
    hvname,meaning=name.split(' ',1)
    count=next(i+1 for i,m in enumerate([6,29,60,94,117,146,166,175,186,194,200,204,208,210,211,213,214]) if n<=m)
    radicals.append(dict(id=n,char=c,forms=forms,name=hvname,meaning=meaning,count=count))
assert len(names)==len(radicals)==214
dump('radicals.json',radicals)
ink=json.loads((out/'strokes/index.json').read_text('utf8'))['characters']
assert len(ink)>9500
parts={}
for line in dictionary.read_text('utf8').splitlines():
    entry=json.loads(line)
    c=entry['character']
    ids=entry.get('decomposition','')
    if len(ids)<3 or '？' in ids or '?' in ids or ids==c: continue
    et=entry.get('etymology',{})
    roles={}
    if et.get('type')=='pictophonetic':
        for key in ['semantic','phonetic']:
            part=et.get(key)
            if part and part in ids: roles[key]=part
    parts[c]=dict(ids=ids,**roles)
dump('components.json',parts)
chars={}
override={'炖':'đôn','羡':'tiện, di','痹':'tý','卧':'ngọa','读':'độc, đậu','打':'đả','们':'môn','好':'hảo, hiếu','你':'nễ','妈':'ma','嗎':'ma','吗':'ma','喝':'hát','的':'đích','沒':'một','没':'một','学':'học','家':'gia','汉':'Hán','语':'ngữ','国':'quốc','爱':'ái','马':'mã','谢':'tạ','会':'hội','来':'lai','听':'thính','发':'phát','书':'thư','这':'giá','见':'kiến, hiện','为':'vi, vị','说':'thuyết, thuế','车':'xa','水':'thủy','时':'thời','开':'khai','后':'hậu'}
for c in sorted(set(ink)|set(parts)|set(''.join(v['ids'] for v in parts.values()))|set(''.join(r['char']+r['forms'] for r in radicals))):
    f=fields.get(c,{})
    if not f.get('kRSUnicode'):
        k={'⺀':15,'⺈':18,'⺊':25,'⺌':42,'⺍':42,'⺗':61,'⺮':118,'⺳':122,'⺼':130}.get(c)
        if k:chars[c]=dict(rad=k,hv='',py='',strokes=ink[c],write=True,trad='')
        continue
    trad=[chr(int(s[2:],16)) for s in f.get('kTraditionalVariant','').split()]
    readings=[]
    for a in [c]+trad:
        for vals in hv.get(a,{}).values():readings.extend(vals)
    viet=override.get(c) or ', '.join(dict.fromkeys(readings)) or next((fields.get(a,{}).get('kVietnamese') for a in trad+[c] if fields.get(a,{}).get('kVietnamese')),'')
    radical=int(f['kRSUnicode'].split('.')[0].rstrip("'"))
    chars[c]=dict(rad=radical,hv=viet,reference=bool(viet and not readings and c not in override),py=f.get('kMandarin','').split(' ')[0],strokes=ink.get(c) or int(f.get('kTotalStrokes','0').split()[0]),write=c in ink,trad=''.join(a for a in trad if a!=c))
for r in radicals:
    for c in r["forms"]:
        if c in chars and chars[c]["rad"]==r["id"] and not chars[c]["hv"]: chars[c]["hv"]=r["name"]
dump('characters.json',chars)
print(len(chars),len(parts),len(ink),len(set(ink)-chars.keys()))
print('Missing radicals',[(r['char'],r['name']) for r in radicals if not set(r['char']+r['forms'])&ink.keys()])
print('No HV',len([c for c in ink if not chars.get(c,{}).get('hv')]))
