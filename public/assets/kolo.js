const wheel = document.getElementById('wheel');
const ctx = wheel.getContext('2d');
const entries = ['Marketing','IT / Produkt','Zarząd','Klient','Pogoda','Pech','Budżet','Handlowiec'];
const colors = ['#e5cfaf','#c9a18d','#e5d7b8','#9d626b','#f0dfbf','#b89677','#d8c9a1','#702c40'];
const part = Math.PI*2/entries.length;
const tau = 2*Math.PI;
let angle=0, spinning=false, down=null;
const control = document.getElementById('spin');
const result = document.getElementById('verdict');

function paint() {
  ctx.clearRect(0,0,640,640);
  ctx.save();ctx.translate(320,320);ctx.rotate(angle);
  entries.forEach((label,i)=>{
    const start=-Math.PI/2-part/2+i*part;
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,301,start,start+part);ctx.closePath();
    ctx.fillStyle=colors[i];ctx.fill();ctx.strokeStyle='#fbf1db';ctx.lineWidth=2;ctx.stroke();
    ctx.save();ctx.rotate(start+part/2);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 30px Biuro, sans-serif';ctx.fillStyle=i===7||i===3?'#fff7e7':'#39291e';
    ctx.translate(199,0);
    const bearing=((start+part/2+angle)%tau+tau)%tau;
    if (bearing>Math.PI/2 && bearing<Math.PI*1.5) ctx.rotate(Math.PI);
    ctx.fillText(label,0,0);ctx.restore();
  });
  ctx.beginPath();ctx.arc(0,0,305,0,tau);ctx.strokeStyle='#714937';ctx.lineWidth=5;ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,24,0,tau);ctx.fillStyle='#7e5c39';ctx.fill();
  ctx.beginPath();ctx.arc(0,0,13,0,tau);ctx.fillStyle='#efe0bf';ctx.fill();ctx.restore();
}
export function startWheel(verdicts) {
  let last=-1;
  function spin(force=0) {
    if (spinning) return;
    spinning=true;control.disabled=true;result.textContent='Koło się kręci…';
    const initial=angle;
    // Index 7 points up at -7 sectors. Jitter stays strictly inside the winning sector.
    const target=((-7*part+(Math.random()-.5)*part*.62)%tau+tau)%tau;
    const delta=(target-(initial%tau)+tau)%tau+(3+Math.min(3,Math.floor(force/100)))*tau;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration=reduced?0:2300+Math.min(force,500), started=performance.now();
    function frame(now) {
      const t=duration?Math.min(1,(now-started)/duration):1;
      angle=initial+delta*(1-(1-t)**4);paint();
      if(t<1){requestAnimationFrame(frame);return}
      angle=target;paint();spinning=false;control.disabled=false;
      last=verdicts.length>1?(last+1+Math.floor(Math.random()*(verdicts.length-1)))%verdicts.length:0;
      result.textContent='Handlowiec. '+verdicts[last];
    }
    requestAnimationFrame(frame);
  }
  control.addEventListener('click',()=>spin());
  wheel.addEventListener('pointerdown',e=>{down={id:e.pointerId,x:e.clientX,y:e.clientY};wheel.setPointerCapture(e.pointerId)});
  wheel.addEventListener('pointercancel',()=>{down=null});
  wheel.addEventListener('pointerup',e=>{
    if (!down||down.id!==e.pointerId) return;
    const force=Math.hypot(e.clientX-down.x,e.clientY-down.y)*2;down=null;spin(force);
  });
  paint();document.fonts.ready.then(paint);
}
