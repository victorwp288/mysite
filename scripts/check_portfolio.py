"""Offline publication checks. Run with python3 scripts/check_portfolio.py."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree as ET
import csv, json, re
root=Path(__file__).resolve().parents[1]
base='https://victorwp.com/'
def read(f): return (root/f).read_text(encoding="utf-8")
class Document(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids=set()
        self.headlines=0
        self.meta={}
        self.canon=[]
        self.hosted=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:
            assert a['id'] not in self.ids,a['id']
            self.ids.add(a['id'])
        if tag=='h1': self.headlines+=1
        if tag=='meta': self.meta[a.get('name',a.get('property'))]=a.get('content')
        if a.get('rel')=='canonical': self.canon.append(a['href'])
        for key in ('href','src'):
            if a.get(key): self.hosted.append(a[key])
        self.hosted.extend(item.strip().split()[0] for item in a.get('srcset','').split(',') if item)
sitemap={e.text for e in ET.parse(root/'sitemap.xml').iterfind('.//{*}loc')}
robots=RobotFileParser()
robots.parse(read('robots.txt').splitlines())
assert robots.site_maps()==[base+'sitemap.xml']
pages={}
titles=set()
subjects=[]
for filename in ('index.html','cv.html','weiss-schwarz.html','agent-evaluation.html'):
    url=base if filename=='index.html' else base+filename
    t=read(filename)
    doc=Document()
    doc.feed(t)
    pages[url]=doc
    assert doc.canon==[url] and doc.headlines==1
    assert doc.meta['og:url']==url and doc.meta['og:title']==doc.meta['twitter:title']
    assert doc.meta['description']==doc.meta['og:description']==doc.meta['twitter:description']
    assert 'noindex' not in doc.meta['robots']
    assert all(robots.can_fetch(bot,url) for bot in ['Googlebot','Bingbot','OAI-SearchBot'])
    assert (root/urlsplit(doc.meta['og:image']).path.lstrip('/')).is_file()
    graph=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',t,re.S).group(1))['@graph']
    assert graph[0]['url']==url and graph[0]['description']==doc.meta['description']
    assert graph[0]['name']==doc.meta['og:title']
    subjects.append(next(x for x in graph if x['@type']=='Person'))
    titles.add(doc.meta['og:title'])
    if filename=='weiss-schwarz.html':
        dataset=next(x for x in graph if x['@type']=='Dataset')
        assert dataset['distribution']['contentUrl']==base+'assets/lab/thesis-results.csv'
        assert 'won all 13 series' in t and '128 games at once' in t and '840,219' in t
        assert re.search(r'<div class="game-grid".*?</div>',t,re.S).group(0).count('<i>')==128
assert len(titles)==4 and set(pages)==sitemap and len(subjects)==4 and all(person==subjects[0] for person in subjects)
for page,doc in pages.items():
    for item in doc.hosted:
        href=urlsplit(urljoin(page,item))
        if href.hostname!='victorwp.com':continue
        rel=href.path.lstrip('/')
        if rel=='index.html':rel=''
        if not rel or rel.endswith('.html'):
            dest=pages[base+rel]
            assert not href.fragment or href.fragment in dest.ids,(page,item)
        else:
            assert (root/rel).is_file() and (root/rel).stat().st_size>0,(page,item)
rows=list(csv.DictReader(read('assets/lab/thesis-results.csv').splitlines()))
assert len(rows)==len(set(r['opponent'] for r in rows))==13
assert all(int(r['games_per_condition'])==512 and 256<int(r['wins_agent_alone'])<=512 for r in rows)
for panel,total_a in [('fixed',1980),('learned',2317)]:
    group=[r for r in rows if r['panel']==panel]
    assert sum(int(r['wins_agent_alone']) for r in group)==total_a
    assert all(r['thesis_table']==('12' if panel=='fixed' else '13') for r in group)
for filename in ['index.html','cv.html','resume.json','resume.txt']:
    t=read(filename)
    assert 'Supabase' in t and 'maintenance' in t and 'Claude' in t and 'Codex' in t,filename
home = read('index.html')
data = json.loads(read('resume.json'))
graph = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',home,re.S).group(1))['@graph']
listed = graph[0]['mentions'][0]
assert listed['numberOfItems'] == len(listed['itemListElement']) == 10
for i,entry in enumerate(listed['itemListElement'],1):
    assert i == entry['position']
    item = entry['item']
    key = urlsplit(item['url']).fragment
    assert key in pages[base].ids and item['name'] in home.split('<body')[1]
    if 'codeRepository' in item: assert 'href="'+item['codeRepository']+'"' in home
for f in ['index.html','resume.txt','resume.json','cv.html','agent-evaluation.html','weiss-schwarz.html']:
    assert 'atlas-world-packages' not in read(f) and 'Atlas World Packages' not in read(f)
    assert data['basics']['email'] in read(f)
    assert 'github.com/victorwp288/relay' not in read(f)
assert 'endDate' not in data['work'][1]
for value in [p['description'] for p in data['projects']] + [h for w in data['work'] for h in w['highlights']]:
    assert value in read('cv.html') and value in ' '.join(read('resume.txt').split()),value
for p in data['projects']:
    assert p['name'] in home and p['name'] in read('cv.html') and p['name'] in read('resume.txt')
assert data['meta']['lastModified'] == graph[0]['dateModified']
assert 'research-brief.pptx' in read('agent-evaluation.html')
for f in ['index.html', 'weiss-schwarz.html']:
    assert 'href="https://pypi.org/project/weiss-sim/"' in read(f)
    assert 'href="https://github.com/victorwp288/weiss-schwarz-simulator"' not in read(f)
assert 'Restore facts' in home and 'Send check-in' in home
print('Four pages, ten projects, structured data, internal links, site map, crawler rules, CV and 13 opponent results verified.')
