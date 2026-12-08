(function(){
var NS='http://www.w3.org/2000/svg';
function el(n,a,p,t){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(t)e.textContent=t;if(p)p.appendChild(e);return e}
function svg(w,h,label){var s=el('svg',{viewBox:'0 0 '+w+' '+h,role:'img','aria-label':label,width:'100%'});
 var d=el('defs',{},s),m=el('marker',{id:'ar',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto-start-reverse'},d);el('path',{d:'M0 0L10 5L0 10z',fill:'#6d4aff'},m);return s}
function box(s,x,y,w,h,t,c){el('rect',{x:x,y:y,width:w,height:h,rx:10,fill:c||'#eee9ff',stroke:'#6d4aff','stroke-width':1.5},s);
 var words=t.split(' '),lines=[''],i=0;words.forEach(function(wd){if((lines[i]+' '+wd).trim().length>20){lines.push(wd);i++}else lines[i]=(lines[i]+' '+wd).trim()});
 lines.forEach(function(l,j){el('text',{x:x+w/2,y:y+h/2+4+(j-(lines.length-1)/2)*16,'text-anchor':'middle','font-size':13,'font-weight':600,fill:'#1d2238'},s,l)})}
function line(s,x1,y1,x2,y2){el('path',{d:'M'+x1+' '+y1+'L'+x2+' '+y2,stroke:'#6d4aff','stroke-width':2,fill:'none','marker-end':'url(#ar)'},s)}
// flowchart: steps wrap at 4 per row, with elbow connectors between rows
function flow(host){var steps=host.dataset.flow.split('|'),per=4,bw=170,bh=56,gx=34,gy=44,rows=Math.ceil(steps.length/per);
 var W=per*bw+(per-1)*gx+20,H=rows*bh+(rows-1)*gy+20,s=svg(W,H,host.dataset.title);
 var pos=steps.map(function(_,i){return{x:10+(i%per)*(bw+gx),y:10+Math.floor(i/per)*(bh+gy)}});
 steps.forEach(function(t,i){var p=pos[i];box(s,p.x,p.y,bw,bh,t,i===steps.length-1?'#e0f7fa':'#eee9ff');
  if(i>0){var q=pos[i-1];if(q.y===p.y)line(s,q.x+bw,q.y+bh/2,p.x,p.y+bh/2);
   else{var my=q.y+bh+gy/2;el('path',{d:'M'+(q.x+bw/2)+' '+(q.y+bh)+'V'+my+'H'+(p.x+bw/2)+'V'+p.y,stroke:'#6d4aff','stroke-width':2,fill:'none','marker-end':'url(#ar)'},s)}}});
 host.appendChild(s)}
document.querySelectorAll('[data-flow]').forEach(flow);
// architecture
var a=document.getElementById('arch');if(a){var s=svg(900,250,'Architecture diagram');
 box(s,10,95,150,60,'React browser UI');box(s,230,95,150,60,'Express REST API');box(s,230,10,150,50,'Auth + validation','#fff4d6');
 box(s,450,95,150,60,'Services (AI, storage)');box(s,700,20,180,60,'AI provider (hosted)','#e0f7fa');box(s,700,100,180,60,'Cloudinary images','#e0f7fa');box(s,450,185,150,55,'MongoDB','#e6ffe9');
 line(s,160,125,230,125);line(s,305,60,305,95);line(s,380,125,450,125);line(s,600,110,700,55);line(s,600,125,700,130);line(s,525,155,525,185);
 el('text',{x:10,y:200,'font-size':12,fill:'#5b6280'},s,'JSON over HTTPS; the AI key stays on the server.');a.appendChild(s)}
// ER
var er=document.getElementById('er');if(er){var s=svg(900,470,'ER diagram');
 var E={USER:[20,170,'USER|name, email, role, bio'],ARTWORK:[330,170,'ARTWORK|ownerId, title, imageUrl, tags'],GEN:[20,10,'GENERATION|userId, prompt, status'],LIKE:[640,10,'LIKE|userId, artworkId (unique)'],COM:[640,170,'COMMENT|userId, artworkId, text'],REP:[640,330,'REPORT|reporterId, artworkId, reason'],LOG:[330,350,'MODERATION LOG|adminId, action, target']};
 var W=200,H=84,c={};for(var k in E){var e=E[k],p=e[2].split('|');el('rect',{x:e[0],y:e[1],width:W,height:H,rx:10,fill:'#fff',stroke:'#6d4aff','stroke-width':1.5},s);
  el('rect',{x:e[0],y:e[1],width:W,height:28,rx:10,fill:'#6d4aff'},s);el('text',{x:e[0]+W/2,y:e[1]+19,'text-anchor':'middle','font-size':13,'font-weight':700,fill:'#fff'},s,p[0]);
  el('text',{x:e[0]+W/2,y:e[1]+55,'text-anchor':'middle','font-size':12,fill:'#1d2238'},s,p[1]);c[k]=e}
 function rel(a,b,t){var A=c[a],B=c[b],x1=A[0]+W/2,y1=A[1]+H/2,x2=B[0]+W/2,y2=B[1]+H/2;
  var dx=x2-x1,dy=y2-y1;if(Math.abs(dx)>Math.abs(dy)){x1+=Math.sign(dx)*W/2;x2-=Math.sign(dx)*W/2}else{y1+=Math.sign(dy)*H/2;y2-=Math.sign(dy)*H/2}
  el('path',{d:'M'+x1+' '+y1+'L'+x2+' '+y2,stroke:'#12b5c9','stroke-width':2,fill:'none'},s);el('text',{x:(x1+x2)/2,y:(y1+y2)/2-6,'text-anchor':'middle','font-size':12,fill:'#5b6280'},s,t)}
 rel('USER','ARTWORK','1 to many');rel('USER','GEN','1 to many');rel('ARTWORK','LIKE','1 to many');rel('ARTWORK','COM','1 to many');rel('ARTWORK','REP','1 to many');rel('LOG','REP','reviews');
 er.appendChild(s)}
})();
