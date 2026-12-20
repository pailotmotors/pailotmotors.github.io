"""Apply the website palette to the web copy without touching source geometry."""
from pathlib import Path
import struct,json,hashlib
p=Path('dist/assets/models/112F-web.glb');raw=p.read_bytes();length=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+length]);binary=raw[20+length:]
palette=['#167b94','#167b94','#cedee4','#326f85','#173c4b','#8dbac9','#244b5b','#125b72','#b5c9d2']
def linear(hex):
 values=[int(hex[i:i+2],16)/255 for i in (1,3,5)]
 return [v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in values]
for i,m in enumerate(doc['materials']):
 m['name']='Pailot '+('brushed metal' if i in (2,8) else 'teal finish')
 m['pbrMetallicRoughness']={'baseColorFactor':linear(palette[i])+[1],'metallicFactor':.65 if i in (2,8) else .25,'roughnessFactor':.32 if i in (2,8) else .46}
for mi in (6,7,13,15):
 for primitive in doc['meshes'][mi]['primitives']:primitive['material']=8
encoded=json.dumps(doc,separators=(',',':')).encode();encoded+=b' '*((-len(encoded))%4)
p.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(encoded)+len(binary))+struct.pack('<II',len(encoded),0x4e4f534a)+encoded+binary)
new=p.read_bytes();n=struct.unpack_from('<I',new,12)[0];assert new[20+n:]==binary
print('PASS: themed materials applied; all binary geometry bytes unchanged.')
