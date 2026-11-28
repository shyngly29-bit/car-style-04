import fs from 'fs';
const b=fs.readFileSync(process.argv[2]);
const len=b.readUInt32LE(12);const j=JSON.parse(b.slice(20,20+len).toString());
const pr=(i,d)=>{const n=j.nodes[i];const m=n.mesh!=null?j.meshes[n.mesh].primitives.map(p=>j.materials[p.material]?.name).join(','):'';console.log(' '.repeat(d*2)+n.name+(m?' ['+m+']':'')+(n.translation?' t='+n.translation.map(v=>v.toFixed(2)):'')+(n.rotation?' r':''));(n.children||[]).forEach(c=>pr(c,d+1))};
j.scenes[0].nodes.forEach(i=>pr(i,0));
console.log('MATERIALS');j.materials.forEach((m,i)=>console.log(i,m.name,JSON.stringify(m.pbrMetallicRoughness?.baseColorFactor||''),Object.keys(m.extensions||{}).join(',')));
console.log('IMAGES',j.images.map(i=>i.name+':'+i.mimeType).join(' | '));
console.log('EXT',j.extensionsUsed, JSON.stringify(j.extensions?.KHR_materials_variants));
