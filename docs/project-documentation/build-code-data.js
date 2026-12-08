// Usage: node build-code-data.js /path/to/ai-art-gallery
// Reads the real project and writes js/code-data.js with every source file (backend = server/, frontend = client/).
const fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||'./ai-art-gallery');
const skip=new Set(['node_modules','dist','build','.git','coverage','playwright-report','uploads']);
const ext=/\.(js|jsx|json|css|html|md|env\.example|yml|yaml|cjs|mjs)$/i;
function walk(dir,base,out){for(const n of fs.readdirSync(dir)){if(skip.has(n)||n==='package-lock.json'||n==='.env')continue;
 const f=path.join(dir,n),s=fs.statSync(f);
 if(s.isDirectory())walk(f,base,out);else if(ext.test(n)||n==='.gitignore'||n==='.env.example')out[path.relative(root,f)]=fs.readFileSync(f,'utf8');}return out}
const data={backend:walk(path.join(root,'server'),root,{}),frontend:walk(path.join(root,'client'),root,{})};
fs.writeFileSync(path.join(__dirname,'js','code-data.js'),'window.CODE='+JSON.stringify(data)+';');
console.log('Backend files:',Object.keys(data.backend).length,'Frontend files:',Object.keys(data.frontend).length);
