export const SERVICES = Object.freeze(['Dental care','General medicine','Women & children']);
export const PATIENTS = Object.freeze(Array.from({length:8},(_,i)=>({id:'P-'+String(i+1).padStart(3,'0'),label:'Sample patient '+String.fromCharCode(65+i)})));
export const PROVIDERS = Object.freeze([{id:'DENT',label:'Sample dental provider',services:['Dental care']},{id:'GP',label:'Sample general practitioner',services:['General medicine','Women & children']}]);
export const statusFlow=Object.freeze({'Scheduled':['Checked in','Cancelled','No-show'],'Checked in':['In consultation','Cancelled'],'In consultation':['Completed'],'Completed':[],'Cancelled':[],'No-show':[]});
export const LAB_STATES=Object.freeze(['Requested','Collected','Result received','Reviewed']);
export const dateOK = d => typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d+'T00:00Z')) && new Date(d+'T00:00Z').toISOString().slice(0,10)===d;
export const todayIST=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const minute=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)?+t.slice(0,2)*60 + +t.slice(3):-1;
export function hours(date){if(!dateOK(date))throw Error('Select a valid date.');return new Date(date+'T00:00Z').getUTCDay()===0?[1080,1260]:[540,1260];}
const int=(v,min,max,msg)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw Error(msg);return v};
const known=(v,arr,msg)=>{if(!arr.includes(v))throw Error(msg);return v};
const idOK=id=>typeof id==='string'&&/^[A-Z0-9-]{1,60}$/.test(id);
const unique=(rows,id)=>{if(!idOK(id)||rows.some(r=>r.id===id))throw Error('Invalid or duplicate record ID.');};
const label=v=>{if(typeof v!=='string'||!v.trim()||v.length>80||/[\x00-\x1f]/.test(v))throw Error('Enter a short printable sample label.');return v.trim()};
const patient=id=>known(id,PATIENTS.map(p=>p.id),'Choose a sample patient.');
export function addAppointment(s,r){
 unique(s.appointments,r.id);patient(r.patient);known(r.service,SERVICES,'Choose a clinic service.');
 const p=PROVIDERS.find(x=>x.id===r.provider);if(!p||!p.services.includes(r.service))throw Error('Provider does not cover this service.');
 const [open,close]=hours(r.date),start=minute(r.start),duration=int(r.duration,15,120,'Choose 15–120 minutes.');
 if(start<open||start+duration>close)throw Error('Appointment must fit published clinic hours.');
 if(s.appointments.some(a=>a.date===r.date&&!['Cancelled','No-show'].includes(a.status)&&minute(a.start)<start+duration&&start<minute(a.start)+a.duration&&(a.provider===r.provider||a.patient===r.patient)))throw Error('Provider or patient already booked during that time.');
 return {...s,appointments:[...s.appointments,{id:r.id,patient:r.patient,service:r.service,provider:r.provider,date:r.date,start:r.start,duration,status:'Scheduled'}]};
}
export function transition(s,id,status){const a=s.appointments.find(x=>x.id===id);if(!a||!statusFlow[a.status].includes(status))throw Error('This appointment status change is not allowed.');return {...s,appointments:s.appointments.map(x=>x.id===id?{...x,status}:x)};}
function completed(s,id){const a=s.appointments.find(x=>x.id===id&&x.status==='Completed');if(!a)throw Error('Choose a completed consultation.');return a}
export function addLab(s,r){unique(s.labs,r.id);patient(r.patient);known(r.kind,['Lab request','External referral'],'Choose request type.');if(!dateOK(r.date))throw Error('Choose a date.');return {...s,labs:[...s.labs,{id:r.id,patient:r.patient,kind:r.kind,title:label(r.title),date:r.date,status:'Requested'}]}}
export function advanceLab(s,id){const r=s.labs.find(x=>x.id===id);const n=LAB_STATES.indexOf(r?.status);if(n<0||n>=LAB_STATES.length-1)throw Error('Request is already final.');return {...s,labs:s.labs.map(x=>x.id===id?{...x,status:LAB_STATES[n+1]}:x)}}
export function addInvoice(s,r){unique(s.invoices,r.id);const a=completed(s,r.appointment);if(s.invoices.some(x=>x.appointment===a.id))throw Error('An invoice already exists for this consultation.');const amount=int(r.amount,0,100000000,'Amount must be in whole paise (up to ₹1,000,000).');return {...s,invoices:[...s.invoices,{id:r.id,appointment:a.id,patient:a.patient,date:a.date,amount,paid:0}]}}
export function recordPayment(s,id,amount){const r=s.invoices.find(x=>x.id===id);if(!r)throw Error('Select an invoice.');int(amount,1,r.amount-r.paid,'Amount must fit the unpaid balance.');return {...s,invoices:s.invoices.map(x=>x.id===id?{...x,paid:x.paid+amount}:x)}}
export function addFollow(s,r){unique(s.followups,r.id);const a=completed(s,r.appointment);if(!dateOK(r.date)||r.date<a.date)throw Error('Follow-up date must be on or after the consultation.');return {...s,followups:[...s.followups,{id:r.id,appointment:a.id,patient:a.patient,date:r.date,title:label(r.title),done:false}]}}
export function finishFollow(s,id){if(!s.followups.some(x=>x.id===id&&!x.done))throw Error('Follow-up already completed or missing.');return {...s,followups:s.followups.map(x=>x.id===id?{...x,done:true}:x)}}
export function addStock(s,r){unique(s.stock,r.id);return {...s,stock:[...s.stock,{id:r.id,title:label(r.title),quantity:int(r.quantity,0,100000,'Choose a valid quantity.'),minimum:int(r.minimum,0,100000,'Choose a valid reorder threshold.')}]}}
export function changeStock(s,id,delta){const r=s.stock.find(x=>x.id===id);if(!r)throw Error('Item not found.');int(delta,-100000,100000,'Choose a whole quantity.');const quantity=int(r.quantity+delta,0,100000,'Stock cannot go below zero or exceed the limit.');return {...s,stock:s.stock.map(x=>x.id===id?{...x,quantity}:x)}}
export function empty(){return {version:1,appointments:[],labs:[],invoices:[],followups:[],stock:[]}}
export function seed(date=todayIST()){let s=empty();const [a]=hours(date),base=a===1080?18:9;for(let i=0;i<6;i++){const service=SERVICES[i%3];s=addAppointment(s,{id:'A-'+(i+1),patient:PATIENTS[i].id,provider:service===SERVICES[0]?'DENT':'GP',service,date,start:String(base+Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00'),duration:30});}
 for(const status of ['Checked in','In consultation','Completed'])s=transition(s,'A-1',status);
 s=transition(s,'A-2','Checked in');s=transition(s,'A-3','Checked in');s=transition(s,'A-3','In consultation');
 s=addInvoice(s,{id:'I-1',appointment:'A-1',amount:75000});s=recordPayment(s,'I-1',50000);
 s=addLab(s,{id:'L-1',patient:'P-002',kind:'External referral',title:'Sample referral',date});
 s=addFollow(s,{id:'F-1',appointment:'A-1',date,title:'Sample review scheduling'});
 for(const [i,title,q,min] of [[1,'Examination gloves',84,30],[2,'Sterile gauze',18,30],[3,'Disposable masks',120,40],[4,'Dental bibs',22,20]])s=addStock(s,{id:'S-'+i,title,quantity:q,minimum:min});return s;
}
export function validate(value){if(!value||value.version!==1||!['appointments','labs','invoices','followups','stock'].every(k=>Array.isArray(value[k])&&value[k].length<=1000))throw Error('Invalid stored records.');
 let s=empty();for(const r of value.appointments){
 s=addAppointment(s,r);const routes={Scheduled:[],'Checked in':['Checked in'],'In consultation':['Checked in','In consultation'],Completed:['Checked in','In consultation','Completed'],Cancelled:['Cancelled'],'No-show':['No-show']};
 if(!Object.hasOwn(routes,r.status))throw Error('Invalid status.');for(const status of routes[r.status])s=transition(s,r.id,status)}
 for(const r of value.labs){s=addLab(s,r);let i=LAB_STATES.indexOf(r.status);if(i<0)throw Error('Invalid lab status');while(i--)s=advanceLab(s,r.id)}
 for(const r of value.invoices){s=addInvoice(s,r);if(r.paid!==0)s=recordPayment(s,r.id,r.paid)}
 for(const r of value.followups){s=addFollow(s,r);if(typeof r.done!=='boolean')throw Error('Invalid follow-up state');if(r.done)s=finishFollow(s,r.id)}
 for(const r of value.stock)s=addStock(s,r);return s}
export function stats(s,from,to){if(!dateOK(from)||!dateOK(to)||from>to)throw Error('Choose an inclusive date range.');const inRange=r=>r.date>=from&&r.date<=to;const appts=s.appointments.filter(inRange),invoices=s.invoices.filter(inRange);return {appointments:appts.length,waiting:appts.filter(a=>a.status==='Checked in').length,consulting:appts.filter(a=>a.status==='In consultation').length,completed:appts.filter(a=>a.status==='Completed').length,billed:invoices.reduce((n,x)=>n+x.amount,0),paid:invoices.reduce((n,x)=>n+x.paid,0),followups:s.followups.filter(r=>!r.done&&inRange(r)).length,stockAlerts:s.stock.filter(x=>x.quantity<=x.minimum).length,byService:SERVICES.map(name=>({name,count:appts.filter(x=>x.service===name).length})),byStatus:Object.keys(statusFlow).map(name=>({name,count:appts.filter(x=>x.status===name).length}))};}
export const genericDrafts=Object.freeze(['Please check the clinic’s published hours and contact the front desk for appointment availability. Do not send medical or personal information in chat.','Please review the administrative checklist and coordinate through your approved clinic workspace.','For follow-up scheduling, please contact the clinic through its verified public information.']);
export function whatsappUrl(index){return Number.isInteger(index)&&genericDrafts[index]?'https://wa.me/?text='+encodeURIComponent(genericDrafts[index]):null}
