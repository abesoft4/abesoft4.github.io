const p=window.PROFILE;
const el=(name,text,cls)=>{const e=document.createElement(name);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const list=document.querySelector('#publication-list'),search=document.querySelector('#pub-search'),status=document.querySelector('#orcid-status');
let publications=p.publications.slice();let source='selected';
function validHttpUrl(value){try{const u=new URL(value);return u.protocol==='https:'||u.protocol==='http:'?u.href:''}catch{return ''}}
function parseOrcidWorks(data){
  if(!data||!Array.isArray(data.group))throw new Error('Unexpected ORCID response');
  return data.group.map(group=>{
    const summaries=group['work-summary']; if(!Array.isArray(summaries)||!summaries.length)return null;
    const work=summaries[0], title=work.title?.title?.value;
    if(!title)return null;
    const ids=work['external-ids']?.['external-id']||[];
    const doi=ids.find(x=>(x['external-id-type']||'').toLowerCase()==='doi' && (x['external-id-value']||'').trim());
    const rawDoi=(doi?.['external-id-value']||'').trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i,'');
    const putCode=work['put-code'];
    const orcidUrl=putCode?`https://orcid.org/0000-0001-7694-1577/work/${encodeURIComponent(putCode)}`:p.orcid;
    const url=rawDoi?`https://doi.org/${encodeURI(rawDoi)}`:(validHttpUrl(work.url?.value)||orcidUrl);
    return {title,year:work['publication-date']?.year?.value||'Date not specified',authors:'',venue:work['journal-title']?.value||'',area:(work.type||'work').replace(/-/g,' '),url};
  }).filter(Boolean).sort((a,b)=>(parseInt(b.year)||0)-(parseInt(a.year)||0)||a.title.localeCompare(b.title));
}
function renderPublications(){
  list.replaceChildren();const q=search.value.trim().toLowerCase();
  const matches=publications.filter(x=>[x.title,x.authors,x.venue,x.year,x.area].join(' ').toLowerCase().includes(q));
  document.querySelector('#pub-count').textContent=`${matches.length} ${source==='orcid'?'publications and ORCID works':'selected publications'}`;
  if(!matches.length){list.append(el('p',q?'No works match your search.':source==='orcid'?'No public works were returned by ORCID.':'No selected publications are available.','empty'));return}
  for(const item of matches){const article=el('article',null,'pub-row'),year=el('div',item.year,'pub-year'),info=el('div');info.append(el('h3',item.title));if(item.authors)info.append(el('p',item.authors));if(item.venue)info.append(el('p',item.venue,'venue'));if(item.area)info.append(el('p',item.area,'work-type'));const link=el('a',source==='orcid'?'View work ↗':'View publication ↗','pub-link');link.href=validHttpUrl(item.url)||p.orcid;link.target='_blank';link.rel='noopener noreferrer';article.append(year,info,link);list.append(article)}
}
async function loadOrcid(){
 try{const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),12000);let response;try{response=await fetch('https://pub.orcid.org/v3.0/0000-0001-7694-1577/works',{headers:{Accept:'application/vnd.orcid+json'},signal:controller.signal});}finally{clearTimeout(timer)}if(!response.ok)throw new Error('ORCID request failed');const data=await response.json();const works=parseOrcidWorks(data);const key=x=>(x.doi||x.url||'').toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//,'').replace(/\/$/,'');const titleKey=x=>x.title.toLowerCase().replace(/[^a-z0-9]/g,'');const known=new Set(p.publications.map(key));const titles=new Set(p.publications.map(titleKey));const extra=works.filter(x=>!known.has(key(x))&&!titles.has(titleKey(x)));publications=[...p.publications,...extra].sort((a,b)=>(parseInt(b.year)||0)-(parseInt(a.year)||0));source='orcid';status.textContent='Selected publications plus public works from ORCID. Private ORCID records are not shown.';renderPublications();}
 catch{source='selected';status.textContent='Showing selected publications. Additional ORCID works are temporarily unavailable; open the ORCID or Google Scholar link for the wider list.';renderPublications();}
}
search.addEventListener('input',renderPublications);renderPublications();loadOrcid();
const courses=document.querySelector('#course-list');p.courses.forEach((c,i)=>{const a=el('article');a.append(el('span',String(i+1).padStart(2,'0'),'course-num'),el('h3',c.name),el('p',c.description));courses.append(a)});
const team=document.querySelector('#team-list');p.team.forEach(m=>{const a=el('article',null,'member');a.append(el('h3',m.name),el('p',m.role));team.append(a)});
const positions=document.querySelector('#position-list');if(!p.positions.length)positions.append(el('p','Current openings are not listed here. Please contact me to discuss opportunities.','position-empty'));else p.positions.forEach(x=>{const a=el('article',null,'position'),h=el('h3',x.title),desc=el('p',x.description);a.append(h,desc);if(x.deadline)a.append(el('p','Deadline: '+x.deadline));if(x.url){const link=el('a','Position details ↗');link.href=x.url;link.rel='noopener noreferrer';a.append(link)}positions.append(a)});
const menu=document.querySelector('.menu');menu.addEventListener('click',()=>{const expanded=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!expanded));document.querySelector('nav').classList.toggle('open',!expanded)});document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>{document.querySelector('nav').classList.remove('open');menu.setAttribute('aria-expanded','false')}));
