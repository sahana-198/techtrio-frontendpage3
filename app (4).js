"use strict";
/* Fund MyFuture - single-page frontend for the Flask scholarship API (no build step). */
const CATEGORIES=["General","OBC","SC","ST","EWS","Minority"],GENDERS=["Male","Female","Other"],
LEVELS=["School","Undergraduate","Postgraduate","Diploma","PhD"],
DOCS=["marksheet","income_certificate","caste_certificate","id_proof","bonafide_certificate","disability_certificate","photo","other"],
STATUSES=["Submitted","Under Review","Approved","Rejected","Withdrawn"];
const $=s=>document.querySelector(s);
let user=null;

/* ---------- helpers ---------- */
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>n==null?"-":"₹"+Number(n).toLocaleString("en-IN",{maximumFractionDigits:0});
const label=s=>String(s||"").replace(/_/g," ").replace(/^./,c=>c.toUpperCase()).replace(/\bId\b/g,"ID");
const date=s=>s?new Date(s).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"-";
const badge=(s,cls)=>`<span class="badge b-${esc(String(cls||s).replace(/ /g,"_"))}">${esc(label(s))}</span>`;
const opts=(list,sel,blank)=>(blank?`<option value="">${blank}</option>`:"")+list.map(o=>`<option ${o===sel?"selected":""}>${esc(o)}</option>`).join("");
function toast(msg,err){const t=$("#toast");t.textContent=msg;t.className="show"+(err?" err":"");clearTimeout(toast.t);toast.t=setTimeout(()=>t.className="",3200)}
async function api(method,url,body,form){
  const o={method,credentials:"same-origin",headers:{}};
  if(form)o.body=form;else if(body!==undefined){o.headers["Content-Type"]="application/json";o.body=JSON.stringify(body)}
  let r;try{r=await fetch(url,o)}catch(e){const x=new Error("Cannot reach the server. Is the Flask backend running?");x.status=0;throw x}
  let d={};try{d=await r.json()}catch(e){d={error:r.ok?"":"Server returned "+r.status+" "+(r.statusText||"")+" for "+method+" "+url+(r.status===404||r.status===405?" (API route missing - are you opening this through Flask?)":r.status>=500?" (server error - check the Flask terminal)":"")}}
  if(r.status===401&&user){user=null;location.hash="#/login"}
  if(!r.ok){const e=new Error(d.error||"Request failed");e.data=d;e.status=r.status;throw e}
  return d;
}
const get=u=>api("GET",u),post=(u,b)=>api("POST",u,b||{}),put=(u,b)=>api("PUT",u,b),del=u=>api("DELETE",u);
async function act(fn,okMsg){try{const r=await fn();if(okMsg)toast(okMsg);return r}catch(e){toast(e.message+(e.data&&e.data.blockers?": "+e.data.blockers.join("; "):""),true);return null}}
const view=html=>{$("#app").innerHTML=html};
function openModal(html){$("#modal-root").innerHTML=`<div class="overlay" data-act="closemodal"><div class="modal" onclick="event.stopPropagation()">${html}</div></div>`}
const closeModal=()=>$("#modal-root").innerHTML="";
const reasons=r=>r&&r.length?`<ul class="reasons">${r.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"";
const field=(id,lbl,val,type="text",extra="")=>`<div><label for="${id}">${lbl}</label><input id="${id}" type="${type}" value="${esc(val??"")}" ${extra}></div>`;
const val=id=>{const e=document.getElementById(id);return e?e.value.trim():""};
const checks=(name,list,sel)=>`<div class="chips">${list.map(o=>`<label class="chk"><input type="checkbox" name="${name}" value="${esc(o)}" ${sel.includes(o)?"checked":""}>${esc(o)}</label>`).join("")}</div>`;
const picked=name=>[...document.querySelectorAll(`input[name="${name}"]:checked`)].map(e=>e.value);

/* ---------- layout ---------- */
const BRAND="Fund MyFuture";
const TAGLINE="From Financial Hurdles to Future Builders.";
/* Official logo: the uploaded image file, used as-is (logo.jpeg, 1536x1024) */
const logoImg=()=>`<span class="logo-box"><img src="logo.jpeg" width="1536" height="1024" alt="Fund MyFuture – Official Logo"></span>`;
const ICON={home:'<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',app:'<path d="M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9"/>',doc:'<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',check:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'};
const ico=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const initials=n=>String(n||"?").trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase();
function shell(active,body){
  const st=[["#/home","Recommended","home"],["#/scholarships","Scholarships","list"],["#/applications","My Applications","app"],["#/documents","Documents","doc"],["#/profile","Profile","user"]];
  const ad=[["#/admin","Dashboard","chart"],["#/admin/scholarships","Scholarships","list"],["#/admin/documents","Verify Documents","check"],["#/admin/applications","Applications","app"]];
  const links=(user.role==="admin"?ad:st).map(([h,t,i])=>`<a href="${h}" class="${active===h?"on":""}" ${active===h?'aria-current="page"':""}>${ico(i)}${t}</a>`).join("");
  view(`<div class="layout"><aside class="side"><a class="brandlogo" href="#/" aria-label="${BRAND} home">${logoImg()}</a><nav aria-label="Main">${links}</nav><span class="sp"></span>
  <div class="me"><span class="av">${esc(initials(user.name))}</span><div><b>${esc(user.name)}</b><small>${esc(user.role)}</small></div><a href="#" data-act="logout">Log out</a></div></aside><main>${body}<footer class="site-foot"><b>${BRAND}</b> &middot; ${TAGLINE} &copy; ${new Date().getFullYear()}</footer></main></div>`);
  window.scrollTo(0,0);
}

/* ---------- auth ---------- */
function authPage(mode){
  const reg=mode==="register";
  view(`<div class="auth-wrap"><section class="auth-art"><svg class="doodles" viewBox="0 0 800 900" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
   <g transform="translate(560 60) scale(1.6)"><path d="M40 8L4 24l36 16 36-16z"/><path d="M18 31v16c0 5 10 9 22 9s22-4 22-9V31"/><path d="M76 24v22"/></g>
   <g transform="translate(40 660) scale(1.5)"><path d="M6 14c14-6 28-6 40 2 12-8 26-8 40-2v52c-14-6-28-6-40 2-12-8-26-8-40-2z"/><path d="M46 16v52"/></g>
   <g transform="translate(600 480) scale(1.4)"><path d="M30 6a22 22 0 0 0-12 40v10h24V46A22 22 0 0 0 30 6z"/><path d="M20 64h20M23 72h14"/></g>
   <g transform="translate(60 70) rotate(-35 40 40) scale(1.3)"><path d="M10 54L50 14l12 12-40 40-16 4z"/><path d="M44 20l12 12"/></g>
   <g transform="translate(520 720) scale(1.3)"><ellipse cx="50" cy="50" rx="46" ry="16"/><ellipse cx="50" cy="50" rx="46" ry="16" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="46" ry="16" transform="rotate(120 50 50)"/><circle cx="50" cy="50" r="4"/></g>
   <g transform="translate(270 770) scale(1.2)"><circle cx="40" cy="40" r="36"/><circle cx="40" cy="40" r="28"/><path d="M28 28h24M28 36h24M28 28h10a8 8 0 010 16H28l18 16"/></g>
   <g transform="translate(300 40)"><path d="M10 40h56M10 22h56M10 58h56M22 10v56M44 10v56" stroke-dasharray="2 8"/></g>
   <text x="610" y="330" font-size="34" fill="currentColor" stroke="none" font-family="Outfit,sans-serif">E = mc²</text>
   <text x="90" y="440" font-size="42" fill="currentColor" stroke="none" font-family="Outfit,sans-serif">∑ π √x</text>
   <text x="300" y="880" font-size="28" fill="currentColor" stroke="none" font-family="Outfit,sans-serif">A+  ✓  2027</text></svg>
   <div class="logo-card">${logoImg()}</div>
   <div class="glass"><h1>From Financial Hurdles<span>to Future Builders.</span></h1>
   <p>Build your profile once. ${BRAND} matches you with scholarships you qualify for, lists the documents to upload, and tracks every application until the decision.</p>
   <div class="pills"><span>Eligibility check</span><span>Smart matches</span><span>Application tracking</span></div></div>
   <p class="tag">${BRAND} &middot; Scholarship eligibility and application management</p></section>
  <section class="auth-form"><div class="auth card"><h2>${reg?"Create your account":"Welcome back"}</h2><p class="sub">${reg?"Start matching with scholarships in minutes.":"Sign in to see your matches and applications."}</p>
  <div class="tabs"><a href="#/login" class="${reg?"":"on"}">Sign in</a><a href="#/register" class="${reg?"on":""}">Register</a></div>
  <form id="authform">${reg?field("a_name","Full name",""):""}${field("a_email","Email","","email")}${field("a_pw","Password (min 8 characters)","","password")}
  ${reg?field("a_pw2","Confirm password","","password"):""}<div id="autherr" class="alert a-bad" style="display:none;margin-top:12px" role="alert"></div>
  <button class="btn p" style="width:100%;margin-top:16px;padding:11px">${reg?"Create account":"Sign in"}</button></form></div><p class="auth-foot"><b>${BRAND}</b> &middot; ${TAGLINE}</p></section></div>`);
  $("#authform").onsubmit=async e=>{
    e.preventDefault();const box=$("#autherr");box.style.display="none";
    try{
      if(reg){if(val("a_pw")!==val("a_pw2"))throw new Error("Passwords do not match");
        await post("/api/register",{name:val("a_name"),email:val("a_email"),password:$("#a_pw").value})}
      await post("/api/login",{email:val("a_email"),password:$("#a_pw").value});
      await loadUser();location.hash=user.role==="admin"?"#/admin":(reg?"#/profile":"#/home");
    }catch(err){box.textContent=err.message;box.style.display="block"}
  };
}
async function loadUser(){try{user=await get("/api/me")}catch(e){user=null}}

/* ---------- student: recommendations ---------- */
async function pageHome(sort="match"){
  const [rec,sum]=await Promise.all([get("/api/matching/recommendations"),get("/api/applications/summary")]);
  const docs=await get("/api/recommendations");
  const by=sum.by_status||{};
  const list=[...docs].sort((a,b)=>sort==="amount"?(b.amount||0)-(a.amount||0):sort==="deadline"?(a.days_left??9e9)-(b.days_left??9e9):b.match_score-a.match_score);
  const total=docs.reduce((t,d)=>t+(+d.amount||0),0);
  const cards=list.map(s=>{const dc=s.days_left!=null&&s.days_left<0?"late":s.closing_soon?"soon":"";
   return `<article class="card sch ${s.closing_soon?"soon":""}"><div class="sch-top"><div class="amt">${money(s.amount)}<small>per award</small></div>
   <div class="ring" style="--p:${+s.match_score||0}" role="img" aria-label="${s.match_score}% match"><b>${s.match_score}%</b></div></div>
   <h3>${esc(s.name)}</h3><div class="muted">${esc(s.provider||"")}</div>
   <div class="dl ${dc}"><i></i>Closes ${date(s.deadline)}${s.days_left!=null?` &middot; <b>${s.days_left} days left</b>`:""}</div>
   <div class="chips" style="margin-top:6px">${(s.required_docs||[]).map(d=>`<span class="chip">${label(d)}</span>`).join("")||'<span class="muted">No documents required</span>'}</div>
   <div class="foot"><span class="muted">${(s.required_docs||[]).length} document${(s.required_docs||[]).length===1?"":"s"} needed</span><a class="btn p sm" href="#/scholarship/${s.scholarship_id}">View and apply</a></div></article>`}).join("");
  const need=rec.needs_profile_info.length?`<div class="card" style="margin-top:18px"><h2>Complete your profile to unlock ${rec.needs_profile_info.length} more</h2>
   ${rec.needs_profile_info.map(n=>`<div style="margin:8px 0"><b>${esc(n.name)}</b>${reasons(n.reasons)}</div>`).join("")}</div>`:"";
  const tab=(k,t)=>`<a class="${sort===k?"on":""}" data-act="sortrec" data-id="${k}">${t}</a>`;
  shell("#/home",`<div class="hero"><div><h1>Hello, ${esc(user.name.split(" ")[0])}</h1><p>${docs.length} of ${rec.total_open_scholarships} open scholarship${rec.total_open_scholarships===1?"":"s"} match your profile. Start with the highest match.</p></div>
  <div class="big">${money(total)}<small>available across your matches</small></div></div>
  ${rec.profile_complete?"":`<div class="alert a-warn">Your profile is missing: <b>${rec.missing_profile_fields.map(esc).join(", ")}</b>. <a href="#/profile">Complete it</a> for accurate matches.</div>`}
  <div class="grid g3">${[["Total",sum.total,""],["In progress",(by["Submitted"]||0)+(by["Under Review"]||0),"s-warn"],["Approved",by["Approved"]||0,"s-ok"],["Rejected",by["Rejected"]||0,"s-bad"]]
   .map(([k,v,c])=>`<div class="card stat ${c}"><b>${v}</b><span>${k} applications</span></div>`).join("")}</div>
  <div class="sec"><h2>Recommended for you</h2><div class="seg" role="tablist" aria-label="Sort">${tab("match","Best match")}${tab("amount","Highest amount")}${tab("deadline","Closing soon")}</div></div>
  ${docs.length?`<div class="grid gc">${cards}</div>`:`<div class="card empty">No new matches right now. Update your marks, income and category in <a href="#/profile">your profile</a>.</div>`}${need}`);
}

/* ---------- student: browse + detail ---------- */
async function pageScholarships(q=""){
  const [list,all]=await Promise.all([get("/api/scholarships"+(q?"?q="+encodeURIComponent(q):"")),get("/api/matching/all")]);
  const m={};all.forEach(a=>m[a.scholarship_id]=a);
  const rows=list.map(s=>{const a=m[s.id]||{};return `<tr><td><a href="#/scholarship/${s.id}"><b>${esc(s.name)}</b></a><div class="muted">${esc(s.provider||"")}</div></td>
   <td>${money(s.amount)}</td><td>${date(s.deadline)}</td>
   <td>${a.application_status?badge(a.application_status):badge(a.status||"unknown",a.status)}${a.eligible&&!a.application_status?` <span class="score">${a.score}%</span>`:""}</td></tr>`}).join("");
  shell("#/scholarships",`<h1>Browse scholarships</h1><div class="card"><form id="sform" class="row"><input id="q" placeholder="Search by name, provider or description" value="${esc(q)}" style="flex:1;min-width:220px"><button class="btn p">Search</button></form></div>
  <div class="card tw">${list.length?`<table><tr><th>Scholarship</th><th>Amount</th><th>Deadline</th><th>Your status</th></tr>${rows}</table>`:'<div class="empty">No scholarships found.</div>'}</div>`);
  $("#sform").onsubmit=e=>{e.preventDefault();pageScholarships(val("q"))};
}
async function pageScholarship(id){
  const [d,chk,rd,cl]=await Promise.all([get("/api/scholarships/"+id),get("/api/eligibility/check/"+id),get("/api/applications/"+id+"/readiness"),get("/api/documents/checklist/"+id)]);
  const s=d.scholarship,c=d.criteria;
  const crit=c?[c.min_percentage!=null&&`Minimum ${c.min_percentage}% marks`,c.max_family_income!=null&&`Family income up to ${money(c.max_family_income)}`,
    (c.min_age!=null||c.max_age!=null)&&`Age ${c.min_age??"any"} to ${c.max_age??"any"}`,c.allowed_categories&&`Category: ${c.allowed_categories.split(",").join(", ")}`,
    c.allowed_genders&&`Gender: ${c.allowed_genders}`,c.allowed_levels&&`Level: ${c.allowed_levels.split(",").join(", ")}`,c.allowed_states&&`State: ${c.allowed_states}`,c.requires_disability&&"Only for students with disability"].filter(Boolean):[];
  shell("#/scholarships",`<a href="#/scholarships">&larr; All scholarships</a>
  <div class="card" style="margin-top:10px"><div class="spread"><div><h1>${esc(s.name)}</h1><div class="muted">${esc(s.provider||"")}</div></div><div class="right"><div style="font-size:1.5rem;font-weight:700">${money(s.amount)}</div><div class="muted">Deadline ${date(s.deadline)}</div></div></div>
   <p>${esc(s.description||"")}</p></div>
  <div class="grid g2"><div class="card"><h2>Eligibility criteria</h2>${crit.length?`<ul class="reasons">${crit.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"<p class='muted'>Open to all students.</p>"}</div>
  <div class="card"><h2>Your eligibility ${badge(chk.status,chk.status)}</h2>${chk.eligible?`<div class="muted">Match score</div><div class="bar"><i style="width:${chk.score}%"></i></div><b>${chk.score}%</b>`:""}${reasons(chk.reasons)}
   ${chk.status==="incomplete_profile"?'<p><a href="#/profile">Complete your profile</a></p>':""}</div></div>
  <div class="card"><h2>Required documents</h2>${cl.length?`<table><tr><th>Document</th><th>Status</th><th></th></tr>${cl.map(i=>`<tr><td>${label(i.doc_type)}</td>
   <td>${badge(i.uploaded?i.status:"Missing")}${i.remarks?`<div class="muted">${esc(i.remarks)}</div>`:""}</td><td>${!i.uploaded||i.status==="Rejected"?'<a href="#/documents">Upload</a>':""}</td></tr>`).join("")}</table>`:'<p class="muted">No documents required.</p>'}</div>
  <div class="card"><h2>Apply</h2>${rd.already_applied?`<div class="alert a-info">You have already applied. <a href="#/applications">Track it</a></div>`
   :rd.can_submit?`<div class="alert a-ok">You are ready to apply.</div><button class="btn p" data-act="apply" data-id="${id}">Submit application</button>`
   :`<div class="alert a-warn">You can't submit yet.</div>${reasons(!rd.open||!rd.eligible?rd.reasons:[])}${rd.missing_documents.length?reasons(rd.missing_documents.map(x=>"Upload/replace: "+label(x))):""}<button class="btn" disabled>Submit application</button>`}</div>`);
}

/* ---------- student: profile ---------- */
async function pageProfile(){
  const [p,a]=await Promise.all([get("/api/profile/personal"),get("/api/profile/academic")]);
  shell("#/profile",`<h1>My profile</h1><p class="muted">These details drive eligibility checking and recommendations.</p>
  <div class="card"><h2>Personal information</h2><form id="pform"><div class="form2">${field("p_full","Full name",p.full_name||user.name)}${field("p_dob","Date of birth",p.dob,"date")}
   <div><label>Gender</label><select id="p_gender">${opts(GENDERS,p.gender,"Select")}</select></div><div><label>Category</label><select id="p_cat">${opts(CATEGORIES,p.category,"Select")}</select></div>
   ${field("p_phone","Phone",p.phone)}${field("p_state","State",p.state)}${field("p_inc","Annual family income (₹)",p.family_income,"number",'min="0"')}</div>
   <label>Address</label><textarea id="p_addr" rows="2">${esc(p.address||"")}</textarea>
   <label class="chk"><input type="checkbox" id="p_dis" ${p.has_disability?"checked":""}>I have a disability</label><button class="btn p">Save personal info</button></form></div>
  <div class="card"><h2>Academic information</h2><form id="aform"><div class="form2"><div><label>Education level</label><select id="a_lvl">${opts(LEVELS,a.education_level,"Select")}</select></div>
   ${field("a_inst","Institution",a.institution)}${field("a_course","Course",a.course)}${field("a_year","Current year",a.current_year,"number",'min="1"')}
   ${field("a_pct","Percentage / marks (%)",a.percentage,"number",'min="0" max="100" step="0.01"')}</div><button class="btn p" style="margin-top:12px">Save academic info</button></form></div>`);
  $("#pform").onsubmit=async e=>{e.preventDefault();await act(()=>put("/api/profile/personal",{full_name:val("p_full"),dob:val("p_dob"),gender:val("p_gender"),category:val("p_cat"),
    phone:val("p_phone"),state:val("p_state"),family_income:val("p_inc"),address:$("#p_addr").value,has_disability:$("#p_dis").checked}),"Personal info saved")};
  $("#aform").onsubmit=async e=>{e.preventDefault();await act(()=>put("/api/profile/academic",{education_level:val("a_lvl"),institution:val("a_inst"),course:val("a_course"),
    current_year:val("a_year"),percentage:val("a_pct")}),"Academic info saved")};
}

/* ---------- student: documents ---------- */
async function pageDocuments(){
  const docs=await get("/api/documents");
  shell("#/documents",`<h1>My documents</h1><p class="muted">PDF, PNG or JPG, up to 2 MB. Uploading the same type again replaces the old file and resets it to Pending.</p>
  <div class="card"><h2>Upload a document</h2><form id="uform" class="row"><select id="u_type" style="max-width:240px">${DOCS.map(d=>`<option value="${d}">${label(d)}</option>`).join("")}</select>
   <input type="file" id="u_file" accept=".pdf,.png,.jpg,.jpeg" style="flex:1;min-width:200px"><button class="btn p">Upload</button></form></div>
  <div class="card tw">${docs.length?`<table><tr><th>Type</th><th>File</th><th>Status</th><th>Uploaded</th><th></th></tr>${docs.map(d=>`<tr><td>${label(d.doc_type)}</td><td>${esc(d.filename)}</td>
   <td>${badge(d.status)}${d.remarks?`<div class="muted">${esc(d.remarks)}</div>`:""}</td><td>${date(d.uploaded_at)}</td>
   <td class="right"><a class="btn sm" href="/api/documents/${d.id}/download">Download</a> <button class="btn sm bad" data-act="deldoc" data-id="${d.id}">Delete</button></td></tr>`).join("")}</table>`:'<div class="empty">No documents uploaded yet.</div>'}</div>`);
  $("#uform").onsubmit=async e=>{e.preventDefault();const f=$("#u_file").files[0];if(!f)return toast("Choose a file first",true);
    if(f.size>2*1024*1024)return toast("File exceeds the 2 MB limit",true);
    const fd=new FormData();fd.append("doc_type",val("u_type"));fd.append("file",f);
    if(await act(()=>api("POST","/api/documents",undefined,fd),"Uploaded - awaiting verification"))pageDocuments()};
}

/* ---------- student: applications ---------- */
async function pageApplications(){
  const apps=await get("/api/applications");
  shell("#/applications",`<h1>My applications</h1><div class="card tw">${apps.length?`<table><tr><th>Scholarship</th><th>Amount</th><th>Status</th><th>Submitted</th><th>Updated</th><th></th></tr>
  ${apps.map(a=>`<tr><td><b>${esc(a.scholarship)}</b>${a.remarks?`<div class="muted">${esc(a.remarks)}</div>`:""}</td><td>${money(a.amount)}</td><td>${badge(a.status)}</td><td>${date(a.submitted_at)}</td><td>${date(a.last_updated)}</td>
  <td class="right"><button class="btn sm" data-act="trackapp" data-id="${a.application_id}">Track</button></td></tr>`).join("")}</table>`
  :'<div class="empty">You have not applied yet. See your <a href="#/home">recommendations</a>.</div>'}</div>`);
}
async function trackApp(id){
  const a=await get("/api/applications/"+id);
  const steps=a.progress.map(p=>`<div class="${p.done?(p.outcome==="Rejected"?"bad":"done"):""}">${p.stage==="Decision"&&p.outcome?esc(p.outcome):esc(p.stage)}</div>`).join("");
  openModal(`<div class="spread"><h2>${esc(a.scholarship)}</h2><button class="btn sm" data-act="closemodal">Close</button></div><div>${badge(a.status)} · ${money(a.amount)} · ${a.match_score}% match</div>
   <div class="steps">${steps}</div>${a.remarks?`<div class="alert a-info">${esc(a.remarks)}</div>`:""}<h3>Timeline</h3>
   <ul class="timeline">${a.timeline.map(t=>`<li><b>${esc(t.status)}</b> <span class="muted">${date(t.at)}</span><div class="muted">${esc(t.note||"")}</div></li>`).join("")}</ul>
   ${["Submitted","Under Review"].includes(a.status)?`<label>Reason for withdrawing (optional)</label><input id="w_reason"><button class="btn bad" style="margin-top:10px" data-act="withdraw" data-id="${id}">Withdraw application</button>`:""}`);
}

/* ---------- admin: dashboard ---------- */
async function pageAdmin(){
  const d=await get("/api/admin/dashboard"),t=d.totals,pw=d.pending_work,max=Math.max(1,...d.applications_per_scholarship.map(x=>x.applications));
  shell("#/admin",`<h1>Admin dashboard</h1><div class="grid g3" style="margin:14px 0">${[["Students",t.students],["Active scholarships",t.active_scholarships],["Applications",t.applications],["Amount approved",money(t.amount_approved)],
   ["Approval rate",d.approval_rate_percent==null?"-":d.approval_rate_percent+"%"],["Documents to verify",pw.documents_to_verify]].map(([k,v])=>`<div class="card stat"><b>${v}</b><span>${k}</span></div>`).join("")}</div>
  ${pw.documents_to_verify||pw.applications_to_review?`<div class="alert a-warn">Waiting for you: <a href="#/admin/documents">${pw.documents_to_verify} document(s)</a> · <a href="#/admin/applications">${pw.applications_to_review} new + ${pw.applications_awaiting_decision} under review</a></div>`:""}
  <div class="grid g2"><div class="card"><h2>Applications by status</h2>${STATUSES.map(s=>`<div class="spread" style="margin:6px 0">${badge(s)}<b>${d.applications_by_status[s]}</b></div>`).join("")}</div>
  <div class="card"><h2>Closing within 14 days</h2>${d.closing_soon.length?d.closing_soon.map(c=>`<div class="spread" style="margin:6px 0"><span>${esc(c.scholarship)}</span><span class="muted">${date(c.deadline)}</span></div>`).join(""):'<p class="muted">None.</p>'}</div></div>
  <div class="card"><h2>Applications per scholarship</h2>${d.applications_per_scholarship.map(r=>`<div style="margin:8px 0"><div class="spread"><span>${esc(r.scholarship)}</span><b>${r.applications}</b></div><div class="bar"><i style="width:${r.applications/max*100}%"></i></div></div>`).join("")||'<p class="muted">No scholarships.</p>'}</div>`);
}

/* ---------- admin: scholarships ---------- */
async function pageAdminScholarships(){
  const list=await get("/api/admin/scholarships");
  shell("#/admin/scholarships",`<div class="spread"><h1>Scholarships</h1><button class="btn p" data-act="newsch">+ New scholarship</button></div>
  <div class="card tw">${list.length?`<table><tr><th>Name</th><th>Amount</th><th>Deadline</th><th>Active</th><th></th></tr>${list.map(s=>`<tr><td><b>${esc(s.name)}</b><div class="muted">${esc(s.provider||"")}</div></td>
   <td>${money(s.amount)}</td><td>${date(s.deadline)}</td><td>${s.is_active?badge("Active","ok"):badge("Inactive")}</td>
   <td class="right"><button class="btn sm" data-act="editsch" data-id="${s.id}">Edit</button> <button class="btn sm bad" data-act="delsch" data-id="${s.id}">Delete</button></td></tr>`).join("")}</table>`:'<div class="empty">No scholarships yet.</div>'}</div>`);
}
async function schForm(id){
  let s={is_active:1},c={},docs=[];
  if(id){const all=await get("/api/admin/scholarships");s=all.find(x=>x.id==id)||s;[c,docs]=await Promise.all([get(`/api/admin/scholarships/${id}/criteria`),get(`/api/admin/scholarships/${id}/required-documents`)])}
  const sp=l=>(l||"").split(",").map(x=>x.trim()).filter(Boolean);
  openModal(`<div class="spread"><h2>${id?"Edit":"New"} scholarship</h2><button class="btn sm" data-act="closemodal">Close</button></div><form id="schform">
   <div class="form2">${field("s_name","Name *",s.name)}${field("s_prov","Provider",s.provider)}${field("s_amt","Amount (₹)",s.amount,"number",'min="0"')}${field("s_dl","Deadline",s.deadline,"date")}</div>
   <label>Description</label><textarea id="s_desc" rows="2">${esc(s.description||"")}</textarea><label class="chk"><input type="checkbox" id="s_act" ${s.is_active?"checked":""}>Active (visible to students)</label>
   <h3 style="margin-top:14px">Eligibility criteria <span class="muted">(leave blank for no restriction)</span></h3>
   <div class="form2">${field("c_pct","Minimum percentage",c.min_percentage,"number",'min="0" max="100" step="0.01"')}${field("c_inc","Maximum family income (₹)",c.max_family_income,"number",'min="0"')}
   ${field("c_amin","Minimum age",c.min_age,"number",'min="0"')}${field("c_amax","Maximum age",c.max_age,"number",'min="0"')}</div>
   <label>Categories</label>${checks("c_cat",CATEGORIES,sp(c.allowed_categories))}<label>Genders</label>${checks("c_gen",GENDERS,sp(c.allowed_genders))}
   <label>Education levels</label>${checks("c_lvl",LEVELS,sp(c.allowed_levels))}${field("c_states","Allowed states (comma separated)",c.allowed_states)}
   <label class="chk"><input type="checkbox" id="c_dis" ${c.requires_disability?"checked":""}>Only for students with disability</label>
   <h3>Required documents</h3>${checks("c_docs",DOCS.map(String),docs)}<div style="margin-top:14px"><button class="btn p">Save scholarship</button></div></form>`);
  $("#schform").onsubmit=async e=>{e.preventDefault();
    const body={name:val("s_name"),provider:val("s_prov"),amount:val("s_amt"),deadline:val("s_dl"),description:$("#s_desc").value,is_active:$("#s_act").checked};
    const r=await act(async()=>{let sid=id;if(id)await put("/api/admin/scholarships/"+id,body);else sid=(await post("/api/admin/scholarships",body)).id;
      await put(`/api/admin/scholarships/${sid}/criteria`,{min_percentage:val("c_pct"),max_family_income:val("c_inc"),min_age:val("c_amin"),max_age:val("c_amax"),
        allowed_categories:picked("c_cat"),allowed_genders:picked("c_gen"),allowed_levels:picked("c_lvl"),allowed_states:val("c_states"),requires_disability:$("#c_dis").checked});
      await put(`/api/admin/scholarships/${sid}/required-documents`,{doc_types:picked("c_docs")});return sid},"Scholarship saved");
    if(r){closeModal();pageAdminScholarships()}};
}

/* ---------- admin: documents ---------- */
async function pageAdminDocs(){
  const docs=await get("/api/verification/pending");
  shell("#/admin/documents",`<h1>Verify documents</h1><div class="card tw">${docs.length?`<table><tr><th>Student</th><th>Type</th><th>File</th><th>Uploaded</th><th>Auto-check</th><th></th></tr>${docs.map(d=>`<tr><td>${esc(d.student)}</td><td>${label(d.doc_type)}</td>
   <td><a href="/api/verification/${d.id}/file" target="_blank" rel="noopener">${esc(d.filename)}</a></td><td>${date(d.uploaded_at)}</td>
   <td>${d.auto_check_problems.length?`<span class="badge b-bad">${esc(d.auto_check_problems.join("; "))}</span>`:badge("Looks fine","ok")}</td>
   <td class="right"><button class="btn sm ok" data-act="verifydoc" data-id="${d.id}">Verify</button> <button class="btn sm bad" data-act="rejectdoc" data-id="${d.id}">Reject</button></td></tr>`).join("")}</table>`:'<div class="empty">All caught up. No documents are waiting for verification.</div>'}</div>`);
}

/* ---------- admin: applications ---------- */
async function pageAdminApps(status="Submitted"){
  const apps=await get("/api/approval/queue?status="+encodeURIComponent(status));
  shell("#/admin/applications",`<h1>Applications</h1><div class="tabs">${STATUSES.map(s=>`<a class="${s===status?"on":""}" data-act="queue" data-id="${s}">${s}</a>`).join("")}</div>
  <div class="card tw">${apps.length?`<table><tr><th>Student</th><th>Scholarship</th><th>Match</th><th>Documents</th><th>Submitted</th><th></th></tr>${apps.map(a=>`<tr><td><b>${esc(a.student.name)}</b><div class="muted">${esc(a.student.email)}</div></td>
   <td>${esc(a.scholarship)}<div class="muted">${money(a.amount)}</div></td><td><span class="score">${a.match_score}%</span></td>
   <td>${Object.entries(a.documents).map(([k,v])=>`<div>${label(k)} ${badge(v)}</div>`).join("")||"-"}</td><td>${date(a.submitted_at)}</td>
   <td class="right"><button class="btn sm p" data-act="reviewapp" data-id="${a.application_id}">Open</button></td></tr>`).join("")}</table>`:`<div class="empty">No ${status.toLowerCase()} applications.</div>`}</div>`);
}
async function adminAppDetail(id){
  const a=await get("/api/approval/"+id),p=a.personal_info||{},ac=a.academic_info||{},open=["Submitted","Under Review"].includes(a.status);
  openModal(`<div class="spread"><h2>${esc(a.scholarship)}</h2><button class="btn sm" data-act="closemodal">Close</button></div>
  <div>${badge(a.status)} · ${money(a.amount)} · <span class="score">${a.match_score}% match</span></div>
  <div class="grid g2" style="margin-top:12px"><div><h3>Student</h3><div>${esc(a.student.name)}<div class="muted">${esc(a.student.email)}</div>
   <div class="muted">Category: ${esc(p.category||"-")} · Gender: ${esc(p.gender||"-")} · State: ${esc(p.state||"-")}<br>Income: ${money(p.family_income)} · Disability: ${p.has_disability?"Yes":"No"}<br>
   ${esc(ac.education_level||"-")} · ${esc(ac.course||"-")} · ${ac.percentage??"-"}%</div></div></div>
   <div><h3>Eligibility re-check ${badge(a.eligibility.eligible?"eligible":"not_eligible")}</h3>${reasons(a.eligibility.reasons)}</div></div>
  <h3 style="margin-top:12px">Documents</h3>${Object.entries(a.documents).map(([k,v])=>`<div>${label(k)} ${badge(v)}</div>`).join("")||'<span class="muted">None required</span>'}
  ${open&&a.approval_blockers.length?`<div class="alert a-warn" style="margin-top:10px"><b>Cannot approve yet:</b>${reasons(a.approval_blockers)}<a href="#/admin/documents" data-act="closemodal">Go to verification</a></div>`:""}
  <h3 style="margin-top:12px">History</h3><ul class="timeline">${a.history.map(h=>`<li><b>${esc(h.status)}</b> <span class="muted">${date(h.changed_at)}</span><div class="muted">${esc(h.note||"")}</div></li>`).join("")}</ul>
  ${open?`<label>Remarks (required to reject)</label><textarea id="d_rem" rows="2"></textarea><div class="row" style="margin-top:10px">
   ${a.status==="Submitted"?`<button class="btn" data-act="startreview" data-id="${id}">Start review</button>`:""}
   <button class="btn ok" data-act="decide" data-id="${id}" data-v="approve" ${a.approval_blockers.length?"disabled":""}>Approve</button>
   <button class="btn bad" data-act="decide" data-id="${id}" data-v="reject">Reject</button></div>`
   :`<div class="alert a-info" style="margin-top:10px">Decision is final. ${esc(a.remarks||"")}</div>`}`);
}

/* ---------- events ---------- */
document.addEventListener("click",async e=>{
  const el=e.target.closest("[data-act]");if(!el)return;const a=el.dataset.act,id=el.dataset.id;
  if(a==="closemodal"){if(el.classList.contains("overlay")&&e.target!==el)return;closeModal();return}
  if(a==="logout"){e.preventDefault();await post("/api/logout");user=null;location.hash="#/login";return}
  if(a==="apply"){if(!confirm("Submit your application?"))return;const r=await act(()=>post(`/api/applications/${id}/submit`),"Application submitted!");if(r)location.hash="#/applications";else route();return}
  if(a==="deldoc"){if(confirm("Delete this document?")&&await act(()=>del("/api/documents/"+id),"Deleted"))pageDocuments();return}
  if(a==="trackapp")return trackApp(id);if(a==="sortrec")return pageHome(id);
  if(a==="withdraw"){if(!confirm("Withdraw this application? This cannot be undone."))return;
    if(await act(()=>post(`/api/applications/${id}/withdraw`,{reason:val("w_reason")}),"Application withdrawn")){closeModal();pageApplications()}return}
  if(a==="newsch")return schForm();if(a==="editsch")return schForm(id);
  if(a==="delsch"){if(!confirm("Delete this scholarship?"))return;if(await act(()=>del("/api/admin/scholarships/"+id),"Scholarship deleted"))pageAdminScholarships();return}
  if(a==="verifydoc"){if(await act(()=>post("/api/verification/"+id,{action:"verify"}),"Document verified"))pageAdminDocs();return}
  if(a==="rejectdoc"){const r=prompt("Reason for rejecting this document:");if(!r||!r.trim())return;
    if(await act(()=>post("/api/verification/"+id,{action:"reject",remarks:r}),"Document rejected"))pageAdminDocs();return}
  if(a==="queue")return pageAdminApps(id);if(a==="reviewapp")return adminAppDetail(id);
  if(a==="startreview"){if(await act(()=>post(`/api/approval/${id}/review`),"Review started")){adminAppDetail(id);pageAdminApps("Submitted")}return}
  if(a==="decide"){const v=el.dataset.v;if(await act(()=>post(`/api/approval/${id}/decide`,{decision:v,remarks:val("d_rem")}),v==="approve"?"Application approved":"Application rejected")){closeModal();pageAdminApps("Submitted")}}
});

/* ---------- router ---------- */
async function route(){
  closeModal();
  const h=location.hash||"#/";const [,p1,p2]=h.match(/^#\/([^/]*)\/?(.*)$/)||[];
  if(user===null)await loadUser();
  if(!user){return authPage(p1==="register"?"register":"login")}
  if(p1==="login"||p1==="register"||!p1)return location.hash=user.role==="admin"?"#/admin":"#/home";
  const adminOnly=p1==="admin";if(adminOnly&&user.role!=="admin"||!adminOnly&&user.role==="admin")return location.hash=user.role==="admin"?"#/admin":"#/home";
  try{
    if(p1==="home")await pageHome();
    else if(p1==="scholarships")await pageScholarships();
    else if(p1==="scholarship")await pageScholarship(+p2);
    else if(p1==="profile")await pageProfile();
    else if(p1==="documents")await pageDocuments();
    else if(p1==="applications")await pageApplications();
    else if(p1==="admin"){
      if(!p2)await pageAdmin();else if(p2==="scholarships")await pageAdminScholarships();
      else if(p2==="documents")await pageAdminDocs();else if(p2==="applications")await pageAdminApps();else location.hash="#/admin"}
    else location.hash=user.role==="admin"?"#/admin":"#/home";
  }catch(err){shell("",`<div class="card alert a-bad">${esc(err.message)}</div>`)}
}
window.addEventListener("hashchange",route);route();
