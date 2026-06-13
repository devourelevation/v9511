
const VERSION='V9.5.5 Commercial Controls Layout Polish';const $=id=>document.getElementById(id);const money=n=>(Number(n)||0).toLocaleString('en-AU',{style:'currency',currency:'AUD'});const num=v=>{let n=parseFloat(v);return isNaN(n)?0:n};const round1=v=>Math.round(num(v));const statuses=['Not Started','In Progress','Complete','Delayed'];
function defaultTasks(){return [['1','Site Induction / Install gates','',6,0.8,0,0,'Not Started',2,0,1,'',true],['2','Site setup, prep and distribution','',8,1,0,0,'Not Started',2,0,1,'',true],['3','Setup lifting equipment in shaft','',6,0.8,0,0,'Not Started',2,0,1,'',true],['4','Survey and plumbing shaft','',8,1,0,0,'Not Started',2,0,1,'',true],['5','Install base and pit equipment','',8,1,0,0,'Not Started',2,0,1,'',true],['6','Frame and rails / brackets','',20,2.5,0,0,'Not Started',2,0,1,'',true],['7','Headroom / motor equipment','',16,2,0,0,'Not Started',2,1,1,'',true],['8','Install cabin / rails','',8,1,0,0,'Not Started',2,0,1,'',true],['9','Install doors and frames','',16,2,0,0,'Not Started',2,0,1,'',true],['10','Governor / chain / mechanical','',16,2,0,0,'Not Started',2,0,1,'',true],['11','Shaft wiring','',16,2,0,0,'Not Started',0,1,1,'',true],['12','Car / cabin wiring','',8,1,0,0,'Not Started',0,1,1,'',true],['13','Final checks before commissioning','',8,1,0,0,'Not Started',1,1,0,'',true],['14','Commissioning and handover','',16,2,0,0,'Not Started',1,1,0,'',true]]}
let project={name:'Bundoora Apartments',client:'Builder / Client',pm:'Mark',contractValue:125000,forecastMethod:'commercial',numberOfFloors:2,loadKgs:630,doorType:'Centre opening slide doors',entryType:'Single entry',liftType:'MRL',jobType:'New Installation',powerRequirement:'3 Phase 415VAC',currentLift:'Lift 1',lifts:{},commercial:{claims:[],purchaseOrders:[],variations:[]}};
function newLift(name){return {name,manualTotalHours:0,hoursPerDay:8,baselineStart:'',actualStart:'',costs:{w1Rate:100,w2Rate:110,w3Rate:55,lafha:0,accom:0,vehicle:0,fuel:0,flights:0,freight:0,materials:0,subcontractors:0,variations:0},tasks:defaultTasks()}}
function generateLifts(){project.name=$('projectName').value;project.client=$('client').value;project.pm=$('pm').value;project.contractValue=num($('contractValue').value);project.numberOfFloors=parseInt($('numberOfFloors').value)||1;let c=parseInt($('liftCount').value)||1;for(let i=1;i<=c;i++){let n='Lift '+i;if(!project.lifts[n])project.lifts[n]=newLift(n)}Object.keys(project.lifts).forEach(k=>{let i=parseInt(k.replace('Lift ',''));if(i>c)delete project.lifts[k]});project.currentLift='Lift 1';populateLiftSelect();renderAll()}
function populateLiftSelect(){let s=$('selectedLift');s.innerHTML=Object.keys(project.lifts).map(k=>`<option ${k==project.currentLift?'selected':''}>${k}</option>`).join('')}
function lift(){return project.lifts[project.currentLift]||Object.values(project.lifts)[0]}
function switchLift(n){project.currentLift=n;loadLiftInputs();renderAll()}
function setLiftField(k,v){lift()[k]=v}function setLiftCost(k,v){lift().costs[k]=v}
function loadLiftInputs(){let l=lift();if(!l)return;$('manualTotalHours').value=l.manualTotalHours||'';$('hoursPerDay').value=l.hoursPerDay||8;$('baselineStart').value=l.baselineStart||'';$('actualStart').value=l.actualStart||'';Object.keys(l.costs).forEach(k=>{if($(k))$(k).value=l.costs[k]})}

function ensureCommercial(){
  if(!project.commercial) project.commercial={claims:[],purchaseOrders:[],variations:[]};
  project.commercial.claims=project.commercial.claims||[];
  project.commercial.purchaseOrders=project.commercial.purchaseOrders||[];
  project.commercial.variations=project.commercial.variations||[];
}
function approvedVariationStatuses(){return ['Approved','Invoiced','Paid']}
function commercialApprovedVariations(liftName){
  ensureCommercial();
  const all=project.commercial.variations.filter(v=>approvedVariationStatuses().includes(v.status));
  if(!liftName) return all.reduce((a,v)=>a+num(v.value),0);
  const liftCount=Object.keys(project.lifts).length||1;
  return all.reduce((a,v)=>a+((v.lift===liftName)?num(v.value):(v.lift==='Project'?num(v.value)/liftCount:0)),0);
}

function parseTaskDate(v){
  if(!v) return null;
  if(/^\d{4}-\d{2}-\d{2}$/.test(v)){ const d=new Date(v+'T00:00:00'); return isNaN(d)?null:d; }
  // Support older saved projects or manual text dates using Australian DD/MM/YYYY format.
  const m=String(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if(m){ const d=new Date(`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}T00:00:00`); return isNaN(d)?null:d; }
  return null;
}
function plannedHoursToDate(l){
  const today=new Date(); today.setHours(23,59,59,999);
  let hasDates=false, plannedToDate=0, earnedHours=0;
  for(const t of l.tasks){
    const d=parseTaskDate(t[2]);
    const ph=num(t[3]);
    earnedHours+=ph*(num(t[6])/100);
    if(d){ hasDates=true; if(d<=today) plannedToDate+=ph; }
  }
  // Practical controls rule: if actual progress is entered before the baseline date,
  // align PV to earned hours so SPI does not show a misleading PV=$0 state.
  if(hasDates && plannedToDate<=0 && earnedHours>0) return earnedHours;
  return hasDates?plannedToDate:0;
}
function pvStatus(l, plannedToDate){
  const dates=l.tasks.map(t=>parseTaskDate(t[2])).filter(Boolean).sort((a,b)=>a-b);
  const today=new Date(); today.setHours(23,59,59,999);
  const hasProgress=l.tasks.some(t=>num(t[5])>0 || num(t[6])>0);
  if(!dates.length) return {label:'No task dates', reason:'PV is $0 because no task dates have been entered.'};
  if(today<dates[0] && hasProgress) return {label:'Early progress', reason:'PV is aligned to earned progress because actual progress has been entered before the first planned task date.'};
  if(today<dates[0]) return {label:'Before baseline', reason:'PV is $0 because today is before the first planned task date.'};
  if(plannedToDate<=0) return {label:'Not due yet', reason:'PV is $0 because no scheduled task hours are due by today.'};
  return {label:'Planned value active', reason:'PV is based on scheduled task hours due by today.'};
}
function histogramWeeks(l){
  const c=calcLift(l);
  const hoursPerDay=Math.max(1,num(l.hoursPerDay)||8);
  const total=Math.max(1,l.manualTotalHours||c.planned||160);
  const weekCount=Math.max(1,Math.ceil(total/(hoursPerDay*5)));
  const weeks=Array.from({length:weekCount},()=>({planned:0,actual:0}));
  const bucket=total/weekCount;
  let cursor=0;
  l.tasks.forEach(t=>{
    const tc=calcTask(t,l.costs);
    const crew=num(t[8])+num(t[9])+num(t[10]);
    const ph=num(t[3]), uh=num(t[5]);
    const w=Math.min(weekCount-1,Math.floor(cursor/bucket));
    weeks[w].planned+=tc.resourceHours;
    weeks[w].actual+=uh*crew;
    cursor+=ph;
  });
  return weeks;
}
function liftPhase(c){
  if(c.earnedValue<=0 && c.actualCost>0) return 'Mobilisation';
  if(c.earnedValue<=0 && c.used<=0) return 'Not Started';
  return c.status;
}
function commercialStatusFromMargin(marginPct, margin, forecastFinal, BAC, CPI, noEarnedValue, VAC){
  // V9.4.6: Commercial status is strictly forecast position: VAC / EAC vs BAC.
  // CPI is reported separately as cost-efficiency monitoring and must not turn a positive VAC into "Over Budget".
  const v = (VAC!==undefined && VAC!==null) ? VAC : (BAC-forecastFinal);
  if(v < 0 || forecastFinal > BAC || margin < 0) return {status:'Commercial Over Budget', cls:'CommercialNegative', label:'🔴 Over Budget'};
  if(Math.abs(v) < 0.005) return {status:'Commercial At Budget', cls:'CommercialRisk', label:'🟡 At Budget'};
  if(marginPct < 10) return {status:'Commercial Low Margin', cls:'CommercialRisk', label:'🟡 Under Budget / Low Margin'};
  return {status:'Commercial Under Budget', cls:'CommercialHealthy', label:'🟢 Under Budget'};
}
function cpiMonitorLabel(p){
  if(p.noEarnedValue) return 'CPI N/A';
  if(p.CPI>=1) return '🟢 CPI Healthy';
  if(p.CPI>=0.90) return '🟡 Monitor CPI';
  return '🟡 Monitor CPI - actual costs exceeding earned value';
}
function unifiedStatus(c){
  // V9.4.7: Lift status is VAC/forecast based only. CPI is diagnostic, not the lift status driver.
  const hold = c.hold || false;
  const delayedCritical = c.delayedCritical || false;
  const vac = c.BAC - c.forecastFinal;
  if(delayedCritical) return 'Delayed';
  if(c.earnedValue<=0 && c.actualCost>0) return 'Mobilisation';
  if(c.earnedValue<=0 && c.used<=0) return 'Not Started';
  if(vac < 0 || c.margin < 0 || c.forecastFinal > c.BAC || c.remainingRaw < 0 || hold) return 'At Risk';
  return 'On Track';
}
function healthFromStatus(status, c){
  if(status==='Not Started') return 90;
  if(status==='Mobilisation') return 85;
  if(status==='On Track') return 92;
  if(status==='At Risk') return 72;
  if(status==='Delayed') return 45;
  return 80;
}
function calcLift(l){
  let rt=l.costs;
  let planned=l.tasks.reduce((a,t)=>a+num(t[3]),0);
  let used=l.tasks.reduce((a,t)=>a+num(t[5]),0);
  let total=l.manualTotalHours>0?l.manualTotalHours:planned;
  let labourBudget=0,labourActual=0,earnedHours=0;
  let w1=0,w2=0,w3=0;
  for(const t of l.tasks){
    let ph=num(t[3]), uh=num(t[5]), pct=num(t[6])/100;
    let crewRate=num(t[8])*num(rt.w1Rate)+num(t[9])*num(rt.w2Rate)+num(t[10])*num(rt.w3Rate);
    labourBudget+=ph*crewRate;
    labourActual+=uh*crewRate;
    earnedHours+=ph*pct;
    w1+=ph*num(t[8]); w2+=ph*num(t[9]); w3+=ph*num(t[10]);
  }
  let extras=['lafha','accom','vehicle','fuel','flights','freight','materials','subcontractors'].reduce((a,k)=>a+num(rt[k]),0);
  let approvedVars=num(rt.variations)+commercialApprovedVariations(l.name);
  let actualCost=labourActual+extras;

  // V9.4.5 hard fix: forecast labour cannot remain $0 when hours/rates exist.
  // It uses remaining task hours × weighted average worker rate, then adds labour already spent.
  let totalPlannedWorkerHours=w1+w2+w3;
  let weightedRate = totalPlannedWorkerHours>0 ? labourBudget/totalPlannedWorkerHours : 0;
  if(weightedRate<=0){
    // Fallback order: Worker 1 rate, then average of entered positive rates.
    const enteredRates=[num(rt.w1Rate),num(rt.w2Rate),num(rt.w3Rate)].filter(x=>x>0);
    weightedRate = num(rt.w1Rate)>0 ? num(rt.w1Rate) : (enteredRates.length ? enteredRates.reduce((a,b)=>a+b,0)/enteredRates.length : 0);
  }
  let remainingHours=Math.max(0,total-used);
  let remainingLabourForecast=remainingHours*weightedRate;
  let forecastLabour=labourActual+remainingLabourForecast;
  if(forecastLabour<=0 && total>0 && weightedRate>0){forecastLabour=total*weightedRate;}
  let forecastFinal=forecastLabour+extras;
  let liftContract=project.contractValue/(Object.keys(project.lifts).length||1);
  let BAC=liftContract+approvedVars;
  let margin=BAC-forecastFinal;
  let marginPct=BAC?margin/BAC*100:0;
  let earnedValue= total>0 ? (earnedHours/total)*BAC : 0;
  let plannedToDate=plannedHoursToDate(l);
  let pvInfo=pvStatus(l,plannedToDate);
  let plannedValue= total>0 ? (plannedToDate/total)*BAC : 0;
  let SPI=plannedValue>0?earnedValue/plannedValue:1;
  let CPI=actualCost>0?earnedValue/actualCost:1;
  let productivity=used>0?total/used*100:100;
  let delayedCritical=l.tasks.some(t=>t[7]=='Delayed' && t[12]);
  let hold=l.tasks.some(t=>String(t[11]||'').trim());
  let noEarnedValue=earnedValue<=0;
  let mobilisation=noEarnedValue && actualCost>0;
  let budgetOverrun=forecastFinal>BAC;
  let temp={planned,used,total,remaining:Math.max(0,total-used),remainingRaw:total-used,labourBudget,labourActual,forecastLabour,remainingLabourForecast,weightedRate,extras,actualCost,forecastFinal,costToComplete:Math.max(0,forecastFinal-actualCost),margin,marginPct,earnedHours,earnedValue,plannedValue,SPI,CPI,productivity,w1,w2,w3,approvedVars,liftContract,BAC,budgetOverrun,mobilisation,noEarnedValue,plannedToDate,pvInfo,delayedCritical,hold};
  let status=unifiedStatus(temp);
  let score=healthFromStatus(status,temp);
  if(!noEarnedValue){
    if(SPI<.9)score-=18; else if(SPI<1)score-=8;
    // CPI is monitored, but it should not overpower a positive forecast margin/VAC.
    if(CPI<.5)score-=8; else if(CPI<.9)score-=5; else if(CPI<1)score-=3;
  }
  if(hold)score-=5;
  score=Math.max(0,Math.min(100,Math.round(score)));
  let reasons=[];
  if(status==='Mobilisation') reasons.push('Mobilisation/pre-production costs recorded before measurable earned value.');
  else if(status==='Not Started') reasons.push('Project/lift not started; progress not yet reported.');
  if(delayedCritical) reasons.push('Critical path task marked Delayed.');
  if(!noEarnedValue && SPI<1) reasons.push('SPI below 1.00, program is behind planned value.');
  if(!noEarnedValue && CPI<1) reasons.push('CPI below 1.00: actual costs are exceeding earned value. Monitor cost performance.');
  if(budgetOverrun) reasons.push('Forecast Final Cost is greater than BAC.');
  if(margin<0) reasons.push('Forecast margin is negative.');
  if(hold) reasons.push('Active hold-up noted in task table.');
  if(used>total) reasons.push('Hours used exceed manual total hours. Remaining hours validation failed.');
  if(!reasons.length) reasons=['Project is on track based on current inputs.'];
  return {...temp,costs:rt,score,status,reasons};
}
function projectPhaseFrom(parts,p){
  const anyActive=parts.some(x=>x.earnedValue>0 || x.used>0);
  const anyCommissioning=Object.values(project.lifts).some(l=>l.tasks.some(t=>String(t[1]).toLowerCase().includes('commission') && (num(t[5])>0 || num(t[6])>0)));
  const allComplete=Object.values(project.lifts).every(l=>l.tasks.length && l.tasks.every(t=>num(t[6])>=100 || t[7]=='Complete'));
  if(allComplete)return 'Complete';
  if(anyCommissioning)return 'Commissioning';
  if(anyActive)return 'Active Construction';
  if(p && p.AC>0)return 'Mobilisation';
  return 'Not Started';
}
function forecastEAC(BAC,EV,AC,CPI,commercialForecast,method,used){
  method=method||project.forecastMethod||'commercial';
  if(method==='commercial') return commercialForecast;
  if(EV<=0 && used<=0) return BAC;
  if(CPI>0 && EV>0) return BAC/CPI;
  return AC+Math.max(0,BAC-EV);
}
function statusFromForecast(vac, delayedCritical, hold){
  if(delayedCritical) return 'Delayed';
  if(vac<0 || hold) return 'At Risk';
  return 'On Track';
}
function commercialPOCommitments(){
  ensureCommercial();
  return (project.commercial.purchaseOrders||[])
    .filter(p=>!['Cancelled'].includes(p.status))
    .reduce((a,p)=>a+num(p.value),0);
}
function calcProject(){
  let parts=Object.values(project.lifts).map(calcLift);
  let sum=k=>parts.reduce((a,x)=>a+x[k],0);
  let poCommit=commercialPOCommitments();
  let forecastFinal=sum('forecastFinal')+poCommit, actualCost=sum('actualCost'), forecastLabour=sum('forecastLabour');
  if(forecastLabour<=0){ forecastLabour=parts.reduce((a,x)=>a+(x.total||0)*(num(x.costs&&x.costs.w1Rate)||90),0); }
  let BAC=project.contractValue+sum('approvedVars');
  let margin=BAC-forecastFinal;
  let marginPct=BAC?margin/BAC*100:0;
  let PV=sum('plannedValue'),EV=sum('earnedValue'),AC=actualCost,used=sum('used');
  let noEarnedValue=EV<=0;
  let mobilisation=noEarnedValue && AC>0;
  let SPI=PV>0?EV/PV:1;
  let CPI=AC>0?EV/AC:1;
  let budgetOverrun=forecastFinal>BAC;
  let method=project.forecastMethod||'commercial';
  let EAC=forecastEAC(BAC,EV,AC,CPI,forecastFinal,method,used);
  if(!isFinite(EAC))EAC=method==='commercial'?forecastFinal:BAC;
  let VAC=BAC-EAC;
  let SV=EV-PV,CV=EV-AC;
  let TCPI=EV>0 && (BAC-AC)>0?(BAC-EV)/(BAC-AC):null;
  let phase=projectPhaseFrom(parts,{AC});
  let commercialStatus=commercialStatusFromMargin(marginPct,margin,forecastFinal,BAC,CPI,noEarnedValue,VAC);
  let delayed=parts.some(x=>x.status==='Delayed');
  let atRisk=parts.some(x=>x.status==='At Risk');
  let anyMobilisation=parts.some(x=>x.status==='Mobilisation');
  let allNotStarted=parts.every(x=>x.status==='Not Started');
  let status=delayed?'Delayed':atRisk?'At Risk':anyMobilisation?'Mobilisation':allNotStarted?'Not Started':'On Track';
  let score;
  if(status==='Mobilisation') score=Math.min(85, Math.round(parts.reduce((a,p)=>a+p.score,0)/(parts.length||1))||85);
  else if(status==='Not Started') score=90;
  else score=Math.round(parts.reduce((a,p)=>a+p.score,0)/(parts.length||1));
  // V9.4.7 health score: schedule + commercial forecast remain primary; CPI is a monitor only when VAC is positive.
  if(SPI>=0.90 && VAC>=0 && marginPct>=20 && status==='On Track') score=Math.max(score,88);
  if(commercialStatus.status==='Commercial At Budget' || commercialStatus.status==='Commercial Low Margin') score=Math.min(score,82);
  if(commercialStatus.status==='Commercial Over Budget') score=Math.min(score,55);
  if(!noEarnedValue && CPI<0.90 && VAC>=0) score=Math.min(score,85);
  if(!noEarnedValue && CPI<0.50 && VAC>=0) score=Math.min(score,82);
  score=Math.max(0,Math.min(100,Math.round(score)));
  let pvReasons=[...new Set(parts.map(x=>x.pvInfo?x.pvInfo.reason:'' ).filter(Boolean))];
  return {parts,pvReasons,forecastFinal,forecastLabour,actualCost,margin,marginPct,SPI,CPI,score,status,costToComplete:Math.max(0,EAC-AC),BAC,PV,EV,AC,EAC,VAC,SV,CV,TCPI,noEarnedValue,mobilisation,budgetOverrun,forecastMethod:method,phase,commercialStatus};
}
function syncProjectSetupFields(){ if($('numberOfFloors')) $('numberOfFloors').value=project.numberOfFloors||2; if($('loadKgs')) $('loadKgs').value=project.loadKgs||630; if($('doorType')) $('doorType').value=project.doorType||'Centre opening slide doors'; if($('entryType')) $('entryType').value=project.entryType||'Single entry'; if($('liftType')) $('liftType').value=project.liftType||'MRL'; if($('jobType')) $('jobType').value=project.jobType||'New Installation'; if($('powerRequirement')) $('powerRequirement').value=project.powerRequirement||'3 Phase 415VAC';}
function renderAll(){syncProjectSetupFields();project.name=$('projectName').value;project.client=$('client').value;project.pm=$('pm').value;project.contractValue=num($('contractValue').value);project.numberOfFloors=parseInt($('numberOfFloors').value)||1;project.loadKgs=num($('loadKgs').value)||project.loadKgs;project.doorType=$('doorType').value;project.entryType=$('entryType').value;project.liftType=$('liftType').value;project.jobType=$('jobType').value;project.powerRequirement=$('powerRequirement').value;populateLiftSelect();loadLiftInputs();renderTasks();renderMobile();renderGantt();renderDash();renderExecutive();renderCommercial();renderCommercialControls();renderHistogram();renderProjectControls();renderQA()}
function updateProgram(){renderAll();saveLocal(false)}
function evmColour(value){value=num(value);return value>1?'🟢':value>=0.90?'🟡':'🔴'}
function spiText(value){value=num(value);return value>1?'Ahead of Schedule':value>=0.90?'Monitor Schedule':'Behind Schedule'}
function cpiText(value){value=num(value);return value>1?'Cost Efficiency Healthy':value>=0.90?'Monitor Cost Efficiency':'Cost Efficiency Under Target'}
function budgetTextByForecast(p){return p.budgetOverrun?'Over Budget':'Under Budget'}
function budgetColourByForecast(p){return p.budgetOverrun?'🔴':'🟢'}
function scheduleTextByEvm(p){if(p.mobilisation)return 'Progress Not Yet Reported'; if(p.noEarnedValue)return 'Progress Not Yet Reported'; return spiText(p.SPI)}
function scheduleColourByEvm(p){if(p.mobilisation||p.noEarnedValue)return '🟡'; return evmColour(p.SPI)}
function renderEvmTraffic(){
  let p=calcProject();
  let spiDisplay=p.noEarnedValue?'N/A':p.SPI.toFixed(2);
  let cpiDisplay=p.noEarnedValue?'N/A':p.CPI.toFixed(2);
  let scheduleLine=scheduleColourByEvm(p)+' '+scheduleTextByEvm(p);
  let budgetLine=budgetColourByForecast(p)+' '+budgetTextByForecast(p);
  let commercialLine=p.commercialStatus.label;
  let cpiLine=cpiMonitorLabel(p);
  if($('evmSpiControl')){
    $('evmSpiControl').textContent=spiDisplay;
    $('evmCpiControl').textContent=cpiDisplay;
    $('scheduleStatusControl').textContent=scheduleLine;
    $('budgetStatusControl').textContent=budgetLine;
    let note=p.mobilisation?'🟡 Mobilisation/pre-production costs are recorded before earned value. CPI/SPI will activate once EV is greater than $0.':(p.noEarnedValue?'🟡 Progress not yet reported. CPI/SPI will activate once EV is greater than $0.':'');
    // Keep the status block clean: remove duplicate Under Budget messaging when budget and commercial status say the same thing.
    const lines=[scheduleLine,budgetLine];
    if(!(commercialLine.includes('Under Budget') && budgetLine.includes('Under Budget'))) lines.push(commercialLine);
    if(!p.noEarnedValue && p.CPI<1) lines.push(cpiLine);
    if(note) lines.push(note);
    $('evmStatusText').innerHTML=[...new Set(lines)].join('<br>');
  }
  if($('commercialEvmBody')){
    $('commercialEvmBody').innerHTML=[['BAC',money(p.BAC)],['EV',money(p.EV)],['PV',money(p.PV)],['AC',money(p.AC)],['SPI',spiDisplay+(p.noEarnedValue?'':' '+evmColour(p.SPI))],['CPI',cpiDisplay+(p.noEarnedValue?'':' '+evmColour(p.CPI))],['EAC',money(p.EAC)],['VAC',(p.VAC>=0?'+':'')+money(p.VAC)],['Commercial Status',p.commercialStatus.label]].map(r=>`<tr><td><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join('');
  }
}

function renderExecutive(){
  if(!$('execHealth')) return;
  const p=calcProject();
  const liftNames=Object.keys(project.lifts);
  const used=p.parts.reduce((a,x)=>a+x.used,0);
  const total=p.parts.reduce((a,x)=>a+x.total,0);
  const remaining=Math.max(0,total-used);
  const statusText=p.commercialStatus.status.replace('Commercial ','');
  const scheduleText=p.noEarnedValue?'Progress Not Reported':(p.SPI>=1?'On Track':(p.SPI>=0.9?'Monitor':'Behind'));
  const cpiText=p.noEarnedValue?'N/A':(p.CPI>=1?'Healthy':(p.CPI>=0.8?'Monitor':'Monitor'));
  const riskLevel=(p.VAC<0 || (!p.noEarnedValue&&p.SPI<0.9))?'High':((!p.noEarnedValue&&p.CPI<1)||p.status==='Monitor Cost'||p.status==='At Risk')?'Medium':'Low';

  $('execHeaderProject').textContent=project.name||'Project';
  $('execHeaderClient').textContent=project.client||'Client';
  $('execSelectedLift').textContent=project.currentLift||'Lift 1';
  $('execCommercialPill').textContent=statusText;
  $('execProgrammePill').textContent=scheduleText;
  $('execHealth').textContent=p.score+'/100';
  $('execRevenue').textContent=money(p.BAC);
  $('execForecastCost').textContent=money(p.forecastFinal);
  $('execMargin').textContent=money(p.margin);
  $('execMarginPct').textContent=(p.marginPct||0).toFixed(1)+'% margin';
  $('execSnapBAC').textContent=money(p.BAC);
  $('execSnapVAC').textContent=(p.VAC>=0?'+':'')+money(p.VAC);
  $('execSnapMarginPct').textContent=(p.marginPct||0).toFixed(1)+'%';
  $('execTotalHours').textContent=total.toFixed(1)+' hrs';
  $('execLabourUsed').textContent=used.toFixed(1)+' hrs';
  $('execRemainingHours').textContent=remaining.toFixed(1)+' hrs';
  $('execSPI').textContent=p.noEarnedValue?'N/A':p.SPI.toFixed(2);
  $('execCPI').textContent=p.noEarnedValue?'N/A':p.CPI.toFixed(2);
  $('execRiskLevel').textContent=riskLevel;
  $('execRiskCard').className='command-card '+(riskLevel==='High'?'risk-high':riskLevel==='Medium'?'risk-medium':'risk-low');

  function setMatrix(id,text,level){
    const el=$(id), t=$(id+'Text'); if(!el||!t)return;
    el.className='matrix-item matrix-'+level;
    const dot=el.querySelector('.matrix-dot'); if(dot) dot.className='matrix-dot dot-'+level;
    t.textContent=text;
  }
  setMatrix('matrixCommercial', statusText, p.VAC>=0?'green':'red');
  setMatrix('matrixProgramme', scheduleText, p.noEarnedValue||p.SPI>=0.9?'amber':p.SPI<0.9?'red':'green');
  setMatrix('matrixLabour', cpiText, p.noEarnedValue?'amber':p.CPI>=1?'green':'amber');
  setMatrix('matrixRisk', riskLevel, riskLevel==='High'?'red':riskLevel==='Medium'?'amber':'green');

  const poShare=commercialPOCommitments()/(liftNames.length||1);
  $('execPortfolioBody').innerHTML=Object.entries(project.lifts).map(([name,l])=>{
    const c=calcLift(l), fc=c.forecastFinal+poShare, mg=c.BAC-fc;
    return `<tr><td><b>${name}</b></td><td>${c.used.toFixed(1)} / ${c.total.toFixed(1)}</td><td>${money(fc)}</td><td class="${mg>=0?'good':'bad'}">${money(mg)}</td><td><span class="status ${c.status.replace(/\s+/g,'')}">${c.status}</span></td></tr>`;
  }).join('');

  const alerts=[];
  if(p.VAC<0) alerts.push(['bad','Forecast final cost exceeds budget. Immediate commercial review required.']);
  else alerts.push(['good',`Commercial forecast is under budget by ${money(p.VAC)}.`]);
  if(!p.noEarnedValue && p.CPI<1) alerts.push(['warn','CPI below 1.00: actual costs are exceeding earned value. Monitor cost efficiency.']);
  if(!p.noEarnedValue && p.SPI<0.9) alerts.push(['bad','SPI below 0.90: programme is behind planned value.']);
  else if(p.noEarnedValue) alerts.push(['warn','Progress not yet reported: SPI/CPI will activate once earned value is entered.']);
  else alerts.push(['good','Programme is tracking to planned value.']);
  if(remaining>0) alerts.push(['warn',`${remaining.toFixed(1)} labour hours remain across all lifts.`]);
  $('execRiskSummary').innerHTML=alerts.map(([cls,msg])=>`<div class="alert-row ${cls}">${cls==='good'?'✓':cls==='bad'?'⚠':'⚠'} ${msg}</div>`).join('');

  const recommendation = riskLevel==='High'?'Immediate management review required.':riskLevel==='Medium'?'Continue delivery plan and monitor cost efficiency.':'Continue current delivery plan.';
  $('execNotes').innerHTML=`<b>${project.name||'Project'}</b> remains <b>${statusText}</b> with forecast margin of <b>${money(p.margin)}</b> (${(p.marginPct||0).toFixed(1)}%). Programme status is <b>${scheduleText}</b>. Labour remaining is <b>${remaining.toFixed(1)} hrs</b>. <b>Recommendation:</b> ${recommendation}`;
}
function renderDash(){let p=calcProject(), lcalc=calcLift(lift());$('health').textContent=p.score+'/100';$('status').innerHTML=`<span class="status ${p.status.replace(/\s+/g,'')}">${p.status}</span>`;$('forecast').textContent=money(p.forecastFinal);if($('forecastLabourCard'))$('forecastLabourCard').textContent=money(p.forecastLabour);$('margin').textContent=money(p.margin);if($('controlMarginPct'))$('controlMarginPct').textContent=p.marginPct.toFixed(1)+'%';if($('commercialStatus'))$('commercialStatus').innerHTML=`<span class="status ${p.commercialStatus.cls}">${p.commercialStatus.status.replace('Commercial ','')}</span>`;$('spi').textContent=p.noEarnedValue?'N/A':p.SPI.toFixed(2);$('cpi').textContent=p.noEarnedValue?'N/A':p.CPI.toFixed(2);renderEvmTraffic();let projectReasons=[];if(p.mobilisation)projectReasons.push('Mobilisation/pre-production costs recorded before measurable earned value.');else if(p.noEarnedValue)projectReasons.push('Progress not yet reported; CPI/SPI are not yet meaningful.');if(p.budgetOverrun)projectReasons.push('Forecast Final Cost is greater than BAC.');if(p.margin<0)projectReasons.push('Forecast margin is negative.');if(!p.noEarnedValue && p.CPI<1 && p.VAC>=0)projectReasons.push('CPI below 1.00: actual costs are exceeding earned value, but VAC remains positive. Monitor cost performance without marking the project over budget.');if(!projectReasons.length)projectReasons=lcalc.reasons;$('reasons').innerHTML=projectReasons.map(r=>'• '+r).join('<br>');const diagReason=p.VAC>0?`BAC is greater than EAC by ${money(p.VAC)}, so the project is forecast under budget.`:(p.VAC<0?`EAC is greater than BAC by ${money(Math.abs(p.VAC))}, so the project is forecast over budget.`:'BAC equals EAC, so the project is forecast at budget.');const diagHtml=`<b>BAC</b> = ${money(p.BAC)} &nbsp; | &nbsp; <b>EAC</b> = ${money(p.EAC)} &nbsp; | &nbsp; <b>VAC</b> = ${(p.VAC>=0?'+':'')+money(p.VAC)} &nbsp; | &nbsp; <b>Commercial Status</b> = ${p.commercialStatus.label}<br><b>CPI Status:</b> ${cpiMonitorLabel(p)}<br><b>Reason:</b> ${diagReason}`; if($('commercialDiagnostic'))$('commercialDiagnostic').innerHTML=diagHtml; if($('commercialDiagnosticCommercial'))$('commercialDiagnosticCommercial').innerHTML=diagHtml;$('setupSummary').innerHTML=`Load: <b>${project.loadKgs||''} kg</b> &nbsp; | &nbsp; Door: <b>${project.doorType||''}</b> &nbsp; | &nbsp; Entry: <b>${project.entryType||''}</b> &nbsp; | &nbsp; Lift Type: <b>${project.liftType||''}</b> &nbsp; | &nbsp; Job Type: <b>${project.jobType||''}</b> &nbsp; | &nbsp; Power: <b>${project.powerRequirement||''}</b>`;const liftNames=Object.keys(project.lifts); const poShare=commercialPOCommitments()/(liftNames.length||1);$('rollupBody').innerHTML=Object.entries(project.lifts).map(([name,l])=>{let c=calcLift(l);let forecastWithPO=c.forecastFinal+poShare;let marginWithPO=c.BAC-forecastWithPO;return `<tr><td>${name}</td><td>${c.total.toFixed(1)}</td><td>${c.used.toFixed(1)}</td><td title="Actual labour spend from hours used and worker rates.">${money(c.labourActual)}</td><td title="Total actual project cost to date: labour cost plus LAFHA, Accom, vehicle, fuel, flights, freight, materials and subcontractors.">${money(c.actualCost)}</td><td title="Lift forecast final cost including allocated PO commitment share.">${money(forecastWithPO)}</td><td>${money(marginWithPO)}</td><td><span class="status ${c.status.replace(/\s+/g,'')}">${c.status}</span></td></tr>`}).join('')}

function progressStatusFromPct(pct){
  pct=Math.max(0,Math.min(100,Math.round(num(pct))));
  if(pct<=0) return 'Not Started';
  if(pct>=100) return 'Complete';
  return 'In Progress';
}
function setTaskProgressFromHours(i,value){
  const t=lift().tasks[i];
  const planned=Math.max(0,num(t[3]));
  const used=Math.max(0,round1(value));
  t[5]=used;
  const pct=planned>0?Math.max(0,Math.min(100,Math.round((used/planned)*100))):0;
  t[6]=pct;
  t[7]=progressStatusFromPct(pct);
  saveLocal(false);
  renderAll();
}
function setTaskProgressFromPercent(i,value){
  const t=lift().tasks[i];
  const planned=Math.max(0,num(t[3]));
  const pct=Math.max(0,Math.min(100,Math.round(round1(value))));
  t[6]=pct;
  t[5]=Math.round(planned*pct/100);
  t[7]=progressStatusFromPct(pct);
  saveLocal(false);
  renderAll();
}
function setTaskPlannedHours(i,value){
  const t=lift().tasks[i];
  t[3]=Math.max(0,round1(value));
  // Recalculate percentage from existing hours used whenever planned hours changes.
  const planned=Math.max(0,num(t[3]));
  const used=Math.max(0,num(t[5]));
  const pct=planned>0?Math.max(0,Math.min(100,Math.round((used/planned)*100))):0;
  t[6]=pct;
  t[7]=progressStatusFromPct(pct);
  saveLocal(false);
  renderAll();
}
function renderTasks(){let l=lift(), tb=document.querySelector('#taskTable tbody');tb.innerHTML='';l.tasks.forEach((t,i)=>{let c=calcTask(t,l.costs);tb.innerHTML+=`<tr><td><input value="${t[0]}" onchange="lift().tasks[${i}][0]=String(round1(this.value));renderAll()"></td><td><input value="${t[1]}" onchange="lift().tasks[${i}][1]=this.value;renderAll()"></td><td><input type="date" value="${toDateValue(t[2])}" onchange="lift().tasks[${i}][2]=this.value;renderAll()"></td><td><input type="number" step="1.0" inputmode="numeric" value="${t[3]}" onchange="setTaskPlannedHours(${i},this.value)"></td><td>${(num(t[3])/(l.hoursPerDay||8)).toFixed(1)}</td><td><input type="number" step="1.0" inputmode="numeric" value="${t[5]}" onchange="setTaskProgressFromHours(${i},this.value)"></td><td><div class="progress"><div style="width:${num(t[6])}%">${num(t[6])}%</div></div><input type="number" step="1.0" inputmode="numeric" min="0" max="100" value="${t[6]}" onchange="setTaskProgressFromPercent(${i},this.value)"></td><td><select onchange="lift().tasks[${i}][7]=this.value;renderAll()">${statuses.map(s=>`<option ${s==t[7]?'selected':''}>${s}</option>`).join('')}</select></td><td><input type="number" step="1.0" inputmode="numeric" value="${t[8]}" onchange="lift().tasks[${i}][8]=Math.round(num(this.value));renderAll()"></td><td><input type="number" step="1.0" inputmode="numeric" value="${t[9]}" onchange="lift().tasks[${i}][9]=Math.round(num(this.value));renderAll()"></td><td><input type="number" step="1.0" inputmode="numeric" value="${t[10]}" onchange="lift().tasks[${i}][10]=Math.round(num(this.value));renderAll()"></td><td>${c.resourceHours.toFixed(1)}</td><td>${money(c.labourCost)}</td><td>${money(c.actualCost)}</td><td>${money(c.labourCost-c.actualCost)}</td><td><input value="${t[11]||''}" onchange="lift().tasks[${i}][11]=this.value;renderAll()"></td><td><input type="checkbox" ${t[12]?'checked':''} onchange="lift().tasks[${i}][12]=this.checked;renderAll()"></td><td><button class="red" onclick="lift().tasks.splice(${i},1);renderAll()">X</button></td></tr>`})}
function calcTask(t,rt){let ph=num(t[3]),uh=num(t[5]),crew=num(t[8])+num(t[9])+num(t[10]);let rate=num(t[8])*rt.w1Rate+num(t[9])*rt.w2Rate+num(t[10])*rt.w3Rate;return {resourceHours:ph*crew,labourCost:ph*rate,actualCost:uh*rate}}
function toDateValue(v){return /^\d{4}-\d{2}-\d{2}$/.test(v||'')?v:''}
function renderMobile(){let l=lift(), box=$('mobileTasks');box.innerHTML=l.tasks.map((t,i)=>{let c=calcTask(t,l.costs);return `<div class="mcard"><b>${t[0]} - ${t[1]}</b><div class="mgrid">
<div><label>Step</label><input value="${t[0]}" onchange="lift().tasks[${i}][0]=String(round1(this.value));renderAll()"></div>
<div><label>Date</label><input type="date" value="${toDateValue(t[2])}" onchange="lift().tasks[${i}][2]=this.value;renderAll()"></div>
<div class="full"><label>Task</label><input value="${t[1]}" onchange="lift().tasks[${i}][1]=this.value;renderAll()"></div>
<div><label>Planned Hrs</label><input type="number" step="1.0" inputmode="numeric" value="${t[3]}" onchange="setTaskPlannedHours(${i},this.value)"></div>
<div><label>Hours Used</label><input type="number" step="1.0" inputmode="numeric" value="${t[5]}" onchange="setTaskProgressFromHours(${i},this.value)"></div>
<div><label>% Complete</label><input type="number" min="0" max="100" step="1.0" inputmode="numeric" value="${t[6]}" onchange="setTaskProgressFromPercent(${i},this.value)"></div>
<div><label>Status</label><select onchange="lift().tasks[${i}][7]=this.value;renderAll()">${statuses.map(s=>`<option ${s==t[7]?'selected':''}>${s}</option>`).join('')}</select></div>
<div><label>Worker 1</label><input type="number" step="1.0" inputmode="numeric" value="${t[8]}" onchange="lift().tasks[${i}][8]=Math.round(num(this.value));renderAll()"></div>
<div><label>Worker 2</label><input type="number" step="1.0" inputmode="numeric" value="${t[9]}" onchange="lift().tasks[${i}][9]=Math.round(num(this.value));renderAll()"></div>
<div><label>Worker 3</label><input type="number" step="1.0" inputmode="numeric" value="${t[10]}" onchange="lift().tasks[${i}][10]=Math.round(num(this.value));renderAll()"></div>
<div><label>Critical</label><select onchange="lift().tasks[${i}][12]=this.value==='Yes';renderAll()"><option ${t[12]?'selected':''}>Yes</option><option ${!t[12]?'selected':''}>No</option></select></div>
<div class="full"><label>Hold-ups</label><input value="${t[11]||''}" onchange="lift().tasks[${i}][11]=this.value;renderAll()"></div>
</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;font-size:12px"><div><b>Resource Hrs</b><br>${c.resourceHours.toFixed(1)}</div><div><b>Labour Cost</b><br>${money(c.labourCost)}</div><div><b>Actual Cost</b><br>${money(c.actualCost)}</div><div><b>Variance</b><br>${money(c.labourCost-c.actualCost)}</div></div></div>`}).join('')}
function renderGantt(){let l=lift(), g=$('gantt');let left='<div><div class="ghead">Task</div>', right='<div><div class="ghead">Timeline</div>';let pos=0;l.tasks.forEach(t=>{let days=Math.max(.5,num(t[3])/(l.hoursPerDay||8));let w=Math.max(35,days*50), cls=t[7]=='Delayed'?'delayed':t[7]=='Complete'?'complete':t[12]?'critical':'';left+=`<div class="grow">${t[0]} - ${t[1]}</div>`;right+=`<div class="timeline"><div class="bar ${cls}" style="left:${pos}px;width:${w}px"></div><div class="bar base" style="left:${pos}px;width:${w}px"></div></div>`;pos+=w+10});g.innerHTML=left+'</div>'+right+'</div>'}
function renderCommercial(){let p=calcProject();renderEvmTraffic();$('actualCostCard').textContent=money(p.actualCost);$('ctcCard').textContent=money(p.costToComplete);$('contractCard').textContent=money(project.contractValue);$('marginPctCard').textContent=(p.BAC?((p.margin/p.BAC)*100).toFixed(1):0)+'%';$('varCard').textContent=money(p.parts.reduce((a,x)=>a+x.approvedVars,0));$('varianceCard').textContent=money(p.VAC);let cats=costCategories();let total=cats.reduce((a,x)=>a+x.actual,0)||1;$('costBody').innerHTML=cats.map(c=>`<tr><td>${c.name}</td><td>${money(c.actual)}</td><td>${money(c.forecast)}</td><td>${(c.actual/total*100).toFixed(1)}%</td></tr>`).join('');$('costBars').innerHTML=cats.map(c=>`<div class="row"><b>${c.name}</b><div class="hbar"><div style="width:${Math.min(100,c.actual/total*100)}%"></div></div><span>${money(c.actual)}</span></div>`).join('')}
function costCategories(){let arr=['lafha','accom','vehicle','fuel','flights','freight','materials','subcontractors'];let names={lafha:'LAFHA',accom:'Accom',vehicle:'Vehicle',fuel:'Fuel',flights:'Flights',freight:'Freight',materials:'Materials',subcontractors:'Subcontractors'};let labour=Object.values(project.lifts).reduce((a,l)=>a+calcLift(l).labourActual,0);let forecastLabour=Object.values(project.lifts).reduce((a,l)=>a+calcLift(l).forecastLabour,0);let cats=[{name:'Labour',actual:labour,forecast:forecastLabour}];arr.forEach(k=>cats.push({name:names[k],actual:Object.values(project.lifts).reduce((a,l)=>a+num(l.costs[k]),0),forecast:Object.values(project.lifts).reduce((a,l)=>a+num(l.costs[k]),0)}));let po=commercialPOCommitments(); if(po) cats.push({name:'PO Commitments',actual:0,forecast:po}); return cats.filter(c=>c.actual||c.forecast)}

function commercialTotals(){
  ensureCommercial();
  let claims=project.commercial.claims, pos=project.commercial.purchaseOrders;
  let submitted=claims.reduce((a,c)=>a+num(c.claimValue),0);
  let approved=claims.reduce((a,c)=>a+num(c.approvedValue),0);
  let paid=claims.reduce((a,c)=>a+num(c.paidValue),0);
  let poCommit=pos.filter(p=>p.status!=='Cancelled').reduce((a,p)=>a+num(p.value),0);
  let approvedVars=commercialApprovedVariations();
  let forecastRevenue=project.contractValue+approvedVars;
  return {submitted,approved,paid,outstanding:Math.max(0,approved-paid),poCommit,approvedVars,forecastRevenue};
}
function addClaim(){ensureCommercial();project.commercial.claims.push({no:'Claim '+(project.commercial.claims.length+1),date:'',claimValue:0,approvedValue:0,paidValue:0,status:'Draft'});renderAll()}
function addPO(){ensureCommercial();project.commercial.purchaseOrders.push({no:'PO-'+String(project.commercial.purchaseOrders.length+1).padStart(3,'0'),supplier:'',description:'',value:0,status:'Draft'});renderAll()}
function addVariation(){ensureCommercial();project.commercial.variations.push({no:'VAR-'+String(project.commercial.variations.length+1).padStart(3,'0'),lift:project.currentLift||'Project',description:'',value:0,status:'Draft'});renderAll()}
function delClaim(i){project.commercial.claims.splice(i,1);renderAll()}
function delPO(i){project.commercial.purchaseOrders.splice(i,1);renderAll()}
function delVariation(i){project.commercial.variations.splice(i,1);renderAll()}
function claimStatusOptions(v){return ['Draft','Submitted','Approved','Paid'].map(s=>`<option ${s===v?'selected':''}>${s}</option>`).join('')}
function poStatusOptions(v){return ['Draft','Issued','Approved','Paid','Cancelled'].map(s=>`<option ${s===v?'selected':''}>${s}</option>`).join('')}
function variationStatusOptions(v){return ['Draft','Submitted','Approved','Rejected','Invoiced','Paid'].map(s=>`<option ${s===v?'selected':''}>${s}</option>`).join('')}
function liftOptions(v){return ['Project',...Object.keys(project.lifts)].map(s=>`<option ${s===v?'selected':''}>${s}</option>`).join('')}
function renderCommercialControls(){
  ensureCommercial();
  if(!$('claimsBody')) return;
  let totals=commercialTotals(), p=calcProject();
  $('claimsSubmittedCard').textContent=money(totals.submitted);$('claimsApprovedCard').textContent=money(totals.approved);$('claimsPaidCard').textContent=money(totals.paid);$('claimsOutstandingCard').textContent=money(totals.outstanding);$('poCommitCard').textContent=money(totals.poCommit);$('forecastRevenueCard').textContent=money(totals.forecastRevenue);
  $('claimsBody').innerHTML=project.commercial.claims.map((c,i)=>`<tr><td><input value="${c.no||''}" onchange="project.commercial.claims[${i}].no=this.value;renderAll()"></td><td><input type="date" value="${c.date||''}" onchange="project.commercial.claims[${i}].date=this.value;renderAll()"></td><td><input type="number" step="0.01" inputmode="decimal" value="${c.claimValue||0}" onchange="project.commercial.claims[${i}].claimValue=num(this.value);renderAll()"></td><td><input type="number" step="0.01" inputmode="decimal" value="${c.approvedValue||0}" onchange="project.commercial.claims[${i}].approvedValue=num(this.value);renderAll()"></td><td><input type="number" step="0.01" inputmode="decimal" value="${c.paidValue||0}" onchange="project.commercial.claims[${i}].paidValue=num(this.value);renderAll()"></td><td><select onchange="project.commercial.claims[${i}].status=this.value;renderAll()">${claimStatusOptions(c.status)}</select></td><td><button class="red" onclick="delClaim(${i})">X</button></td></tr>`).join('')||'<tr><td colspan="7">No progress claims entered yet.</td></tr>';
  $('poBody').innerHTML=project.commercial.purchaseOrders.map((po,i)=>`<tr><td><input value="${po.no||''}" onchange="project.commercial.purchaseOrders[${i}].no=this.value;renderAll()"></td><td><input value="${po.supplier||''}" onchange="project.commercial.purchaseOrders[${i}].supplier=this.value;renderAll()"></td><td><input value="${po.description||''}" onchange="project.commercial.purchaseOrders[${i}].description=this.value;renderAll()"></td><td><input type="number" step="0.01" inputmode="decimal" value="${po.value||0}" onchange="project.commercial.purchaseOrders[${i}].value=num(this.value);renderAll()"></td><td><select onchange="project.commercial.purchaseOrders[${i}].status=this.value;renderAll()">${poStatusOptions(po.status)}</select></td><td><button class="red" onclick="delPO(${i})">X</button></td></tr>`).join('')||'<tr><td colspan="6">No purchase orders entered yet.</td></tr>';
  $('variationBody').innerHTML=project.commercial.variations.map((v,i)=>`<tr><td><input value="${v.no||''}" onchange="project.commercial.variations[${i}].no=this.value;renderAll()"></td><td><select onchange="project.commercial.variations[${i}].lift=this.value;renderAll()">${liftOptions(v.lift)}</select></td><td><input value="${v.description||''}" onchange="project.commercial.variations[${i}].description=this.value;renderAll()"></td><td><input type="number" step="0.01" inputmode="decimal" value="${v.value||0}" onchange="project.commercial.variations[${i}].value=num(this.value);renderAll()"></td><td><select onchange="project.commercial.variations[${i}].status=this.value;renderAll()">${variationStatusOptions(v.status)}</select></td><td><button class="red" onclick="delVariation(${i})">X</button></td></tr>`).join('')||'<tr><td colspan="6">No variations entered yet.</td></tr>';
  let forecastMargin=totals.forecastRevenue-p.forecastFinal, marginPct=totals.forecastRevenue?forecastMargin/totals.forecastRevenue*100:0;
  $('cashFlowBody').innerHTML=[['Contract Value',money(project.contractValue)],['Approved Variations',money(totals.approvedVars)],['Forecast Revenue',money(totals.forecastRevenue)],['Claims Submitted',money(totals.submitted)],['Claims Approved',money(totals.approved)],['Claims Paid',money(totals.paid)],['Outstanding Claims',money(totals.outstanding)],['PO Commitments',money(totals.poCommit)]].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
  const commercialLabel = p.commercialStatus ? p.commercialStatus.status.replace('Commercial ','') : (p.VAC>=0?'Under Budget':'Over Budget');
  const commercialCls = p.VAC < 0 ? 'bad' : (Math.abs(p.VAC) < 1 ? 'warn' : '');
  const statusIcon = p.VAC < 0 ? '🔴' : (Math.abs(p.VAC) < 1 ? '🟡' : '🟢');
  const vacText = (p.VAC>=0?'+':'') + money(p.VAC);
  const reasonText = p.VAC > 0
    ? `BAC exceeds EAC by ${money(p.VAC)}.`
    : (p.VAC < 0 ? `EAC exceeds BAC by ${money(Math.abs(p.VAC))}.` : 'BAC equals EAC.');
  $('marginForecastBody').innerHTML=`
    <div class="margin-exec-grid">
      <div class="margin-exec-row"><span>Forecast Revenue</span><b>${money(totals.forecastRevenue)}</b></div>
      <div class="margin-exec-row"><span>Forecast Final Cost</span><b>${money(p.forecastFinal)}</b></div>
      <div class="margin-exec-row"><span>Forecast Margin</span><b class="${forecastMargin>=0?'good':'bad'}">${money(forecastMargin)}</b></div>
      <div class="margin-exec-row"><span>Margin %</span><b>${marginPct.toFixed(1)}%</b></div>
      <div class="margin-exec-row"><span>VAC</span><b class="${p.VAC>=0?'good':'bad'}">${vacText}</b></div>
      <div class="margin-exec-row"><span>Commercial Status</span><b>${statusIcon} ${commercialLabel}</b></div>
    </div>
    <div class="margin-exec-status ${commercialCls}">
      ${statusIcon} ${commercialLabel.toUpperCase()}<br>
      <span>${reasonText} Forecast margin is ${marginPct.toFixed(1)}%.</span>
    </div>`;
}
function renderHistogram(){
  let l=lift(), c=calcLift(l);
  if($('accTaskHours'))$('accTaskHours').textContent=c.planned.toFixed(1)+' hrs';
  if($('resourceManualHours'))$('resourceManualHours').textContent=l.manualTotalHours>0?l.manualTotalHours.toFixed(1)+' hrs':'Auto';
  if($('resourceUsedHours'))$('resourceUsedHours').textContent=c.used.toFixed(1)+' hrs';
  if($('resourceRemainingHours')){
    const remText=(c.remainingRaw<0?'-':'')+Math.abs(c.remainingRaw).toFixed(1)+' hrs';
    $('resourceRemainingHours').textContent=remText;
    $('resourceRemainingHours').className=c.remainingRaw<0?'bad':'good';
  }
  if($('forecastLabourCost'))$('forecastLabourCost').textContent=money(c.forecastLabour);
  if($('hoursValidation')){
    $('hoursValidation').textContent=c.remainingRaw<0?'Over by '+Math.abs(c.remainingRaw).toFixed(1)+' hrs':'OK';
    $('hoursValidation').className=c.remainingRaw<0?'bad':'good';
  }
  let weeks=histogramWeeks(l);
  let max=Math.max(...weeks.flatMap(x=>[x.planned,x.actual]),1);
  $('histogram').innerHTML=weeks.map((v,i)=>`<div class="row"><b>Week ${i+1}</b><div class="dualbar"><div class="planned"><div style="width:${v.planned/max*100}%"></div></div><div class="actual"><div style="width:${v.actual/max*100}%"></div></div></div><span>${v.planned.toFixed(1)} / ${v.actual.toFixed(1)} hrs</span></div>`).join('')+'<p class="small"><b>Orange</b> = planned resource hours. <b>Blue</b> = actual resource hours.</p>';
}


function renderProjectControls(){
  let p=calcProject();
  if(!$('pvCard')) return;
  if($('forecastMethod')) $('forecastMethod').value=project.forecastMethod||'commercial';
  if($('projectPhase')) $('projectPhase').textContent=p.phase;
  if($('forecastLogicNote')) $('forecastLogicNote').textContent=(p.forecastMethod==='commercial')?'Commercial forecast selected: EAC uses the live cost engine, so mobilisation costs do not falsely create an EVM overrun.':'Strict EVM selected: EAC follows EVM logic. If EV is $0 and no labour hours are used, EAC holds at BAC until productive work starts.';
  $('pvCard').textContent=money(p.PV);if($('pvStatusCard'))$('pvStatusCard').textContent=(p.PV>0?'Active':(p.pvReasons&&p.pvReasons[0]?p.pvReasons[0].split(' because ')[0].replace('PV is $0','PV $0'):'PV $0'));$('evCard').textContent=money(p.EV);$('acCard').textContent=money(p.AC);$('eacCard').textContent=money(p.EAC);$('vacCard').textContent=money(p.VAC);$('tcpiCard').textContent=p.TCPI==null?'N/A':p.TCPI.toFixed(2);
  const cls=v=>v>=0?'good':'bad';
  const methodLabel=p.forecastMethod==='commercial'?'Commercial cost forecast':'Strict EVM forecast';
  $('evmBody').innerHTML=[
    ['BAC - Budget at Completion',money(p.BAC),'Total contract value plus approved variations.'],
    ['PV - Planned Value',money(p.PV),'Budgeted value of work planned to date.'],
    ['PV Status',p.PV>0?'Active':(p.pvReasons&&p.pvReasons.length?p.pvReasons.join('<br>'):'PV is $0 because no planned value is currently due.'),'Explains why PV is or is not accumulating.'],
    ['EV - Earned Value',money(p.EV),'Budgeted value of work actually completed.'],
    ['AC - Actual Cost',money(p.AC),'Actual labour and project costs spent so far, including LAFHA, Accom and mobilisation costs.'],
    ['Project Phase',`<span class="phase-pill">${p.phase}</span>`,'Used to prevent startup costs from creating false red EVM warnings.'],
    ['SPI - Schedule Performance Index',p.noEarnedValue?'N/A':p.SPI.toFixed(2),p.noEarnedValue?'Not yet meaningful until EV is greater than $0.':(p.SPI>=1?'On or ahead of program.':'Behind planned program.')],
    ['CPI - Cost Performance Index',p.noEarnedValue?'N/A':p.CPI.toFixed(2),p.noEarnedValue?'Not yet meaningful until EV is greater than $0.':(p.CPI>=1?'Cost efficiency is healthy.':'Cost efficiency is below target.')],
    ['SV - Schedule Variance',`<span class="${cls(p.SV)}">${money(p.SV)}</span>`,'Positive is ahead; negative is behind.'],
    ['CV - Cost Variance',`<span class="${cls(p.CV)}">${money(p.CV)}</span>`,'Positive is under budget; negative is over.'],
    ['EAC - Estimate at Completion',money(p.EAC),methodLabel+'.'],
    ['VAC - Variance at Completion',`<span class="${cls(p.VAC)}">${money(p.VAC)}</span>`,'BAC minus EAC. Positive means forecast under budget; negative means forecast over budget.'],
    ['TCPI',p.TCPI==null?'N/A':p.TCPI.toFixed(2),p.TCPI==null?'Not yet meaningful until EV is greater than $0.':'Efficiency needed on remaining work to hit budget.']
  ].map(r=>{const tips={'AC - Actual Cost':'Actual Cost incurred to date including labour, LAFHA, accommodation and project costs.','EAC - Estimate at Completion':'Forecast total project cost at completion.','VAC - Variance at Completion':'Budget at Completion minus Estimate at Completion. Positive = under budget. Negative = over budget.','Margin %':'Forecast Margin divided by Forecast Revenue.'};return `<tr title="${tips[r[0]]||''}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`}).join('');
  const fNames=Object.keys(project.lifts); const fPoShare=commercialPOCommitments()/(fNames.length||1);$('forecastBody').innerHTML=Object.entries(project.lifts).map(([name,l])=>{let c=calcLift(l), BAC=c.liftContract+c.approvedVars, commercialForecast=c.forecastFinal+fPoShare, EAC=forecastEAC(BAC,c.earnedValue,c.actualCost,c.CPI,commercialForecast,project.forecastMethod||'commercial',c.used);if(!isFinite(EAC))EAC=(project.forecastMethod||'commercial')==='commercial'?commercialForecast:BAC;let VAC=BAC-EAC;let status=c.status;return `<tr><td>${name}</td><td>${money(c.plannedValue)}</td><td>${money(c.earnedValue)}</td><td>${money(c.actualCost)}</td><td>${money(EAC)}</td><td class="${VAC>=0?'good':'bad'}">${money(VAC)}</td><td><span class="status ${status.replace(/\s+/g,'')}">${status}</span></td></tr>`}).join('');
  let l=lift();
  let weeks=histogramWeeks(l);
  let max=Math.max(...weeks.flatMap(x=>[x.planned,x.actual]),1);
  $('histogram91').innerHTML=weeks.map((v,i)=>`<div class="row"><b>Week ${i+1}</b><div class="dualbar"><div class="planned" title="Planned"><div style="width:${v.planned/max*100}%"></div></div><div class="actual" title="Actual"><div style="width:${v.actual/max*100}%"></div></div></div><span>${v.planned.toFixed(1)} / ${v.actual.toFixed(1)} hrs</span></div>`).join('')+'<p class="small"><b>Orange</b> = planned resource hours. <b>Blue</b> = actual resource hours.</p>';
  $('baselineBody').innerHTML=l.tasks.map(t=>{let base=num(t[3]), actual=num(t[5]);let status=(actual===0 && (t[7]=='Not Started'||num(t[6])===0))?'Not Started':(actual<=base?'On Target':'Over');let variance=status==='Not Started'?'—':(base-actual).toFixed(1)+' hrs';let klass=status==='Over'?'bad':(status==='Not Started'?'warn':'good');return `<tr><td>${t[0]} - ${t[1]}</td><td>${base.toFixed(1)}</td><td>${actual.toFixed(1)}</td><td class="${klass}">${variance}</td><td>${status}</td></tr>`}).join('');
}

function passFail(ok){return ok?'<span class="good">🟢 Pass</span>':'<span class="bad">🔴 Check</span>'}
function qaNumberClose(a,b,tol=0.05){return Math.abs((num(a)||0)-(num(b)||0))<=tol}
function qaCommercialReason(p){
  if(p.VAC>0) return `BAC is greater than EAC by ${money(p.VAC)}, so the project is forecast under budget.`;
  if(p.VAC<0) return `EAC is greater than BAC by ${money(Math.abs(p.VAC))}, so the project is forecast over budget.`;
  return 'BAC equals EAC, so the project is forecast at budget.';
}
function renderQA(){
  if(!$('qaFormulaBody')) return;
  const p=calcProject();
  const cats=costCategories();
  const labourActual=Object.values(project.lifts).reduce((a,l)=>a+calcLift(l).labourActual,0);
  const extrasActual=Object.values(project.lifts).reduce((a,l)=>{const c=l.costs||{};return a+['lafha','accom','vehicle','fuel','flights','freight','materials','subcontractors'].reduce((x,k)=>x+num(c[k]),0)},0);
  const po=commercialPOCommitments();
  const approvedVars=commercialApprovedVariations();
  const sumLiftForecast=Object.values(project.lifts).reduce((a,l)=>a+calcLift(l).forecastFinal,0)+po;
  const sumLiftActual=Object.values(project.lifts).reduce((a,l)=>a+calcLift(l).actualCost,0);
  const expectedBAC=project.contractValue+approvedVars;
  const expectedAC=labourActual+extrasActual;
  const expectedVAC=p.BAC-p.EAC;
  const selectedLiftCalc=calcLift(lift());
  const formulaRows=[
    ['BAC','Contract Value + Approved Variations',money(p.BAC),passFail(qaNumberClose(p.BAC,expectedBAC))],
    ['AC','Labour Actual + LAFHA + Accom + Vehicle + Fuel + Flights + Freight + Materials + Subcontractors',money(p.AC),passFail(qaNumberClose(p.AC,expectedAC))],
    ['PV','Planned hours due ÷ total hours × BAC',money(p.PV),p.PV>=0?'<span class="good">🟢 Valid</span>':'<span class="bad">🔴 Check</span>'],
    ['EV','Earned hours ÷ total hours × BAC',money(p.EV),p.EV>=0?'<span class="good">🟢 Valid</span>':'<span class="bad">🔴 Check</span>'],
    ['SPI','EV ÷ PV',p.noEarnedValue?'N/A':p.SPI.toFixed(2),p.PV>0?passFail(qaNumberClose(p.SPI,p.EV/p.PV,0.01)):'<span class="warn">🟡 N/A</span>'],
    ['CPI','EV ÷ AC',p.noEarnedValue?'N/A':p.CPI.toFixed(2),p.AC>0 && p.EV>0?passFail(qaNumberClose(p.CPI,p.EV/p.AC,0.01)):'<span class="warn">🟡 N/A</span>'],
    ['EAC','Selected forecast engine result',money(p.EAC),isFinite(p.EAC)?'<span class="good">🟢 Valid</span>':'<span class="bad">🔴 Check</span>'],
    ['VAC','BAC − EAC',money(p.VAC),passFail(qaNumberClose(p.VAC,expectedVAC))],
    ['Rollup Forecast','Sum Lift Forecast + PO Commitments',money(p.forecastFinal),passFail(qaNumberClose(p.forecastFinal,sumLiftForecast))],
    ['Project Forecast Labour','Sum selected lift forecast labour across all lifts',money(p.forecastLabour),passFail(qaNumberClose(p.forecastLabour,Object.values(project.lifts).reduce((a,l)=>a+calcLift(l).forecastLabour,0)))]
  ];
  $('qaFormulaBody').innerHTML=formulaRows.map(r=>`<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('');
  const actualCats=[
    ['Labour Actual',labourActual,'Hours used × worker allocations × worker rates'],
    ['Project Costs',extrasActual,'LAFHA + Accom + vehicle + fuel + flights + freight + materials + subcontractors'],
    ['PO Commitments',po,'Active purchase orders, excluding cancelled POs'],
    ['Approved Variations',approvedVars,'Variation statuses Approved / Invoiced / Paid'],
    ['Total AC',p.AC,'Labour Actual + Project Costs'],
    ['Project Forecast Labour',p.forecastLabour,'Combined labour forecast across all lifts'],
    ['Selected Lift Forecast Labour',selectedLiftCalc.forecastLabour,'Forecast labour for the currently selected lift only'],
    ['Forecast Final Cost',p.forecastFinal,'Forecast labour + project costs + PO commitments'],
    ['Budget at Completion',p.BAC,'Contract value + approved variations'],
    ['Variance at Completion',p.VAC,'BAC − EAC']
  ];
  $('qaAuditBody').innerHTML=actualCats.map(r=>`<tr><td><b>${r[0]}</b></td><td>${money(r[1])}</td><td>${r[2]}</td></tr>`).join('');
  const commercialOk=p.VAC>=0;
  const commercialLabel=commercialOk?'🟢 Under Budget':(p.VAC<0?'🔴 Over Budget':'🟡 At Budget');
  $('qaDiagnostic').innerHTML=`<b>BAC</b> = ${money(p.BAC)} &nbsp; | &nbsp; <b>EAC</b> = ${money(p.EAC)} &nbsp; | &nbsp; <b>VAC</b> = ${(p.VAC>=0?'+':'')+money(p.VAC)} &nbsp; | &nbsp; <b>Commercial Status</b> = ${commercialLabel}<br><b>CPI Status:</b> ${cpiMonitorLabel(p)}<br><b>Reason:</b> ${qaCommercialReason(p)}<br><b>Schedule:</b> ${p.noEarnedValue?'Progress not yet reported.':(p.SPI>=1?'On or ahead of planned value.':'Behind planned value.')}<br><b>Cost Efficiency:</b> ${p.noEarnedValue?'CPI not meaningful until EV is greater than $0.':(p.CPI>=1?'Cost efficiency is healthy.':'Actual costs are exceeding earned value. Monitor cost performance.')}`;
  const programHours=Object.values(project.lifts).reduce((a,l)=>a+calcLift(l).planned,0);
  const manualOrProgram=Object.values(project.lifts).reduce((a,l)=>a+(l.manualTotalHours>0?l.manualTotalHours:calcLift(l).planned),0);
  const integrity=[
    ['Task Hours Match Program', qaNumberClose(programHours,Object.values(project.lifts).reduce((a,l)=>a+l.tasks.reduce((x,t)=>x+num(t[3]),0),0)), `${programHours.toFixed(1)} planned hrs`],
    ['Lift Totals Match Rollup', qaNumberClose(sumLiftActual,p.AC), `${money(sumLiftActual)} vs ${money(p.AC)}`],
    ['BAC Calculation Valid', qaNumberClose(p.BAC,expectedBAC), `${money(project.contractValue)} + ${money(approvedVars)} = ${money(expectedBAC)}`],
    ['EAC Calculation Valid', isFinite(p.EAC) && p.EAC>=0, `${money(p.EAC)}`],
    ['VAC Calculation Valid', qaNumberClose(p.VAC,p.BAC-p.EAC), `${money(p.BAC)} - ${money(p.EAC)} = ${money(p.VAC)}`],
    ['PV Date Logic Valid', p.PV>=0 && p.PV<=p.BAC+0.05, `${money(p.PV)} within BAC ${money(p.BAC)}`],
    ['Forecast Labour Scope Valid', qaNumberClose(p.forecastLabour,Object.values(project.lifts).reduce((a,l)=>a+calcLift(l).forecastLabour,0)), `Project ${money(p.forecastLabour)} vs sum of selected-lift forecasts ${money(Object.values(project.lifts).reduce((a,l)=>a+calcLift(l).forecastLabour,0))}`],
    ['Save File Structure Valid', !!project.lifts && !!project.commercial, 'Project / lifts / commercial objects exist']
  ];
  $('qaIntegrityBody').innerHTML=integrity.map(r=>`<tr><td><b>${r[0]}</b></td><td>${passFail(!!r[1])}</td><td>${r[2]}</td></tr>`).join('');
  const okCount=integrity.filter(r=>!!r[1]).length;
  const formulaOk=formulaRows.filter(r=>String(r[3]).includes('Pass')||String(r[3]).includes('Valid')||String(r[3]).includes('N/A')).length===formulaRows.length;
  $('qaFormulaStatus').innerHTML=formulaOk?'🟢 Pass':'🔴 Check';
  $('qaCommercialStatus').innerHTML=p.VAC>=0?'🟢 Under Budget':'🔴 Over Budget';
  $('qaRollupStatus').innerHTML=qaNumberClose(p.forecastFinal,sumLiftForecast)?'🟢 Pass':'🔴 Check';
  $('qaSystemStatus').innerHTML=`${Math.round(okCount/integrity.length*100)}%`;
  const pvReason=(p.pvReasons&&p.pvReasons.length)?p.pvReasons.join('<br>'):'PV reason unavailable.';
  $('qaPvStress').innerHTML=`<b>Current PV:</b> ${money(p.PV)}<br><b>Current EV:</b> ${money(p.EV)}<br><b>PV Status:</b><br>${pvReason}<br><br><b>Rule:</b> Before start date PV should be $0. During construction PV should accumulate from task dates. After planned completion PV should equal BAC.`;
}
function exportSummaryReport(){
  const p=calcProject();
  const statusReason=qaCommercialReason(p);
  const executiveStatus=`${p.status} / ${p.commercialStatus.status.replace('Commercial ','')}`;
  const rows=Object.entries(project.lifts).map(([n,l])=>{const c=calcLift(l);return `<tr><td>${n}</td><td>${c.total.toFixed(1)}</td><td>${c.used.toFixed(1)}</td><td>${money(c.labourActual)}</td><td>${money(c.actualCost)}</td><td>${money(c.forecastFinal)}</td><td>${money(c.BAC-c.forecastFinal)}</td><td>${c.status}</td></tr>`}).join('');
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>Devour Elevation PM Summary</title><style>body{font-family:Arial;margin:28px;color:#111;line-height:1.35}h1{border-bottom:4px solid #f97316;padding-bottom:8px}h2{margin-top:26px}.summary{background:#fff7ed;border-left:6px solid #f97316;padding:14px;margin:14px 0}.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.card{border:1px solid #ddd;border-left:5px solid #f97316;border-radius:8px;padding:10px}.card span{display:block;color:#475569;font-size:12px}.card b{font-size:20px}table{width:100%;border-collapse:collapse;margin:14px 0}td,th{border:1px solid #ddd;padding:8px;text-align:left}th{background:#111;color:white}.good{color:#166534}.bad{color:#991b1b}


/* V9.5.5 Commercial Controls Layout Polish */
.commercial-controls-section .commercial-bottom-grid>.panel{min-height:330px;display:flex;flex-direction:column}
.commercial-controls-section .commercial-bottom-grid .table-wrap{flex:1}
.margin-executive-card{height:100%;display:flex;flex-direction:column;gap:12px}
.margin-exec-grid{display:grid;gap:10px;flex:1}
.margin-exec-row{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center;padding:11px 12px;border:1px solid #e5e7eb;border-radius:12px;background:#f8fafc}
.margin-exec-row span{font-weight:800;color:#475569}.margin-exec-row b{font-size:16px}.margin-exec-row .good{color:#166534}.margin-exec-row .bad{color:#991b1b}.margin-exec-status{margin-top:auto;border-radius:14px;padding:14px;border-left:5px solid #22c55e;background:#ecfdf5;color:#166534;font-weight:800;line-height:1.35}.margin-exec-status.warn{border-left-color:#f59e0b;background:#fffbeb;color:#92400e}.margin-exec-status.bad{border-left-color:#ef4444;background:#fef2f2;color:#991b1b}
@media(max-width:900px){.commercial-controls-section .commercial-bottom-grid>.panel{min-height:auto}}

/* V9.5.2 State Manager Command Centre */
.command-section{--cmd-gap:18px;}
.command-hero{display:grid;grid-template-columns:1.2fr .8fr;gap:18px;align-items:stretch;background:linear-gradient(135deg,#111827 0%,#1f2937 62%,#f97316 210%);color:#fff;border:0;overflow:hidden;position:relative}
.command-hero:after{content:"";position:absolute;right:-80px;top:-100px;width:260px;height:260px;background:rgba(249,115,22,.18);border-radius:999px}.command-title{position:relative;z-index:1}.command-eyebrow{font-size:12px;font-weight:900;letter-spacing:.18em;color:#fb923c;margin-bottom:8px}.command-hero h2{font-size:34px;margin:0 0 6px}.command-hero .muted{color:#cbd5e1}.command-badges{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-content:center;position:relative;z-index:1}.command-badge{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);border-radius:16px;padding:14px}.command-badge span{display:block;color:#cbd5e1;font-size:12px;font-weight:800}.command-badge b{font-size:19px}.command-kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin:18px 0}.command-card{background:white;border:1px solid var(--border);box-shadow:var(--shadow);border-radius:18px;padding:18px;min-height:132px;border-left:6px solid var(--orange);display:flex;flex-direction:column;justify-content:center}.command-card span{font-size:12px;font-weight:900;color:#475569}.command-card b{font-size:32px;line-height:1.05}.command-card small{color:#64748b;font-weight:700;margin-top:8px}.command-card.health{background:linear-gradient(135deg,#fff,#ecfdf5);border-left-color:#22c55e}.command-card.risk-low{background:linear-gradient(135deg,#fff,#ecfdf5);border-left-color:#22c55e}.command-card.risk-medium{background:linear-gradient(135deg,#fff,#fffbeb);border-left-color:#f59e0b}.command-card.risk-high{background:linear-gradient(135deg,#fff,#fef2f2);border-left-color:#ef4444}.status-matrix{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.matrix-item{border-radius:16px;padding:16px;border:1px solid var(--border);background:#fff;display:flex;align-items:center;justify-content:space-between;min-height:82px}.matrix-item strong{font-size:18px}.matrix-dot{width:18px;height:18px;border-radius:999px;display:inline-block;margin-right:8px;vertical-align:middle}.matrix-green{background:#dcfce7;color:#166534}.matrix-amber{background:#fef3c7;color:#92400e}.matrix-red{background:#fee2e2;color:#991b1b}.dot-green{background:#22c55e}.dot-amber{background:#f59e0b}.dot-red{background:#ef4444}.command-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:stretch}.command-grid .panel{margin-bottom:0}.command-alerts{display:grid;gap:10px}.alert-row{background:#fff7ed;border-left:5px solid var(--orange);border-radius:12px;padding:12px;font-weight:700}.alert-row.good{background:#ecfdf5;border-left-color:#22c55e;color:#166534}.alert-row.warn{background:#fffbeb;border-left-color:#f59e0b;color:#92400e}.alert-row.bad{background:#fef2f2;border-left-color:#ef4444;color:#991b1b}.snapshot-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.snapshot-item{background:#f8fafc;border:1px solid #e5e7eb;border-radius:14px;padding:12px}.snapshot-item span{font-size:12px;color:#64748b;font-weight:800}.snapshot-item b{display:block;font-size:22px}.command-notes{font-size:15px;line-height:1.5}.command-table table{min-width:620px}.command-table th,.command-table td{padding:12px}.tabs .tab{transition:transform .15s ease,box-shadow .15s ease}.tabs .tab:hover{transform:translateY(-1px)}
@media(max-width:1100px){.command-hero,.command-grid{grid-template-columns:1fr}.command-kpi-grid,.status-matrix{grid-template-columns:repeat(2,1fr)}}
@media(max-width:700px){.command-kpi-grid,.status-matrix,.snapshot-grid{grid-template-columns:1fr}.command-hero h2{font-size:28px}.command-badges{grid-template-columns:1fr}}


/* V9.5.9 Program Tasks Print Fix export */
.section-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:12px}.section-head h2{margin-bottom:4px}.section-actions{display:flex;gap:10px;align-items:center;justify-content:flex-end;flex-wrap:wrap}.section-actions button{width:auto;min-width:118px}@media(max-width:700px){.section-head{flex-direction:column}.section-actions{width:100%;justify-content:flex-start}.section-actions button{flex:1}}

/* V9.5.9 robust print/export fix - avoids pop-up blockers */
#printArea{display:none}
@media print{
  body.printing-task-table{background:#fff!important}
  body.printing-task-table .wrap{display:none!important}
  body.printing-task-table #printArea{display:block!important;position:static!important;width:100%!important;margin:0!important;padding:0!important}
  body.printing-task-table #printArea *{visibility:visible!important}
}
</style></head><body><h1>Devour Elevation PM — Executive Summary</h1><p><b>Project:</b> ${project.name}<br><b>Builder/Client:</b> ${project.client}<br><b>Project Manager:</b> ${project.pm}<br><b>Generated:</b> ${new Date().toLocaleString('en-AU')}</p><div class="summary"><b>Executive Status:</b> ${executiveStatus}<br><b>Reason:</b> ${statusReason}<br><b>CPI Note:</b> ${p.noEarnedValue?'CPI is not meaningful until EV is greater than $0.':(p.CPI<1?'Actual costs are exceeding earned value. Monitor cost performance.':'Cost efficiency is healthy.')}</div><div class="cards"><div class="card"><span>Project Health</span><b>${p.score}/100</b></div><div class="card"><span>Commercial Status</span><b>${p.commercialStatus.status.replace('Commercial ','')}</b></div><div class="card"><span>Forecast Margin</span><b>${money(p.margin)}</b></div><div class="card"><span>Margin %</span><b>${p.marginPct.toFixed(1)}%</b></div></div><h2>Project Controls</h2><table><tr><th>Metric</th><th>Value</th></tr><tr><td>BAC</td><td>${money(p.BAC)}</td></tr><tr><td>PV</td><td>${money(p.PV)}</td></tr><tr><td>EV</td><td>${money(p.EV)}</td></tr><tr><td>AC</td><td>${money(p.AC)}</td></tr><tr><td>EAC</td><td>${money(p.EAC)}</td></tr><tr><td>VAC</td><td>${money(p.VAC)}</td></tr><tr><td>SPI</td><td>${p.noEarnedValue?'N/A':p.SPI.toFixed(2)}</td></tr><tr><td>CPI</td><td>${p.noEarnedValue?'N/A':p.CPI.toFixed(2)}</td></tr><tr><td>Forecast Final Cost</td><td>${money(p.forecastFinal)}</td></tr><tr><td>Project Forecast Labour Cost</td><td>${money(p.forecastLabour)}</td></tr><tr><td>Forecast Labour Scope</td><td>Project total across all lifts. Resource Loading shows selected lift only.</td></tr><tr><td>Cost to Complete</td><td>${money(p.costToComplete)}</td></tr></table><h2>Lift Rollup</h2><table><tr><th>Lift</th><th>Total Hrs</th><th>Used Hrs</th><th>Labour Cost</th><th>Project Cost</th><th>Forecast Final</th><th>VAC / Margin</th><th>Status</th></tr>${rows}</table><h2>Diagnostic</h2><p><b>BAC</b> = ${money(p.BAC)} | <b>EAC</b> = ${money(p.EAC)} | <b>VAC</b> = ${(p.VAC>=0?'+':'')+money(p.VAC)}<br>${statusReason}</p></body></html>`;
  const blob=new Blob([html],{type:'text/html'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=(project.name||'devour-project').replace(/\W+/g,'_')+'_executive_summary.html'; a.click();
}




function buildTaskPrintHtml(){
  const l = lift();
  if(!l){ return ''; }
  try{ if(typeof collectFormState === 'function') collectFormState(); }catch(e){}
  const title = `${project.name || 'Project'} - ${selectedLift} Program Tasks`;
  const rows = l.tasks.map(t=>{
    const c = calcTask(t,l.costs||{});
    return `<tr>
      <td>${esc(t[0])}</td><td>${esc(t[1])}</td><td>${fmtDate(t[2])}</td>
      <td class="num">${num(t[3]).toFixed(1)}</td><td class="num">${(num(t[3])/(l.hoursPerDay||8)).toFixed(1)}</td>
      <td class="num">${num(t[5]).toFixed(1)}</td><td class="num">${num(t[6]).toFixed(0)}%</td>
      <td>${esc(t[7]||'')}</td><td class="num">${num(t[8]).toFixed(0)}</td><td class="num">${num(t[9]).toFixed(0)}</td><td class="num">${num(t[10]).toFixed(0)}</td>
      <td class="num">${c.resourceHours.toFixed(1)}</td><td class="num">${money(c.labourCost)}</td><td class="num">${money(c.actualCost)}</td><td class="num">${money(c.labourCost-c.actualCost)}</td>
      <td>${esc(t[11]||'')}</td><td>${t[12]?'Yes':'No'}</td>
    </tr>`;
  }).join('');
  const totals = calcLift(l);
  return `
  <div class="brand">DEVOUR ELEVATION</div><h1>${esc(title)}</h1>
  <p>Builder/Client: ${esc(project.client||'')} &nbsp; | &nbsp; Project Manager: ${esc(project.pm||'')} &nbsp; | &nbsp; Printed: ${new Date().toLocaleDateString('en-AU')}</p>
  <div class="summary"><div class="box"><span>Total Hours</span><b>${totals.total.toFixed(1)} hrs</b></div><div class="box"><span>Hours Used</span><b>${totals.used.toFixed(1)} hrs</b></div><div class="box"><span>Remaining</span><b>${Math.max(0,totals.total-totals.used).toFixed(1)} hrs</b></div><div class="box"><span>Forecast Final</span><b>${money(totals.forecastFinal)}</b></div><div class="box"><span>Status</span><b>${esc(calcLiftStatus(l))}</b></div></div>
  <table><thead><tr><th>Step</th><th>Task</th><th>Date</th><th>Planned</th><th>Days</th><th>Used</th><th>%</th><th>Status</th><th>W1</th><th>W2</th><th>W3</th><th>Resource</th><th>Labour</th><th>Actual</th><th>Variance</th><th>Hold-ups</th><th>Critical</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="footer">Generated from Devour Elevation PM V9.5.9. Choose “Save as PDF” in your browser print dialog.</div>`;
}

function taskPrintStyles(){
  return `<style>
    @page{size:A4 landscape;margin:10mm}
    body{font-family:Arial,sans-serif;color:#111;background:#fff;margin:0;padding:0}
    h1{font-size:20px;margin:0 0 4px}
    p{margin:0 0 10px;color:#475569;font-size:12px}
    .brand{font-size:11px;letter-spacing:.16em;color:#f97316;font-weight:900}
    .summary{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:12px 0}
    .box{border:1px solid #e5e7eb;border-left:4px solid #f97316;border-radius:10px;padding:8px}
    .box span{font-size:10px;color:#64748b;font-weight:700}
    .box b{display:block;font-size:15px;margin-top:2px}
    table{width:100%;border-collapse:collapse;font-size:10px}
    th{background:#111;color:#fff;padding:6px;text-align:left}
    td{border-bottom:1px solid #e5e7eb;padding:5px;vertical-align:top}
    tr:nth-child(even){background:#f8fafc}
    .num{text-align:right;white-space:nowrap}
    .footer{margin-top:10px;font-size:10px;color:#64748b}
    @media print{.no-print{display:none!important}}
  </style>`;
}

function printTaskTablePdf(){
  // V9.5.10: Reliable browser-safe export. Instead of relying on window.print(),
  // this creates a clean HTML print report file immediately. The user can open it
  // and choose Print > Save as PDF. This avoids Cloudflare/browser popup issues.
  return downloadTaskPrintView();
}
function downloadTaskPrintView(){
  const html = buildTaskPrintHtml();
  if(!html){ alert('No lift selected.'); return; }
  const full = `<!doctype html><html><head><meta charset="utf-8"><title>Devour Elevation Program Tasks</title>${taskPrintStyles()}</head><body>${html}<p class="no-print" style="margin-top:16px"><button onclick="window.print()" style="background:#f97316;border:0;border-radius:10px;padding:10px 16px;font-weight:800;cursor:pointer">Print / Save as PDF</button></p></body></html>`;
  const blob = new Blob([full], {type:'text/html'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${(project.name||'devour-project').replace(/\W+/g,'_')}_${selectedLift.replace(/\W+/g,'_')}_program_tasks_print.html`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
}

function addTask(){lift().tasks.push([String(lift().tasks.length+1),'New task','',8,1,0,0,'Not Started',1,0,1,'',false]);renderAll()}
function showTab(id,el){document.querySelectorAll('.section').forEach(s=>s.classList.remove('active'));$(id).classList.add('active');document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));el.classList.add('active');if(id=='ganttSec')renderGantt();if(id=='controls91')renderProjectControls();if(id=='commercialControls')renderCommercialControls();if(id=='qa')renderQA()}

function collectFormState(){
  try{
    if($('projectName')) project.name=$('projectName').value;
    if($('client')) project.client=$('client').value;
    if($('pm')) project.pm=$('pm').value;
    if($('contractValue')) project.contractValue=num($('contractValue').value);
    if($('numberOfFloors')) project.numberOfFloors=parseInt($('numberOfFloors').value)||project.numberOfFloors||1;
    if($('loadKgs')) project.loadKgs=num($('loadKgs').value)||project.loadKgs||630;
    if($('doorType')) project.doorType=$('doorType').value;
    if($('entryType')) project.entryType=$('entryType').value;
    if($('liftType')) project.liftType=$('liftType').value;
    if($('jobType')) project.jobType=$('jobType').value;
    if($('powerRequirement')) project.powerRequirement=$('powerRequirement').value;
    if($('forecastMethod')) project.forecastMethod=$('forecastMethod').value;
    const l=lift();
    if(l){
      if($('manualTotalHours')) l.manualTotalHours=num($('manualTotalHours').value);
      if($('hoursPerDay')) l.hoursPerDay=num($('hoursPerDay').value)||8;
      if($('baselineStart')) l.baselineStart=$('baselineStart').value;
      if($('actualStart')) l.actualStart=$('actualStart').value;
      ['w1Rate','w2Rate','w3Rate','lafha','accom','vehicle','fuel','flights','freight','materials','subcontractors'].forEach(k=>{ if($(k)) l.costs[k]=num($(k).value); });
    }
  }catch(e){console.warn('collectFormState failed',e)}
}
function normaliseProjectData(p){
  if(!p || typeof p!=='object') p={};
  project={...{name:'Bundoora Apartments',client:'Builder / Client',pm:'Mark',contractValue:125000,forecastMethod:'commercial',numberOfFloors:2,loadKgs:630,doorType:'Centre opening slide doors',entryType:'Single entry',liftType:'MRL',jobType:'New Installation',powerRequirement:'3 Phase 415VAC',currentLift:'Lift 1',lifts:{},commercial:{claims:[],purchaseOrders:[],variations:[]}},...p};
  ensureCommercial();
  if(!project.lifts || typeof project.lifts!=='object') project.lifts={};
  if(!Object.keys(project.lifts).length){project.lifts={'Lift 1':newLift('Lift 1'),'Lift 2':newLift('Lift 2')}}
  Object.entries(project.lifts).forEach(([name,l])=>{
    const base=newLift(name);
    project.lifts[name]={...base,...l};
    project.lifts[name].costs={...base.costs,...(l.costs||{})};
    project.lifts[name].tasks=Array.isArray(l.tasks)?l.tasks:base.tasks;
    project.lifts[name].tasks.forEach(t=>{ while(t.length<13)t.push(''); });
  });
  if(!project.currentLift || !project.lifts[project.currentLift]) project.currentLift=Object.keys(project.lifts)[0];
}
function saveKey(){return 'devourPMV953'}
function saveLocal(alertIt=true){
  collectFormState();
  project.savedAt=new Date().toISOString();
  project.version='V9.5.5';
  localStorage.setItem(saveKey(),JSON.stringify(project));
  localStorage.setItem('devourPMLatestKey',saveKey());
  if($('saveStatus')) $('saveStatus').innerHTML='✅ Browser progress saved at <b>'+new Date().toLocaleString('en-AU')+'</b>.';
  if(alertIt)alert('Project saved in this browser.');
}
function loadBrowserProgress(){
  const keys=[localStorage.getItem('devourPMLatestKey'),saveKey(),'devourPMV944','devourPMV943','devourPMV938','devourPMV937','devourPMV936','devourPMV935','devourPMV934','devourPMV93','devourPMV91'].filter(Boolean);
  let raw=null, used='';
  for(const k of keys){ raw=localStorage.getItem(k); if(raw){used=k;break;} }
  if(!raw){ if($('saveStatus')) $('saveStatus').innerHTML='⚠️ No browser save found on this device/browser.'; alert('No browser save found.'); return; }
  try{
    normaliseProjectData(JSON.parse(raw));
    applyProjectToForm();
    renderAll();
    if($('saveStatus')) $('saveStatus').innerHTML='✅ Browser progress loaded from <b>'+used+'</b>.';
  }catch(e){ console.error(e); alert('Could not load browser save. The saved data may be corrupted.'); }
}
function downloadProject(){
  collectFormState();
  project.exportedAt=new Date().toISOString();
  project.version='V9.5.5';
  let blob=new Blob([JSON.stringify(project,null,2)],{type:'application/json'});
  let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(project.name||'devour-project').replace(/\W+/g,'_')+'.depm';document.body.appendChild(a);a.click();a.remove();
  if($('saveStatus')) $('saveStatus').innerHTML='✅ .DEPM project file exported.';
}
function triggerImport(){ const input=$('fileIn'); if(input){ input.value=''; input.click(); } }
function importProject(e){
  let f=e.target.files[0];if(!f)return;
  let r=new FileReader();
  r.onload=()=>{
    try{
      normaliseProjectData(JSON.parse(r.result));
      applyProjectToForm();
      saveLocal(false);
      renderAll();
      if($('saveStatus')) $('saveStatus').innerHTML='✅ Imported <b>'+f.name+'</b> and saved it to this browser.';
      alert('Project imported successfully.');
    }catch(err){ console.error(err); alert('Import failed. Please check this is a valid .DEPM or JSON project file.'); }
  };
  r.readAsText(f);
}
function applyProjectToForm(){
  if($('projectName')) $('projectName').value=project.name||'';
  if($('client')) $('client').value=project.client||'';
  if($('pm')) $('pm').value=project.pm||'';
  if($('contractValue')) $('contractValue').value=project.contractValue||0;
  if($('numberOfFloors')) $('numberOfFloors').value=project.numberOfFloors||1;
  if($('loadKgs')) $('loadKgs').value=project.loadKgs||630;
  if($('doorType')) $('doorType').value=project.doorType||'Centre opening slide doors';
  if($('entryType')) $('entryType').value=project.entryType||'Single entry';
  if($('liftType')) $('liftType').value=project.liftType||'MRL';
  if($('jobType')) $('jobType').value=project.jobType||'New Installation';
  if($('powerRequirement')) $('powerRequirement').value=project.powerRequirement||'3 Phase 415VAC';
  if($('liftCount')) $('liftCount').value=Object.keys(project.lifts||{}).length;
  populateLiftSelect();
  loadLiftInputs();
}
function init(){const keys=[localStorage.getItem('devourPMLatestKey'),'devourPMV953','devourPMV944','devourPMV943','devourPMV938','devourPMV937','devourPMV936','devourPMV935','devourPMV934','devourPMV93','devourPMV91'].filter(Boolean);let raw=null;for(const k of keys){raw=localStorage.getItem(k);if(raw)break;}if(raw){try{normaliseProjectData(JSON.parse(raw))}catch(e){normaliseProjectData(project)}}else{normaliseProjectData(project)}applyProjectToForm();renderAll();if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')}
init();


// V9.5.10 safety binding: bind buttons without relying only on inline onclick.
(function bindTaskExportButtons(){
  function bind(){
    var printBtn=document.getElementById('printTaskPdfBtn');
    var downloadBtn=document.getElementById('downloadTaskPdfBtn');
    if(printBtn){
      printBtn.textContent='Download PDF Print View';
      printBtn.onclick=function(e){ e.preventDefault(); downloadTaskPrintView(); return false; };
    }
    if(downloadBtn){
      downloadBtn.textContent='Backup Download';
      downloadBtn.onclick=function(e){ e.preventDefault(); downloadTaskPrintView(); return false; };
    }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', bind); else bind();
})();
