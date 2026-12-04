'use strict';
/* =====================================================================
   THE HANGOUT – script.js
   1 CONFIG · 2 DATA (edit here) · 3 HELPERS · 4 DATA LAYER (Firebase-ready)
   5 UI MODULES · 6 ADMIN · 7 INIT
   ===================================================================== */

/* 1 ── CONFIG: the only place to edit the WhatsApp number ─────────── */
const WHATSAPP_NUMBER = '94740620400'; // 074 062 0400, converted to Sri Lanka's +94 format
const RESTAURANT = 'The Hangout by Ransara';
const FIREBASE_CONFIG = null;          // paste the Firebase Web App config here after project setup
const ADMIN_EMAILS = ['hangoutlk@gmail.com'];
const BUSINESS_DOC = 'settings/business';
const BUSINESS_TIME_ZONE = 'Asia/Colombo';

/* 2 ── DATA: sample content – replace with real information ───────── */
const CATEGORIES = ['Starters','Main Courses','Burgers','Rice & Noodles','Desserts','Beverages'];
const MENU = [ /* SAMPLE ITEMS & PRICES – not confirmed */
  {id:1,name:'Crispy Calamari',cat:'Starters',price:1300,desc:'',img:'assets/images/d.jpg',available:true},
  {id:2,name:'Vegetable Spring Rolls',cat:'Starters',price:900,desc:'',img:'assets/images/e.jpg',available:true},
  {id:3,name:'Devilled Chicken',cat:'Main Courses',price:1600,desc:'',img:'assets/images/f.jpg',available:true,popular:true},
  {id:4,name:'Grilled Fish Plate',cat:'Main Courses',price:1900,desc:'',img:'assets/images/g.jpg',available:true},
  {id:5,name:'Classic Beef Burger',cat:'Burgers',price:1500,desc:'',img:'assets/images/h.jpg',available:true,popular:true},
  {id:6,name:'Chicken Burger',cat:'Burgers',price:1350,desc:'',img:'assets/images/i.jpg',available:true},
  {id:7,name:'Signature Fried Rice',cat:'Rice & Noodles',price:1400,desc:'',img:'assets/images/j.jpg',available:true,popular:true},
  {id:8,name:'Kottu Special',cat:'Rice & Noodles',price:1500,desc:'',img:'assets/images/k.jpg',available:true},
  {id:10,name:'Caramel Pudding',cat:'Desserts',price:600,desc:'',img:'assets/images/m.jpg',available:true},
  {id:11,name:'Fresh Lime Juice',cat:'Beverages',price:450,desc:'',img:'assets/images/n.jpg',available:true},
  {id:12,name:'Iced Coffee',cat:'Beverages',price:650,desc:'',img:'assets/images/o.jpg',available:true}
];
const GALLERY = [
  {src:'assets/images/1.jpg',alt:'Outdoor dining area'},
  {src:'assets/images/Kurunegala.jpg',alt:'Restaurant interior'},
  {src:'assets/images/d.jpg',alt:'Crispy calamari'},
  {src:'assets/images/f.jpg',alt:'Restaurant main course'},
  {src:'assets/images/h.jpg',alt:'Restaurant burger'},
  {src:'assets/images/n.jpg',alt:'Restaurant beverage'}
];
const REVIEWS = [];
const BUSINESS_DAYS = [
  {key:'monday',label:'Monday',short:'Mon'},
  {key:'tuesday',label:'Tuesday',short:'Tue'},
  {key:'wednesday',label:'Wednesday',short:'Wed'},
  {key:'thursday',label:'Thursday',short:'Thu'},
  {key:'friday',label:'Friday',short:'Fri'},
  {key:'saturday',label:'Saturday',short:'Sat'},
  {key:'sunday',label:'Sunday',short:'Sun'}
];
const SOCIAL_PLATFORMS = [
  {key:'facebook',label:'Facebook',mark:'f'},
  {key:'instagram',label:'Instagram',mark:'◎'},
  {key:'tiktok',label:'TikTok',mark:'♪'},
  {key:'youtube',label:'YouTube',mark:'▶'},
  {key:'linkedin',label:'LinkedIn',mark:'in'},
  {key:'x',label:'X',mark:'𝕏'},
  {key:'pinterest',label:'Pinterest',mark:'P'}
];
const DEFAULT_BUSINESS = {
  businessName:'The Hangout by Ransara',
  description:'The Hangout is a restaurant in Kurunegala with a modern, welcoming atmosphere, comfortable seating and friendly hospitality.',
  address:'No. 136/B, Colombo Road, Kurunegala 60000, Sri Lanka',
  phone:'+94 37 494 1941',
  alternativePhone:'',
  whatsapp:'94740620400',
  email:'hangoutlk@gmail.com',
  website:'',
  mapsUrl:'https://www.google.com/maps?q=7.4810983,80.3597382',
  coordinates:'7.4810983,80.3597382',
  logoUrl:'assets/icons/23.jpg',
  privacyUrl:'',
  termsUrl:'',
  hours:{
    monday:{open:'10:00',close:'22:00',closed:false},
    tuesday:{open:'10:00',close:'22:00',closed:false},
    wednesday:{open:'10:00',close:'22:00',closed:false},
    thursday:{open:'10:00',close:'22:00',closed:false},
    friday:{open:'10:00',close:'23:00',closed:false},
    saturday:{open:'10:00',close:'23:00',closed:false},
    sunday:{open:'10:00',close:'22:00',closed:false}
  },
  specialHours:[],
  socials:{
    facebook:{enabled:false,url:''},instagram:{enabled:false,url:''},tiktok:{enabled:false,url:''},
    youtube:{enabled:false,url:''},linkedin:{enabled:false,url:''},x:{enabled:false,url:''},pinterest:{enabled:false,url:''}
  }
};
let firebaseAuth=null,firebaseDb=null,firebaseStorage=null;
let currentBusinessData=null;
let adminSpecialHours=[];
let businessFormDirty=false;
const businessDisplayName=()=>currentBusinessData&&currentBusinessData.businessName||RESTAURANT;

/* 3 ── HELPERS ────────────────────────────────────────────────────── */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lkr=n=>'LKR '+Number(n).toLocaleString('en-LK');
let activeWhatsAppNumber=WHATSAPP_NUMBER;
const waReady=()=>/^94\d{9}$/.test(activeWhatsAppNumber);
const waUrl=t=>`https://wa.me/${activeWhatsAppNumber}?text=${encodeURIComponent(t)}`;
function openWhatsApp(message) {
  if(!waReady())return false;
  window.open(waUrl(message),'_blank','noopener,noreferrer');
  return true;
}
function generateWhatsAppMessage(body, confirmation) {
  return [`Hello ${businessDisplayName()}!`,'',body,'',confirmation||'Please confirm my request.','','Thank you!'].join('\n');
}
function normalizePhone(value) {
  const input=String(value).trim();
  if(!/^\+?[\d\s().-]+$/.test(input))return '';
  const digits=input.replace(/\D/g,'');
  return digits.length>=9&&digits.length<=15?`${input.startsWith('+')?'+':''}${digits}`:'';
}
const todayStr=()=>localTimeParts().date;
const say=(el,text,ok)=>{el.className='msg '+(ok?'ok':'err');el.textContent=text};
const makeRef=()=>{const d=todayStr().replace(/-/g,'').slice(2);const r=crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().slice(0,4).padStart(4,'0');return `HG-${d}-${r}`};
const EMAIL_RE=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/* 4 ── DATA LAYER: all storage goes through here. No backend = nothing is saved ── */
const DB = {
  configured: !!FIREBASE_CONFIG,
  async createReservation(r){ if(!this.configured) return {saved:false};
    /* Firebase: await addDoc(collection(db,'reservations'),{...r,status:'Pending',createdAt:serverTimestamp()}); return {saved:true}; */
    return {saved:false}; },
  async createEnquiry(e){ if(!this.configured) return {saved:false}; return {saved:false}; }
};

function normalizeBusiness(data){
  const source=data||{};
  const hours={...DEFAULT_BUSINESS.hours};
  for(const day of BUSINESS_DAYS)hours[day.key]={...DEFAULT_BUSINESS.hours[day.key],...(source.hours&&source.hours[day.key]||{})};
  const socials={};
  for(const platform of SOCIAL_PLATFORMS)socials[platform.key]={...DEFAULT_BUSINESS.socials[platform.key],...(source.socials&&source.socials[platform.key]||{})};
  return {
    ...DEFAULT_BUSINESS,...source,hours,socials,
    specialHours:Array.isArray(source.specialHours)?source.specialHours:[]
  };
}
function safeHttpUrl(value){
  try{const url=new URL(String(value||'').trim());return url.protocol==='https:'||url.protocol==='http:'?url.href:''}
  catch{return ''}
}
function validGoogleMapsUrl(value){
  try{
    const url=new URL(value),host=url.hostname.toLowerCase();
    const googleHost=host==='google.com'||host==='google.lk'||host.endsWith('.google.com')||/^([a-z0-9-]+\.)*google\.co\.[a-z]{2}$/.test(host);
    return (host==='maps.app.goo.gl'||(host==='goo.gl'&&url.pathname.startsWith('/maps'))||
      (googleHost&&url.pathname.startsWith('/maps')))&&
      (url.protocol==='https:'||url.protocol==='http:')?url.href:'';
  }catch{return ''}
}
function phoneDigits(value){
  let digits=String(value||'').replace(/\D/g,'');
  if(digits.startsWith('0'))digits=`94${digits.slice(1)}`;
  return digits;
}
function validWhatsAppNumber(value){return /^94\d{9}$/.test(phoneDigits(value))}
function telephoneUrl(value){const digits=phoneDigits(value);return digits?`tel:+${digits}`:''}
function validCoordinates(value){
  const parts=String(value||'').split(',').map(part=>Number(part.trim()));
  return parts.length===2&&Number.isFinite(parts[0])&&Number.isFinite(parts[1])&&Math.abs(parts[0])<=90&&Math.abs(parts[1])<=180
    ?`${parts[0]},${parts[1]}`:'';
}
function localTimeParts(date=new Date()){
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{
    timeZone:BUSINESS_TIME_ZONE,weekday:'short',year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  }).formatToParts(date).map(part=>[part.type,part.value]));
  const weekdayIndex={Sun:6,Mon:0,Tue:1,Wed:2,Thu:3,Fri:4,Sat:5}[parts.weekday];
  return {date:`${parts.year}-${parts.month}-${parts.day}`,weekday:parts.weekday,dayIndex:weekdayIndex,minutes:Number(parts.hour)*60+Number(parts.minute)};
}
function scheduleForDate(business,date,dayIndex){
  const special=(business.specialHours||[]).find(item=>item.date===date);
  return special||business.hours[BUSINESS_DAYS[dayIndex].key]||{closed:true,open:'',close:''};
}
function timeMinutes(value){
  const match=String(value||'').match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  return match?Number(match[1])*60+Number(match[2]):null;
}
function scheduleIsOpen(schedule,minutes){
  if(!schedule||schedule.closed)return false;
  const opening=timeMinutes(schedule.open),closing=timeMinutes(schedule.close);
  if(opening===null||closing===null||opening===closing)return false;
  return closing>opening?minutes>=opening&&minutes<closing:minutes>=opening;
}
function calculateBusinessStatus(business,now=new Date()){
  const today=localTimeParts(now),todaySchedule=scheduleForDate(business,today.date,today.dayIndex);
  const yesterday=localTimeParts(new Date(now.getTime()-86400000));
  const yesterdaySchedule=scheduleForDate(business,yesterday.date,yesterday.dayIndex);
  let isOpen=scheduleIsOpen(todaySchedule,today.minutes);
  const yesterdayOpen=timeMinutes(yesterdaySchedule.open),yesterdayClose=timeMinutes(yesterdaySchedule.close);
  if(!isOpen&&!yesterdaySchedule.closed&&yesterdayOpen!==null&&yesterdayClose!==null&&yesterdayClose<yesterdayOpen&&today.minutes<yesterdayClose)isOpen=true;
  return {today,todaySchedule,isOpen};
}
function displayTime(value){
  const minutes=timeMinutes(value);
  if(minutes===null)return '';
  const hour=Math.floor(minutes/60),minute=minutes%60;
  return `${hour%12||12}:${String(minute).padStart(2,'0')} ${hour>=12?'PM':'AM'}`;
}
function displaySchedule(schedule){
  if(!schedule||schedule.closed)return 'Closed';
  const open=displayTime(schedule.open),close=displayTime(schedule.close);
  return open&&close?`${open} – ${close}`:'Hours unavailable';
}
const CONTACT_ICONS={
  address:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.1 7-13a7 7 0 1 0-14 0c0 6.9 7 13 7 13Z"/><circle cx="12" cy="9" r="2.3"/></svg>',
  phone:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h3l1.2 4-2 1.6a15 15 0 0 0 6.2 6.2l1.6-2 4 1.2v3c0 1.1-.9 2-2 2A16 16 0 0 1 5 5c0-1.1.9-2 2-2Z"/></svg>',
  email:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',
  whatsapp:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.6a8 8 0 0 1-11.8 7l-4.2 1.1 1.1-4.1A8 8 0 1 1 20 11.6Z"/><path d="M9 8.5c.5 2.7 2 4.2 4.7 5"/></svg>',
  website:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>'
};
function contactRow(icon,label,value,url,external=false){
  if(!value||!url)return '';
  const safeUrl=external?safeHttpUrl(url):url;
  if(!safeUrl)return '';
  return `<div class="contact-item"><span class="contact-icon">${CONTACT_ICONS[icon]||''}</span><div><span class="contact-label">${esc(label)}</span><a href="${esc(safeUrl)}"${external?' target="_blank" rel="noopener noreferrer"':''}>${esc(value)}</a></div></div>`;
}
function renderSocialLinks(host,settings,emptyText=''){
  const links=SOCIAL_PLATFORMS.map(platform=>{
    const item=settings&&settings[platform.key],url=item&&item.enabled?safeHttpUrl(item.url):'';
    return url?`<a class="social-link social-${platform.key}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(platform.label)}" title="${esc(platform.label)}"><span aria-hidden="true">${esc(platform.mark)}</span></a>`:'';
  }).filter(Boolean);
  host.innerHTML=links.length?links.join(''):(emptyText?`<p class="muted">${esc(emptyText)}</p>`:'');
  host.hidden=!links.length&&!emptyText;
}
function renderPolicyLink(element,url,type,label){
  const safeUrl=safeHttpUrl(url);
  if(safeUrl){element.href=safeUrl;element.target='_blank';element.rel='noopener noreferrer';element.removeAttribute('data-legal');element.textContent=label}
  else{element.href=`#${type}`;element.removeAttribute('target');element.removeAttribute('rel');element.dataset.legal=type;element.textContent=`${label} (Draft)`}
}
function renderHours(business){
  const statusElement=$('#openStatus'),todaySummary=$('#todayHoursSummary'),publicList=$('#publicHours'),specialList=$('#publicSpecialHours'),footerHours=$('#footerHours');
  if(!business){
    statusElement.textContent='Unavailable';statusElement.className='open-status unavailable';
    todaySummary.textContent='Opening hours will appear when the business settings are connected.';
    publicList.innerHTML='';specialList.innerHTML='';footerHours.innerHTML='';
    return;
  }
  const status=calculateBusinessStatus(business),todayDay=BUSINESS_DAYS[status.today.dayIndex];
  statusElement.textContent=status.isOpen?'OPEN NOW':'CLOSED';
  statusElement.className=`open-status ${status.isOpen?'is-open':'is-closed'}`;
  const todayIsSpecial=(business.specialHours||[]).some(item=>item.date===status.today.date);
  todaySummary.textContent=`Today (${todayDay.label}): ${displaySchedule(status.todaySchedule)}${todayIsSpecial?' · special hours':''}`;
  const rows=BUSINESS_DAYS.map((day,index)=>{
    const schedule=index===status.today.dayIndex?status.todaySchedule:business.hours[day.key];
    return `<li class="${index===status.today.dayIndex?'today':''}"${index===status.today.dayIndex?' aria-current="date"':''}><span>${day.label}</span><span>${esc(displaySchedule(schedule))}</span></li>`;
  }).join('');
  publicList.innerHTML=rows;
  const today=status.today.date;
  const upcoming=(business.specialHours||[]).filter(item=>item.date>=today).sort((a,b)=>a.date.localeCompare(b.date));
  specialList.innerHTML=upcoming.length?`<h4>Holiday &amp; special hours</h4><ul>${upcoming.map(item=>`<li><span>${esc(item.date)}${item.label?` · ${esc(item.label)}`:''}</span><span>${esc(displaySchedule(item))}</span></li>`).join('')}</ul>`:'';
  footerHours.innerHTML=`<strong>Opening Hours <small>(Sri Lanka time)</small></strong><ul class="footer-hours-list">${rows}</ul>`;
}
function updateBusinessSchema(business){
  if(!business)return;
  const coordinates=validCoordinates(business.coordinates);
  const schema={
    '@context':'https://schema.org',
    '@type':'Restaurant',
    name:business.businessName,
    description:business.description||undefined,
    address:{'@type':'PostalAddress',streetAddress:business.address,addressCountry:'LK'},
    telephone:business.phone||undefined,
    email:business.email||undefined,
    url:safeHttpUrl(business.website)||undefined,
    hasMap:validGoogleMapsUrl(business.mapsUrl)||(coordinates?`https://www.google.com/maps?q=${encodeURIComponent(coordinates)}`:undefined),
    geo:coordinates?{'@type':'GeoCoordinates',latitude:Number(coordinates.split(',')[0]),longitude:Number(coordinates.split(',')[1])}:undefined,
    openingHoursSpecification:BUSINESS_DAYS.flatMap(day=>{
      const hours=business.hours[day.key];
      return hours&&!hours.closed&&timeMinutes(hours.open)!==null&&timeMinutes(hours.close)!==null
        ?[{'@type':'OpeningHoursSpecification',dayOfWeek:`https://schema.org/${day.label}`,opens:hours.open,closes:hours.close}]:[];
    }),
    sameAs:SOCIAL_PLATFORMS.map(platform=>{
      const profile=business.socials&&business.socials[platform.key];
      return profile&&profile.enabled?safeHttpUrl(profile.url):'';
    }).filter(Boolean)
  };
  $('#businessSchema').textContent=JSON.stringify(schema).replace(/</g,'\\u003c');
}
function renderBusiness(data){
  currentBusinessData=data?normalizeBusiness(data):null;
  const business=currentBusinessData;
  const contact=$('#businessContact'),footerContacts=$('#footerContacts'),contactSocials=$('#contactSocials');
  if(!business){
    const message=FIREBASE_CONFIG?'Business details have not been published yet. Sign in to Business Settings to publish them.':'Business details will load after Firebase is connected.';
    contact.innerHTML=`<p class="muted">${esc(message)}</p>`;
    footerContacts.innerHTML=`<p class="muted">${esc(message)}</p>`;
    $('#footerBusinessName').textContent='Business information unavailable';
    $('#footerCopyrightName').textContent='Business';
    $('#footerDescription').textContent=message;
    $('#mapBusinessName').textContent='Business location';
    $('#mapBusinessAddress').textContent='Location information unavailable';
    $('#contactSocials').hidden=true;
    renderSocialLinks($('#footerSocials'),null,'No social profiles are configured.');
    renderHours(null);
    renderPolicyLink($('#privacyFooterLink'),'','privacy','Privacy Policy');
    renderPolicyLink($('#termsFooterLink'),'','terms','Terms & Conditions');
    return;
  }
  const whatsappNumber=phoneDigits(business.whatsapp);
  activeWhatsAppNumber=validWhatsAppNumber(whatsappNumber)?whatsappNumber:'';
  const directionsDestination=validCoordinates(business.coordinates)||business.address;
  const directions=`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(directionsDestination)}`;
  const mapSource=`https://www.google.com/maps?output=embed&q=${encodeURIComponent(validCoordinates(business.coordinates)||business.address)}&z=17`;
  const mapUrl=validGoogleMapsUrl(business.mapsUrl)||directions;
  const contacts=[
    contactRow('address','Address',business.address,mapUrl,true),
    contactRow('phone','Phone',business.phone,telephoneUrl(business.phone)),
    contactRow('phone','Alternative phone',business.alternativePhone,telephoneUrl(business.alternativePhone)),
    contactRow('whatsapp','WhatsApp',business.whatsapp,activeWhatsAppNumber?`https://wa.me/${activeWhatsAppNumber}?text=${encodeURIComponent(generateWhatsAppMessage(`I would like to contact ${business.businessName}.`,'Please let me know how you can help.'))}`:'',true),
    contactRow('email','Email',business.email,business.email?`mailto:${business.email}`:''),
    contactRow('website','Website',business.website,safeHttpUrl(business.website),true)
  ].filter(Boolean);
  contact.innerHTML=contacts.join('')||'<p class="muted">No contact details are published.</p>';
  footerContacts.innerHTML=contacts.join('')||'<p class="muted">No contact details are published.</p>';
  $('#footerBusinessName').textContent=business.businessName;
  $('#footerCopyrightName').textContent=business.businessName;
  $('#footerDescription').textContent=business.description||'';
  $('#businessDescription').textContent=business.description||'';
  $('#heroBusinessName').textContent=`${business.businessName} · Kurunegala`;
  const logoUrl=/^assets\/(images|icons)\//.test(business.logoUrl||'')?business.logoUrl:(safeHttpUrl(business.logoUrl)||'assets/icons/23.jpg');
  $('#ogImage').content=safeHttpUrl(logoUrl)||new URL(logoUrl,document.baseURI).href;
  $('#ogImageAlt').content=`${business.businessName} logo`;
  $$('img[data-logo]').forEach(image=>{
    image.alt=`${business.businessName} logo`;
    if(image.getAttribute('src')!==logoUrl){image.removeAttribute('data-logo-fallback');image.src=logoUrl}
  });
  $('#mapBusinessName').textContent=business.businessName;
  $('#mapBusinessAddress').textContent=business.address;
  $('#directionsLink').href=directions;
  $('#businessMap').src=mapSource;
  $('#businessMap').title=`Interactive Google Maps location for ${business.businessName}`;
  $('#mapCoordinates').textContent=validCoordinates(business.coordinates)||business.address;
  renderSocialLinks(contactSocials,business.socials);
  renderSocialLinks($('#footerSocials'),business.socials,'No social profiles are configured.');
  renderPolicyLink($('#privacyFooterLink'),business.privacyUrl,'privacy','Privacy Policy');
  renderPolicyLink($('#termsFooterLink'),business.termsUrl,'terms','Terms & Conditions');
  document.title=`${business.businessName} | Kurunegala, Sri Lanka`;
  const description=`${business.description||business.businessName} ${business.address?`Visit us at ${business.address}.`:''}`.trim();
  $('#metaDescription').content=description;
  $('#ogTitle').content=`${business.businessName}, Kurunegala`;
  $('#ogDescription').content=description;
  updateBusinessSchema(business);
  initWhatsAppLinks();
  renderHours(business);
}
function renderHoursEditor(hours){
  $('#bsHours').innerHTML=BUSINESS_DAYS.map(day=>{
    const value=hours[day.key]||{open:'',close:'',closed:true};
    return `<div class="hours-editor-row" data-day="${day.key}"><strong>${day.label}</strong><label class="closed-toggle"><input type="checkbox" data-closed="${day.key}"${value.closed?' checked':''}> Closed</label><label>Opens<input type="time" data-open="${day.key}" value="${esc(value.open||'')}"${value.closed?' disabled':''}></label><label>Closes<input type="time" data-close="${day.key}" value="${esc(value.close||'')}"${value.closed?' disabled':''}></label></div>`;
  }).join('');
}
function renderSpecialHoursEditor(items){
  adminSpecialHours=[...(items||[])].sort((a,b)=>a.date.localeCompare(b.date));
  $('#specialHoursList').innerHTML=adminSpecialHours.map(item=>`<li><span><strong>${esc(item.date)}</strong>${item.label?` · ${esc(item.label)}`:''} — ${esc(displaySchedule(item))}</span><button type="button" class="btn line sm" data-remove-special="${esc(item.date)}" aria-label="Remove special hours for ${esc(item.date)}">Remove</button></li>`).join('');
}
function populateBusinessForm(data){
  const business=normalizeBusiness(data);
  $('#bsName').value=business.businessName||'';
  $('#bsDescription').value=business.description||'';
  $('#bsAddress').value=business.address||'';
  $('#bsPhone').value=business.phone||'';
  $('#bsAlternativePhone').value=business.alternativePhone||'';
  $('#bsWhatsapp').value=business.whatsapp||'';
  $('#bsEmail').value=business.email||'';
  $('#bsWebsite').value=business.website||'';
  $('#bsMapsUrl').value=business.mapsUrl||'';
  $('#bsCoordinates').value=business.coordinates||'';
  $('#bsPrivacyUrl').value=business.privacyUrl||'';
  $('#bsTermsUrl').value=business.termsUrl||'';
  $('#bsLogoPreview').src=/^assets\/(images|icons)\//.test(business.logoUrl||'')?business.logoUrl:(safeHttpUrl(business.logoUrl)||'assets/icons/23.jpg');
  renderHoursEditor(business.hours);
  renderSpecialHoursEditor(business.specialHours);
  renderSocialEditor(business.socials);
  $('#bsLogoFile').value='';
}
function renderSocialEditor(settings){
  $('#bsSocials').innerHTML=SOCIAL_PLATFORMS.map(platform=>{
    const value=settings&&settings[platform.key]||{enabled:false,url:''};
    return `<div class="social-setting"><label class="closed-toggle"><input type="checkbox" data-social-enabled="${platform.key}"${value.enabled?' checked':''}> ${platform.label}</label><input type="url" data-social-url="${platform.key}" value="${esc(value.url||'')}" placeholder="https://${platform.key}.com/your-profile" aria-label="${platform.label} profile URL"></div>`;
  }).join('');
}
function readBusinessSettings(){
  const form=$('#businessForm');
  if(!form.reportValidity())return null;
  const coordinates=validCoordinates($('#bsCoordinates').value);
  if(!coordinates){say($('#businessSaveMsg'),'Enter valid latitude and longitude, separated by a comma.');return null}
  const mapsInput=$('#bsMapsUrl').value.trim(),mapsUrl=mapsInput?validGoogleMapsUrl(mapsInput):'';
  if(mapsInput&&!mapsUrl){say($('#businessSaveMsg'),'Enter a valid Google Maps share URL.');return null}
  const whatsappInput=$('#bsWhatsapp').value.trim(),whatsapp=normalizePhone(whatsappInput);
  if(whatsappInput&&(!whatsapp||!validWhatsAppNumber(whatsapp))){say($('#businessSaveMsg'),'Enter a valid Sri Lankan WhatsApp number, such as +94 74 062 0400.');return null}
  const phone=$('#bsPhone').value.trim(),alternativePhone=$('#bsAlternativePhone').value.trim();
  if([phone,alternativePhone].some(value=>value&&!normalizePhone(value))){say($('#businessSaveMsg'),'Enter a valid contact phone number or leave it blank.');return null}
  const hours={};
  for(const day of BUSINESS_DAYS){
    const closed=$(`[data-closed="${day.key}"]`).checked,open=$(`[data-open="${day.key}"]`).value,close=$(`[data-close="${day.key}"]`).value;
    if(!closed&&(!open||!close||open===close)){say($('#businessSaveMsg'),`Set different opening and closing times for ${day.label}, or mark it closed.`);return null}
    hours[day.key]={closed,open:closed?'':open,close:closed?'':close};
  }
  const socials={};
  for(const platform of SOCIAL_PLATFORMS){
    const enabled=$(`[data-social-enabled="${platform.key}"]`).checked,url=$(`[data-social-url="${platform.key}"]`).value.trim(),safeUrl=url?safeHttpUrl(url):'';
    if(enabled&&!safeUrl){say($('#businessSaveMsg'),`Add a valid ${platform.label} profile URL or disable that platform.`);return null}
    socials[platform.key]={enabled:enabled&&!!safeUrl,url:safeUrl};
  }
  const settings={
    businessName:$('#bsName').value.trim(),description:$('#bsDescription').value.trim(),address:$('#bsAddress').value.trim(),
    phone,alternativePhone,whatsapp,email:$('#bsEmail').value.trim(),website:$('#bsWebsite').value.trim(),
    mapsUrl,coordinates,hours,specialHours:[...adminSpecialHours],socials,
    privacyUrl:$('#bsPrivacyUrl').value.trim(),termsUrl:$('#bsTermsUrl').value.trim()
  };
  for(const key of ['website','privacyUrl','termsUrl']){
    if(settings[key]&&!safeHttpUrl(settings[key])){say($('#businessSaveMsg'),`Enter a valid HTTPS or HTTP URL for ${key==='website'?'the website':key==='privacyUrl'?'the Privacy Policy':'Terms & Conditions'}.`);return null}
  }
  return settings;
}
async function saveBusinessSettings(event){
  event.preventDefault();
  if(!firebaseDb||!firebaseStorage||!firebaseAuth||!firebaseAuth.currentUser)return say($('#businessSaveMsg'),'Sign in with the authorized administrator account before saving.');
  if(!ADMIN_EMAILS.includes(String(firebaseAuth.currentUser.email||'').toLowerCase())||!firebaseAuth.currentUser.emailVerified)return say($('#businessSaveMsg'),'This account is not authorized to update business settings.');
  const settings=readBusinessSettings();
  if(!settings)return;
  const file=$('#bsLogoFile').files[0],button=$('#businessSave');
  button.disabled=true;say($('#businessSaveMsg'),file?'Uploading logo and saving settings…':'Saving business settings…');
  try{
    let logoUrl=currentBusinessData&&currentBusinessData.logoUrl||DEFAULT_BUSINESS.logoUrl;
    if(file){
      const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
      if(!extension||file.size>5*1024*1024)throw new Error('Choose a PNG, JPEG, or WebP logo smaller than 5 MB.');
      const path=`business-logos/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${extension}`;
      const upload=await firebaseStorage.ref(path).put(file,{contentType:file.type,cacheControl:'public,max-age=3600'});
      logoUrl=await upload.ref.getDownloadURL();
    }
    await firebaseDb.doc(BUSINESS_DOC).set({...settings,logoUrl,updatedAt:window.firebase.firestore.FieldValue.serverTimestamp()});
    businessFormDirty=false;
    currentBusinessData=normalizeBusiness({...settings,logoUrl});
    renderBusiness(currentBusinessData);populateBusinessForm(currentBusinessData);
    say($('#businessSaveMsg'),'Business settings saved and published.',true);
  }catch(error){
    console.error('Unable to save business settings:',error);
    say($('#businessSaveMsg'),error.message||'Unable to save business settings. Check Firebase permissions and try again.');
  }finally{button.disabled=false}
}
function initFirebase(){
  if(!FIREBASE_CONFIG)return false;
  if(!window.firebase||!window.firebase.initializeApp){
    console.error('Firebase SDK did not load. Check the Firebase CDN scripts and network access.');
    $('#authConfigMessage').textContent='Firebase SDK could not be loaded. Check your connection and reload.';
    return false;
  }
  async function loadFirebaseSdk(){
    const base='https://www.gstatic.com/firebasejs/10.12.5/';
    for(const module of ['firebase-app-compat.js','firebase-auth-compat.js','firebase-firestore-compat.js','firebase-storage-compat.js']){
      await new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src=base+module;script.async=false;
        script.onload=resolve;
        script.onerror=()=>reject(new Error(`Unable to load Firebase SDK module: ${module}`));
        document.head.appendChild(script);
      });
    }
  }
  try{
    const app=window.firebase.apps.length?window.firebase.app():window.firebase.initializeApp(FIREBASE_CONFIG);
    firebaseAuth=app.auth();firebaseDb=app.firestore();firebaseStorage=app.storage();
    return true;
  }catch(error){
    console.error('Firebase initialization failed:',error);
    $('#authConfigMessage').textContent='Firebase could not initialize. Check the Web App config in script.js.';
    return false;
  }
}
function showPolicy(type){
  const dialog=$('#legalDialog'),business=currentBusinessData||DEFAULT_BUSINESS;
  const title=type==='privacy'?'Privacy Policy':'Terms & Conditions';
  $('#legalTitle').textContent=`${title} — ${business.businessName}`;
  $('#legalContent').innerHTML=type==='privacy'
    ?`<p><strong>Draft for review; not legal advice.</strong> Update this notice to reflect the restaurant’s actual practices before relying on it.</p><p>This website displays business contact details, opening hours, location and social links. When you choose to contact the restaurant or request a table, information you submit may be included in a WhatsApp message opened on your device. WhatsApp and other linked services are governed by their own privacy notices.</p><p>Firebase is used to publish business settings and store the administrator-uploaded logo. This website does not intentionally collect payment-card details. Contact <a href="mailto:${esc(business.email||'hangoutlk@gmail.com')}">${esc(business.email||'hangoutlk@gmail.com')}</a> with privacy questions or requests.</p>`
    :`<p><strong>Draft for review; not legal advice.</strong> Confirm these terms suit the restaurant before publishing them as final.</p><p>Menu details, prices, opening hours and availability may change. A reservation request is not confirmed until the restaurant replies and approves it. Please contact the restaurant to confirm current details before travelling.</p><p>This website links to third-party services, including Google Maps, WhatsApp and social networks. The Hangout by Ransara is not responsible for third-party content or service availability. Use of this website is subject to applicable law.</p>`;
  if(!dialog.open)dialog.showModal();
}
async function initBusinessSystem(){
  renderBusiness(DEFAULT_BUSINESS);
  $('#legalClose').addEventListener('click',()=>$('#legalDialog').close());
  $('#legalDialog').addEventListener('click',event=>{if(event.target===$('#legalDialog'))$('#legalDialog').close()});
  document.addEventListener('click',event=>{
    const link=event.target.closest('[data-legal]');
    if(link){event.preventDefault();showPolicy(link.dataset.legal)}
  });
  let hoursInterval=0;
  if(!FIREBASE_CONFIG){
    $('#authConfigMessage').textContent='Firebase is not configured. Create a Firebase project, enable Email/Password Auth, Firestore and Storage, then add its Web App config to script.js.';
    populateBusinessForm(DEFAULT_BUSINESS);
    $('#businessSaveMsg').textContent='These supplied business details are prefilled locally. Connect Firebase to save and publish future changes.';
    $('#aSignIn').disabled=true;$('#aReset').disabled=true;
    return;
  }
  $('#authConfigMessage').textContent='Loading Firebase services…';
  $('#aSignIn').disabled=true;$('#aReset').disabled=true;
  try{await loadFirebaseSdk()}
  catch(error){
    console.error('Firebase SDK could not be loaded:',error);
    $('#authConfigMessage').textContent='Firebase services could not load. Check your connection and reload.';
    return;
  }
  if(!initFirebase())return;
  $('#authConfigMessage').textContent='Sign in with the authorized administrator account.';
  $('#aSignIn').disabled=false;$('#aReset').disabled=false;
  firebaseDb.doc(BUSINESS_DOC).onSnapshot(snapshot=>{
    if(!snapshot.exists){
      currentBusinessData=normalizeBusiness(DEFAULT_BUSINESS);renderBusiness(currentBusinessData);
      if(!businessFormDirty)populateBusinessForm(currentBusinessData);
      $('#businessSaveMsg').textContent='No business profile is published yet. Review the prefilled details and save to publish them.';
      return;
    }
    const business=normalizeBusiness(snapshot.data());
    renderBusiness(business);
    if(!businessFormDirty&&firebaseAuth.currentUser&&ADMIN_EMAILS.includes(String(firebaseAuth.currentUser.email||'').toLowerCase()))populateBusinessForm(business);
    $('#businessSaveMsg').textContent='';
  },error=>{
    console.error('Unable to load public business settings:',error);
    $('#businessContact').innerHTML='<p class="msg err">Business details could not be loaded. Please try again later.</p>';
    $('#footerContacts').innerHTML='<p class="muted">Contact information is temporarily unavailable.</p>';
  });
  firebaseAuth.onAuthStateChanged(user=>{
    if(!user){
      $('#admLogin').hidden=false;$('#admMain').hidden=true;$('#adminSignOut').hidden=true;
      return;
    }
    const email=String(user.email||'').toLowerCase();
    if(!ADMIN_EMAILS.includes(email)){
      say($('#aMsg'),'This account is not authorized to manage business settings.');
      firebaseAuth.signOut().catch(error=>{console.error('Unable to end unauthorized session:',error)});
      return;
    }
    if(!user.emailVerified){
      user.sendEmailVerification().then(()=>{
        say($('#aMsg'),'A verification email was sent to the administrator address. Verify it, then sign in again.');
        return firebaseAuth.signOut();
      }).catch(error=>{
        console.error('Unable to send administrator verification email:',error);
        say($('#aMsg'),'Verify the administrator email before signing in. Unable to send a verification email; check Firebase Authentication email settings.');
        firebaseAuth.signOut().catch(signOutError=>{console.error('Unable to end unverified session:',signOutError)});
      });
      return;
    }
    $('#admLogin').hidden=true;$('#admMain').hidden=false;$('#adminSignOut').hidden=false;
    $('#admBanner').textContent='Business Settings are connected to Firebase. The existing Reservations, Menu and Enquiries panels remain sample previews.';
    if(!businessFormDirty)populateBusinessForm(currentBusinessData||DEFAULT_BUSINESS);
    if(!demo.menu){demo.menu=MENU.map(item=>({...item}));$('#mCat').innerHTML=CATEGORIES.map(category=>`<option>${esc(category)}</option>`).join('');drawAdmin()}
  });
  if(!hoursInterval)hoursInterval=setInterval(()=>{if(currentBusinessData)renderHours(currentBusinessData)},60000);
}

/* 5 ── UI MODULES ─────────────────────────────────────────────────── */
function initNav(){
  const burger=$('#burger'),links=$('#links');
  const set=o=>{links.classList.toggle('open',o);burger.setAttribute('aria-expanded',o);burger.setAttribute('aria-label',o?'Close menu':'Open menu')};
  burger.addEventListener('click',()=>set(!links.classList.contains('open')));
  links.addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&links.classList.contains('open')){set(false);burger.focus()}});
  const secs=$$('main section[id]'),map=new Map($$('.links a:not(.btn)').map(a=>[a.getAttribute('href').slice(1),a]));
  if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){map.forEach(a=>a.classList.remove('active'));map.get(x.target.id)?.classList.add('active')}}),{rootMargin:'-45% 0px -50% 0px'});secs.forEach(s=>io.observe(s))}
}

function initHero(){
  const v=$('#heroVideo');if(!v)return;
  v.addEventListener('error',()=>v.remove(),true);
  $('source',v)?.addEventListener('error',()=>v.remove());
  const rm=matchMedia('(prefers-reduced-motion: reduce)');
  const apply=()=>{if(rm.matches){v.pause();v.removeAttribute('autoplay')}else v.play?.().catch(()=>{})};
  apply();rm.addEventListener?.('change',apply);
}

/* menu */
const cart={}; let activeCat='All';
function renderFilters(){
  $('#filters').innerHTML=['All',...CATEGORIES].map(c=>`<button type="button" data-c="${esc(c)}" class="${c===activeCat?'on':''}" aria-pressed="${c===activeCat}">${esc(c)}</button>`).join('')}
function dishCard(m){return `<article class="dish ${m.available?'':'soldout'}"><img src="${esc(m.img)}" alt="${esc(m.name)}" loading="lazy" decoding="async" width="400" height="300"><div class="b">
 <div>${m.popular?'<span class="tag">Popular</span> ':''}${m.available?'':'<span class="tag unavailable-tag">Unavailable</span>'}</div>
 <h3>${esc(m.name)}</h3>${m.desc?`<p>${esc(m.desc)}</p>`:''}
 <div class="pr"><span>${lkr(m.price)} <span class="ph">(preview)</span></span></div>
 <div class="dish-actions"><label class="dish-qty">Quantity<input type="number" min="1" step="1" value="1" data-qty="${m.id}" aria-label="Quantity for ${esc(m.name)}" ${m.available?'':'disabled'}></label>
 <div class="dish-order-buttons"><button type="button" class="add" data-id="${m.id}" ${m.available?'':'disabled'}>Add to order</button><button type="button" class="order-now" data-order-id="${m.id}" ${m.available?'':'disabled'}>Order Now</button></div></div></div></article>`}
function renderMenu(){$('#menuGrid').innerHTML=MENU.filter(m=>activeCat==='All'||m.cat===activeCat).map(dishCard).join('')||'<p>No items in this category.</p>'}
function renderCart(){
  const ids=Object.keys(cart);$('#cart').hidden=!ids.length;let total=0;
  $('#cartList').innerHTML=ids.map(id=>{const m=MENU.find(x=>x.id==id),q=cart[id];total+=m.price*q;
   return `<li><span>${esc(m.name)} × ${q}</span><span><button type="button" data-d="${id}" aria-label="Remove one ${esc(m.name)}">−</button> <button type="button" data-u="${id}" aria-label="Add one ${esc(m.name)}">+</button></span></li>`}).join('');
  $('#cartTotal').textContent=`Estimated total: ${lkr(total)} (preview prices)`;
}
function sendFoodOrder(selection, statusElement) {
  const fromCart=!selection;
  const status=statusElement||$('#orderMsg');
  const items=selection||Object.keys(cart).map(id=>({item:MENU.find(m=>m.id===Number(id)),quantity:cart[id]}));
  if(!items.length)return say(status,'Add at least one available menu item before ordering.');
  if(items.some(({item,quantity})=>!item||!item.available||!Number.isSafeInteger(quantity)||quantity<1))return say(status,'Check the selected items and enter a whole quantity of at least 1.');
  if(!waReady())return say(status,'WhatsApp ordering is not configured. Please contact the restaurant directly.');
  let total=0;
  const orderLines=items.map(({item,quantity})=>{
    const itemTotal=item.price*quantity;
    total+=itemTotal;
    return `Food Item: ${item.name}\nPrice: ${lkr(item.price)} each\nQuantity: ${quantity}\nTotal: ${lkr(itemTotal)}`;
  });
  let customerDetails='';
  if(fromCart){
    const name=$('#oName').value.trim(),phone=normalizePhone($('#oPhone').value);
    if(name.length<2)return say(status,'Please enter your name.');
    if(!phone)return say(status,'Please enter a valid phone number.');
    customerDetails=`\n\nName: ${name}\nPhone: ${phone}`;
  }
  const body=`I would like to place a food order.\n\n${orderLines.join('\n\n')}\n\nEstimated order total: ${lkr(total)}${customerDetails}\n\nMenu items and prices shown are a preview and will be confirmed by the restaurant.`;
  if(!openWhatsApp(generateWhatsAppMessage(body,'Please confirm my order.')))return say(status,'Unable to open WhatsApp. Please try again.');
  say(status,'WhatsApp opened with your order details. Review and send the message to place your order.',true);
}
function initMenu(){
  renderFilters();renderMenu();
  $('#filters').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;activeCat=b.dataset.c;renderFilters();renderMenu()});
  $('#menuGrid').addEventListener('click',e=>{
    const order=e.target.closest('.order-now');
    if(order&&!order.disabled){
      const card=order.closest('.dish'),item=MENU.find(m=>m.id===Number(order.dataset.orderId)),quantity=Number($('.dish-qty input',card).value);
      return sendFoodOrder([{item,quantity}],$('#menuOrderMsg'));
    }
    const b=e.target.closest('.add');if(!b||b.disabled)return;
    cart[b.dataset.id]=(cart[b.dataset.id]||0)+1;renderCart()
  });
  $('#cartList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.u)cart[b.dataset.u]++;if(b.dataset.d&&--cart[b.dataset.d]<=0)delete cart[b.dataset.d];renderCart()});
  $('#clearCart').onclick=()=>{Object.keys(cart).forEach(k=>delete cart[k]);renderCart()};
  $('#orderBtn').addEventListener('click',()=>sendFoodOrder());
}

/* gallery + lightbox */
function initGallery(){
  const lb=$('#lb'),img=$('#lbImg'),counter=$('#lbCounter'),closeBtn=$('#lbClose');
  let images=[],currentIndex=0,opener=null,closeTimer=0,touchStart=null;
  let bodyOverflow='',documentOverflow='',scrollLocked=false;
  const photoSelector='img:not([data-logo]):not(#lbImg)';
  $('#gal').innerHTML=GALLERY.map(g=>`<button type="button" aria-label="Open ${esc(g.alt)}"><img src="${esc(g.src)}" alt="${esc(g.alt)}" loading="lazy" decoding="async" width="400" height="300"></button>`).join('');
  const collectImages=()=>{
    const seen=new Set();
    return $$(photoSelector).reduce((photos,image)=>{
      if(!image.getClientRects().length||(image.complete&&!image.naturalWidth))return photos;
      const src=image.currentSrc||image.src;
      if(!src||seen.has(src))return photos;
      seen.add(src);photos.push({src,alt:image.alt||'Restaurant photo'});
      return photos;
    },[]);
  };
  const show=(index,direction=1)=>{
    images=collectImages();
    if(!images.length)return false;
    currentIndex=((index%images.length)+images.length)%images.length;
    const photo=images[currentIndex];
    img.classList.remove('lb-enter-next','lb-enter-prev');
    void img.offsetWidth;
    img.src=photo.src;img.alt=photo.alt;img.dataset.source=photo.src;
    img.classList.add(direction<0?'lb-enter-prev':'lb-enter-next');
    counter.textContent=`${String(currentIndex+1).padStart(2,'0')} / ${String(images.length).padStart(2,'0')}`;
    return true;
  };
  const navigate=direction=>{
    const source=img.dataset.source;
    images=collectImages();
    const index=images.findIndex(photo=>photo.src===source);
    show((index<0?currentIndex:index)+direction,direction);
  };
  const open=image=>{
    images=collectImages();
    const source=image.currentSrc||image.src;
    const index=images.findIndex(photo=>photo.src===source);
    if(index<0)return;
    clearTimeout(closeTimer);
    opener=image.closest('button,a')||image;
    if(!scrollLocked){
      bodyOverflow=document.body.style.overflow;
      documentOverflow=document.documentElement.style.overflow;
      document.body.style.overflow='hidden';
      document.documentElement.style.overflow='hidden';
      scrollLocked=true;
    }
    lb.hidden=false;
    if(!show(index)){lb.hidden=true;return}
    void lb.offsetWidth;
    lb.classList.add('is-open');
    closeBtn.focus();
  };
  const close=()=>{
    if(lb.hidden)return;
    lb.classList.remove('is-open');
    clearTimeout(closeTimer);
    closeTimer=setTimeout(()=>{
      if(lb.classList.contains('is-open'))return;
      lb.hidden=true;
      document.body.style.overflow=bodyOverflow;
      document.documentElement.style.overflow=documentOverflow;
      scrollLocked=false;
      if(opener&&opener.isConnected)opener.focus();
      opener=null;touchStart=null;
    },240);
  };
  document.addEventListener('click',e=>{
    const image=e.target instanceof Element?e.target.closest(photoSelector):null;
    if(!image)return;
    if(image.closest('a'))e.preventDefault();
    open(image);
  });
  lb.addEventListener('click',e=>{if(e.target===lb)close()});
  closeBtn.addEventListener('click',close);
  $('#lbPrev').addEventListener('click',()=>navigate(-1));
  $('#lbNext').addEventListener('click',()=>navigate(1));
  lb.addEventListener('touchstart',e=>{
    if(!lb.classList.contains('is-open')||e.touches.length!==1)return;
    touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY};
  },{passive:true});
  lb.addEventListener('touchend',e=>{
    if(!touchStart||!e.changedTouches.length)return;
    const dx=e.changedTouches[0].clientX-touchStart.x,dy=e.changedTouches[0].clientY-touchStart.y;
    if(Math.abs(dx)>=48&&Math.abs(dx)>Math.abs(dy)*1.2)navigate(dx<0?1:-1);
    touchStart=null;
  },{passive:true});
  document.addEventListener('keydown',e=>{
    if(lb.hidden||!lb.classList.contains('is-open'))return;
    if(e.key==='Escape'){e.preventDefault();close()}
    else if(e.key==='ArrowRight'){e.preventDefault();navigate(1)}
    else if(e.key==='ArrowLeft'){e.preventDefault();navigate(-1)}
    else if(e.key==='Tab'){
      const controls=[closeBtn,$('#lbPrev'),$('#lbNext')],first=controls[0],last=controls[controls.length-1];
      if(!controls.includes(document.activeElement)){e.preventDefault();(e.shiftKey?last:first).focus()}
      else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }
  });
}

function initReviews(){
  const reviews=$('#revs');
  reviews.innerHTML=REVIEWS.length?REVIEWS.map(r=>`<article class="card"><div class="stars" role="img" aria-label="${r.stars} out of 5">${'★'.repeat(r.stars)}${'☆'.repeat(5-r.stars)}</div><p>“${esc(r.text)}”</p><small>— ${esc(r.name)} · ${esc(r.date)}</small></article>`).join(''):'<article class="card review-empty"><div class="stars" aria-hidden="true">✦ ✦ ✦</div><h3>Your experience matters</h3><p>We are collecting genuine guest feedback. Tell us about your visit and help us make every meal better.</p><a class="btn wa" data-wa id="reviewFeedback" href="#">Share feedback on WhatsApp</a></article>';
}

/* reservation */
let lastReservationSig='',reservationBusy=false;
async function sendTableBooking(e) {
  e.preventDefault();
  if(reservationBusy)return;
  const form=$('#resForm'),btn=$('#resBtn'),msg=$('#resMsg');
  const f=Object.fromEntries(new FormData(form));Object.keys(f).forEach(k=>f[k]=String(f[k]).trim());
  $$('input,textarea',form).forEach(x=>x.classList.remove('invalid'));const bad=[];
  if(f.name.length<2)bad.push('name');
  f.phone=normalizePhone(f.phone);if(!f.phone)bad.push('phone');
  if(!EMAIL_RE.test(f.email))bad.push('email');
  const now=localTimeParts(),requestedMinutes=timeMinutes(f.time);
  if(!f.date||f.date<now.date)bad.push('date');
  if(requestedMinutes===null||(f.date===now.date&&requestedMinutes<=now.minutes))bad.push('time');
  if(!(+f.guests>=1&&+f.guests<=50))bad.push('guests');
  if(bad.length){bad.forEach(k=>form.elements[k].classList.add('invalid'));form.elements[bad[0]].focus();return say(msg,'Please correct the highlighted fields. Past dates and times are not allowed.')}
  const sig=JSON.stringify(f);if(sig===lastReservationSig)return say(msg,'This request was already sent. Please change the details to send another.');
  if(!waReady())return say(msg,'WhatsApp reservations are not configured. Please call the restaurant.');
  const ref=makeRef();
  const body=`I would like to reserve a table.\n\nName: ${f.name}\nPhone: ${f.phone}\nEmail: ${f.email}\nDate: ${f.date}\nTime: ${f.time}\nGuests: ${f.guests}\nSpecial Requests: ${f.notes||'None'}\n\nRequest reference: ${ref}`;
  if(!openWhatsApp(generateWhatsAppMessage(body,'Please confirm my reservation.')))return say(msg,'Unable to open WhatsApp. Please try again.');
  reservationBusy=true;btn.disabled=true;
  try{
    const r=await DB.createReservation({...f,ref,status:'Pending'});
    lastReservationSig=sig;
    say(msg,`WhatsApp opened with request ${ref}. Send it there to submit; your table is not confirmed until the restaurant replies.${r.saved?' The request was also recorded.':''}`,true);
    form.reset();form.elements.guests.value=2;
  }catch(err){
    say(msg,'WhatsApp opened, but the reservation could not be recorded. Send the open message to submit your request.');
  }finally{reservationBusy=false;btn.disabled=false}
}
function initReservation(){
  const form=$('#resForm');
  form.elements.date.min=todayStr();
  form.addEventListener('submit',sendTableBooking);
  const eform=$('#enqForm');
  eform.addEventListener('submit',async e=>{e.preventDefault();const m=$('#enqMsg'),f=Object.fromEntries(new FormData(eform));
    if(!f.name.trim()||!f.contact.trim()||!f.msg.trim())return say(m,'Please fill in all fields.');
    const contact=f.contact.trim(),phone=normalizePhone(contact);
    if(!EMAIL_RE.test(contact)&&!phone)return say(m,'Enter a valid phone number or email address.');
    const body=`Enquiry for ${businessDisplayName()}\n\nName: ${f.name.trim()}\nContact: ${EMAIL_RE.test(contact)?contact:phone}\nMessage: ${f.msg.trim()}`;
    if(!openWhatsApp(generateWhatsAppMessage(body,'Please get back to me when convenient.')))return say(m,'Unable to open WhatsApp. Please try again.');
    try{await DB.createEnquiry(f);say(m,'WhatsApp opened with your enquiry. Review and send the message to contact the restaurant.',true);eform.reset()}
    catch(err){say(m,'WhatsApp opened, but the enquiry could not be recorded. Send the open message to contact the restaurant.')}
  });
}

function initWhatsAppLinks(){
  const message=generateWhatsAppMessage(`I would like to contact ${businessDisplayName()}.`,'Please let me know how you can help.');
  $$('[data-wa]').forEach(link=>{link.href=waUrl(message);link.target='_blank';link.rel='noopener noreferrer'});
}
function initMisc(){
  initWhatsAppLinks();
  $$('img[data-logo]').forEach(image=>image.addEventListener('error',()=>{
    if(image.dataset.logoFallback)return;
    image.dataset.logoFallback='true';
    image.src='assets/icons/23.jpg';
  }));
  const io='IntersectionObserver'in window?new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{threshold:.12}):null;
  $$('.reveal').forEach(el=>io?io.observe(el):el.classList.add('in'));
  const t=$('#totop');addEventListener('scroll',()=>{t.hidden=scrollY<600},{passive:true});t.onclick=()=>scrollTo({top:0,behavior:'smooth'});
  $('#yr').textContent=new Date().getFullYear();
}

/* 6 ── ADMIN (#admin) – DEMO MODE ONLY until Firebase Auth + Firestore are connected ── */
const demo={res:[
  {ref:'HG-DEMO-0001',name:'Sample Person 1',phone:'0770000001',date:'2026-12-20',time:'19:00',guests:4,status:'Pending'},
  {ref:'HG-DEMO-0002',name:'Sample Person 2',phone:'0770000002',date:'2026-12-21',time:'13:00',guests:2,status:'Confirmed'},
  {ref:'HG-DEMO-0003',name:'Sample Person 3',phone:'0770000003',date:'2026-12-22',time:'20:00',guests:8,status:'Rejected'}],
 enq:[{name:'Sample Person 4',contact:'0770000004',msg:'Sample enquiry text.',status:'New'}],menu:null};
function initAdmin(){
  const site=$('#site'),adm=$('#admin');
  const route=()=>{const on=location.hash==='#admin';adm.hidden=!on;site.hidden=on;if(on)scrollTo(0,0)};
  addEventListener('hashchange',route);route();
  $('#admBanner').textContent='Business settings are protected by Firebase Authentication.';
  $('#admLogin').addEventListener('submit',async event=>{
    event.preventDefault();
    const email=$('#aEmail').value.trim().toLowerCase(),password=$('#aPass').value;
    if(!firebaseAuth)return say($('#aMsg'),'Firebase is not connected. Add the Web App config and enable Authentication first.');
    if(!ADMIN_EMAILS.includes(email))return say($('#aMsg'),'This email is not authorized to manage business settings.');
    if(!email||!password)return say($('#aMsg'),'Enter your administrator email and password.');
    const button=$('#aSignIn');button.disabled=true;
    try{await firebaseAuth.signInWithEmailAndPassword(email,password);$('#aPass').value='';say($('#aMsg'),'Signed in successfully.',true)}
    catch(error){
      console.error('Administrator sign-in failed:',error);
      const messages={'auth/invalid-email':'Enter a valid email address.','auth/invalid-credential':'Email or password is incorrect.','auth/wrong-password':'Email or password is incorrect.','auth/user-not-found':'Email or password is incorrect.','auth/too-many-requests':'Too many attempts. Try again later.','auth/network-request-failed':'Network unavailable. Check your connection.'};
      say($('#aMsg'),messages[error.code]||'Unable to sign in. Check your account and Firebase configuration.');
    }finally{button.disabled=false}
  });
  $('#aReset').addEventListener('click',async()=>{
    const email=$('#aEmail').value.trim().toLowerCase();
    if(!firebaseAuth)return say($('#aMsg'),'Firebase is not connected.');
    if(!ADMIN_EMAILS.includes(email))return say($('#aMsg'),'Enter the authorized administrator email first.');
    try{await firebaseAuth.sendPasswordResetEmail(email);say($('#aMsg'),'Password reset instructions have been sent.',true)}
    catch(error){console.error('Password reset failed:',error);say($('#aMsg'),'Unable to send password reset instructions. Check the email and Firebase Authentication setup.')}
  });
  $('#adminSignOut').addEventListener('click',()=>{
    if(firebaseAuth)firebaseAuth.signOut().catch(error=>{console.error('Sign-out failed:',error);say($('#aMsg'),'Unable to sign out. Please close this browser tab.')});
  });
  $$('.tabs button').forEach(button=>button.addEventListener('click',()=>{
    $$('.tabs button').forEach(tab=>{const selected=tab===button;tab.classList.toggle('on',selected);tab.setAttribute('aria-selected',String(selected))});
    ['bs','ov','rs','mn','en'].forEach(key=>$('#t-'+key).hidden=key!==button.dataset.t);
  }));
  $('#businessForm').addEventListener('input',()=>{businessFormDirty=true});
  $('#businessForm').addEventListener('change',()=>{businessFormDirty=true});
  $('#businessForm').addEventListener('submit',saveBusinessSettings);
  $('#bsHours').addEventListener('change',event=>{
    const toggle=event.target.closest('[data-closed]');if(!toggle)return;
    const day=toggle.dataset.closed;
    $(`[data-open="${day}"]`).disabled=toggle.checked;
    $(`[data-close="${day}"]`).disabled=toggle.checked;
  });
  $('#specialClosed').addEventListener('change',event=>{
    $('#specialOpen').disabled=event.target.checked;$('#specialClose').disabled=event.target.checked;
  });
  $('#addSpecialHours').addEventListener('click',()=>{
    const date=$('#specialDate').value,closed=$('#specialClosed').checked,open=$('#specialOpen').value,close=$('#specialClose').value;
    if(!date)return say($('#businessSaveMsg'),'Choose a date for the special hours.');
    if(date<todayStr())return say($('#businessSaveMsg'),'Special hours must be today or a future date.');
    if(!closed&&(!open||!close||open===close))return say($('#businessSaveMsg'),'Set different opening and closing times, or mark the date closed.');
    adminSpecialHours=adminSpecialHours.filter(item=>item.date!==date);
    adminSpecialHours.push({date,label:$('#specialLabel').value.trim(),closed,open:closed?'':open,close:closed?'':close});
    renderSpecialHoursEditor(adminSpecialHours);businessFormDirty=true;
    $('#specialDate').value='';$('#specialLabel').value='';$('#specialOpen').value='';$('#specialClose').value='';$('#specialClosed').checked=false;
    $('#specialOpen').disabled=false;$('#specialClose').disabled=false;
    $('#businessSaveMsg').textContent='Special hours added. Save and publish to apply them.';
  });
  $('#specialHoursList').addEventListener('click',event=>{
    const button=event.target.closest('[data-remove-special]');if(!button)return;
    adminSpecialHours=adminSpecialHours.filter(item=>item.date!==button.dataset.removeSpecial);
    renderSpecialHoursEditor(adminSpecialHours);businessFormDirty=true;
  });
  $('#bsLogoFile').addEventListener('change',event=>{
    const file=event.target.files[0];if(!file)return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024){
      event.target.value='';return say($('#businessSaveMsg'),'Choose a PNG, JPEG, or WebP logo smaller than 5 MB.');
    }
    $('#bsLogoPreview').src=URL.createObjectURL(file);
  });
  ['q','fd','fs'].forEach(id=>$('#'+id).addEventListener('input',drawAdmin));
  $('#rows').addEventListener('change',event=>{const select=event.target.closest('select');if(select){demo.res[select.dataset.i].status=select.value;drawAdmin()}});
  $('#mRows').addEventListener('change',event=>{const input=event.target,index=input.dataset.i;if(input.dataset.k==='price')demo.menu[index].price=Math.max(0,+input.value||0);if(input.dataset.k==='cat')demo.menu[index].cat=input.value;if(input.dataset.k==='av')demo.menu[index].available=input.checked});
  $('#mForm').addEventListener('submit',event=>{
    event.preventDefault();const form=Object.fromEntries(new FormData(event.target));if(!form.name.trim())return;
    demo.menu.push({id:Date.now(),name:form.name.trim(),cat:form.cat,price:Math.max(0,+form.price||0),desc:form.desc.trim(),img:'assets/images/d.jpg',available:true});
    event.target.reset();drawAdmin()
  });
}
function drawAdmin(){
  const R=demo.res,c=s=>R.filter(r=>r.status===s).length;
  $('#kpi').innerHTML=[['Total requests',R.length],['Pending',c('Pending')],['Confirmed',c('Confirmed')],['Enquiries',demo.enq.length]].map(([l,n])=>`<div><b>${n}</b>${l}</div>`).join('');
  const q=$('#q').value.toLowerCase(),fd=$('#fd').value,fs=$('#fs').value,ST=['Pending','Confirmed','Rejected','Cancelled'];
  $('#rows').innerHTML=R.map((r,i)=>({r,i})).filter(({r})=>(!fs||r.status===fs)&&(!fd||r.date===fd)&&(r.name+r.phone+r.ref).toLowerCase().includes(q)).map(({r,i})=>
   `<tr><td>${esc(r.ref)}</td><td>${esc(r.name)}</td><td>${esc(r.phone)}</td><td>${esc(r.date)} ${esc(r.time)}</td><td>${r.guests}</td><td class="${r.status}">${r.status}</td><td><select data-i="${i}" aria-label="Status for ${esc(r.ref)}">${ST.map(s=>`<option ${s===r.status?'selected':''}>${s}</option>`).join('')}</select></td></tr>`).join('');
  $('#mRows').innerHTML=demo.menu.map((m,i)=>`<tr><td>${esc(m.name)}</td><td><select data-i="${i}" data-k="cat">${CATEGORIES.map(c=>`<option ${c===m.cat?'selected':''}>${esc(c)}</option>`).join('')}</select></td><td><input class="menu-price" type="number" min="0" value="${m.price}" data-i="${i}" data-k="price"></td><td><input class="menu-available" type="checkbox" ${m.available?'checked':''} data-i="${i}" data-k="av" aria-label="Available"></td></tr>`).join('');
  $('#eRows').innerHTML=demo.enq.map(e=>`<tr><td>${esc(e.name)}</td><td>${esc(e.contact)}</td><td>${esc(e.msg)}</td><td>${esc(e.status)}</td></tr>`).join('');
}

/* 7 ── INIT ───────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded',()=>{initNav();initHero();initMenu();initGallery();initReviews();initReservation();initMisc();initAdmin();initBusinessSystem()});
