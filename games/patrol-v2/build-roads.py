"""Make a minimal game road file from an IGIO road-centerline GeoJSON export."""
from collections import defaultdict
from math import hypot
import sys, json
# Approx. local tangent plane, north remains up, all coordinates in meters.
W,S,E,N=-85.52652,39.89930,-85.51584,39.90875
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
assert len(roads)>30
print(json.dumps({'extent':[round(width,2),round(height,2)],'origin':[W,N],'roads':roads,'nodes':nodes,'links':links},separators=(',',':')))
