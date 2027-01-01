/* ===== مكتب تأجير سيارات — core ===== */
const BUILD='20270101-a1';
const SB_URL='https://oscmonqbrxfmgnfkyypt.supabase.co',SB_KEY='sb_publishable_sgXumLK4-4YZwgZSqEHg3A_Gzaqn-gy';
const sb=supabase.createClient(SB_URL,SB_KEY);
const DOMAIN='@car-app.example.com';
const NAMES={abohamza:'سيد طارق'};
const toEmail=u=>{u=String(u||'').trim();return u.includes('@')?u:u.toLowerCase()+DOMAIN};
const toUser=e=>e.endsWith(DOMAIN)?e.slice(0,-DOMAIN.length):e;
const SERVICES=['زفاف','مشاوير خاصة','خدمات رجال أعمال'];
const CSTAT={active:'نشط',ended:'منتهي',cancelled:'ملغي'};
const CARST={available:'متاحة',rented:'مؤجرة',maintenance:'صيانة'};
const EXP={maintenance:'صيانة',fuel:'بنزين',license:'ترخيص وتأمين',other:'أخرى'};
const tabs={sum:'الملخص',cars:'السيارات',cust:'العملاء',con:'العقود',pays:'التحصيلات',exps:'المصروفات',rep:'التقارير'};
let D={cars:[],customers:[],contracts:[],payments:[],expenses:[]};
let CU='',tab='sum',dr=null,drs=[];
const $=id=>document.getElementById(id);
const n=v=>{const x=parseFloat(String(v??'').replace(/,/g,''));return isFinite(x)?x:0};
const f=v=>{const x=Math.round((+v||0)*100)/100;return x.toLocaleString('en-US',{maximumFractionDigits:2})};
const f2=v=>Math.round((+v||0)*100)/100;
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const ym=()=>today().slice(0,7);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dmy=iso=>{const p=String(iso||'').slice(0,10).split('-');return p.length===3?p[2]+' / '+p[1]+' / '+p[0]:String(iso||'')};
const sum=(a,k)=>a.reduce((s,x)=>s+n(x[k]),0);
const addDays=(iso,k)=>{const d=new Date(iso+'T00:00:00');d.setDate(d.getDate()+k);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const daysBetween=(a,b)=>{const x=new Date(a+'T00:00:00'),y=new Date(b+'T00:00:00');return Math.max(1,Math.round((y-x)/86400000)+1)};
const overlap=(a1,a2,b1,b2)=>a1<=b2&&b1<=a2;

/* ---- derived ---- */
const carById=id=>D.cars.find(x=>x.id===id)||null;
const custById=id=>D.customers.find(x=>x.id===id)||null;
const conById=id=>D.contracts.find(x=>x.id===id)||null;
const carName=c=>c?((c.make||'')+' '+(c.model||'')).trim()||c.plate:'';
const paidOf=id=>sum(D.payments.filter(p=>p.contract_id===id),'amount');
const dueOf=c=>Math.max(0,f2(n(c.total)-paidOf(c.id)));
const custPaid=id=>sum(D.payments.filter(p=>p.customer_id===id),'amount');
const custDue=id=>f2(sum(D.contracts.filter(c=>c.customer_id===id&&c.status!=='cancelled'),'total')-custPaid(id));
const activeNow=c=>c.status==='active'&&c.start_date<=today()&&c.end_date>=today();
const monthOf=iso=>String(iso||'').slice(0,7);

function status(t,c){const s=$('st');if(s){s.textContent=t;s.className='st '+(c||'')}}
function nav(){const nb=$('nav');if(nb)nb.innerHTML=Object.entries(tabs).map(([k,v])=>`<button class="${k===tab?'on':''}" onclick="go('${k}')">${v}</button>`).join('')}
function go(t){tab=t;dr=null;drs=[];render();window.scrollTo(0,0)}
function dg(o){if(dr)drs.push(dr);dr=o;render();window.scrollTo(0,0)}
function back(){dr=drs.pop()||null;render();window.scrollTo(0,0)}
function render(){nav();if(!sb)return;const m=$('m');if(!m)return;if(dr&&dr.kind==='car')m.innerHTML=carView(dr.id);else if(dr&&dr.kind==='cust')m.innerHTML=custView(dr.id);else if(dr&&dr.kind==='con')m.innerHTML=conView(dr.id);else if(dr&&dr.kind==='newcon'){m.innerHTML=newConView(dr.cust);calcCon()}else if(tab==='sum')m.innerHTML=summary();else if(tab==='cars')m.innerHTML=carsView();else if(tab==='cust')m.innerHTML=custsView();else if(tab==='con')m.innerHTML=consView();else if(tab==='pays')m.innerHTML=paysView();else if(tab==='exps')m.innerHTML=expsView();else m.innerHTML=repView()}

/* ---- supabase io ---- */
async function pull(){
 const r=await Promise.all([
  sb.from('cars').select('*').order('plate'),
  sb.from('customers').select('*').order('name'),
  sb.from('contracts').select('*').order('start_date',{ascending:false}),
  sb.from('payments').select('*').order('paid_on',{ascending:false}),
  sb.from('expenses').select('*').order('spent_on',{ascending:false})]);
 if(r.some(x=>x.error)){status('مفيش اتصال','bad');return false}
 D={cars:r[0].data||[],customers:r[1].data||[],contracts:r[2].data||[],payments:r[3].data||[],expenses:r[4].data||[]};
 status('متصل ✓','ok');return true}
async function wr(p,msg){
 const r=await p;
 if(r.error){status('فشل الحفظ','bad');
  if(String(r.error.code)==='23505'||String(r.error.message||'').includes('CONTRACT_OVERLAP'))alert('العربية محجوزة في نفس الفترة — فيه عقد تاني متعارض.');
  else alert((msg||'حصل خطأ، حاول تاني')+'\n'+(r.error.message||''));
  return false}
 await pull();return true}
async function boot(){
 const {data:{session}}=await sb.auth.getSession();
 if(session){const u=await sb.auth.getUser();if(u.error&&[401,403,404].includes(u.error.status)){await sb.auth.signOut();showLogin();return}}
 if(!session){showLogin();return}
 document.querySelector('.hero').classList.remove('lg');
 CU=toUser(session.user.email||'');$('nm').textContent='👤 '+(NAMES[CU]||CU);
 $('login').style.display='none';$('app').style.display='block';
 if(await pull())render();
 setInterval(async()=>{const a=document.activeElement;if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))return;const h=JSON.stringify(D).length;if(await pull()&&JSON.stringify(D).length!==h)render()},30000)}
function showLogin(){document.querySelector('.hero').classList.add('lg');$('app').style.display='none';$('login').style.display='block'}
async function doLogin(){const b=$('lbtn');b.disabled=true;$('lerr').textContent='';
 const {error}=await sb.auth.signInWithPassword({email:toEmail($('le').value),password:$('lp').value});
 b.disabled=false;if(error){$('lerr').textContent='اسم المستخدم أو الباسورد غلط';return}
 boot()}
async function logout(){await sb.auth.signOut();location.reload()}

/* ---- summary ---- */
function summary(){
 const t=today(),m=ym();
 const tot=D.cars.length,rented=D.contracts.filter(activeNow).length;
 const avail=D.cars.filter(c=>c.status==='available').length;
 const maint=D.cars.filter(c=>c.status==='maintenance').length;
 const inc=sum(D.payments.filter(p=>monthOf(p.paid_on)===m),'amount');
 const exp=sum(D.expenses.filter(e=>monthOf(e.spent_on)===m),'amount');
 const due=D.customers.reduce((s,c)=>s+Math.max(0,custDue(c.id)),0);
 const mc=D.contracts.filter(c=>monthOf(c.start_date)===m&&c.status!=='cancelled');
 const late=D.contracts.filter(c=>c.status==='active'&&c.end_date<t);
 const soon=D.contracts.filter(c=>c.status==='active'&&c.end_date>=t&&c.end_date<=addDays(t,2));
 const srv=SERVICES.map(s=>{const a=mc.filter(c=>c.service===s);return {s,cnt:a.length,val:sum(a,'total')}});
 return `
 <div class="grid">
  <div class="k">عربيات مؤجرة<b class="grn">${rented}</b><small>من ${tot} عربية · متاحة ${avail}</small></div>
  <div class="k">إيراد الشهر<b class="grn">${f(inc)}</b><small>تحصيلات ${m}</small></div>
  <div class="k">المستحق على العملاء<b class="${due>0?'red':''}">${f(due)}</b><small>إجمالي الأرصدة</small></div>
  <div class="k">مصروفات الشهر<b class="red">${f(exp)}</b><small>صيانة · بنزين · ترخيص</small></div>
 </div>
 <div class="card"><b>حسب نوع الخدمة</b><small style="display:block;margin-bottom:8px">عقود شهر ${m}</small>
  ${srv.map(x=>`<div class="dt"><span>${x.s} <small>(${x.cnt} عقد)</small></span><b>${f(x.val)}</b></div>`).join('')}
  <div class="tot">إجمالي عقود الشهر: ${f(sum(mc,'total'))}</div></div>
 ${late.length?`<div class="card" style="border-color:var(--er)"><b class="red">عقود متأخرة (${late.length})</b>
   ${late.map(c=>`<div class="dt tp" onclick="dg({kind:'con',id:'${c.id}'})"><span>${esc(custById(c.customer_id)?.name||'—')} · ${esc(carById(c.car_id)?.plate||'—')}</span><b class="red">${dmy(c.end_date)}</b></div>`).join('')}</div>`:''}
 ${soon.length?`<div class="card"><b>عقود بتنتهي قريب</b>
   ${soon.map(c=>`<div class="dt tp" onclick="dg({kind:'con',id:'${c.id}'})"><span>${esc(custById(c.customer_id)?.name||'—')} · ${esc(carById(c.car_id)?.plate||'—')}</span><b>${dmy(c.end_date)}</b></div>`).join('')}</div>`:''}
 <div class="card"><b>عقود شغالة دلوقتي (${rented})</b>
  ${D.contracts.filter(activeNow).map(c=>`<div class="dt tp" onclick="dg({kind:'con',id:'${c.id}'})"><span>${esc(custById(c.customer_id)?.name||'—')}<br><small>${esc(carById(c.car_id)?.plate||'—')} · ${esc(c.service)}</small></span><b>${f(dueOf(c))}</b></div>`).join('')||'<small>لا يوجد</small>'}
 </div>
 <div class="card"><b>حالة العربيات</b>
  <div class="dt"><span>متاحة</span><b class="grn">${avail}</b></div>
  <div class="dt"><span>مؤجرة</span><b>${rented}</b></div>
  <div class="dt"><span>صيانة</span><b class="red">${maint}</b></div>
  ${D.cars.length>avail+rented+maint?`<small style="display:block;margin-top:6px">فيه ${D.cars.length-avail-rented-maint} عربية حالتها مسجلة بطريقة تانية</small>`:''}
 </div>`;
}
/* ---- cars ---- */
function carsView(){
 const list=D.cars.map(c=>{
  const st=CARST[c.status]||c.status;
  const cls=c.status==='available'?'av':(c.status==='rented'?'rt':'mt');
  const cur=D.contracts.find(x=>x.car_id===c.id&&activeNow(x));
  return `<div class="li" onclick="dg({kind:'car',id:'${c.id}'})">
   <div>${esc(c.plate)}<small>${esc(carName(c)||'—')}${c.year?' · '+c.year:''}</small>
    <small>${f(c.daily_price)} / يوم ${cur?'· مع '+esc(custById(cur.customer_id)?.name||''):''}</small></div>
   <div><span class="stt ${cls}">${esc(st)}</span></div></div>`}).join('');
 return `
 <div class="card"><b>عربية جديدة</b>
  <div class="row"><div><label>رقم اللوحة</label><input id="c_plate" placeholder="مثال: س ص ع 1234"></div>
   <div><label>سنة الصنع</label><input id="c_year" type="number" inputmode="numeric" placeholder="2020"></div></div>
  <div class="row"><div><label>الماركة</label><input id="c_make" placeholder="تويوتا"></div>
   <div><label>الموديل</label><input id="c_model" placeholder="كورولا"></div></div>
  <div class="row"><div><label>سعر الإيجار اليومي</label><input id="c_price" type="number" inputmode="decimal" placeholder="0"></div>
   <div><label>الحالة</label><select id="c_status"><option value="available">متاحة</option><option value="rented">مؤجرة</option><option value="maintenance">صيانة</option></select></div></div>
  <label>ملاحظات</label><input id="c_notes" placeholder="اختياري">
  <button class="p" onclick="addCar()">إضافة عربية</button></div>
 <div class="bar"><b>العربيات (${D.cars.length})</b></div>
 ${list||'<div class="card"><small>مفيش عربيات لسه — ضيف أول عربية من فوق.</small></div>'}`}

async function addCar(){
 const plate=$('c_plate').value.trim();
 if(!plate)return alert('اكتب رقم اللوحة');
 if(D.cars.some(c=>String(c.plate).trim().toLowerCase()===plate.toLowerCase()))return alert('رقم اللوحة مسجل قبل كده');
 const row={plate,make:$('c_make').value.trim(),model:$('c_model').value.trim(),year:n($('c_year').value)||null,daily_price:n($('c_price').value),status:$('c_status').value,notes:$('c_notes').value.trim()};
 if(await wr(sb.from('cars').insert(row),'فشل إضافة العربية'))render()}

function carView(id){
 const c=carById(id);if(!c)return '<div class="card">العربية مش موجودة</div>';
 const cons=D.contracts.filter(x=>x.car_id===id);
 const exps=D.expenses.filter(e=>e.car_id===id);
 const rev=sum(cons.filter(x=>x.status!=='cancelled'),'total');
 const exp=sum(exps,'amount');
 return `<button class="back" onclick="back()">› رجوع</button>
 <div class="card"><b style="font-size:20px">${esc(c.plate)}</b>
  <div class="dt"><span>الماركة والموديل</span><b>${esc(carName(c)||'—')}</b></div>
  <div class="dt"><span>سنة الصنع</span><b>${c.year||'—'}</b></div>
  <div class="dt"><span>سعر اليوم</span><b>${f(c.daily_price)}</b></div>
  <div class="dt"><span>الحالة</span><b>${esc(CARST[c.status]||c.status)}</b></div>
  ${c.notes?`<div class="dt"><span>ملاحظات</span><b>${esc(c.notes)}</b></div>`:''}
 </div>
 <div class="card"><b>تعديل</b>
  <div class="row"><div><label>سعر اليوم</label><input id="e_price" type="number" inputmode="decimal" value="${c.daily_price}"></div>
   <div><label>الحالة</label><select id="e_status">${Object.entries(CARST).map(([k,v])=>`<option value="${k}" ${c.status===k?'selected':''}>${v}</option>`).join('')}</select></div></div>
  <label>ملاحظات</label><input id="e_notes" value="${esc(c.notes||'')}">
  <div class="row"><button class="p" style="margin-top:14px" onclick="saveCar('${c.id}')">حفظ</button>
  <button class="s" style="margin-top:14px;color:var(--er)" onclick="delCar('${c.id}')">مسح العربية</button></div></div>
 <div class="grid">
  <div class="k">إيرادها<b>${f(rev)}</b><small>${cons.length} عقد</small></div>
  <div class="k">مصروفاتها<b class="red">${f(exp)}</b><small>${exps.length} مصروف</small></div></div>
 <div class="card"><b>عقودها</b>${cons.map(x=>`<div class="dt tp" onclick="dg({kind:'con',id:'${x.id}'})"><span>${esc(custById(x.customer_id)?.name||'—')}<br><small>${dmy(x.start_date)} ← ${dmy(x.end_date)} · ${esc(x.service)}</small></span><b>${f(x.total)}</b></div>`).join('')||'<small>لا يوجد</small>'}</div>
 <div class="card"><b>مصروفاتها</b>${exps.map(e=>`<div class="dt"><span>${esc(EXP[e.category]||e.category)} · ${dmy(e.spent_on)}<br><small>${esc(e.note||'')}</small></span><b>${f(e.amount)}</b></div>`).join('')||'<small>لا يوجد</small>'}</div>`}

async function saveCar(id){
 const c=carById(id);if(!c)return;
 if(await wr(sb.from('cars').update({daily_price:n($('e_price').value),status:$('e_status').value,notes:$('e_notes').value.trim()}).eq('id',id),'فشل الحفظ'))render()}
async function delCar(id){
 if(!confirm('مسح العربية؟ العقود والمصروفات المرتبطة بها لازم تتمسح الأول.'))return;
 const r=await wr(sb.from('cars').delete().eq('id',id),'مش هينفع تمسح العربية');
 if(r){dr=null;drs=[];render()}}

/* ---- customers ---- */
function custsView(){
 const list=D.customers.map(c=>{const b=custDue(c.id);
  return `<div class="li" onclick="dg({kind:'cust',id:'${c.id}'})">
   <div>${esc(c.name)}<small>${esc(c.phone||'—')}</small></div>
   <div><b class="${b>0?'red':'grn'}">${f(b)}</b></div></div>`}).join('');
 return `
 <div class="card"><b>عميل جديد</b>
  <div class="row"><div><label>الاسم</label><input id="u_name" placeholder="اسم العميل"></div>
   <div><label>التليفون</label><input id="u_phone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx"></div></div>
  <div class="row"><div><label>رقم قومي / بطاقة (اختياري)</label><input id="u_nid" inputmode="numeric" placeholder="اختياري"></div></div>
  <label>ملاحظات</label><input id="u_notes" placeholder="اختياري">
  <button class="p" onclick="addCust()">إضافة عميل</button></div>
 <div class="bar"><b>العملاء (${D.customers.length})</b><small>الرقم = المستحق عليه</small></div>
 ${list||'<div class="card"><small>مفيش عملاء لسه.</small></div>'}`}

async function addCust(){
 const name=$('u_name').value.trim();
 if(!name)return alert('اكتب اسم العميل');
 const row={name,phone:$('u_phone').value.trim(),national_id:$('u_nid').value.trim(),notes:$('u_notes').value.trim()};
 if(await wr(sb.from('customers').insert(row),'فشل إضافة العميل'))render()}

function custView(id){
 const c=custById(id);if(!c)return '<div class="card">العميل مش موجود</div>';
 const cons=D.contracts.filter(x=>x.customer_id===id);
 const pays=D.payments.filter(p=>p.customer_id===id);
 const due=custDue(id);
 return `<button class="back" onclick="back()">› رجوع</button>
 <div class="card"><b style="font-size:20px">${esc(c.name)}</b>
  <div class="dt"><span>التليفون</span><b dir="ltr">${esc(c.phone||'—')}</b></div>
  <div class="dt"><span>رقم قومي / بطاقة</span><b dir="ltr">${esc(c.national_id||'—')}</b></div>
  ${c.notes?`<div class="dt"><span>ملاحظات</span><b>${esc(c.notes)}</b></div>`:''}
  <div class="dt"><span>المستحق</span><b class="${due>0?'red':'grn'}">${f(due)}</b></div></div>
 <div class="card noprint"><div class="row"><button class="s" onclick="newContractFor('${c.id}')">عقد جديد</button>
  <button class="s" onclick="printStmt('${c.id}')">🖨 كشف حساب</button></div>
  <div class="row" style="margin-top:8px"><button class="s" onclick="shareStmt('${c.id}')">📤 إرسال الكشف</button>
  <button class="s" style="color:var(--er)" onclick="delCust('${c.id}')">مسح العميل</button></div></div>
 <div class="card"><b>عقوده (${cons.length})</b>${cons.map(x=>`<div class="dt tp" onclick="dg({kind:'con',id:'${x.id}'})"><span>${esc(carById(x.car_id)?.plate||'—')} · ${esc(x.service)}<br><small>${dmy(x.start_date)} ← ${dmy(x.end_date)}</small></span><b>${f(x.total)}</b></div>`).join('')||'<small>لا يوجد</small>'}</div>
 <div class="card"><b>تحصيلاته (${pays.length})</b>${pays.map(p=>`<div class="dt"><span>${dmy(p.paid_on)}<br><small>${esc(p.note||'')}</small></span><b class="grn">${f(p.amount)}</b></div>`).join('')||'<small>لا يوجد</small>'}</div>
 <div id="printarea"></div>`}

async function delCust(id){
 if(!confirm('مسح العميل؟ مش هينفع لو عليه عقود.'))return;
 const r=await wr(sb.from('customers').delete().eq('id',id),'مش هينفع تمسح العميل');
 if(r){dr=null;drs=[];render()}}
/* ---- contracts ---- */
let CF={svc:'',st:'',q:''};
function conflicting(carId,s,e,skip){
 return D.contracts.find(c=>c.car_id===carId&&c.status!=='cancelled'&&c.id!==skip&&overlap(c.start_date,c.end_date,s,e))||null}

function consView(){
 let a=D.contracts.slice();
 if(CF.svc)a=a.filter(c=>c.service===CF.svc);
 if(CF.st)a=a.filter(c=>c.status===CF.st);
 if(CF.q){const q=CF.q.toLowerCase();a=a.filter(c=>(custById(c.customer_id)?.name||'').toLowerCase().includes(q)||(carById(c.car_id)?.plate||'').toLowerCase().includes(q))}
 const list=a.map(c=>{const due=dueOf(c);
  return `<div class="li" onclick="dg({kind:'con',id:'${c.id}'})">
   <div>${esc(custById(c.customer_id)?.name||'—')}<small>${esc(carById(c.car_id)?.plate||'—')} · ${esc(c.service)}</small>
    <small>${dmy(c.start_date)} ← ${dmy(c.end_date)} · <span class="stt ${c.status==='active'?'act':(c.status==='ended'?'end':'can')}">${esc(CSTAT[c.status]||c.status)}</span></small></div>
   <div><b class="${due>0?'red':'grn'}">${f(c.total)}</b><small style="text-align:left">متبقي ${f(due)}</small></div></div>`}).join('');
 return `
 <div class="card noprint"><button class="p" style="margin-top:0" onclick="newContract()">+ عقد إيجار جديد</button></div>
 <div class="card filt"><div class="row">
   <div><label>نوع الخدمة</label><select onchange="CF.svc=this.value;render()"><option value="">الكل</option>${SERVICES.map(s=>`<option ${CF.svc===s?'selected':''}>${s}</option>`).join('')}</select></div>
   <div><label>الحالة</label><select onchange="CF.st=this.value;render()"><option value="">الكل</option>${Object.entries(CSTAT).map(([k,v])=>`<option value="${k}" ${CF.st===k?'selected':''}>${v}</option>`).join('')}</select></div></div>
  <label>بحث بالاسم أو اللوحة</label><input value="${esc(CF.q)}" oninput="CF.q=this.value;clearTimeout(window._t);window._t=setTimeout(()=>{render();document.querySelectorAll('.filt input')[0].focus()},400)">
 </div>
 <div class="bar"><b>العقود (${a.length})</b><small>إجمالي ${f(sum(a.filter(c=>c.status!=='cancelled'),'total'))}</small></div>
 ${list||'<div class="card"><small>مفيش عقود.</small></div>'}`}

function newContractFor(custId){dg({kind:'newcon',cust:custId})}
function newContract(){dg({kind:'newcon'})}

function newConView(pre){
 const cars=D.cars.filter(c=>c.status!=='maintenance');
 return `<button class="back" onclick="back()">› رجوع</button>
 <div class="card"><b>عقد إيجار جديد</b>
  <label>السيارة</label><select id="n_car" onchange="pickCar()">${cars.map(c=>`<option value="${c.id}" data-p="${c.daily_price}">${esc(c.plate)} — ${esc(carName(c))} (${f(c.daily_price)}/يوم)</option>`).join('')||'<option value="">ضيف عربية الأول</option>'}</select>
  <label>العميل</label><select id="n_cust">${D.customers.map(c=>`<option value="${c.id}" ${pre===c.id?'selected':''}>${esc(c.name)} — ${esc(c.phone||'')}</option>`).join('')||'<option value="">ضيف عميل الأول</option>'}</select>
  <label>نوع الخدمة</label><select id="n_svc">${SERVICES.map(s=>`<option>${s}</option>`).join('')}</select>
  <div class="row"><div><label>من تاريخ</label><input id="n_from" type="date" value="${today()}" onchange="calcCon()"></div>
   <div><label>إلى تاريخ</label><input id="n_to" type="date" value="${today()}" onchange="calcCon()"></div></div>
  <div class="row"><div><label>سعر اليوم</label><input id="n_price" type="number" inputmode="decimal" value="${D.cars[0]?D.cars[0].daily_price:0}" oninput="calcCon()"></div>
   <div><label>عدد الأيام</label><input id="n_days" readonly value="1"></div></div>
  <div class="tot" id="n_tot">الإجمالي: 0</div>
  <div class="row"><div><label>التأمين</label><input id="n_dep" type="number" inputmode="decimal" value="0" placeholder="0"></div>
   <div><label>مدفوع مقدمًا</label><input id="n_paid" type="number" inputmode="decimal" value="0" placeholder="0"></div></div>
  <label>ملاحظات</label><input id="n_note" placeholder="اختياري">
  <div id="n_err" style="color:var(--er);margin-top:8px;font-size:14px;min-height:20px"></div>
  <button class="p" onclick="saveCon()">حفظ العقد</button></div>`}

function pickCar(){const s=$('n_car');if(!s)return;const o=s.selectedOptions[0];if(o)$('n_price').value=o.dataset.p||0;calcCon()}
function calcCon(){
 const car=$('n_car'),from=$('n_from').value,to=$('n_to').value,pr=n($('n_price').value);
 const days=(from&&to)?daysBetween(from,to):1;
 $('n_days').value=days;
 $('n_tot').textContent='الإجمالي: '+f(days*pr);
 const cid=car?car.value:'';
 const cf=cid&&from&&to?conflicting(cid,from,to):null;
 $('n_err').textContent=cf?'⚠ العربية محجوزة في الفترة دي — عقد تاني من '+dmy(cf.start_date)+' إلى '+dmy(cf.end_date):''}

async function saveCon(){
 const car=$('n_car').value,cust=$('n_cust').value;
 if(!car)return alert('مفيش عربية — ضيف عربية الأول');
 if(!cust)return alert('مفيش عميل — ضيف عميل الأول');
 const from=$('n_from').value,to=$('n_to').value;
 if(!from||!to)return alert('اختار التواريخ');
 if(to<from)return alert('تاريخ النهاية قبل البداية');
 const cf=conflicting(car,from,to);
 if(cf)return alert('العربية محجوزة في الفترة دي:\nمن '+dmy(cf.start_date)+' إلى '+dmy(cf.end_date));
 const days=daysBetween(from,to),pr=n($('n_price').value),total=f2(days*pr);
 const row={car_id:car,customer_id:cust,service:$('n_svc').value,start_date:from,end_date:to,daily_price:pr,days,total,deposit:n($('n_dep').value),status:'active',notes:$('n_note').value.trim()};
 const r=await sb.from('contracts').insert(row).select('id').single();
 if(r.error){status('فشل الحفظ','bad');alert(String(r.error.message||'').includes('CONTRACT_OVERLAP')||String(r.error.code)==='23505'?'العربية محجوزة في الفترة دي':'حصل خطأ، حاول تاني');return}
 const id=r.data.id;
 const paid=n($('n_paid').value);
 if(paid>0)await sb.from('payments').insert({contract_id:id,customer_id:cust,amount:paid,paid_on:from,note:'دفعة مقدمة'});
 if(from<=today()&&to>=today())await sb.from('cars').update({status:'rented'}).eq('id',car);
 await pull();dr={kind:'con',id};drs=[];render();window.scrollTo(0,0)}

function conView(id){
 const c=conById(id);if(!c)return '<div class="card">العقد مش موجود</div>';
 const car=carById(c.car_id),cu=custById(c.customer_id);
 const pays=D.payments.filter(p=>p.contract_id===id);
 const paid=paidOf(id),due=Math.max(0,f2(n(c.total)-paid));
 return `<button class="back" onclick="back()">› رجوع</button>
 <div class="card"><b style="font-size:20px">عقد ${esc(cu?.name||'—')}</b>
  <div class="dt"><span>السيارة</span><b>${esc(car?.plate||'—')} ${esc(carName(car))}</b></div>
  <div class="dt"><span>نوع الخدمة</span><b>${esc(c.service)}</b></div>
  <div class="dt"><span>من ← إلى</span><b>${dmy(c.start_date)} ← ${dmy(c.end_date)}</b></div>
  <div class="dt"><span>سعر اليوم × الأيام</span><b>${f(c.daily_price)} × ${c.days}</b></div>
  <div class="dt"><span>الإجمالي</span><b>${f(c.total)}</b></div>
  <div class="dt"><span>التأمين</span><b>${f(c.deposit)}</b></div>
  <div class="dt"><span>المدفوع</span><b class="grn">${f(paid)}</b></div>
  <div class="dt"><span>المتبقي</span><b class="${due>0?'red':'grn'}">${f(due)}</b></div>
  <div class="dt"><span>الحالة</span><b>${esc(CSTAT[c.status]||c.status)}</b></div>
  ${c.notes?`<div class="dt"><span>ملاحظات</span><b>${esc(c.notes)}</b></div>`:''}</div>
 <div class="card noprint"><b>تسجيل دفعة</b>
  <div class="row"><div><label>المبلغ</label><input id="p_amt" type="number" inputmode="decimal" value="${due>0?due:''}"></div>
   <div><label>التاريخ</label><input id="p_date" type="date" value="${today()}"></div></div>
  <label>ملاحظة</label><input id="p_note" placeholder="اختياري">
  <button class="p" onclick="addPay('${c.id}')">حفظ الدفعة</button></div>
 <div class="card noprint"><div class="row"><button class="s" onclick="printInv('${c.id}')">🖨 فاتورة</button>
  <button class="s" onclick="shareInv('${c.id}')">📤 إرسال الفاتورة</button></div>
  <div class="row" style="margin-top:8px">
   ${c.status==='active'?`<button class="ok2" onclick="endCon('${c.id}')">إنهاء العقد</button>`:''}
   ${c.status!=='cancelled'?`<button class="s" style="color:var(--er)" onclick="cancelCon('${c.id}')">إلغاء العقد</button>`:''}
   <button class="s" style="color:var(--er)" onclick="delCon('${c.id}')">مسح</button></div></div>
 <div class="card"><b>الدفعات (${pays.length})</b>${pays.map(p=>`<div class="dt"><span>${dmy(p.paid_on)}<br><small>${esc(p.note||'')}</small></span><b class="grn">${f(p.amount)}</b></div>`).join('')||'<small>لا يوجد</small>'}</div>
 <div id="printarea"></div>`}

async function addPay(cid){
 const c=conById(cid);if(!c)return;
 const amt=n($('p_amt').value);if(amt<=0)return alert('اكتب المبلغ');
 if(await wr(sb.from('payments').insert({contract_id:cid,customer_id:c.customer_id,amount:amt,paid_on:$('p_date').value||today(),note:$('p_note').value.trim()}),'فشل حفظ الدفعة'))render()}
async function endCon(id){
 if(!confirm('إنهاء العقد؟'))return;
 const c=conById(id);
 if(await wr(sb.from('contracts').update({status:'ended'}).eq('id',id),'فشل')){
  const other=D.contracts.find(x=>x.id!==id&&x.car_id===c.car_id&&activeNow(x));
  if(!other)await sb.from('cars').update({status:'available'}).eq('id',c.car_id);
  await pull();render()}}
async function cancelCon(id){
 if(!confirm('إلغاء العقد؟'))return;
 const c=conById(id);
 if(await wr(sb.from('contracts').update({status:'cancelled'}).eq('id',id),'فشل')){
  const other=D.contracts.find(x=>x.id!==id&&x.car_id===c.car_id&&activeNow(x));
  if(!other)await sb.from('cars').update({status:'available'}).eq('id',c.car_id);
  await pull();render()}}
async function delCon(id){
 if(!confirm('مسح العقد وكل دفعاته؟'))return;
 if(await wr(sb.from('contracts').delete().eq('id',id),'فشل المسح')){dr=null;drs=[];render()}}

/* ---- payments ---- */
function paysView(){
 const m=window._pm||ym();
 const a=D.payments.filter(p=>monthOf(p.paid_on)===m);
 const cons=D.contracts.filter(c=>c.status!=='cancelled');
 return `
 <div class="card"><b>تحصيل جديد</b>
  <label>العقد / العميل</label>
  <select id="q_con">${cons.map(c=>`<option value="${c.id}">${esc(custById(c.customer_id)?.name||'—')} · ${esc(carById(c.car_id)?.plate||'—')} · متبقي ${f(dueOf(c))}</option>`).join('')||'<option value="">مفيش عقود</option>'}</select>
  <div class="row"><div><label>المبلغ</label><input id="q_amt" type="number" inputmode="decimal"></div>
   <div><label>التاريخ</label><input id="q_date" type="date" value="${today()}"></div></div>
  <label>ملاحظة</label><input id="q_note" placeholder="اختياري">
  <button class="p" onclick="addPay2()">حفظ التحصيل</button></div>
 <div class="card filt"><label>الشهر</label><input type="month" value="${m}" onchange="window._pm=this.value||'${ym()}';render()"></div>
 <div class="bar"><b>تحصيلات ${m}</b><b class="grn">${f(sum(a,'amount'))}</b></div>
 ${a.map(p=>`<div class="li" onclick="dg({kind:'con',id:'${p.contract_id||''}'})">
   <div>${esc(custById(p.customer_id)?.name||'—')}<small>${dmy(p.paid_on)} · ${esc(p.note||'')}</small></div>
   <div><b class="grn">${f(p.amount)}</b></div></div>`).join('')||'<div class="card"><small>مفيش تحصيلات الشهر ده.</small></div>'}`}

async function addPay2(){
 const cid=$('q_con').value;if(!cid)return alert('مفيش عقود');
 const c=conById(cid);const amt=n($('q_amt').value);
 if(amt<=0)return alert('اكتب المبلغ');
 if(await wr(sb.from('payments').insert({contract_id:cid,customer_id:c.customer_id,amount:amt,paid_on:$('q_date').value||today(),note:$('q_note').value.trim()}),'فشل حفظ التحصيل'))render()}

/* ---- expenses ---- */
function expsView(){
 const m=window._xm||ym();
 const a=D.expenses.filter(e=>monthOf(e.spent_on)===m);
 const byc={};a.forEach(e=>byc[e.category]=(byc[e.category]||0)+n(e.amount));
 return `
 <div class="card"><b>مصروف جديد</b>
  <div class="row"><div><label>النوع</label><select id="x_cat">${Object.entries(EXP).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
   <div><label>المبلغ</label><input id="x_amt" type="number" inputmode="decimal"></div></div>
  <div class="row"><div><label>السيارة</label><select id="x_car"><option value="">عام (مش مرتبط بعربية)</option>${D.cars.map(c=>`<option value="${c.id}">${esc(c.plate)}</option>`).join('')}</select></div>
   <div><label>التاريخ</label><input id="x_date" type="date" value="${today()}"></div></div>
  <label>ملاحظة</label><input id="x_note" placeholder="اختياري">
  <button class="p" onclick="addExp()">حفظ المصروف</button></div>
 <div class="card filt"><label>الشهر</label><input type="month" value="${m}" onchange="window._xm=this.value||'${ym()}';render()"></div>
 <div class="bar"><b>مصروفات ${m}</b><b class="red">${f(sum(a,'amount'))}</b></div>
 <div class="card">${Object.entries(EXP).map(([k,v])=>`<div class="dt"><span>${v}</span><b>${f(byc[k]||0)}</b></div>`).join('')}</div>
 ${a.map(e=>`<div class="li"><div>${esc(EXP[e.category]||e.category)} · ${dmy(e.spent_on)}<small>${esc(carById(e.car_id)?.plate||'عام')} ${e.note?'· '+esc(e.note):''}</small></div>
   <div style="display:flex;align-items:center;gap:6px"><b class="red">${f(e.amount)}</b><button class="x" onclick="delExp('${e.id}')">×</button></div></div>`).join('')||'<div class="card"><small>مفيش مصروفات الشهر ده.</small></div>'}`}

async function addExp(){
 const amt=n($('x_amt').value);if(amt<=0)return alert('اكتب المبلغ');
 const car=$('x_car').value||null;
 if(await wr(sb.from('expenses').insert({car_id:car,category:$('x_cat').value,amount:amt,spent_on:$('x_date').value||today(),note:$('x_note').value.trim()}),'فشل حفظ المصروف'))render()}
async function delExp(id){if(!confirm('مسح المصروف؟'))return;if(await wr(sb.from('expenses').delete().eq('id',id),'فشل'))render()}
/* ---- reports ---- */
function repView(){
 const from=window._rf||(ym()+'-01'),to=window._rt||today();
 const cons=D.contracts.filter(c=>c.status!=='cancelled'&&c.start_date<=to&&c.end_date>=from);
 const pays=D.payments.filter(p=>p.paid_on>=from&&p.paid_on<=to);
 const exps=D.expenses.filter(e=>e.spent_on>=from&&e.spent_on<=to);
 const inc=sum(pays,'amount'),exp=sum(exps,'amount'),val=sum(cons,'total');
 const srv=SERVICES.map(s=>{const a=cons.filter(c=>c.service===s);return {s,cnt:a.length,val:sum(a,'total'),inc:sum(pays.filter(p=>conById(p.contract_id)?.service===s),'amount')}});
 const cars=D.cars.map(c=>{const a=cons.filter(x=>x.car_id===c.id);return {c,n:a.length,val:sum(a,'total')}}).filter(x=>x.n>0).sort((x,y)=>y.n-x.n);
 return `
 <div class="card filt"><div class="row"><div><label>من</label><input type="date" value="${from}" onchange="window._rf=this.value;render()"></div>
  <div><label>إلى</label><input type="date" value="${to}" onchange="window._rt=this.value;render()"></div></div>
  <div class="row" style="margin-top:8px"><button class="s" onclick="window._rf='${ym()}-01';window._rt='${today()}';render()">الشهر الحالي</button>
   <button class="s" onclick="window._rf='${ym()}-01';window._rt='${ym()}-31';render()">الشهر كامل</button></div></div>
 <div class="grid">
  <div class="k">إيراد الفترة<b class="grn">${f(inc)}</b><small>تحصيلات فعلية</small></div>
  <div class="k">قيمة العقود<b>${f(val)}</b><small>${cons.length} عقد</small></div>
  <div class="k">مصروفات الفترة<b class="red">${f(exp)}</b><small>${exps.length} مصروف</small></div>
  <div class="k">الربح<b class="${inc-exp>=0?'grn':'red'}">${f(inc-exp)}</b><small>إيراد − مصروفات</small></div></div>
 <div class="card"><b>حسب نوع الخدمة</b><small style="display:block;margin-bottom:6px">${dmy(from)} ← ${dmy(to)}</small>
  ${srv.map(x=>`<div class="dt"><span>${x.s}<br><small>${x.cnt} عقد · تحصيل ${f(x.inc)}</small></span><b>${f(x.val)}</b></div>`).join('')}</div>
 <div class="card"><b>السيارات الأكثر تأجيرًا</b>
  ${cars.map((x,i)=>`<div class="dt"><span>${i+1}. ${esc(x.c.plate)} ${esc(carName(x.c))}<br><small>${x.n} عقد</small></span><b>${f(x.val)}</b></div>`).join('')||'<small>لا يوجد</small>'}</div>
 <div class="card"><b>كشف حساب عميل</b>
  <select id="r_cust">${D.customers.map(c=>`<option value="${c.id}">${esc(c.name)} — متبقي ${f(custDue(c.id))}</option>`).join('')||'<option value="">مفيش عملاء</option>'}</select>
  <div class="row" style="margin-top:10px"><button class="s" onclick="openStmt()">عرض الكشف</button>
   <button class="s" onclick="shareStmt($('r_cust').value)">📤 إرسال</button></div></div>
 <div class="card noprint"><button class="p" style="margin-top:0" onclick="printRep('${from}','${to}')">🖨 طباعة تقرير الفترة</button>
  <small style="display:block;margin-top:8px">من نافذة الطباعة اختار "حفظ كـ PDF" وابعته واتساب.</small></div>
 <div class="card noprint"><b>تصدير</b>
  <div class="row" style="margin-top:8px"><button class="s" onclick="csvCon('${from}','${to}')">العقود CSV</button>
   <button class="s" onclick="csvPay('${from}','${to}')">التحصيلات CSV</button></div></div>`}

function openStmt(){const id=$('r_cust').value;if(!id)return alert('مفيش عملاء');dg({kind:'cust',id})}

/* ---- print ---- */
function printDoc(html){
 let d=$('prn');
 if(!d){d=document.createElement('div');d.id='prn';document.body.appendChild(d)}
 d.innerHTML=`<div class="h"><div><h2>مكتب تأجير سيارات</h2><small>عقود · تحصيلات · مصروفات</small></div><img src="icon-192.png" style="height:56px"></div>${html}<div style="margin-top:14px;font-size:12px;color:#444">تاريخ الطباعة: ${dmy(today())}</div>`;
 window.print()}

function invHtml(id){
 const c=conById(id),car=carById(c.car_id),cu=custById(c.customer_id);
 const paid=paidOf(id);
 return `<h3 style="margin:6px 0">فاتورة إيجار سيارة</h3>
 <table style="margin-bottom:8px">
  <tr><td>العميل</td><td>${esc(cu?.name||'')}</td><td>التليفون</td><td>${esc(cu?.phone||'')}</td></tr>
  <tr><td>السيارة</td><td>${esc(car?.plate||'')} ${esc(carName(car))}</td><td>نوع الخدمة</td><td>${esc(c.service)}</td></tr>
  <tr><td>من</td><td>${dmy(c.start_date)}</td><td>إلى</td><td>${dmy(c.end_date)}</td></tr>
 </table>
 <table><tr><th>البيان</th><th>القيمة</th></tr>
  <tr><td>${c.days} يوم × ${f(c.daily_price)}</td><td>${f(c.total)}</td></tr>
  <tr><td>التأمين</td><td>${f(c.deposit)}</td></tr>
  <tr><td>المدفوع</td><td>${f(paid)}</td></tr>
  <tr><td><b>المتبقي</b></td><td><b>${f(Math.max(0,f2(n(c.total)-paid)))}</b></td></tr>
 </table>
 ${c.notes?`<p style="font-size:13px">ملاحظات: ${esc(c.notes)}</p>`:''}`}

function stmtHtml(id){
 const cu=custById(id),cons=D.contracts.filter(c=>c.customer_id===id),pays=D.payments.filter(p=>p.customer_id===id);
 return `<h3 style="margin:6px 0">كشف حساب عميل</h3>
 <table style="margin-bottom:8px"><tr><td>العميل</td><td>${esc(cu.name)}</td><td>التليفون</td><td>${esc(cu.phone||'')}</td></tr></table>
 <table><tr><th>التاريخ</th><th>البيان</th><th>عليه</th><th>له</th></tr>
  ${cons.filter(c=>c.status!=='cancelled').map(c=>`<tr><td>${dmy(c.start_date)}</td><td>عقد ${esc(carById(c.car_id)?.plate||'')} (${esc(c.service)})</td><td>${f(c.total)}</td><td></td></tr>`).join('')}
  ${pays.map(p=>`<tr><td>${dmy(p.paid_on)}</td><td>دفعة ${esc(p.note||'')}</td><td></td><td>${f(p.amount)}</td></tr>`).join('')}
 </table>
 <div style="margin-top:10px;font-size:16px"><b>إجمالي المتبقي: ${f(custDue(id))}</b></div>`}

function printInv(id){const c=conById(id);if(!c)return;printDoc(invHtml(id))}
function printStmt(id){const c=custById(id);if(!c)return;printDoc(stmtHtml(id))}
function printRep(from,to){
 const cons=D.contracts.filter(c=>c.status!=='cancelled'&&c.start_date<=to&&c.end_date>=from);
 const pays=D.payments.filter(p=>p.paid_on>=from&&p.paid_on<=to);
 const exps=D.expenses.filter(e=>e.spent_on>=from&&e.spent_on<=to);
 const inc=sum(pays,'amount'),exp=sum(exps,'amount');
 printDoc(`<h3 style="margin:6px 0">تقرير الفترة ${dmy(from)} ← ${dmy(to)}</h3>
 <table><tr><th>البند</th><th>القيمة</th></tr>
  <tr><td>عدد العقود</td><td>${cons.length}</td></tr>
  <tr><td>قيمة العقود</td><td>${f(sum(cons,'total'))}</td></tr>
  <tr><td>التحصيلات</td><td>${f(inc)}</td></tr>
  <tr><td>المصروفات</td><td>${f(exp)}</td></tr>
  <tr><td><b>الربح</b></td><td><b>${f(inc-exp)}</b></td></tr></table>
 <h4 style="margin:12px 0 4px">حسب نوع الخدمة</h4>
 <table><tr><th>النوع</th><th>عقود</th><th>قيمة</th></tr>
  ${SERVICES.map(s=>{const a=cons.filter(c=>c.service===s);return `<tr><td>${s}</td><td>${a.length}</td><td>${f(sum(a,'total'))}</td></tr>`}).join('')}</table>`)}
function printShare(html){printDoc(html)}

/* ---- csv ---- */
function dl(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
function csvOut(name,head,rows){
 const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
 dl(name,'\ufeff'+[head,...rows].map(r=>r.map(q).join(',')).join('\r\n'),'text/csv;charset=utf-8')}
function csvCon(from,to){
 const a=D.contracts.filter(c=>c.start_date<=to&&c.end_date>=from);
 csvOut('contracts-'+from+'_'+to+'.csv',['العميل','السيارة','نوع الخدمة','من','إلى','أيام','سعر اليوم','الإجمالي','التأمين','المدفوع','المتبقي','الحالة'],
  a.map(c=>[custById(c.customer_id)?.name||'',carById(c.car_id)?.plate||'',c.service,c.start_date,c.end_date,c.days,c.daily_price,c.total,c.deposit,paidOf(c.id),dueOf(c),CSTAT[c.status]||c.status]))}
function csvPay(from,to){
 const a=D.payments.filter(p=>p.paid_on>=from&&p.paid_on<=to);
 csvOut('payments-'+from+'_'+to+'.csv',['التاريخ','العميل','المبلغ','ملاحظة'],
  a.map(p=>[p.paid_on,custById(p.customer_id)?.name||'',p.amount,p.note||'']))}

/* ---- canvas doc + share ---- */
const CVF='"Noto Naskh Arabic","Noto Sans Arabic",Tahoma,Arial';
function cvDoc(title,headPairs,cols,rows,totals){
 const W=1000,PAD=48;
 const cv=document.createElement('canvas');cv.width=W;
 const x0=cv.getContext('2d');
 let y=0;
 // measure
 x0.font='24px '+CVF;
 const lineH=34;
 const hh=150+headPairs.length*34;
 const th=44;
 let bodyH=0;rows.forEach(r=>{bodyH+=lineH+10});
 const totH=totals.length*36+20;
 cv.height=hh+th+bodyH+totH+90;
 const x=cv.getContext('2d');
 x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);
 x.textAlign='right';x.direction='rtl';x.textBaseline='alphabetic';
 x.fillStyle='#101d38';x.fillRect(0,0,W,110);
 x.fillStyle='#f4f7fc';x.font='bold 34px '+CVF;x.fillText('مكتب تأجير سيارات',W-PAD,60);
 x.font='20px '+CVF;x.fillStyle='#c9d6e8';x.fillText('عقود · تحصيلات · مصروفات',W-PAD,92);
 x.fillStyle='#101d38';x.font='bold 30px '+CVF;x.fillText(title,W-PAD,160);
 y=196;
 x.font='22px '+CVF;
 headPairs.forEach(p=>{x.fillStyle='#5b6b75';x.fillText(p[0]+': '+p[1],W-PAD,y);y+=34});
 y+=10;
 // table
 const inner=W-2*PAD;
 const xs=[];let acc=W-PAD;
 const ws=cols.map(c=>c[1]);
 const tot=ws.reduce((a,b)=>a+b,0);
 ws.forEach(w=>{xs.push(acc);acc-=inner*w/tot});
 x.fillStyle='#eef2f4';x.fillRect(PAD,y,inner,th);
 x.fillStyle='#15202b';x.font='bold 20px '+CVF;
 cols.forEach((c,i)=>x.fillText(c[0],xs[i]-12,y+30));
 y+=th;x.font='21px '+CVF;
 rows.forEach(r=>{
  x.fillStyle='#15202b';
  cols.forEach((c,i)=>x.fillText(String(r[i]==null?'':r[i]),xs[i]-12,y+28));
  x.fillStyle='#e3e9ec';x.fillRect(PAD,y+lineH+2,inner,1);
  y+=lineH+10});
 y+=14;
 x.font='bold 24px '+CVF;
 totals.forEach(t=>{x.fillStyle='#15202b';x.fillText(t,W-PAD,y);y+=36});
 x.font='18px '+CVF;x.fillStyle='#66757f';x.fillText('تاريخ الطباعة: '+dmy(today()),W-PAD,y+16);
 return cv}

async function shareCanvas(cv,name,text){
 try{
  const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
  const file=new File([blob],name,{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
   await navigator.share({files:[file],text:text||''});return}
  dl(name,blob,'image/png');
 }catch(e){if(e&&e.name==='AbortError')return;alert('مش هينفع المشاركة هنا — الصورة اتحفظت في التنزيلات')}}

async function shareInv(id){
 const c=conById(id);if(!c)return;
 const car=carById(c.car_id),cu=custById(c.customer_id),paid=paidOf(id);
 const cv=cvDoc('فاتورة إيجار سيارة',[['العميل',cu?.name||''],['التليفون',cu?.phone||''],['السيارة',(car?.plate||'')+' '+carName(car)],['نوع الخدمة',c.service],['من',dmy(c.start_date)],['إلى',dmy(c.end_date)]],
  [['البيان',3],['القيمة',1]],
  [['الأيام',c.days],['سعر اليوم',f(c.daily_price)],['التأجير',f(c.total)],['التأمين',f(c.deposit)],['المدفوع',f(paid)]],
  ['الإجمالي: '+f(c.total),'المتبقي: '+f(Math.max(0,f2(n(c.total)-paid)))]);
 await shareCanvas(cv,'invoice-'+c.start_date+'.png','فاتورة إيجار')}

async function shareStmt(id){
 const cu=custById(id);if(!cu)return;
 const cons=D.contracts.filter(c=>c.customer_id===id&&c.status!=='cancelled');
 const pays=D.payments.filter(p=>p.customer_id===id);
 const rows=[...cons.map(c=>[dmy(c.start_date),'عقد '+(carById(c.car_id)?.plate||''),f(c.total),'']),
             ...pays.map(p=>[dmy(p.paid_on),'دفعة '+(p.note||''),'',f(p.amount)])];
 const cv=cvDoc('كشف حساب عميل',[['العميل',cu.name],['التليفون',cu.phone||'']],[['التاريخ',2],['البيان',3],['عليه',1],['له',1]],rows,['المتبقي: '+f(custDue(id))]);
 await shareCanvas(cv,'statement-'+String(cu.name)+'.png','كشف حساب')}

/* ---- boot ---- */
(function(){
 const s=document.createElement('style');
 s.textContent='@media print{body>*{display:none!important}#prn{display:block!important;color:#000;background:#fff;padding:14px;font-family:"Cairo",Tahoma,Arial}#prn table{width:100%;border-collapse:collapse;margin-top:6px}#prn th,#prn td{border-bottom:1px solid #999;padding:7px 6px;font-size:14px;text-align:right}#prn h2,#prn h3,#prn h4{margin:4px 0}#prn .h{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #333;padding-bottom:8px;margin-bottom:10px}#prn{max-width:900px;margin:0 auto}}';
 document.head.appendChild(s);
})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
boot();
