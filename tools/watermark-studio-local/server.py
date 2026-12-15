#!/usr/bin/env python3
"""Private local watermark toolbox. Never publishes or uploads audio."""
from http.server import HTTPServer, BaseHTTPRequestHandler
from pathlib import Path
import base64, json, os, re, secrets, subprocess, tempfile, wave, socket, urllib.request, urllib.error
import numpy as np

HERE=Path(__file__).resolve().parent
TOKEN=secrets.token_urlsafe(24)
MAX=64*1024*1024
PORT=int(os.getenv('PTG_PORT','8792'))
ORIGINS={f'http://localhost:{PORT}',f'http://127.0.0.1:{PORT}'}
HOSTS={f'localhost:{PORT}',f'127.0.0.1:{PORT}'}
KEY=Path(os.environ['PTG_KEY'])
PAYLOAD=os.environ['PTG_PAYLOAD'].strip()
if not KEY.is_file() or not re.fullmatch(r'[a-fA-F0-9]{32}',PAYLOAD):
    raise SystemExit('Configure the existing PrincessTG key and payload in private local settings.')
AW=os.getenv('PTG_AUDIOWMARK','audiowmark')

def command(args, allowed=(0,)):
    p=subprocess.run(list(map(str,args)),stdout=subprocess.PIPE,stderr=subprocess.PIPE,
                     timeout=95,check=False)
    if p.returncode not in allowed: raise ValueError('Audio could not be processed.')
    return p

def ff(*args):
    return command(['ffmpeg','-hide_banner','-nostdin','-loglevel','error','-y',
                    '-protocol_whitelist','file,pipe','-format_whitelist','mp3,wav,mov,flac,ogg,aac','-threads','1',*args])

def decode(src,out):
    ff('-i',src,'-t','601','-vn','-ar','44100','-ac','2','-c:a','pcm_s24le',out)
    with wave.open(str(out),'rb') as stream:
        duration=stream.getnframes()/44100
    if not 8<=duration<=600: raise ValueError('Choose audio between 8 seconds and 10 minutes.')

def has_mark(wav):
    p=command([AW,'cmp','--key',KEY,wav,PAYLOAD],(0,1))
    if not re.search(rb'(?m)^match_count\s+\d+\s+\d+',p.stdout+p.stderr):
        raise ValueError('The detector did not complete.')
    return p.returncode==0

def mark_quality(a,b):
    def pcm(data):
        raw=np.frombuffer(data,dtype=np.uint8).reshape(-1,3).astype(np.int32)
        q=raw[:,0] | raw[:,1]<<8 | raw[:,2]<<16
        return ((q^0x800000)-0x800000).astype(np.float64)/8388608
    with wave.open(str(a),'rb') as original, wave.open(str(b),'rb') as marked:
        if original.getparams()[:4]!=marked.getparams()[:4]:return False
        signal=diff=peak=0.
        while chunk:=original.readframes(32768):
            x,y=pcm(chunk),pcm(marked.readframes(32768))
            if x.shape!=y.shape:return False
            n=x-y
            signal+=np.dot(x,x);diff+=np.dot(n,n);peak=max(peak,float(np.max(np.abs(y))))
    return peak<0.9995 and 10*np.log10(max(signal,1e-15)/max(diff,1e-15))>=32

def mark(source, wav, folder):
    embedded=folder/'marked.wav'; candidate=folder/'candidate.mp3'
    test=folder/'test.wav'; mp3=folder/'test.mp3'; aac=folder/'test.m4a'
    for strength in (5,6,7,8,9,10):
        command([AW,'add','--key',KEY,'--strength',strength,wav,embedded,PAYLOAD])
        if not mark_quality(wav,embedded):break
        ff('-i',embedded,'-i',source,'-map','0:a:0','-map_metadata','1',
           '-c:a','libmp3lame','-b:a','256k',candidate)
        ff('-i',candidate,'-c:a','libmp3lame','-b:a','128k',mp3)
        ff('-i',candidate,'-af','volume=0.5','-c:a','aac','-b:a','128k',aac)
        for copy in (candidate,mp3,aac):
            decode(copy,test)
            if not has_mark(test):break
        else:return candidate.read_bytes()
    raise ValueError('No copy passed detection after MP3 and AAC conversion at the quality limit. Nothing was changed.')

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None

def active_admin(header):
    # Decode the subject only to route the lookup. Firestore validates the signed
    # bearer token before returning the current, rules-protected user document.
    if not isinstance(header,str) or len(header)>8192 or not header.startswith('Bearer '):
        return False
    token=header[7:]
    try:
        parts=token.split('.')
        if len(parts)!=3 or not all(re.fullmatch(r'[A-Za-z0-9_-]+',part) for part in parts):
            return False
        raw=parts[1]
        claims=json.loads(base64.urlsafe_b64decode(raw+'='*(-len(raw)%4)))
        uid=claims.get('sub','')
        if (claims.get('aud')!='music-and-poetry' or
            claims.get('iss')!='https://securetoken.google.com/music-and-poetry' or
            not re.fullmatch(r'[A-Za-z0-9_-]{1,128}',uid)):
            return False
        endpoint=('https://firestore.googleapis.com/v1/projects/music-and-poetry/'
                  'databases/(default)/documents/users/'+uid+'?mask.fieldPaths=role&mask.fieldPaths=status')
        req=urllib.request.Request(endpoint,headers={'Authorization':header,'Cache-Control':'no-cache'})
        with urllib.request.build_opener(NoRedirect()).open(req,timeout=5) as reply:
            fields=json.loads(reply.read(8192)).get('fields',{})
        role=fields.get('role',{}).get('stringValue')
        state=fields.get('status',{}).get('stringValue') or 'active'
        return role in ('admin','owner') and state=='active'
    except (OSError, ValueError, TypeError, AttributeError):
        return False

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def setup(self):
        super().setup()
        self.connection.settimeout(20)
    def send_bytes(self,body,status,content_type,download=False):
        self.send_response(status)
        for k,v in {'Content-Type':content_type,'Content-Length':str(len(body)),
                    'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
                    'Referrer-Policy':'no-referrer',
                    'Content-Security-Policy':"default-src 'none'; connect-src 'self'; script-src 'self'; style-src 'self'; frame-ancestors http://127.0.0.1:5502 http://localhost:5502; base-uri 'none'"}.items():
            self.send_header(k,v)
        if download:self.send_header('Content-Disposition','attachment; filename="PrincessTG-watermarked.mp3"')
        self.end_headers();self.wfile.write(body)
    def j(self,status,**payload):
        self.send_bytes(json.dumps(payload).encode(),status,'application/json')
    def do_GET(self):
        if self.headers.get('Host') not in HOSTS:
            return self.j(403,error='Only localhost is allowed.')
        assets={'/':('index.html','text/html; charset=utf-8'),'/app.js':('app.js','text/javascript; charset=utf-8'),'/style.css':('style.css','text/css; charset=utf-8')}
        if self.path not in assets:return self.j(404,error='Not found.')
        file,mime=assets[self.path]
        content=(HERE/file).read_bytes()
        if self.path=='/': content=content.replace(b'LOCAL_SESSION_TOKEN',TOKEN.encode())
        self.send_bytes(content,200,mime)
    def do_POST(self):
        if self.path not in ('/authorize','/detect','/mark'):return self.j(404,error='Not found.')
        if (self.headers.get('Host') not in HOSTS or self.headers.get('Origin') not in ORIGINS or
            not secrets.compare_digest(self.headers.get('X-PTG-Token',''),TOKEN)):
            return self.j(403,error='Open the local tool directly and try again.')
        if not active_admin(self.headers.get('Authorization')):
            return self.j(403,error='An active PrincessTG site administrator is required.')
        if self.path=='/authorize':return self.j(200,authorized=True)
        try: n=int(self.headers.get('Content-Length','0'))
        except ValueError:n=0
        if not 0<n<=MAX or self.headers.get('Transfer-Encoding'):
            return self.j(413,error='Choose a file no larger than 64 MB.')
        try:
            with tempfile.TemporaryDirectory(prefix='ptg-audio-') as d:
                folder=Path(d); source=folder/'source'; wav=folder/'normalized.wav'
                with source.open('wb') as f:
                    while n:
                        chunk=self.rfile.read(min(n,1024*1024))
                        if not chunk:raise ValueError('The audio upload was incomplete.')
                        f.write(chunk);n-=len(chunk)
                decode(source,wav); detected=has_mark(wav)
                if self.path=='/detect':return self.j(200,detected=True,message='A PrincessTG Creations original. No reproduction or resale without permission.') if detected else self.j(200,detected=False)
                if detected:return self.j(409,error='This file already has the PrincessTG watermark.')
                data=mark(source,wav,folder)
            self.send_bytes(data,200,'audio/mpeg',True)
        except ValueError as e:self.j(422,error=str(e))
        except subprocess.TimeoutExpired:self.j(504,error='The audio check timed out.')
        except (socket.timeout,OSError,wave.Error):self.j(422,error='This file could not be read or processed.')

if __name__=='__main__':
    addr=os.getenv('PTG_BIND','127.0.0.1')
    if addr not in ('127.0.0.1','0.0.0.0'):
        raise SystemExit('Use localhost or the bundled localhost-only Docker setup.')
    print(f'PrincessTG Watermark Studio: http://127.0.0.1:{PORT}',flush=True)
    HTTPServer((addr,PORT),Handler).serve_forever()
