#!/usr/bin/env python3
# Crop one delivery-area tile of the NYC 3-D Building Model (CityGML, EPSG:2263 feet) to the buildings
# within R feet of the Empire State Building. Streams the 600 MB file; stdlib only.
#   python3 -I scripts/city/crop_citygml.py DA12_3D_Buildings_Merged.gml crop.json 4500
# Getting the tile without the whole 874 MB zip: see docs/art-direction/spatial-new-york.md.
import re,sys,json
src,dst=sys.argv[1],sys.argv[2]
CX,CY,R=988700.,211950.,float(sys.argv[3]) if len(sys.argv)>3 else 4500.
out=[];cur=None;surf=None;inpos=False;buf=[]
bin_next=False
with open(src,'r') as f:
  for line in f:
    if '<bldg:Building ' in line or '<bldg:BuildingPart ' in line:
      if cur is not None and cur['s']: pass
      cur={'bin':None,'s':[]};out.append(cur);continue
    if cur is None: continue
    if 'name="BIN"' in line: bin_next=True;continue
    if bin_next:
      m=re.search(r'<gen:value>(\d+)</gen:value>',line)
      if m and cur['bin'] is None: cur['bin']=m.group(1)
      bin_next=False;continue
    m=re.search(r'<bldg:(Ground|Roof|Wall)Surface',line)
    if m: surf=m.group(1)[0];continue
    if '<gml:posList' in line:
      s=line.split('>',1)[1]
      if '</gml:posList>' in s:
        cur['s'].append((surf,s.split('<',1)[0]))
      else: inpos=True;buf=[s]
      continue
    if inpos:
      if '</gml:posList>' in line: buf.append(line.split('<',1)[0]);cur['s'].append((surf,' '.join(buf)));inpos=False
      else: buf.append(line)
kept=[]
for b in out:
  if not b['s']: continue
  v=b['s'][0][1].split()
  x,y=float(v[0]),float(v[1])
  if abs(x-CX)>R or abs(y-CY)>R: continue
  kept.append({'bin':b['bin'],'s':[[t,[round(float(q),2) for q in p.split()]] for t,p in b['s']]})
json.dump(kept,open(dst,'w'))
print(len(out),'buildings;',len(kept),'kept')
