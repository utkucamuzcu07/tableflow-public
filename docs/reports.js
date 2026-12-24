(()=>{const module={exports:{}};
const format=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'});
function businessDate(value=new Date()){
 const date=new Date(value);
 if(!Number.isFinite(date.getTime()))return null;
 const parts=Object.fromEntries(format.formatToParts(date).map(p=>[p.type,p.value]));
 return parts.year+'-'+parts.month+'-'+parts.day;
}
const round=n=>Math.round((n+Number.EPSILON)*100)/100;
function validDate(s){
 return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&businessDate(s+'T12:00:00Z')===s;
}
function dailyReport(history,tables,menu,date,closings=[]){
 const methods={Nakit:0,Kart:0,'Diğer':0};
 const closed=history.filter(h=>businessDate(h.closedAt)===date);
 let paymentCount=0,undatedPayments=0;
 function collect(payment,fallback){
  const at=payment.at||fallback;
  if(!at){undatedPayments++;return;}
  if(businessDate(at)!==date||!Object.hasOwn(methods,payment.method)||!Number.isFinite(payment.amount))return;
  methods[payment.method]=round(methods[payment.method]+payment.amount);paymentCount++;
 }
 for(const h of history){
  for(const p of h.payments||[])collect(p,h.closedAt);
 }
 for(const t of Object.values(tables))for(const p of t.payments||[])collect(p,null);
 const openTables=Object.values(tables).filter(t=>t.items.length).length;
 const outstanding=round(Object.values(tables).reduce((s,t)=>s+t.items.reduce((a,i)=>a+(menu[i]?.price||0),0)-(t.payments||[]).reduce((a,p)=>a+p.amount,0),0));
 return {date,today:businessDate(),closedCount:closed.length,closedTotal:round(closed.reduce((s,h)=>s+(h.total||0),0)),
  methods,paymentCount,collected:round(Object.values(methods).reduce((a,b)=>a+b,0)),undatedPayments,
  unrecordedClosed:closed.filter(h=>!h.payments?.length).length,
  openTables,outstanding,closings:closings.filter(c=>c.date===date).slice().reverse()};
}
module.exports={businessDate,validDate,dailyReport,round};

window.DemoReports=module.exports;})();
