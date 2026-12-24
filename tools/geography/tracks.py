"""Horizontal curves surveyed by OpenStreetMap contributors (ODbL).
Elevations, bank and speed are authored for this scene, not ride data.
"""
import numpy as np, json
from pathlib import Path
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
from shapely.geometry import LineString
D=Path('output/sg2070')
data={n:p for n,props,p in json.loads((D/'line.json').read_text(encoding='utf-8'))}
def series(seq):
    pts=[]
    for id in seq:
        q=data[abs(id)][::1 if id>0 else -1]
        for pt in q:
            if len(pts) and np.linalg.norm(np.subtract(pts[-1],pt))<.24:continue
            pts.append(pt)
    return np.array(pts)
navy=series([1168454997,1168454996,1168454995,104213399,1168455000,1168454998,746171844,1168454999,746171845])
red=series([1172943917,1172943916,1172943915,1172943914,1172943913,121883611,746171846,746171847])
trains=[series([-885854022,-176274127,116818211,116818165,885854024,176273834,-104213153]), series([104213153,116818074,689892390,689892391,885854023,116818167,104212400,689008597,689988560,689988562,176274127,885854022])]
def project(pts,step=2.03):
    s=np.r_[0.,np.linalg.norm(np.diff(pts,axis=0),axis=1).cumsum()]
    n=int(np.round(s[-1]/step))
    v=np.linspace(0.,s[-1],n+1)
    return v,CubicSpline(s,pts,bc_type='periodic')(v)
grid=[project(q) for q in (navy,red)]
def distance_check(grid,limit=3.,verbose=False):
    close=[]
    for x in range(2):
        for y in range(x,2):
            u,a=grid[x];v,b=grid[y]
            pairs=cKDTree(a).sparse_distance_matrix(cKDTree(b),limit,output_type='dict')
            seen=[]
            for (i,j),dist in sorted(pairs.items(),key=lambda t:t[1]):
                if x==y and (j<=i or u[i]+20>v[j] or u[i]+u[-1]-v[j]<20):continue
                if any((i-g)**2+(j-h)**2<120 for g,h in seen):continue
                close.append((x,i,y,j,dist))
                seen.append((i,j))
                if verbose:print('%.1f'%dist,'BR'[x],round(u[i]),'BR'[y],round(v[j]))
    return close

def loft():
    from scipy.optimize import minimize
    shapes=[[(0,11),(20,12),(94,44.6),(133,32),(178,10),(209,19),(264,30),(328,27),(357,16),(401,28),(447,23),(498,12),(540,29),(611,10),(653,22),(687,15),(718,14),(776,31),(840,12),(887,23),(929,11),(968,11)],
        [(0,11),(20,12),(92,43),(110,42),(154,12),(186,17),(245,26),(315,11),(334,13),(363,20),(399,13),(448,21),(471,17),(519,32),(550,17),(605,22),(669,26),(710,14),(781,30),(813,11),(847,11)]]
    centers=[];rings=[];ptr=0
    for (dist,coords),profile in zip(grid,shapes):
        v,h=np.array(profile).T
        centers.append(PchipInterpolator(v,h)(dist[:-1]))
        rings.extend(list(range(ptr+1,ptr+len(dist)-1))+[ptr])
        ptr+=len(dist)-1
    target=np.hstack(centers)
    coords=np.vstack([x[:-1] for _,x in grid])
    f=np.array(rings)
    g=np.argsort(f)
    ii,jj=cKDTree(coords).query_pairs(6.7,output_type='ndarray').T
    valid=jj-ii>10
    ptr=0
    for s,c in grid:
        n=len(s)-1
        valid|=(ii<ptr)&(jj>=ptr)
        valid&=~((ii>=ptr)&(ii<ptr+12)&(jj>=ptr+n-12)&(jj<ptr+n)&(ii+n-jj<10))
        ptr+=n
    i,j=ii[valid],jj[valid]
    lateral=np.linalg.norm(coords[i]-coords[j],axis=1)
    lim=np.sqrt(np.maximum(.1,6.75**2-lateral**2))
    # At one overpass all adjacent close pairs need the same separation
    # order. Otherwise a signed penalty can bake in a vertical discontinuity.
    from scipy.sparse.csgraph import connected_components
    graph=cKDTree(np.c_[i,j]).sparse_distance_matrix(cKDTree(np.c_[i,j]),2.9,output_type='coo_matrix')
    nc,labels=connected_components(graph,directed=False)
    norm=np.bincount(labels,lim)
    print(len(i),'pairs in',nc,'clusters')
    def error(h):
        follow=h[f]-h
        curv=follow-follow[g]
        # smooth position/velocity/acceleration and keep cross-track clearance.
        grade=np.sign(follow)*np.maximum(0.,abs(follow)-1.77)
        diff=(h[i]-h[j])
        delta=sign*np.minimum(0.,sign*diff-lim)
        d=h-target
        soft=.043
        result=soft*d@d+28*(curv@curv)+14*(grade@grade)+30*(delta@delta)+.04*follow@follow
        ct=30*(np.bincount(i,delta,len(h))-np.bincount(j,delta,len(h)))
        grad=soft*d+28*(curv[f]+curv[g]-2*curv)+14*(grade[g]-grade)+ct-.04*curv
        return result,2.*grad
    h=target.copy()
    rng=np.random.default_rng(301)
    for r in range(9):
        test=target if r==0 else target+gaussian_filter1d(rng.normal(0,18,size=len(h)),7)
        order=np.bincount(labels,(test[i]-test[j])*lim)/norm
        sign=np.where(order[labels]>=0.,1.,-1.)
        for k in range(11):
            test=.27*test[g]+.46*test+.27*test[f]
            diff=test[i]-test[j]
            dt=sign*np.minimum(0.,diff*sign-lim)
            test-=.024*(np.bincount(i,dt,len(h))-np.bincount(j,dt,len(h)))
        res=minimize(error,test,jac=True,bounds=[(7.6,45.3)]*len(target),method='L-BFGS-B',options={'maxiter':650,'ftol':.000000001})
        d=np.min(np.hypot(lateral,res.x[i]-res.x[j]))
        score=res.fun+max(0,5.85-d)*1150000
        if r==0 or score<best:
            h=res.x
            best=score
            print('fit',r,round(res.fun),round(d,2),'min interval',round(max(abs(h[f]-h)),2))
        if score<4227 and d>6.1 and r>=2:break
    ptr=0
    tracks=[]
    for v,c in grid:
        n=len(v)-1
        track=np.c_[c[:-1,0],h[ptr:ptr+n],c[:-1,1]]
        tracks.append(np.round(track,2).tolist())
        ptr+=n
    return tracks

tracks=loft()
trains=[t.tolist() for t in trains]
skyline=[data[28755868],data[364599223]]
def source(name,p):
    return 'export const '+name+':number[][][]='+json.dumps(p,separators=(',',':'))+'\n'
Path('src/sg/sentosaLines.ts').write_text("// Horizontal data © OpenStreetMap contributors (ODbL 1.0) • tools/geography/tracks.py\n"+source('spines',tracks)+source('trainPaths',trains)+source('cables',skyline),encoding='utf8')
