import {getData} from './dane.js';
import {startWheel} from './kolo.js';

const $ = id => document.getElementById(id);
function tools({translations,excuses,verdicts}){
  const picker=$('phrase');
  translations.forEach((line,i)=>picker.add(new Option(line.speaker+' · '+line.phrase,String(i))));
  function translate(){ $('meaning').textContent=translations[picker.selectedIndex].meaning }
  picker.addEventListener('change',translate);
  $('next-phrase').addEventListener('click',()=>{picker.selectedIndex=(picker.selectedIndex+1)%translations.length;translate()});
  translate();startWheel(verdicts);
  let old=-1;
  $('rescue').addEventListener('click',()=>{
    old=old<0?Math.floor(Math.random()*excuses.length):(old+1+Math.floor(Math.random()*Math.max(1,excuses.length-1)))%excuses.length;
    $('excuse').textContent=excuses[old];$('excuse-box').hidden=false;$('copy-status').textContent='';
  });
  $('copy-excuse').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText($('excuse').textContent);$('copy-status').textContent='Skopiowano do schowka.'}
    catch{
      const selection=getSelection(), range=document.createRange();range.selectNodeContents($('excuse'));selection.removeAllRanges();selection.addRange(range);
      let copied=false;try{copied=document.execCommand('copy')}catch{}
      $('copy-status').textContent=copied?'Skopiowano do schowka.':'Tekst zaznaczony. Wybierz „Kopiuj” w menu urządzenia.';
    }
  });
}
getData('teksty').then(tools).catch(()=>{$('meaning').textContent='Nie udało się wczytać tekstów. Odśwież stronę.'});
