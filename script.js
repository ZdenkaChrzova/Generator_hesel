const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
let currentUser = null;

function getUsers(){return JSON.parse(localStorage.getItem('users_db') || '{}')}
function setUsers(users){localStorage.setItem('users_db',JSON.stringify(users))}
function historyKey(){return `passwordHistory_${currentUser || 'shared'}`}
function loadHistory(){return JSON.parse(localStorage.getItem(historyKey()) || '[]')}
function saveHistory(items){localStorage.setItem(historyKey(),JSON.stringify(items))}
function show(element){element.hidden=false}
function hide(element){element.hidden=true}
function message(element,text,type='error'){element.textContent=text;element.classList.toggle('success',type==='success')}
function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),1800)}
function escapeHtml(value=''){return value.replace(/[&<>'"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]))}

function generatePassword(length,useUppercase,useDigits,useSpecial){
  const groups=['abcdefghijklmnopqrstuvwxyz'];
  if(useUppercase) groups.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  if(useDigits) groups.push('0123456789');
  if(useSpecial) groups.push('!@#$%^&*()-_=+[]{};:,.<>/?');
  const all=groups.join('');
  const randomInt=max=>crypto.getRandomValues(new Uint32Array(1))[0]%max;
  const chars=groups.map(group=>group[randomInt(group.length)]);
  while(chars.length<length) chars.push(all[randomInt(all.length)]);
  for(let i=chars.length-1;i>0;i--){const j=randomInt(i+1);[chars[i],chars[j]]=[chars[j],chars[i]]}
  return chars.join('');
}

function updateScore(){
  const length=Number($('#length').value)||6;
  const types=1+['#uppercase','#digits','#special'].filter(id=>$(id).checked).length;
  const score=Math.min(100,Math.round(length*3.2+types*10));
  $('#scoreValue').textContent=score;
  $('#scoreMeter').style.width=`${score}%`;
  $('#scoreText').textContent=score>=85?'Výborná kombinace pro běžné použití.':score>=65?'Dobrá kombinace, delší heslo ji ještě posílí.':'Zkuste heslo prodloužit a zapnout více typů znaků.';
}

function syncLength(value){
  const number=Math.max(6,Math.min(40,Number(value)||6));
  $('#length').value=number;$('#lengthRange').value=number;$('#lengthValue').textContent=`${number} znaků`;updateScore();
}

function renderHistory(){
  const history=loadHistory();
  const tbody=$('#historyTable tbody');
  tbody.innerHTML='';
  history.slice().reverse().forEach((item,reverseIndex)=>{
    const index=history.length-1-reverseIndex;
    const tr=document.createElement('tr');
    tr.innerHTML=`<td>${escapeHtml(item.date)}</td><td><strong>${escapeHtml(item.appName)}</strong></td><td>${escapeHtml(item.username)}</td><td><code class="masked">••••••••••</code></td><td><button class="table-btn reveal" data-password="${escapeHtml(item.password)}">Zobrazit</button><button class="table-btn copy" data-password="${escapeHtml(item.password)}">Kopírovat</button><button class="table-btn delete" data-index="${index}">Smazat</button></td>`;
    tbody.appendChild(tr);
  });
  $('#emptyHistory').hidden=history.length>0;
  $('#historyTable').hidden=history.length===0;
}

function showMainApp(){
  hide($('#loginBox'));hide($('#setPasswordBox'));show($('#mainApp'));
  $('#welcome').textContent=`Přihlášený uživatel: ${currentUser}`;
  renderHistory();
}

$('#loginBtn').addEventListener('click',()=>{
  const user=$('#loginUser').value.trim(),pwd=$('#loginPassword').value,users=getUsers();
  if(user in users && users[user]===pwd){currentUser=user;message($('#loginError'),'');showMainApp()}
  else message($('#loginError'),'Uživatelské jméno nebo heslo není správné.')
});
$('#registerBtn').addEventListener('click',()=>{hide($('#loginBox'));show($('#setPasswordBox'));$('#setUser').value=$('#loginUser').value.trim();$('#setPassword').focus()});
$('#backToLogin').addEventListener('click',()=>{hide($('#setPasswordBox'));show($('#loginBox'))});
$('#setPasswordBtn').addEventListener('click',()=>{
  const user=$('#setUser').value.trim(),pwd=$('#setPassword').value;
  if(!user)return message($('#setPasswordError'),'Zadejte uživatelské jméno.');
  if(pwd.length<6)return message($('#setPasswordError'),'Heslo musí mít alespoň 6 znaků.');
  const users=getUsers();users[user]=pwd;setUsers(users);message($('#setPasswordError'),'Heslo bylo uloženo.','success');
  setTimeout(()=>{hide($('#setPasswordBox'));show($('#loginBox'));$('#loginUser').value=user;$('#loginPassword').value='';message($('#loginError'),'Heslo bylo nastaveno, můžete se přihlásit.','success')},650);
});
$('#logoutBtn').addEventListener('click',()=>{currentUser=null;hide($('#mainApp'));show($('#loginBox'));$('#loginPassword').value='';toast('Byli jste odhlášeni')});

$$('#loginUser,#loginPassword').forEach(el=>el.addEventListener('keydown',e=>{if(e.key==='Enter')$('#loginBtn').click()}));
$$('#setUser,#setPassword').forEach(el=>el.addEventListener('keydown',e=>{if(e.key==='Enter')$('#setPasswordBtn').click()}));
$$('.toggle-password').forEach(btn=>btn.addEventListener('click',()=>{const input=$(`#${btn.dataset.target}`);input.type=input.type==='password'?'text':'password'}));

$('#lengthRange').addEventListener('input',e=>syncLength(e.target.value));
$('#length').addEventListener('input',e=>syncLength(e.target.value));
$$('#uppercase,#digits,#special').forEach(el=>el.addEventListener('change',updateScore));

$('#passwordForm').addEventListener('submit',e=>{
  e.preventDefault();
  const appName=$('#appName').value.trim(),username=$('#username').value.trim(),length=Number($('#length').value);
  const upper=$('#uppercase').checked,digits=$('#digits').checked,special=$('#special').checked;
  if(!appName||!username||length<6)return toast('Doplňte správně všechny údaje.');
  const password=generatePassword(length,upper,digits,special);
  $('#resultLabel').textContent='Vygenerované heslo';$('#generatedPassword').textContent=password;show($('#result'));
  const history=loadHistory();history.push({date:new Date().toLocaleString('cs-CZ'),appName,username,password});saveHistory(history);renderHistory();toast('Heslo bylo vygenerováno a uloženo');
});
$('#copyResult').addEventListener('click',async()=>{await navigator.clipboard.writeText($('#generatedPassword').textContent);toast('Heslo zkopírováno')});
$('#historyTable tbody').addEventListener('click',async e=>{
  const button=e.target.closest('button');if(!button)return;
  if(button.classList.contains('copy')){await navigator.clipboard.writeText(button.dataset.password);toast('Heslo zkopírováno')}
  if(button.classList.contains('reveal')){const code=button.closest('tr').querySelector('code');const showing=button.textContent==='Skrýt';code.textContent=showing?'••••••••••':button.dataset.password;button.textContent=showing?'Zobrazit':'Skrýt'}
  if(button.classList.contains('delete')){const history=loadHistory();history.splice(Number(button.dataset.index),1);saveHistory(history);renderHistory();toast('Záznam smazán')}
});
$('#clearHistory').addEventListener('click',()=>{if(loadHistory().length&&confirm('Opravdu chcete smazat celou historii hesel?')){saveHistory([]);renderHistory();toast('Historie byla smazána')}});
$('#exportCSV').addEventListener('click',()=>{
  const history=loadHistory();if(!history.length)return toast('Historie je prázdná.');
  const quote=value=>`"${String(value).replaceAll('"','""')}"`;
  const csv='\uFEFFDatum;Aplikace/Web;Uživatelské jméno;Heslo\n'+history.map(item=>[item.date,item.appName,item.username,item.password].map(quote).join(';')).join('\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='keynest-hesla.csv';a.click();URL.revokeObjectURL(url);
});
$('#themeBtn').addEventListener('click',()=>{const light=document.body.dataset.theme!=='light';document.body.dataset.theme=light?'light':'dark';localStorage.setItem('keynest_theme',light?'light':'dark');$('#themeBtn').textContent=light?'☀':'☾'});
const savedTheme=localStorage.getItem('keynest_theme')||'dark';document.body.dataset.theme=savedTheme;$('#themeBtn').textContent=savedTheme==='light'?'☀':'☾';
syncLength(16);updateScore();

if ('serviceWorker' in navigator) { window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js').catch(() => {})); }

function hideAppScreens(){
  document.querySelector('#homeScreen').hidden=true;
  document.querySelector('#serviceScreen').hidden=true;
  document.querySelector('#aboutScreen').hidden=true;
}
function showAboutScreen(){hideAppScreens();document.querySelector('#aboutScreen').hidden=false;window.scrollTo({top:0,behavior:'smooth'});}
function showServiceScreen(){hideAppScreens();document.querySelector('#serviceScreen').hidden=false;window.scrollTo({top:0,behavior:'smooth'});}
function showHomeScreen(){hideAppScreens();document.querySelector('#homeScreen').hidden=false;window.scrollTo({top:0,behavior:'smooth'});}
document.querySelector('#openAboutBtn').addEventListener('click',showAboutScreen);
document.querySelector('#openServiceBtn').addEventListener('click',showServiceScreen);
document.querySelector('#backHomeBtn').addEventListener('click',showHomeScreen);
document.querySelector('#backFromServiceBtn').addEventListener('click',showHomeScreen);

let selectedXlsFile=null;
const importStatus=document.querySelector('#importStatus');
function setServiceStatus(element,text,type=''){element.textContent=text;element.className='service-status'+(type?' '+type:'');}
function normalizeHeader(value){return String(value||'').trim().toLocaleLowerCase('cs-CZ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');}
function firstValue(row,aliases){for(const [key,value] of Object.entries(row)){if(aliases.includes(normalizeHeader(key))&&String(value??'').trim())return String(value).trim();}return '';}
document.querySelector('#xlsImport').addEventListener('change',event=>{
  selectedXlsFile=event.target.files[0]||null;
  document.querySelector('#xlsFileName').textContent=selectedXlsFile?selectedXlsFile.name:'Vybrat soubor .xls';
  document.querySelector('#importXlsBtn').disabled=!selectedXlsFile;
  setServiceStatus(importStatus,'');
});
document.querySelector('#importXlsBtn').addEventListener('click',async()=>{
  if(!selectedXlsFile)return;
  if(typeof XLSX==='undefined')return setServiceStatus(importStatus,'Knihovnu pro čtení XLS se nepodařilo načíst. Zkontrolujte připojení k internetu a aplikaci otevřete znovu.','error');
  try{
    const workbook=XLSX.read(await selectedXlsFile.arrayBuffer(),{cellDates:true});
    const sheet=workbook.Sheets[workbook.SheetNames[0]];
    const rows=XLSX.utils.sheet_to_json(sheet,{defval:'',raw:false});
    const imported=[]; let skipped=0;
    for(const row of rows){
      const appName=firstValue(row,['aplikaceweb','aplikace','web','nazevaplikacewebu','sluzba']);
      const username=firstValue(row,['username','uzivatelskejmeno','uzivatel','login','email']);
      const password=firstValue(row,['heslo','password']);
      const date=firstValue(row,['datum','date'])||new Date().toLocaleString('cs-CZ');
      if(appName&&username&&password)imported.push({date,appName,username,password}); else skipped++;
    }
    if(!imported.length)return setServiceStatus(importStatus,'V souboru nebyly nalezeny platné řádky. Zkontrolujte názvy sloupců.','error');
    const history=loadHistory();history.push(...imported);saveHistory(history);renderHistory();
    setServiceStatus(importStatus,`Import dokončen: ${imported.length} záznamů přidáno${skipped?`, ${skipped} řádků přeskočeno`:''}.`,'success');
    selectedXlsFile=null;document.querySelector('#xlsImport').value='';document.querySelector('#xlsFileName').textContent='Vybrat soubor .xls';document.querySelector('#importXlsBtn').disabled=true;
  }catch(error){setServiceStatus(importStatus,'Soubor se nepodařilo načíst. Ověřte, že jde o platný soubor XLS.','error');}
});
document.querySelector('#serviceChangePasswordBtn').addEventListener('click',()=>{
  const current=document.querySelector('#serviceCurrentPassword').value;
  const next=document.querySelector('#serviceNewPassword').value;
  const confirm=document.querySelector('#serviceConfirmPassword').value;
  const status=document.querySelector('#passwordChangeStatus');
  const users=getUsers();
  if(users[currentUser]!==current)return setServiceStatus(status,'Současné heslo není správné.','error');
  if(next.length<6)return setServiceStatus(status,'Nové heslo musí mít alespoň 6 znaků.','error');
  if(next!==confirm)return setServiceStatus(status,'Nová hesla se neshodují.','error');
  if(next===current)return setServiceStatus(status,'Nové heslo musí být jiné než současné.','error');
  users[currentUser]=next;setUsers(users);
  document.querySelector('#serviceCurrentPassword').value='';document.querySelector('#serviceNewPassword').value='';document.querySelector('#serviceConfirmPassword').value='';
  setServiceStatus(status,'Přístupové heslo bylo úspěšně změněno.','success');
});

const currentYear=new Date().getFullYear();
document.querySelector('#copyrightYear').textContent=currentYear;
document.querySelector('#footerYear').textContent=currentYear;
