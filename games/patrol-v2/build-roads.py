"""Make a minimal game road file from an IGIO road-centerline GeoJSON export."""

from math import hypot
import sys, json
# Approx. local tangent plane, north remains up, all coordinates in meters.
W,S,E,N=-85.53020,39.89880,-85.51360,39.91045
X,Y=85398.0,111320.0
width,height=(E-W)*X,(N-S)*Y
def project(pair):
    lon,lat=pair; return ((lon-W)*X,(N-lat)*Y)
def clip(a,b):
    x,y=a; dx,dy=b[0]-x,b[1]-y; lo,hi=0.,1.
    for p,q in [(-dx,x),(dx,width-x),(-dy,y),(dy,height-y)]:
        if abs(p)<1e-9:
            if q<0:return
        else:
            r=q/p
            if p<0:lo=max(lo,r)
            else:hi=min(hi,r)
            if lo>hi:return
    return ((x+dx*lo,y+dy*lo),(x+dx*hi,y+dy*hi))
raw=json.load(open(sys.argv[1]))
roads=[]; nodes=[]; links=[]; seen=set()
def node(p):
    i=min(range(len(nodes)),key=lambda i:hypot(p[0]-nodes[i][0],p[1]-nodes[i][1]),default=-1)
    if i>=0 and hypot(p[0]-nodes[i][0],p[1]-nodes[i][1])<=1.2: return i
    nodes.append([round(p[0],2),round(p[1],2)]);return len(nodes)-1
for f in sorted(raw['features'],key=lambda f:f['properties']['objectid']):
    p,g=f['properties'],f['geometry']
    name=(p.get('geofulladdress') or p.get('st_name') or '').title()
    if not name or 'Ramp' in name: continue
    roadid=len(roads); major='State Road' in name or 'Main St' in name or 'Kennard Rd' in name
    parts=[]; added=[]
    for line in [g['coordinates']] if g['type']=='LineString' else g['coordinates']:
        part=[]
        for a,b in zip(line,line[1:]):
            pair=clip(project(a),project(b))
            if not pair: continue
            u,v=map(node,pair)
            if u==v: continue
            if not part or part[-1]!=u:
                if len(part)>1: parts.append(part)
                part=[u,v]
            else:part.append(v)
            match=(min(u,v),max(u,v))
            if match not in seen:
                links.append([u,v,roadid]);seen.add(match)
        if len(part)>1: parts.append(part)
    if parts:roads.append({'name':name,'major':major,'paths':parts})
# These are local intersection repairs, not global snapping. The county
# layer ends Vine on SR 234 and resumes it at Madison without the short
# connector shown on INDOT's Kennard map. Railroad's tie to Vine is also
# named in the Town's 2027 resurfacing notice.
def near_vertex(name,xy,max_distance=3):
    ids={n for r in roads if r['name']==name for path in r['paths'] for n in path}
    best=min(ids,key=lambda n:hypot(nodes[n][0]-xy[0],nodes[n][1]-xy[1]))
    assert hypot(nodes[best][0]-xy[0],nodes[best][1]-xy[1])<max_distance,(name,xy)
    return best

def split_at(name, n, max_distance):
    p=nodes[n]; best=None
    for i,r in enumerate(roads):
        if r['name']!=name:continue
        for path in r['paths']:
            for j,(u,v) in enumerate(zip(path,path[1:])):
                if n in (u,v):return
                a,b=nodes[u],nodes[v];dx,dy=b[0]-a[0],b[1]-a[1]
                t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)
                if not 0<t<1:continue
                d=hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
                if best is None or d<best[0]:best=(d,i,path,j,u,v)
    assert best and best[0]<=max_distance,(name,n,best)
    _,i,path,j,u,v=best
    path.insert(j+1,n)
    old=next(k for k,(a,b,rid) in enumerate(links) if rid==i and {a,b}=={u,v})
    links[old:old+1]=[[u,n,i],[n,v,i]]

vine_n=near_vertex('S Vine St',(801.46,886.59))
vine_s=near_vertex('S Vine St',(802.49,904.87))
split_at('W State Road 234',vine_n,2.0)
i=next(i for i,r in enumerate(roads) if r['name']=='S Vine St' and any(vine_s==p[0] for p in r['paths']))
next(p for p in roads[i]['paths'] if p[0]==vine_s).insert(0,vine_n)
links.append([vine_n,vine_s,i])
rr=near_vertex('Railroad St',(801.16,920.67))
split_at('S Vine St',rr,2.0)

assert len(roads)>30
print(json.dumps({'extent':[round(width,2),round(height,2)],'origin':[W,N],'roads':roads,'nodes':nodes,'links':links},separators=(',',':')))
