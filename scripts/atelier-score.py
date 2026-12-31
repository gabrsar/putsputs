"""Offline only: python3 scripts/atelier-score.py [0 ... 9] (Pillow, NumPy)."""
import json, sys, struct
from pathlib import Path
import os
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

ROOT = Path('assets/atelier')
OUTPUT = Path(os.environ.get('ATELIER_OUTPUT',ROOT))
# Hand annotated from the local reproductions. Coordinates in thousandths.
# Each entry has a preferred spectral band, a gesture and optional prerequisites.
def plan(i, w, h):
    mask = Image.new('L', (w,h))
    draw = ImageDraw.Draw(mask)
    regions = []
    def add(name, band, stroke, shape=(), after=()):
        k = len(regions)
        regions.append(dict(name=name,band=band,stroke=stroke,after=after))
        points = [(round(x*w/1000),round(y*h/1000)) for x,y in zip(shape[::2],shape[1::2])]
        if len(points)==2: draw.ellipse(points,k)
        elif points: draw.polygon(points,k)
    if i==0:
        add('céu azul',2,'flow')
        add('serra',1,'ridge',[0,585,210,690,472,655,693,552,803,586,1000,485,1000,1000,0,1000])
        add('aldeia',1,'block',[345,838,610,752,1000,821,1000,1000,345,1000],[1])
        add('campanário',4,'up',[536,905,560,615,605,893],[1])
        add('corrente',3,'flow',[0,115,130,305,300,195,470,110,610,160,685,373,784,478,1000,360,1000,477,707,548,450,635,168,386,0,424])
        add('espiral maior',3,'curl',[365,205,642,491])
        add('espiral menor',4,'curl',[569,374,773,563])
        add('cipreste',0,'up',[167,1000,120,822,145,674,148,295,184,405,191,33,230,270,273,630,292,530,304,645,404,816,459,1000])
        for j,(x,y,r) in enumerate([(889,179,99),(355,539,68),(236,182,41),(604,96,51),(697,243,46),(138,485,36),(324,329,24),(103,54,40),(232,42,26),(345,49,38),(414,69,21),(43,460,19)]):
            add('lua' if not j else 'astro '+str(j),4+j%2,'ring',[x-r,y-r*1.25,x+r,y+r*1.25])
            regions[-1]['center']=[x/1000,y/1000]
    elif i==1:
        add('paisagem',1,'ridge')
        add('vestido',0,'fold',[0,1000,0,740,192,515,346,407,607,349,1000,563,1000,1000])
        add('véu e cabelos',2,'up',[285,456,319,168,391,95,543,77,653,145,732,470,570,500])
        add('colo',2,'soft',[320,520,425,295,552,301,644,467,486,546],[2])
        add('rosto',3,'soft',[352,133,578,362],[2])
        add('olhar e sorriso',4,'soft',[359,207,542,209,531,319,380,331],[4])
        add('mãos',5,'soft',[219,831,297,723,508,775,730,789,713,878,240,925],[1])
    elif i==2:
        add('contornos índigo',1,'print')
        add('céu e horizonte',2,'print')
        add('barcos',3,'print')
        add('azul da onda',0,'print')
        add('sobreimpressão',4,'print')
    elif i==3:
        add('fiorde',2,'flow')
        add('céu',3,'ridge',[0,0,1000,0,1000,229,470,320,0,276])
        add('ponte',1,'diagonal',[0,341,1000,835,1000,1000,0,1000])
        add('figuras distantes',5,'up',[0,335,117,328,134,632,0,602])
        add('corpo',0,'flow',[355,1000,413,610,596,607,661,1000])
        add('grito',4,'curl',[382,471,636,774],[4])
    elif i==4:
        add('mar e céu',1,'ridge')
        add('bosque',0,'up',[558,0,1000,0,1000,1000,570,1000,751,478])
        add('ventos',3,'fold',[0,0,407,0,433,331,197,454,0,770])
        add('primavera',4,'fold',[598,80,855,235,1000,847,754,911])
        add('concha',2,'fan',[233,611,534,595,690,821,466,932,234,818])
        add('Vênus',3,'soft',[393,861,488,455,446,349,519,68,588,135,591,518,504,896],[4])
        add('cabelos',5,'flow',[496,99,567,48,698,177,572,217,631,485,523,651,572,313,554,211],[5])
    elif i==5:
        add('fundo',0,'soft')
        add('pele',2,'soft',[302,257,624,295,697,578,493,690,289,571],[0])
        add('casaco',1,'fold',[281,1000,476,639,759,542,921,1000],[1])
        add('gola',4,'fold',[435,712,479,613,744,540,781,595,574,622],[2])
        add('turbante',3,'fold',[303,324,386,189,601,96,799,182,970,792,785,816,731,409,672,494,470,332],[3])
        add('pérola',5,'ring',[590,511,654,575],[4])
        regions[-1]['center']=[.622,.543]
    elif i==6:
        # Abaporu. The heel and the fingers overlap the low arc of grass.
        # Reserve the blue wedges between the elbow, torso and raised knee.
        add('céu',2,'ridge')
        add('colina',1,'ridge',[0,953,34,897,75,868,126,845,210,845,409,863,
              680,924,922,892,1000,940,1000,1000,0,1000])
        add('cacto',3,'up',[743,771,720,634,716,522,665,501,625,462,602,385,
              591,295,594,170,608,70,620,23,639,15,663,18,674,32,678,288,
              689,365,701,406,716,432,717,232,730,181,743,166,767,160,798,165,
              812,180,821,282,822,571,846,531,851,460,846,281,831,124,837,74,
              850,60,883,61,904,73,922,157,931,306,932,457,919,564,905,619,
              885,654,855,680,827,689,827,781])
        add('sol',4,'ring',[384,9,601,205])
        regions[-1]['center']=[.493,.105]
        add('tronco',1,'soft',[21,658,42,550,91,427,160,303,228,204,291,108,
              329,115,290,162,278,194,312,318,376,433,325,571,258,741,188,817,
              156,841,129,845,92,831,52,783,29,723])
        add('perna e pé',0,'soft',[267,372,298,309,329,288,367,273,401,279,
              437,305,455,335,543,533,596,662,630,698,704,742,750,759,828,771,
              941,769,965,772,987,795,982,854,965,871,987,901,981,937,940,957,
              922,950,901,970,885,969,868,990,829,981,821,994,776,991,710,973,
              515,931,467,905,425,831,423,748,394,679,329,566,301,498,301,408])
        add('braço e mão',5,'soft',[192,823,137,710,110,620,108,536,127,444,
              168,332,200,249,241,202,270,185,294,191,309,221,306,265,277,348,
              241,488,230,573,240,640,274,746,313,799,386,818,438,846,466,894,
              467,958,458,964,463,981,444,990,422,982,413,993,380,984,366,990,
              326,986,274,949,225,909])
        add('cabeça e antebraço',5,'soft',[287,112,301,90,325,79,353,74,362,84,
              346,110,357,124,394,218,400,259,390,279,365,276,354,251,348,165,
              324,124,300,139])
    elif i==7:
        add('ouro',1,'gold')
        add('prado',3,'dot',[0,779,578,626,789,669,846,1000,0,1000])
        add('manto',0,'block',[327,36,569,0,665,310,487,847,307,772,245,296])
        add('vestido',4,'dot',[481,227,636,141,794,691,490,816])
        add('abraço',2,'soft',[309,81,531,0,701,141,544,407,407,329])
        add('rostos',5,'soft',[436,0,656,221],[4])
    elif i==8:
        add('reboco',1,'ridge')
        add('rocha',0,'ridge',[0,212,354,620,567,1000,0,1000])
        add('manto e anjos',4,'fold',[459,352,666,0,1000,0,1000,927,562,743])
        add('Adão',3,'soft',[0,600,87,275,165,439,293,395,353,504,242,556,304,686,436,1000,0,800],[1])
        add('Criador',2,'soft',[425,475,640,163,780,139,1000,548,766,670,563,400],[2])
        add('mãos',5,'soft',[274,372,488,525],[3,4])
    else:
        add('casa',1,'block')
        add('janela',4,'up',[335,123,438,17,513,140,516,296,346,292])
        add('vestido',2,'dot',[0,595,301,458,561,650,531,1000,0,1000])
        add('macacão',0,'up',[281,1000,402,463,703,336,1000,460,1000,1000])
        add('mulher',3,'soft',[107,176,370,560],[2])
        add('homem',2,'soft',[556,75,844,448],[3])
        add('óculos',5,'ring',[567,207,806,293],[5])
        add('forquilha',4,'up',[405,403,635,394,658,772,568,781,576,1000,508,1000,508,774,406,753],[3])
    return np.asarray(mask),regions

def colors(im):
    # Estimate a reflectance palette, then fit two-colour K/S mixtures to it.
    q=im.resize((360,360)).quantize(64)
    p=np.array(q.getpalette()[:192]).reshape(-1,3)
    # Small saturated accents (gold, lips, distant lights) need palette seats.
    rgb=np.array(im.resize((240,240)),float).reshape(-1,3)
    for _ in range(12):
        if _==0: err=np.min(np.sum((rgb[:,None]-p[None,:])**2,axis=2),axis=1)
        new=rgb[err.argmax()]
        p=np.vstack((p,new.astype(int)))
        err=np.minimum(err,np.sum((rgb-new)**2,axis=1))
    a,b=np.triu_indices(len(p))
    # Include pure pigments, two ratios and equal parts.
    pair=np.array([(i,j,t) for i,j in zip(a,b) for t in ([0] if i==j else [1,2,3])])
    a,b,t=pair.T
    r=np.maximum(.001,(p/255)**2.2)
    ks=(1-r)**2/(2*r)
    k=ks[a]+(ks[b]-ks[a])*t[:,None]/4
    rgb=255*(1/(1+k+np.sqrt(k*k+2*k)))**(1/2.2)
    # LUT: retain the closest mixture for every occupied 5-bit colour cell.
    def match(c):
        key=(c[...,0].astype(int)//8)*1024+(c[...,1].astype(int)//8)*32+c[...,2].astype(int)//8
        ids,back=np.unique(key,return_inverse=True)
        values=np.stack([ids//1024,ids//32%32,ids%32],1)*8+4
        result=[]
        for start in range(0,len(ids),64):
            v=values[start:start+64]
            d=sum((v[:,j,None]-rgb[:,j])**2 for j in range(3))
            result.extend(d.argmin(1))
        return np.array(result)[back.reshape(key.shape)]
    return p.tolist(),pair.tolist(),match

def passage(x,y):
    """Hilbert traversal of the working area keeps successive gestures nearby."""
    x,y=x.astype(int),y.astype(int)
    order=np.zeros_like(x)
    for power in range(11,-1,-1):
        bit=1<<power
        rx,ry=(x&bit)!=0,(y&bit)!=0
        order+=bit*bit*((3*rx)^ry)
        flip=rx&~ry
        x[flip]=bit-1-x[flip]
        y[flip]=bit-1-y[flip]
        x[~ry],y[~ry]=y[~ry],x[~ry]
    return order

def guides(i, im, mask, regions):
    """Smooth and resample the graphite edge chains by arc length, in paint pixels."""
    w,h=im.size
    study=json.loads((ROOT/f'{i}.study').read_text())
    by_region=[[] for _ in regions]
    paths=[]
    for weight,*points in study['paths']:
        p=np.array(points).reshape(-1,2)*[w/1000,h/1000]
        if len(p)<3: continue
        p[1:-1]=(p[:-2]+p[1:-1]*2+p[2:])/4
        length=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
        if length[-1]<max(19,min(w,h)*.019): continue
        n=max(6,round(length[-1]/4.3))
        t=np.linspace(0,length[-1],n+1)
        q=np.stack([np.interp(t,length,v) for v in p.T],axis=1)
        xy=np.clip(q.astype(int),0,[w-1,h-1])
        hit=mask[xy[:,1],xy[:,0]]
        region=int(np.bincount(hit).argmax())
        chain=(q,weight)
        by_region[region].append(chain)
        paths.append(chain)
    if i==2: return [paths]*len(regions)
    # Tiny annotated objects can sit on the boundary between two chains.
    # Borrow the closest measured edge instead of inventing a grid stroke.
    for k,group in enumerate(by_region):
        if group: continue
        y,x=np.where(mask==k)
        center=[x.mean(),y.mean()]
        group.append(min(paths,key=lambda p:np.min(np.sum((p[0]-center)**2,axis=1))))
    return by_region

def nearest_sample(points,query):
    """Jump flood on a coarse grid for the nearest position along any edge."""
    scale=4
    pts=np.rint(points/scale).astype(int)
    a=np.rint(query/scale).astype(int)
    origin=np.minimum(pts.min(0),a.min(0))
    pts-=origin
    a-=origin
    w,h=np.maximum(pts.max(0),a.max(0))+1
    y,x=np.mgrid[:h,:w].astype(np.int32)
    field=np.full((h,w),-1,np.int32)
    field[pts[:,1],pts[:,0]]=np.arange(len(pts))
    cost=np.where(field<0,2**28,0)
    stride=1<<int(np.ceil(np.log2(max(w,h))))
    px,py=pts.T.astype(np.int32)
    while stride>1:
        stride//=2
        for u,v in [(stride,0),(-stride,0),(0,stride),(0,-stride)]:
            z=np.roll(field,(v,u),axis=(0,1))
            d=(x-px[z])**2+(y-py[z])**2
            take=(z>=0)&(d<cost)
            field[take]=z[take]
            cost[take]=d[take]
    return field[a[:,1],a[:,0]]

def plate_voice(x,y):
    # Structural motifs cross the five overlapping printing plates.
    if .53<x<.72 and .62<y<.75: return 4  # Fuji
    if .19<x<.60 and y<.42: return 5      # spray
    if y<.37 and (x>.53 or x<.16): return 2  # sky
    if (y>.77 and .41<x<.87) or (.11<x<.25 and .56<y<.72): return 3  # boats
    if x<.47 and y<.75: return 0          # crest
    return 1                              # sea

def detail_runs(i,im,mask,regions,match,blocks,meta):
    """One scheduled unit follows an edge, paints its sides, then retraces it."""
    w,h=im.size
    guides_by_region=guides(i,im,mask,regions)
    runs,parts=[],[]
    rgb=np.asarray(im)
    # Sample pigment just inside the darker bank, preserving coloured outlines.
    # The second pass works back along the same bank with a narrower tip.
    line_samples=[]
    for region,chains in enumerate(guides_by_region):
        groups=blocks[region]
        if not groups: continue
        rows=np.concatenate([a for stage,a in groups])
        stages=np.concatenate([np.full(len(a),stage) for stage,a in groups])
        pos=rows[:,:2]*np.array([w/65535,h/65535])
        counts=np.array([len(p)-1 for p,_ in chains])
        paths=np.repeat(np.arange(len(counts)),counts)
        ends=np.cumsum(counts)
        starts=ends-counts
        delta=np.concatenate([np.diff(p,axis=0) for p,_ in chains])
        center=np.concatenate([(p[:-1]+p[1:])*.5 for p,_ in chains])
        size=np.maximum(.01,np.linalg.norm(delta,axis=1))
        tangent=delta/size[:,None]
        normal=np.stack([-tangent[:,1],tangent[:,0]],axis=1)
        closest=nearest_sample(center,pos)
        route=paths[closest]
        side=np.sum((pos-center[closest])*normal[closest],axis=1)
        # Lay parallel ribbons against a contour. The return stroke starts at
        # the end of the last one, not at a corner of a rectangular cell.
        # Far inside a plane, a small turn of the local tangent would
        # fling the brush across the whole region. Continue there along
        # the main direction of the edge instead of the nearest segment.
        offset=pos-center[closest]
        far=np.sum(offset**2,axis=1)>26**2
        axis=center[ends-1]-center[starts]
        axis=np.where(np.linalg.norm(axis,axis=1)[:,None]>4,axis,tangent[starts])
        axis/=np.maximum(.01,np.linalg.norm(axis,axis=1)[:,None])
        u,v=axis[route].T
        x,y=pos.T
        along=np.where(far,u*x+v*y,
                       closest+np.sum(offset*tangent[closest],axis=1)/size[closest])
        side=np.where(far,u*y-v*x,side)
        ribbon=np.rint(side/np.where(stages==3,4.2,8.5)).astype(int)
        sweep=np.where(ribbon%2,-along,along)
        order=np.lexsort((sweep,ribbon,far,stages,route))
        starts_fill=np.searchsorted(route[order],np.arange(len(chains)+1))
        if i!=2:
            def sample(sign):
                xy=np.clip(np.rint(center+normal*sign).astype(int),0,[w-1,h-1])
                return rgb[xy[:,1],xy[:,0]]
            plus,minus=sample(2.2),sample(-2.2)
            sign=np.where((plus.astype(float)-minus)@[.25,.66,.09]>0,-1,1)
            # Ease the offset around changes in the contrast polarity.
            idx=np.arange(len(sign))
            prev=sign[np.maximum(starts[paths],idx-1)]
            nxt=sign[np.minimum(ends[paths]-1,idx+1)]
            point=center+normal*(.25*prev+.50*sign+.25*nxt)[:,None]*1.65
            ink=np.where((sign<0)[:,None],minus,plus)
            outline=np.zeros((len(paths),6),'<u2')
            outline[:,:2]=np.clip(point/[w,h]*65535,0,65535)
            outline[:,2]=32768+np.rint(np.arctan2(delta[:,1],delta[:,0])*128/np.pi).astype(int)%256
            outline[:,3]=np.clip(size*1.72*32,32,65535)
            weight=np.repeat([v for _,v in chains],counts)/100
            outline[:,4]=(2.1+2.6*weight)*32
            line_samples.append((outline,ink))
        # Visit descriptive contours first. Consecutive units remain on the
        # same subject, with the music free to hand off at a pen lift.
        priority=[len(p)**.6*(.45+weight/100) for p,weight in chains]
        for j in np.argsort(-np.array(priority)):
            selected=order[starts_fill[j]:starts_fill[j+1]]
            a,b=starts[j],ends[j]
            if i==2:
                if not len(selected): continue
                x,y=center[(a+b)//2]/[w,h]
                parts.append(rows[selected])
                runs.append([region,0,len(selected),plate_voice(x,y),0,len(selected)])
                continue
            n=int(counts[j])
            body=int(np.sum(stages[selected]==2))
            contour=outline[a:b]
            parts.extend((contour,rows[selected],contour[::-1]))
            runs.append([region,2,2*n+len(selected),regions[region]['band'],n,body])
    if line_samples:
        inks=match(np.concatenate([color for _,color in line_samples]))
        at=0
        for outline,_ in line_samples:
            outline[:,5]=inks[at:at+len(outline)]
            at+=len(outline)
    meta['runs'].extend(runs)
    meta['contours']=1
    return parts

def sun_rays(im,regions,match,meta):
    # These eight faint ochre seams disappear at the resolution of the
    # graphite gradient. Keep them as measured, tapered score contours.
    w,h=im.size
    k=next(j for j,r in enumerate(regions) if r['name']=='sol')
    spans=[(792,126,790,42),(834,146,889,89),(853,198,942,197),
           (839,243,891,300),(792,260,795,329),(745,246,706,292),
           (728,200,637,201),(745,149,682,89)]
    for x0,y0,x1,y1 in spans:
        start,end=np.array([[x0,y0],[x1,y1]])*[w/1600,h/1874]
        dx,dy=end-start
        n=round(np.hypot(dx,dy)/3.6)
        t=(np.arange(n)+.5)/n
        pen=start+(end-start)*t[:,None]
        point=np.zeros((n,6),'<u2')
        point[:,:2]=pen/[w,h]*65535
        point[:,2]=32768+round(np.arctan2(dy,dx)*128/np.pi)%256
        point[:,3]=32*6.5
        point[:,4]=32*(1.6+2.9*(1-t)**.45)
        point[:,5]=match([183,116,32]+t[:,None]*[44,75,32])
        meta['runs'].append([k,2,2*n,regions[k]['band'],n,0])
        yield point
        yield point[::-1]


def build(i):
    im=Image.open(ROOT/f'{i}.webp').convert('RGB')
    if i==0: im=im.crop((35,34,1870,1494)) # discard the photographed frame
    im.thumbnail((1600,1600))
    w,h=im.size
    rng=np.random.default_rng(707+i)
    mask,regions=plan(i,w,h)
    palette,recipes,match=colors(im)
    styles=['impasto','sfumato','woodcut','dry','tempera','glaze','glaze','leaf','fresco','panel']
    grounds=['b6a880','987555','f6ead1','a98560','d5be90','625343','6e99b0','9e7534','dbceb6','b8a17c']
    meta=dict(style=styles[i],ground='#'+grounds[i],w=w,h=h,regions=regions,palette=palette)
    # Expanded subject spans associate the pencil work with its musical voice.
    if i!=2:
        for k,r in enumerate(regions):
            m=Image.fromarray((mask==k).astype('uint8')).filter(ImageFilter.MaxFilter(9))
            diff=np.diff(np.asarray(m,dtype=int),axis=1,prepend=0,append=0)
            y,x=np.where(diff==1)
            _,end=np.where(diff==-1)
            # Merge vertical repeats, store rectangles in the score header.
            spans={}
            bounds=[]
            for a,b,c in zip(x,end,y):
                prior=spans.get((a,b))
                if prior is not None and prior[1]+prior[3]==c: prior[3]+=1
                else:
                    spans[a,b]=row=[int(a),int(c),int(b-a),1]
                    bounds.append(row)
            r['bounds']=bounds
    data=[]
    blocks=[[] for r in regions]
    meta["runs"]=[]
    def write(x,y,angle,bend,length,width,inks,keys,order):
        # Fixed 12-byte records, in contiguous runs by region and operation.
        by=np.lexsort((order,keys))
        ids,counts=np.unique(keys,return_counts=True)
        out=np.zeros((len(x),6),'<u2')
        out[:,0]=x*65535./w
        out[:,1]=y*65535./h
        out[:,2]=np.round(angle*128/np.pi).astype(int)%256+256*(128+np.clip(np.round(bend*300),-127,127)).astype(int)
        out[:,3]=np.clip(length*32,1,65535)
        out[:,4]=np.clip(width*32,1,65535)
        out[:,5]=inks
        at=0
        for key,n in zip(ids,counts):
            region,stage=int(key//4),int(key%4)
            group=out[by[at:at+n]]
            if stage>=2 or i==2:
                blocks[region].append((stage,group))
            else:
                meta['runs'].append([region,stage,int(n)])
                data.append(group)
            at+=n
    if i==2:
        # Relief printing. Encode horizontal ink spans of each independent block.
        small=im.resize((1050,706))
        rgb=np.array(small).astype(float)
        r,g,b=rgb.transpose(2,0,1)
        block=np.where(b>r+6,np.where(r<62,0,3),np.where(r>g+16,2,1))
        block[(r+g+b)/3>219]=-1
        for k in range(5):
            active=(block==k) if k!=4 else (block==0)&(r<42)
            # Break where the ink changes, never print over reserved paper.
            tone=(rgb.mean(2)//24).astype(int)
            delta=np.diff(np.where(active,tone,-1),axis=1,prepend=-1,append=-1)
            y,x=np.where((delta[:,:-1]!=0)&active)
            _,end=np.where((delta[:,1:]!=0)&active)
            mid=(x+end)//2
            c=rgb[y,mid]
            if k==0: c=c+[14,13,9]
            length=(end-x+1)*w/1050
            zeros=np.zeros(len(x))
            write((x+end+1)*w/2100,(y+.5)*h/706,zeros,zeros,length,zeros+h/706*1.12,
                  match(c.clip(0,255)),zeros.astype(int)+4*k,
                  y)
    else:
        for stage,density in enumerate([34,101,224,430]):
            step=np.sqrt(w*h)/density
            y,x=np.mgrid[step*.45:h:step,step*.45:w:step]
            x,y=[np.clip(v.ravel()+rng.uniform(-.39,.39,v.size)*step,0,m-1).astype(int) for v,m in [(x,w),(y,h)]]
            rad=max(1,round(.44*step))
            base=im.filter(ImageFilter.BoxBlur(rad)) if stage<2 else im
            dy,dx=np.gradient(np.array(base.convert('L'),float))
            def smooth(v):
                # Average the orientation tensor, preserving 180 degree symmetry.
                z=np.asarray(Image.fromarray(np.clip(v*2+128,0,255).astype('uint8')).filter(ImageFilter.BoxBlur(rad)))
                return z.astype(float)-128
            xx,xy=smooth(dx*dx-dy*dy),smooth(2*dx*dy)
            flow=.5*np.arctan2(xy,xx)+np.pi/2
            strength=np.hypot(dx[y,x],dy[y,x])
            region=mask[y,x].astype(int)
            kind=np.array([r['stroke'] for r in regions])[region]
            focus=np.isin(kind,['soft','ring','dot','curl'])
            if i in [1,5,9]: focus|=np.isin(kind,['up','fold'])
            if stage==3:
                keep=strength>np.where(focus,7,26)
            elif stage==2:
                keep=(strength>3)|focus|(np.arange(len(x))%3==0)
            else: keep=np.ones(len(x),bool)
            x,y,region,kind,strength=[v[keep] for v in [x,y,region,kind,strength]]
            theta=flow[y,x]
            weak=np.hypot(xx[y,x],xy[y,x])<1.5
            if i==0: theta[weak]=.45*np.cos(x[weak]*.009+y[weak]*.006)
            for name,a in [('up',-np.pi/2),('block',np.pi/2),('diagonal',.71),('ridge',-.07),('fold',1.15),('gold',0),('soft',-.43)]:
                theta[(kind==name)&weak]=a
            if i==6:
                # Let long, quiet strokes model the flesh. Measured edges
                # take priority wherever the silhouette supplies a tangent.
                v=y/h
                leg=weak&(region==5)
                theta[leg]=np.interp(v[leg],[.27,.48,.68,.79,.9],[1.07,1.28,1.02,.42,.13])
                arm=weak&(region==6)
                theta[arm]=np.interp(v[arm],[.18,.43,.6,.78,.9],[1.91,1.79,1.51,1.08,.77])
                theta[weak&(region==4)]=1.87
                theta[weak&(region==7)]=1.32
            if stage<2:
                theta[kind=='block']=np.round(theta[kind=='block']*2/np.pi)*np.pi/2
            fan=kind=='fan'
            theta[fan]=np.arctan2(y[fan]-h*.91,x[fan]-w*.46)
            length=step*rng.uniform(2.1,3.9,len(x))*np.where(strength>30,.66,1)
            width=step*rng.uniform(.95,1.42,len(x))*[1.63,1.21,.92,.70][stage]
            if i==0: length*=1.3; width*=.88
            if i==3: length*=1.48
            if i in [1,5,6,8,9] and stage>=2:
                length*=.84
                width*=1.22
            length[kind=='dot']*=.48
            def tangent(sign):
                u=np.clip((x+sign*np.cos(theta)*length*.36).astype(int),0,w-1)
                v=np.clip((y+sign*np.sin(theta)*length*.36).astype(int),0,h-1)
                return np.sin(2*(flow[v,u]-theta))*.5
            bend=np.clip((tangent(1)-tangent(-1))*.23,-.27,.27)
            # The initial stain lays in broad masses. The middle pass follows
            # the prevailing direction of each subject in alternating sweeps.
            if stage==0:
                order=passage(x/step,y/step)
            elif stage==1:
                axis=np.array([{'up':1.49,'block':1.57,'fold':1.15,'diagonal':.71,
                                'ridge':-.07,'soft':-.43}.get(r['stroke'],.19) for r in regions])[region]
                u,v=np.cos(axis),np.sin(axis)
                band=np.rint((u*y-v*x+step*np.sin(.014*x+.013*y))/(step*1.22)).astype(int)
                order=band*10000.+np.where(band%2,1.,-1.)*(u*x+v*y)
            else:
                order=np.arange(len(x),dtype=float)
            for k,r in enumerate(regions):
                if 'center' not in r: continue
                m=region==k
                u,v=x[m]-w*r['center'][0],y[m]-h*r['center'][1]
                radius=np.hypot(u,v)
                angle=np.arctan2(v,u)
                theta[m]=angle+np.pi/2
                length[m]=np.minimum(length[m],np.maximum(step,1.1*radius))
                bend[m]=np.minimum(.35,length[m]/(4*radius+1))
                if stage<2: order[m]=-np.floor(radius/step)*8+angle
            c=np.asarray(base)[y,x]
            write(x,y,theta,bend,length,width,match(c),region*4+stage,order)
    data.extend(detail_runs(i,im,mask,regions,match,blocks,meta))
    if i==6:data.extend(sun_rays(im,regions,match,meta))
    out=np.concatenate(data)
    used,back=np.unique(out[:,5],return_inverse=True)
    meta['recipes']=[recipes[j] for j in used]
    out[:,5]=back
    head=json.dumps(meta,ensure_ascii=False,separators=(',',':')).encode()
    head+=b' '*(len(head)%2)
    (OUTPUT/f'{i}.score').write_bytes(struct.pack('<I',len(head))+head+out.tobytes())
    print(i,len(out),len(head),flush=True)

for number in list(map(int,sys.argv[1:])) or range(10): build(number)
