"""Losslessly deduplicate exact POSITION/NORMAL pairs and batch CAD face primitives."""
import struct,json,array,collections,pathlib,time
source=pathlib.Path('/home/artisan30/Downloads/112F.glb')
target=pathlib.Path('dist/assets/models/112F-web.glb')
raw=source.read_bytes();magic,version,total=struct.unpack_from('<4sII',raw)
assert magic==b'glTF' and version==2 and total==len(raw)
n,typ=struct.unpack_from('<II',raw,12);doc=json.loads(raw[20:20+n]);start=20+n
bn,bt=struct.unpack_from('<II',raw,start);binary=memoryview(raw)[start+8:start+8+bn]
assert not doc.get('extensionsRequired') and not doc.get('animations')
result={k:v for k,v in doc.items() if k not in ['accessors','bufferViews','buffers','meshes']}
result['asset']={**doc['asset'],'generator':'Pailot exact vertex deduplication and primitive batching'}
result.update(accessors=[],bufferViews=[],meshes=[])
output=bytearray();before=after=0

def get_accessor(index):
 a=doc['accessors'][index];v=doc['bufferViews'][a['bufferView']]
 assert 'sparse' not in a
 offset=v.get('byteOffset',0)+a.get('byteOffset',0)
 width={5126:4,5125:4,5123:2}[a['componentType']]*{'VEC3':3,'SCALAR':1}[a['type']]
 assert v.get('byteStride',width)==width
 return a,binary[offset:offset+a['count']*width]
def append(data,component,count,kind,target,minmax=None):
 while len(output)%4:output.append(0)
 offset=len(output);output.extend(data)
 v=len(result['bufferViews']);result['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':len(data),'target':target})
 a={'bufferView':v,'componentType':component,'count':count,'type':kind}
 if minmax:a.update(min=minmax[0],max=minmax[1])
 index=len(result['accessors']);result['accessors'].append(a);return index
for mi,mesh in enumerate(doc['meshes']):
 primitives=mesh['primitives'];pairs={(p['attributes']['POSITION'],p['attributes']['NORMAL']) for p in primitives};assert len(pairs)==1
 pi,ni=next(iter(pairs));pa,pos=get_accessor(pi);na,norm=get_accessor(ni);assert pa['componentType']==na['componentType']==5126 and pa['count']==na['count']
 vertices={};mapping=array.array('I');positions=bytearray();normals=bytearray()
 for i in range(pa['count']):
  pb=bytes(pos[i*12:i*12+12]);nb=bytes(norm[i*12:i*12+12]);key=pb+nb
  idx=vertices.get(key)
  if idx is None:idx=len(vertices);vertices[key]=idx;positions.extend(pb);normals.extend(nb)
  mapping.append(idx)
 pnew=append(positions,5126,len(vertices),'VEC3',34962,(pa['min'],pa['max']))
 nnew=append(normals,5126,len(vertices),'VEC3',34962)
 groups=collections.defaultdict(lambda:array.array('I'))
 for p in primitives:
  assert p.get('mode',4)==4 and set(p['attributes'])=={'POSITION','NORMAL'}
  ia,ib=get_accessor(p['indices']);indices=array.array('I' if ia['componentType']==5125 else 'H');indices.frombytes(ib)
  assert len(indices)%3==0
  groups[p.get('material',0)].extend(mapping[i] for i in indices);before+=len(indices)//3
 new=[]
 for material,indices in groups.items():
  count=len(indices);after+=count//3
  ct=5125
  if len(vertices)<65536:indices=array.array('H',indices);ct=5123
  a=append(indices.tobytes(),ct,count,'SCALAR',34963)
  new.append({'attributes':{'POSITION':pnew,'NORMAL':nnew},'indices':a,'material':material,'mode':4})
 result['meshes'].append({**{k:v for k,v in mesh.items() if k!='primitives'},'primitives':new})
 print(f'Mesh {mi}: {pa["count"]:,} → {len(vertices):,} exact vertices; {len(primitives)} → {len(new)} draw groups',flush=True)
assert before==after
result['buffers']=[{'byteLength':len(output)}]
js=json.dumps(result,separators=(',',':')).encode();js+=b' '*((-len(js))%4);output.extend(b'\0'*((-len(output))%4))
size=12+8+len(js)+8+len(output)
target.write_bytes(struct.pack('<4sII',b'glTF',2,size)+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(output),0x004e4942)+output)
report={'source_bytes':len(raw),'web_bytes':size,'triangles_before':before,'triangles_after':after,'source_primitives':sum(len(m['primitives']) for m in doc['meshes']),'web_primitives':sum(len(m['primitives']) for m in result['meshes']),'meshes':len(result['meshes']),'geometry':'Exact positions, normals, materials and triangle order within each material group retained; exact duplicate vertices merged and face primitives batched.'}
pathlib.Path('model-preparation.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
