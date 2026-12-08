(function(){
var side=document.getElementById('side'),mb=document.getElementById('menuBtn');
mb.addEventListener('click',function(){var o=side.classList.toggle('open');mb.setAttribute('aria-expanded',o)});
side.addEventListener('click',function(e){if(e.target.tagName==='A')side.classList.remove('open')});
var links=[].slice.call(side.querySelectorAll('a')),secs=links.map(function(a){return document.querySelector(a.getAttribute('href'))});
var tt=document.getElementById('totop');
window.addEventListener('scroll',function(){tt.style.display=scrollY>600?'block':'none';var cur=0;secs.forEach(function(s,i){if(s&&s.getBoundingClientRect().top<120)cur=i});links.forEach(function(a,i){a.classList.toggle('on',i===cur)})});
tt.addEventListener('click',function(){scrollTo({top:0})});
// code viewer
var DATA=window.CODE||{};
document.querySelectorAll('.tab').forEach(function(tab){
 var key=tab.dataset.code,view=document.getElementById('viewer-'+key);
 var list=view.querySelector('.files'),pre=view.querySelector('code'),name=view.querySelector('.fname'),copy=view.querySelector('.copy');
 var files=DATA[key]||{},paths=Object.keys(files);
 if(!paths.length){list.innerHTML='<p style="padding:8px">No files loaded. Run <code>node build-code-data.js</code> (see README).</p>'}
 paths.forEach(function(p,i){var b=document.createElement('button');b.textContent=p;b.onclick=function(){show(p,b)};list.appendChild(b);if(i===0)b.dataset.first='1'});
 function show(p,b){list.querySelectorAll('button').forEach(function(x){x.classList.remove('on')});b.classList.add('on');name.textContent=p;pre.textContent=files[p]}
 tab.addEventListener('click',function(){
  var open=!view.classList.contains('open');
  document.querySelectorAll('.viewer').forEach(function(v){v.classList.remove('open')});
  document.querySelectorAll('.tab').forEach(function(t){t.setAttribute('aria-expanded','false')});
  if(open){view.classList.add('open');tab.setAttribute('aria-expanded','true');var f=list.querySelector('button');if(f&&!name.textContent)f.click()}
 });
 copy.addEventListener('click',function(){navigator.clipboard.writeText(pre.textContent).then(function(){copy.textContent='Copied';setTimeout(function(){copy.textContent='Copy code'},1500)})});
});
// copy buttons for command blocks
document.querySelectorAll('pre[data-copy]').forEach(function(p){var b=document.createElement('button');b.className='btn sm';b.style.margin='6px 0';b.textContent='Copy';b.onclick=function(){navigator.clipboard.writeText(p.innerText);b.textContent='Copied';setTimeout(function(){b.textContent='Copy'},1500)};p.parentNode.insertBefore(b,p)});
})();
