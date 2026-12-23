# shoot.py film out w h spp "t,t,t" | frames:N
import sys,base64,time,os
from playwright.sync_api import sync_playwright
SPAN=0
name,out,w,h,spp,ts=sys.argv[1:7]; os.makedirs(out,exist_ok=True)
N=int(ts[7:]) if ts.startswith('frames:') else 0; L=[i/(N-1) for i in range(N)] if N else [float(x) for x in ts.split(',')]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu']); pg=b.new_page(viewport=dict(width=int(w),height=int(h))); pg.set_default_timeout(0)
    pg.on('pageerror',lambda e:print('ERR',e,flush=True)); pg.on('console',lambda m:print(m.text[:300],flush=True) if m.type=='error' else None)
    pg.goto(f'http://localhost:5192/acc.html?s={name}&w={w}&h={h}'); pg.wait_for_function('window.READY',timeout=40000); t0=time.time()
    for i,t in enumerate(L):
        f=f'{out}/{i:04d}.jpg'
        if N and os.path.exists(f): continue
        d,a,c=pg.evaluate('([t,s,n])=>shoot(t,s,.95,n)',[t,int(spp),(0.5/N if N else 0)]); open(f,'wb').write(base64.b64decode(d))
        if not N or i%20==0: print(i,'build',a,'ms render',c,'ms total',round(time.time()-t0),'s',flush=True)
    print(pg.evaluate("(()=>{const g=document.querySelector('canvas').getContext('webgl2');const e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()")); b.close()
