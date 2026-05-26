import{q as h,e as g,g as C,t as o,D as b,f as S,p as k,d as w,i as N,o as M,b as x}from"./auth-D5T0tqJQ.js";let i={drivers:[],trips:[],selectedDriver:null,searchQuery:"",theme:"dark"};document.addEventListener("DOMContentLoaded",()=>{q(),A(),L(),v(),$(),F(),document.addEventListener("languageChanged",O),D(!0)});function O(){$(),L(),v(),i.selectedDriver?I(i.selectedDriver):H()}function H(){const e=document.getElementById("empty-state");e&&e.style.display}function q(){const e=localStorage.getItem("carepro_schedule_data");if(e)try{const t=JSON.parse(e);if(Array.isArray(t.drivers)&&t.drivers.length>0){i.drivers=t.drivers,i.trips=Array.isArray(t.trips)?t.trips:[];return}}catch(t){console.error("Failed to parse cached schedule data",t),localStorage.removeItem("carepro_schedule_data")}i.drivers=[...h.drivers],i.trips=[...h.trips]}function _(e,t){localStorage.setItem("carepro_schedule_data",JSON.stringify({drivers:e,trips:t}))}function $(){const e=document.getElementById("current-date-display");if(e){const t=new Date,n=w()==="ar"?"ar-SA":"en-US",s={weekday:"long",year:"numeric",month:"long",day:"numeric"};e.textContent=t.toLocaleDateString(n,s)}}function A(){const e=document.getElementById("driver-search"),t=document.getElementById("clear-search");e.addEventListener("input",l=>{i.searchQuery=l.target.value.trim().toLowerCase(),i.searchQuery?t.style.display="block":t.style.display="none",U()}),t.addEventListener("click",()=>{e.value="",i.searchQuery="",t.style.display="none",E(),v(),e.focus()});const n=document.getElementById("close-client-results");n&&n.addEventListener("click",()=>{E()}),document.getElementById("theme-toggle").addEventListener("click",R),document.getElementById("sync-sheets-btn").addEventListener("click",()=>D(!1));const c=document.getElementById("back-to-list-btn");c&&c.addEventListener("click",()=>{document.querySelector(".app-container").classList.remove("show-details")})}function U(){const e=i.searchQuery;if(!e){E(),v();return}const t=i.drivers.filter(s=>s.driver.toLowerCase().includes(e)||s.vehicle.toLowerCase().includes(e)||s.dayOff.toLowerCase().includes(e)||s.replacement.toLowerCase().includes(e)||s.iqama&&s.iqama.includes(e)),n=[];i.trips.forEach(s=>{s.tasks.forEach(a=>{a.client&&a.client!=="FREE"&&a.client.toLowerCase().includes(e)&&n.push({client:a.client,shift:a.shift,time:s.time,driver:s.driver})})}),v(),n.length>0?T(n):t.length===0?T([]):E()}function T(e){const t=document.getElementById("client-results"),n=document.getElementById("client-results-list");if(!t||!n)return;if(t.style.display="block",n.innerHTML="",e.length===0){n.innerHTML=`
      <div class="client-no-results">
        <i class="fa-solid fa-magnifying-glass"></i>
        No matching clients found
      </div>
    `;return}const s={};e.forEach(a=>{const c=a.client.toUpperCase();s[c]||(s[c]=[]),s[c].push(a)}),Object.keys(s).forEach(a=>{s[a].forEach(l=>{const u=(l.shift||"").toLowerCase();let r="send",m=l.shift||"General";u.includes("send")&&u.includes("bring")?r="both":u.includes("bring")&&(r="bring");const d=document.createElement("div");d.className="client-trip-card",d.innerHTML=`
        <div class="client-trip-top">
          <span class="client-trip-client">${l.client}</span>
          <span class="client-trip-shift-badge ${r}">${m}</span>
        </div>
        <div class="client-trip-details">
          <span class="client-trip-tag"><i class="fa-solid fa-user"></i> Driver: <strong>${l.driver}</strong></span>
          <span class="client-trip-tag"><i class="fa-solid fa-clock"></i> Time: <strong>${l.time}</strong></span>
        </div>
      `,d.addEventListener("click",()=>{const f=i.drivers.find(p=>g(p.driver)===g(l.driver));f&&I(f)}),n.appendChild(d)})})}function E(){const e=document.getElementById("client-results");e&&(e.style.display="none")}function F(){const e=localStorage.getItem("carepro_theme")||"dark";i.theme=e,document.documentElement.setAttribute("data-theme",e),B()}function R(){i.theme=i.theme==="dark"?"light":"dark",document.documentElement.setAttribute("data-theme",i.theme),localStorage.setItem("carepro_theme",i.theme),B(),y(`Switched to ${i.theme} mode`,"info")}function B(){const e=document.querySelector("#theme-toggle i");e&&(i.theme==="dark"?e.className="fa-solid fa-sun":e.className="fa-solid fa-moon")}function L(){const e=document.getElementById("stat-total"),t=document.getElementById("stat-duty"),n=document.getElementById("stat-off");let s=i.drivers.length,a=0,c=0;i.drivers.forEach(l=>{const{status:u}=C(l);u==="ON_DUTY"?a++:c++}),e&&(e.textContent=s),t&&(t.textContent=a),n&&(n.textContent=c)}function v(){const e=document.getElementById("driver-list");if(!e)return;e.innerHTML="";const t=i.drivers.filter(n=>{const s=i.searchQuery;return s?n.driver.toLowerCase().includes(s)||n.vehicle.toLowerCase().includes(s)||n.dayOff.toLowerCase().includes(s)||n.replacement.toLowerCase().includes(s)||n.iqama&&n.iqama.includes(s):!0});if(t.length===0){e.innerHTML=`
      <div class="empty-list-state">
        <i class="fa-solid fa-user-slash"></i>
        <p>No drivers found</p>
      </div>
    `;return}t.forEach(n=>{const s=i.selectedDriver&&g(i.selectedDriver.driver)===g(n.driver),{status:a,text:c}=C(n),l=n.driver.split("/").map(r=>r.trim().substring(0,1)).join("").substring(0,2).toUpperCase(),u=document.createElement("div");u.className=`driver-item-card ${s?"active":""}`,u.innerHTML=`
      <div class="driver-item-avatar">${l}</div>
      <div class="driver-item-info">
        <div class="driver-item-name">${n.driver}</div>
        <div class="driver-item-meta">
          <span><i class="fa-solid fa-car"></i> ${n.vehicle||"No vehicle"}</span>
          <span><i class="fa-solid fa-calendar-day"></i> ${n.dayOff||"None"}</span>
        </div>
      </div>
      <div class="driver-item-status">
        <span class="badge ${a==="ON_DUTY"?"badge-success":"badge-warning"}">
          ${a==="ON_DUTY"?"Duty":"Off"}
        </span>
      </div>
    `,u.addEventListener("click",()=>I(n)),e.appendChild(u)})}function I(e){i.selectedDriver=e,document.querySelector(".app-container").classList.add("show-details"),v(),document.getElementById("empty-state").style.display="none";const t=document.getElementById("content-display");t.style.display="block",t.style.animation="none",t.offsetWidth,t.style.animation="fadeIn 0.3s ease-out forwards";const n=e.driver.split("/").map(l=>l.trim().substring(0,1)).join("").substring(0,2).toUpperCase();document.getElementById("driver-avatar").textContent=n,document.getElementById("driver-name").textContent=e.driver;const s=document.getElementById("driver-status-badge"),{status:a,text:c}=C(e);s.className=`profile-status-badge ${a==="ON_DUTY"?"active":"resting"}`,s.innerHTML=`<i class="fa-solid ${a==="ON_DUTY"?"fa-circle-check":"fa-circle-pause"}"></i> ${dutyStatusText(a)}`,document.getElementById("pill-iqama").textContent=e.iqama||o("na"),document.getElementById("pill-vehicle").textContent=e.vehicle||o("na"),document.getElementById("pill-dayoff").textContent=e.dayOff||o("none"),j(e),Q(e)}function j(e){const t=document.getElementById("details-grid");t&&(o("na"),t.innerHTML=b.map(n=>{const s=(e[n.key]||"").toString().trim();return s?`
      <div class="detail-card glass-panel">
        <div class="detail-icon ${n.color}">
          <i class="fa-solid ${n.icon}"></i>
        </div>
        <div class="detail-content">
          <label>${o(n.i18n)}</label>
          <div class="value">${s}</div>
        </div>
      </div>
    `:""}).join(""),t.innerHTML.trim()||(t.innerHTML=`<p class="empty-panel">${o("noSheetDetails")}</p>`))}function Q(e){const t=document.getElementById("schedule-timeline"),n=document.getElementById("schedule-count");if(!t)return;t.innerHTML="";const s=g(e.driver),a=i.trips.filter(r=>g(r.driver)===s),c=a.filter(r=>r.tasks.length>0&&r.tasks[0].client!=="FREE").length;if(n.textContent=`${c} ${o("tripsCountLabel")}`,a.length===0){t.innerHTML=`
      <div class="empty-timeline-state">
        <i class="fa-solid fa-calendar-xmark"></i>
        <p>No trips or schedule assigned to this driver.</p>
      </div>
    `;return}const l=r=>{const m=r.match(/(\d+):(\d+):?(\d+)?\s*(AM|PM)/i);if(!m)return 0;let d=parseInt(m[1],10);const f=parseInt(m[2],10),p=m[4].toUpperCase()==="PM";return p&&d<12&&(d+=12),!p&&d===12&&(d=0),d*60+f};[...a].sort((r,m)=>l(r.time)-l(m.time)).forEach(r=>{const m=r.tasks.length===1&&r.tasks[0].client==="FREE",d=document.createElement("div");d.className=`timeline-node ${m?"free-slot":""}`;let f="";m?f=`
        <div class="task-card free-task">
          <div class="task-client">Available / On Standby</div>
          <div class="task-shift"><i class="fa-solid fa-mug-hot"></i> Free Slot</div>
        </div>
      `:f=`
        <div class="timeline-tasks-grid">
          ${r.tasks.map(p=>`
            <div class="task-card">
              <div class="task-client">${p.client}</div>
              <div class="task-shift">
                <i class="fa-solid ${p.shift.includes("BRING")?"fa-arrow-down-long":"fa-arrow-up-long"}"></i> 
                Shift: ${p.shift||"General"}
              </div>
            </div>
          `).join("")}
        </div>
      `,d.innerHTML=`
      <div class="timeline-dot"></div>
      <div class="timeline-time-badge">${r.time}</div>
      ${f}
    `,t.appendChild(d)})}async function D(e=!1){const t=document.getElementById("sync-sheets-btn"),n=t?t.querySelector("span"):null,s=t?t.querySelector("i"):null,a=document.getElementById("loading-overlay");t&&(t.disabled=!0),s&&(s.className="fa-solid fa-arrows-rotate fa-spin"),n&&(n.textContent=o("syncing")),a&&a.classList.add("active"),y(e?o("connectingSheets"):o("syncing"),"info");try{const{drivers:c,trips:l}=await S();if(i.drivers=c,i.trips=l.length>0?l:i.trips,_(c,i.trips),k(c),L(),i.selectedDriver){const r=c.find(m=>g(m.driver)===g(i.selectedDriver.driver));r?I(r):(i.selectedDriver=null,document.getElementById("empty-state").style.display="flex",document.getElementById("content-display").style.display="none",document.querySelector(".app-container").classList.remove("show-details"))}v();const u=l.length>0?`${o("syncSuccess")} (${c.length} ${o("driver")}, ${l.length} ${o("trips")})`:`${o("syncSuccess")} — ${c.length} ${o("driver")} (${o("tripsSyncWarn")})`;y(u,l.length>0?"success":"warning")}catch(c){console.error("Sync failed:",c),i.drivers.length===0&&(i.drivers=[...h.drivers],i.trips=[...h.trips],v(),L());const l=c!=null&&c.message?`: ${c.message}`:"";y(`${o("syncFailed")}${l}`,"error")}finally{t&&(t.disabled=!1),s&&(s.className="fa-solid fa-arrows-rotate"),n&&(n.textContent=o("syncSheets")),a&&a.classList.remove("active")}}function y(e,t="info"){const n=document.getElementById("toast-container");if(!n)return;const s=document.createElement("div");s.className=`toast toast-${t}`;let a="fa-circle-info";t==="success"&&(a="fa-circle-check"),t==="error"&&(a="fa-circle-exclamation"),s.innerHTML=`
    <i class="fa-solid ${a}"></i>
    <span>${e}</span>
  `,n.appendChild(s),setTimeout(()=>{s.style.animation="none",s.style.opacity="0",s.style.transform="translateY(20px)",s.style.transition="all 0.3s ease-out",setTimeout(()=>{s.remove()},300)},3500)}N();M("lang-toggle");document.addEventListener("languageChanged",()=>{x(),document.dispatchEvent(new CustomEvent("hubLanguageChanged"))});
