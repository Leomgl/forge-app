"""Public HTTPS tests for the isolated FORGE QA envelope; never targets production."""
import concurrent.futures, hashlib, json, pathlib, re, subprocess, sys, tempfile
ROOT=pathlib.Path(__file__).parent
manifest=json.loads((ROOT/'forge-sources.json').read_text())
origin,version=sys.argv[1:3]
assert re.fullmatch(r'https://(?:prod-qa|[a-f0-9]{8})-forge-hub\.q9pfwtztsc\.workers\.dev',origin), 'not an allowlisted preview origin'
source=next(m for m in manifest if m['version']==version)
def get(path,method='GET'):
    with tempfile.TemporaryDirectory() as d:
        h=pathlib.Path(d)/'hdr'; b=pathlib.Path(d)/'body'
        r=subprocess.run(['curl','-sS','--max-time','30','--retry','1','-X',method,'-D',str(h),'-o',str(b),'-w','%{http_code}',origin+path],capture_output=True,check=True)
        headers={}
        for line in h.read_text().splitlines():
            if ':' in line:
                key,value=line.split(':',1);headers[key.lower()]=value.strip()
        assert 'set-cookie' not in headers,(path,'cookie')
        assert headers.get('x-forge-environment')=='isolated-preview',(path,headers)
        assert headers.get('x-forge-source')==source['commit'],(path,headers.get('x-forge-source'))
        assert headers.get('cache-control')=='no-store'
        assert 'noindex' in headers.get('x-robots-tag','')
        return int(r.stdout),headers,b.read_bytes()
def check_asset(p,pin):
    code,h,b=get('/' if p=='index.html' else '/'+p)
    assert code==200,(p,code,b[:200])
    assert h.get('x-forge-git-blob')==pin['gitBlob'],p
    if p=='index.html':
        assert b'<title>FORGE QA' in b and 'QA · LECTURE SEULE'.encode() in b
        assert b'name="apple-mobile-web-app-title" content="FORGE QA"' in b
        assert h.get('x-forge-envelope')=='preview-label'
        # Reverse the precisely documented envelope before comparing the pin.
        b=b.replace('<title>FORGE QA — Préproduction</title>'.encode(),'<title>FORGE — Development Memory</title>'.encode()).replace('QA · LECTURE SEULE'.encode(),b'CONTROL CENTER').replace(b'name="apple-mobile-web-app-title" content="FORGE QA"',b'name="apple-mobile-web-app-title" content="FORGE"')
    elif p=='manifest.webmanifest':
        m=json.loads(b);assert m['short_name']=='FORGE QA' and m['name']=='FORGE QA — Préproduction'
        assert h.get('x-forge-envelope')=='preview-identity';return p
    if p=='sw.js':assert h.get('service-worker-allowed')=='/'
    assert len(b)==pin['size'],(p,len(b),pin['size'])
    assert hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()==pin['gitBlob'],p
    return p
code,h,b=get('/__preview/health');q=json.loads(b)
assert code==200 and q['version']==version and q['commit']==source['commit'] and q['tree']==source['tree'] and q['bindings']==0 and q['readOnly'] is True and q['assets']==16,q
assert "frame-ancestors 'none'" in h['content-security-policy']
code,_,b=get('/auth/status');a=json.loads(b);assert code==200 and a['authenticated'] is False and a['configured'] is False and a['login'] is None
def check_denied(p,method,want):
    got,_,_=get(p,method);assert got==want,(p,got,want)
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    denied=[pool.submit(check_denied,*x) for x in [('/auth/login','GET',403),('/auth/callback','GET',403),('/api/issues','GET',403),('/api/issues','POST',405),('/.git/config','GET',404)]]
    checked=list(pool.map(lambda x:check_asset(*x),source['assets'].items()))
    for d in denied:d.result()
print(json.dumps({'status':'PASS','origin':origin,'version':version,'commit':source['commit'],'assets':len(checked),'readOnly':True,'bindings':0,'expiry':q['expiresAt'],'auth':'disabled','writeBlocked':True},ensure_ascii=False))
