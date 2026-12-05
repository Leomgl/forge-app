"""Non-destructive smoke: no cookie persisted, login redirect not followed, no user writes."""
import pathlib, json, concurrent.futures, tempfile, subprocess, re, hashlib, sys, urllib.parse
origin,version=sys.argv[1:3]
assert re.fullmatch(r"https://(?:[a-f0-9]{8}-)?forge-hub\.q9pfwtztsc\.workers\.dev",origin)
manifest=json.loads((pathlib.Path(__file__).parent/"manifest-204.json").read_text())
m=next(x for x in manifest if x["version"]==version)
def get(path,method="GET",extra=()):
    with tempfile.TemporaryDirectory() as d:
        h=pathlib.Path(d)/"hdr"; b=pathlib.Path(d)/"body"
        r=subprocess.run(["curl","-sS","--max-time","25","--retry","1","-X",method,"-D",str(h),"-o",str(b),"-w","%{http_code}",*extra,origin+path],capture_output=True,check=True)
        headers={}
        for line in h.read_text().splitlines():
            if ":" in line:
                key,value=line.split(":",1);headers[key.lower()]=value.strip()
        return int(r.stdout),headers,b.read_bytes()
def asset(item):
    p,pin=item; code,h,b=get("/" if p=="index.html" else "/"+p)
    assert code==200,(p,code)
    assert len(b)==pin["size"],(p,len(b),pin["size"])
    assert hashlib.sha1(f"blob {len(b)}\0".encode()+b).hexdigest()==pin["gitBlob"],(p,"integrity mismatch")
    assert h.get("x-content-type-options")=="nosniff",p
    if p=="index.html":assert ("V"+version).encode() in b
    if p=="sw.js":assert ("forge-v"+version).encode() in b
    return p
def auth():
    code,h,b=get("/auth/status");q=json.loads(b);assert code==200 and q["configured"] is True and q["authenticated"] is False and q["missing"]==[],("auth status",code)
    code,h,b=get("/auth/login")
    u=urllib.parse.urlparse(h.get("location",""));params=urllib.parse.parse_qs(u.query)
    assert code==302 and u.scheme=="https" and u.netloc=="github.com" and u.path=="/login/oauth/authorize",("OAuth start",code)
    assert params.get("code_challenge_method")==["S256"] and params.get("redirect_uri")==[origin+"/auth/callback"] and bool(params.get("state"))
    assert "forge_oauth=" in h.get("set-cookie","") and "httponly" in h.get("set-cookie","").lower()
    # Do not follow redirect, exchange a code, or retain OAuth state/cookie.
    return "configured; unauthenticated; PKCE start redirect"
def guards():
    # Deliberately omit Origin, X-Forge-Action and credentials; the gateway rejects before mutation.
    for p,want,method in [("/.git/config",404,"GET"),("/api/issues",404,"GET"),("/api/issues",403,"POST"),("/api/comments",403,"POST"),("/api/workflow",403,"POST")]:
        code,h,b=get(p,method);assert code==want,(p,code,want)
    h=['-H','X-Forge-Read: 1']
    for path in ['/api/read/issues?state=all&sort=created&direction=asc&per_page=100&page=1','/api/read/issues/204','/api/read/contents/production/claims.json?ref=production%2Fcoordination-v1']:
        code,headers,body=get(path,extra=h);assert code==401 and headers.get('x-forge-read-mode')=='anonymous',(path,code)
    code,_,_=get('/api/read/issues/204');assert code==403
    code,_,_=get('/api/read/issues/204',extra=h+['-H','Origin: https://untrusted.invalid']);assert code==403
    code,_,_=get('/api/read/contents/.env?ref=main',extra=h);assert code==404
    code,_,_=get('/api/read/issues/204','POST',h);assert code==405
    return "forbidden paths, cross-origin and unauthenticated reads/writes denied"
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    authf=pool.submit(auth);guardf=pool.submit(guards);results=list(pool.map(asset,m["assets"].items()));a=authf.result();g=guardf.result()
print(json.dumps({"status":"PASS","origin":origin,"version":version,"commit":m["commit"],"assets":len(results),"authenticated":False,"auth":a,"guards":g}))
