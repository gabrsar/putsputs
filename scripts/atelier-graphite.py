"""Regenerate drawing gestures offline with Pillow and NumPy. No images at runtime."""
from pathlib import Path
from PIL import Image,ImageFilter
import numpy as np
import json, sys
ROOT=Path('assets/atelier')

def edges(image):
    # Thin gradient ridges in the normal direction, then follow their tangents.
    a=np.asarray(image.filter(ImageFilter.GaussianBlur(1.6)),float)
    dy,dx=np.gradient(a)
    power=np.hypot(dx,dy)
    vertical=abs(dx)>abs(dy)
    peaks=np.where(vertical,(power>=np.roll(power,1,1))&(power>np.roll(power,-1,1)),
                   (power>=np.roll(power,1,0))&(power>np.roll(power,-1,0)))
    valid=peaks & (power>max(1.2,np.percentile(power,77)))
    valid[:3]=valid[-3:]=False
    valid[:,:3]=valid[:,-3:]=False
    ends=np.argwhere(valid)
    order=power[valid].argsort()[::-1]
    out=[]
    around=[(u,v) for u in range(-2,3) for v in range(-2,3) if u or v]
    def trace(x,y,sx,sy):
        path=[]
        for _ in range(65):
            best=None
            for u,v in around:
                if not valid[y+v,x+u]:continue
                align=(u*sx+v*sy)/np.hypot(u,v)
                if align<.32:continue
                score=align-.15*(u*u+v*v)
                if best is None or score>best[0]:best=(score,u,v)
            if best is None:break
            _,u,v=best
            x+=u;y+=v
            valid[y,x]=False
            sx,sy=u/np.hypot(u,v),v/np.hypot(u,v)
            path.append((x,y))
        return path
    for index in order:
        y,x=map(int,ends[index])
        if not valid[y,x]:continue
        valid[y,x]=False
        sx,sy=-dy[y,x]/power[y,x],dx[y,x]/power[y,x]
        path=trace(x,y,sx,sy)[::-1]+[(x,y)]+trace(x,y,-sx,-sy)
        if len(path)<5:continue
        coords=np.array(path[::2])*1000/[image.width,image.height]
        out.append([round(min(100,power[y,x]*4)),*np.rint(coords).astype(int).ravel().tolist()])
        if len(out)>=1200:break
    return out

def build(i):
    im=Image.open(ROOT/f'{i}.webp').convert('L')
    if i==0:im=im.crop((35,34,1870,1494))
    im.thumbnail((700,700))
    paths=edges(im)
    # Value and orientation only. Leave highlights blank for the paper.
    step=np.sqrt(im.width*im.height)/108
    w,h=round(im.width/step),round(im.height/step)
    a=np.asarray(im.resize((w,h)),float)
    low,high=np.percentile(a,[2,98])
    shade=np.clip((high-a)/(high-low),0,1)
    dy,dx=np.gradient(a)
    orientation=(np.arctan2(dy,dx)+np.pi/2)%np.pi
    direction=np.where(np.hypot(dx,dy)>6,orientation,2.25)
    tones=np.rint(shade*31).astype(int)*32+np.rint(direction*31/np.pi).astype(int)
    data=dict(paths=paths,cols=w,rows=h,tones=tones.ravel().tolist())
    (ROOT/f'{i}.study').write_text(json.dumps(data,separators=(',',':')))
    print(i,len(paths))
for i in list(map(int,sys.argv[1:])) or range(10):build(i)
