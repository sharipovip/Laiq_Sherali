from pathlib import Path
from base64 import b64encode
import json,re,os,sys,textwrap
emit=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/home/user/Loiq.html')
co=Path(__file__).resolve().parent/'compiled'
brand=json.load(open(Path(__file__).resolve().parent/'brand.json')) if (Path(__file__).resolve().parent/'brand.json').exists() else {}

def read(p):return Path(p).read_text(encoding='utf-8')
def data(p):
    mime={'.woff2':'font/woff2','.webp':'image/webp','.mp3':'audio/mpeg','.jpg':'image/jpeg','.png':'image/png'}[p.suffix]
    return 'data:'+mime+';base64,'+b64encode(p.read_bytes()).decode()
def j(obj):return json.dumps(obj,separators=(',',':'),ensure_ascii=False).replace('<',r'\u003c').replace('>',r'\u003e')

out=read('layout.html');o={}
fonts={'Lora':'Lora','Onest':'Onest','SourceSerif4':'Source Serif'}
o['FONTS']='\n'.join('@font-face{font-family:"'+n+'";font-style:normal;font-weight:400 700;font-display:swap;src:url('+data(co/(k+'.woff2'))+') format("woff2");}'for k,n in fonts.items())
imgs={'hero':'.paint.heroArt','poetbook':'.b13 .coverArt','motherbook':'.b3 .coverArt,.paint.momArt','lovebook':'.b11 .coverArt','homeland':'.b1 .coverArt,.paint.homeArt','tarona':'.b12 .coverArt','endure':'.b4 .coverArt','days':'.b5 .coverArt','paths':'.b6 .coverArt','timebook':'.b2 .coverArt','valley':'.poetBanner,.landscape,.wall','paper':'.papergrain,.b7 .coverArt,.b8 .coverArt,.b9 .coverArt'}
o['IMAGES']='\n'.join(s+'{background-image:url('+data(co/(n+('.jpg' if n=='paper' else '.webp')))+')}' for n,s in imgs.items())
o['CSS']=read('style.css');o['JS']=read('app.js');o['JS2']=read('backbridge.js')
ds={p.stem:json.load(open(p)) for p in co.glob('*.json')}
ds.pop('soundlinks',None)
ds['texts']=json.load(open(co/'texts_full.json'))
ds['photos']={p.stem.replace('photo',''):data(p) for p in sorted(co.glob('photo*.webp'),key=lambda p:int(re.sub(r'\D','',p.stem)))}
ds.pop('texts_full',None)
if brand: ds['brand']=brand
o['DATA']=j(ds)
o['AUDIO']=j({p.stem.replace('track',''):data(p) for p in sorted(co.glob('track*.mp3'),key=lambda p:int(re.sub(r'\D','',p.stem)))})
for k,v in o.items():out=out.replace('@@'+k+'@@',v)
assert '@@' not in out
emit.write_text(out,encoding='utf-8')
print(emit,round(emit.stat().st_size/1e6,1),'MB')
