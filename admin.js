const $ = s => document.querySelector(s);
const categories = {editing:"Editing",cinematography:"Cinematography",photography:"Photography","short-films":"Short Films","content-creation":"Content Creation"};
let config = {fields:{},projects:[],accent:"#704cf4"}, dirty = false;
async function api(path, data, extra = {}) {
  const response = await fetch(path, data === undefined ? {} : {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),...extra});
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Request failed");
  return result;
}
function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function changed(){dirty=true; $("#status").textContent="Unpublished changes";}
function button(text, action) {
  const b=el("button",text,"secondary"); b.type="button"; b.onclick=action; return b;
}
async function upload(file) {
  if (!file) return "";
  const ext=file.name.split(".").pop().toLowerCase();
  const r=await fetch("/api/upload",{method:"POST",headers:{"X-File-Extension":ext},body:file});
  const result=await r.json();
  if(!r.ok) throw Error(result.error || "Upload failed");
  return result.url;
}
function field(label, value, update, multiline=false) {
  const wrap=el("div",undefined,"field"), l=el("label",label);
  const input=el(multiline?"textarea":"input"); input.value=value || "";
  input.oninput=()=>{update(input.value);changed();}; l.append(input); wrap.append(l);
  return {wrap,input};
}
function uploadControl(wrap,input,update,accept) {
  const l=el("label","Upload a file"), f=el("input"); f.type="file";f.accept=accept;
  f.onchange=async()=>{try{const url=await upload(f.files[0]); if(url){input.value=url;update(url);changed();}}catch(e){$("#status").textContent=e.message;}};
  l.append(f);wrap.append(l);
}
function renderFields() {
  const root=$("#fields");root.replaceChildren();
  const fields=$("#source").contentWindow.editorFields || [];
  for(const f of fields) {
    const update=v=>{config.fields[f.id]=v;};
    const {wrap,input}=field(f.label,config.fields[f.id] ?? f.value,update,f.kind==="text" && f.value.length>75);
    if(f.kind==="attribute" && /^(img src|a href)/.test(f.label)) uploadControl(wrap,input,update,"image/*,.pdf,.zip");
    root.append(wrap);
  }
}
function renderProjects() {
  const root=$("#project-list");root.replaceChildren();
  config.projects.forEach((p,i)=>{
    const box=el("article",undefined,"project");box.append(el("h3",`${i+1}. ${p.title || "New project"}`));
    const act=el("div",undefined,"actions");
    for(const [name,delta] of [["Move up",-1],["Move down",1]]) act.append(button(name,()=>{const j=i+delta;if(j<0||j>=config.projects.length)return;[config.projects[i],config.projects[j]]=[config.projects[j],config.projects[i]];changed();renderProjects();}));
    act.append(button("Remove",()=>{if(confirm("Remove this project?")){config.projects.splice(i,1);changed();renderProjects();}}));box.append(act);
    for(const [key,label] of [["title","Title"],["description","Description"],["url","Source URL"],["format","Format (optional)"],["alt","Image description"]]) {
      box.append(field(label,p[key],v=>p[key]=v,key==="description").wrap);
    }
    const pl=el("label","Platform"), select=el("select");
    for(const v of ["YouTube","Instagram","Photography"]){const o=el("option",v);o.value=v;select.append(o);}select.value=p.platform;
    select.onchange=()=>{p.platform=select.value;changed();renderProjects();};pl.append(select);box.append(pl);
    if(p.platform==="Photography"){
      const update=v=>p.image=v, f=field("Image path or URL",p.image,update);
      uploadControl(f.wrap,f.input,update,"image/*");box.append(f.wrap);
    }
    const cats=el("div",undefined,"categories");cats.append(el("strong","Categories"));
    for(const [key,label] of Object.entries(categories)){
      const l=el("label"),c=el("input");c.type="checkbox";c.checked=(p.categories||[]).includes(key);
      c.onchange=()=>{p.categories=c.checked?[...new Set([...p.categories,key])]:p.categories.filter(x=>x!==key);changed();};l.append(c,document.createTextNode(label));cats.append(l);
    }
    box.append(cats);root.append(box);
  });
}
async function enter(){
  const [site,defaults]=await Promise.all([api("/api/site"),api("/api/defaults")]);
  config={fields:site.fields||{},projects:site.projects||defaults.projects,accent:site.accent||"#704cf4"};
  $("#login").hidden=true;$("#studio").hidden=false;$("#accent").value=config.accent;
  renderFields();renderProjects();
}
$("#source").addEventListener("load",()=>{if(!$("#studio").hidden)renderFields();});
$("#login-form").onsubmit=async e=>{e.preventDefault();try{await api("/api/login",{password:$("#password").value});$("#password").value="";$("#login-error").textContent="";await enter();}catch(err){$("#login-error").textContent=err.message;}};
$("#logout").onclick=async()=>{await api("/api/logout",{});location.reload();};
$("#publish").onclick=async()=>{
  try{
    for(const p of config.projects){
      if(p.platform==="YouTube"){const u=new URL(p.url);p.videoId=u.hostname==="youtu.be"?u.pathname.slice(1):u.searchParams.get("v")||u.pathname.split("/").pop();if(!/^[\w-]{11}$/.test(p.videoId))throw Error("Check the YouTube URL for "+p.title);}
      if(p.platform==="Instagram"){p.shortcode=new URL(p.url).pathname.split("/").filter(Boolean).pop();}
      p.layout ||= "project-card-wide";
    }
    await api("/api/site",config);dirty=false;$("#status").textContent="Published successfully. Refresh the website to see changes.";
  }catch(e){$("#status").textContent=e.message;}
};
$("#add").onclick=()=>{config.projects.push({title:"New project",platform:"Photography",url:"assets/quiet-water.jpg",image:"assets/quiet-water.jpg",alt:"",description:"",categories:["photography"],layout:"project-card-wide"});changed();renderProjects();};
$("#accent").oninput=e=>{config.accent=e.target.value;changed();};
for(const b of document.querySelectorAll("[data-tab]")) b.onclick=()=>{
  for(const p of document.querySelectorAll(".panel"))p.hidden=p.id!==b.dataset.tab;
  for(const t of document.querySelectorAll("[data-tab]"))t.classList.toggle("active",t===b);
};
$("[data-tab]").classList.add("active");
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});
api("/api/session").then(s=>{if(s.authenticated)return enter();}).catch(()=>{$("#login-error").textContent="Start the website server to use the studio.";});

$("#password-form").onsubmit=async e=>{
  e.preventDefault();
  try {
    await api("/api/password",{current:$("#current-password").value,new:$("#new-password").value});
    e.target.reset();$("#status").textContent="Password updated.";
  } catch(err){$("#status").textContent=err.message;}
};
