/**
 * If one of the app's own scripts or styles fails to load (typically in the moments
 * after a deploy), reload the page: up to 4 times in 2 minutes, waiting longer each time.
 * Inline and first in <head>, so it works even when no other script has loaded.
 */
const SCRIPT = `(function(){
var K="myfc:reloads",W=[1000,2500,5000,10000],busy=false;
function again(){
  if(busy)return;busy=true;
  var now=Date.now(),t=[];
  try{t=JSON.parse(sessionStorage.getItem(K)||"[]").filter(function(x){return now-x<120000})}catch(e){}
  if(t.length>=W.length)return;
  var wait=W[t.length];t.push(now);
  try{sessionStorage.setItem(K,JSON.stringify(t))}catch(e){return}
  setTimeout(function(){location.reload()},wait);
}
addEventListener("error",function(e){
  var n=e.target,u=n&&(n.tagName==="SCRIPT"?n.src:n.tagName==="LINK"?n.href:"");
  if(u&&u.indexOf(location.origin+"/_next/static/")===0)again();
},true);
addEventListener("load",function(){
  document.querySelectorAll('link[rel="stylesheet"][href*="/_next/static/"]').forEach(function(l){if(!l.sheet)again()});
});
})();`;

export function ReloadOnMissingFile() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
