// HOME-specific adapter. Canonical BLOCKS modules are provided by the pinned build.
import {mountSettings} from './blocks/settings.mjs';
import {THEMES,normalizeTheme,applyTheme,mountThemePicker} from './blocks/theme.mjs';
import {normalizeDensity,applyDensity,mountDensityPicker} from './blocks/density.mjs';
import {normalizeAppearance,applyAppearance,mountAppearancePicker,watchSystemAppearance} from './blocks/appearance.mjs';
import {applyPWAUpdate} from './blocks/pwa-update.mjs';
export {applyPWAUpdate};

import {PREFS_KEY,DEFAULTS,readHomeDisplay} from './migration-adapter.mjs';
export {PREFS_KEY,DEFAULTS};
export function normalizeHomePreferences(input={}){
 return {style:input?.style==='blocks'?'blocks':'home',palette:typeof input?.palette==='string'&&Object.hasOwn(THEMES,input.palette)?normalizeTheme(input.palette):DEFAULTS.palette,appearance:normalizeAppearance(input?.appearance),density:normalizeDensity(input?.density)};
}
export function loadHomePreferences(storage){
 try{return normalizeHomePreferences(readHomeDisplay(storage??globalThis.localStorage));}catch{return {...DEFAULTS};}
}
export function saveHomePreferences(input,storage){
 const prefs=normalizeHomePreferences(input);try{(storage??globalThis.localStorage).setItem(PREFS_KEY,JSON.stringify(prefs));}catch{return false;}return true;
}
export function applyHomePreferences(input,root=document.documentElement,systemDark=globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches??false){
 const prefs=normalizeHomePreferences(input);
 if(prefs.style==='home')root.dataset.theme='home';else applyTheme(root,prefs.palette);
 applyDensity(root,prefs.density);
 const resolved=applyAppearance(root,prefs.appearance,systemDark);
 if(typeof document!=='undefined'&&root===document.documentElement){
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.content=getComputedStyle(root).getPropertyValue('--paper').trim()||'#f4efe6';
 }
 return resolved;
}
export const watchHomeAppearance=callback=>watchSystemAppearance(callback);
const el=(tag,cls,text)=>{let x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;};
export function mountHomeSettings(root,{preferences,version,house,people,actor,connected=false,connection,onLink,onPreferences,onHouse,onSwitch,onExport,onUpdate=applyPWAUpdate,onMigration}){
 let prefs=normalizeHomePreferences(preferences),themePicker=null;
 function change(patch){prefs=normalizeHomePreferences({...prefs,...patch});onPreferences(prefs);}
 const control=mountSettings(root,{
 version:'V'+version,
 sections:[
  {id:'appearance',title:'Apparence',description:'Identité HOME, thèmes et mode iOS',keywords:'clair sombre automatique thème couleur palette',decorate(body){
    const modes=el('div','home-pref-mode');body.append(el('p','home-pref-label','Mode d’apparence'),modes);
    const appearance=mountAppearancePicker(modes,{value:prefs.appearance,onChange:value=>{change({appearance:value});themePicker?.update({appearance:document.documentElement.dataset.appearance});}});
    body.append(el('p','home-pref-label','Identité visuelle'));
    const choices=el('div','home-style-choices');choices.setAttribute('role','radiogroup');choices.setAttribute('aria-label','Identité visuelle');
    const home=el('button','home-style-choice'),shared=el('button','home-style-choice');
    home.type=shared.type='button';home.setAttribute('role','radio');shared.setAttribute('role','radio');
    const swatch=el('span','home-style-swatches');for(const color of ['#f4efe6','#d9cbb8','#64745d','#72533e']){const chip=el('i');chip.style.backgroundColor=color;swatch.append(chip);}
    home.append(swatch,el('strong',null,'HOME'),el('small',null,'Crème · olive · noyer'));
    shared.append(el('span','home-style-palette','◈'),el('strong',null,'BLOCKS'),el('small',null,'11 palettes universelles'));
    choices.append(home,shared);body.append(choices);
    const themes=el('div','home-universal-themes');body.append(themes);
    function updateChoices(){
      home.setAttribute('aria-checked',String(prefs.style==='home'));shared.setAttribute('aria-checked',String(prefs.style==='blocks'));
      themePicker?.destroy();themePicker=null;themes.hidden=prefs.style!=='blocks';
      if(prefs.style==='blocks')themePicker=mountThemePicker(themes,{value:prefs.palette,appearance:document.documentElement.dataset.appearance,onChange:palette=>change({palette})});
    }
    home.addEventListener('click',()=>{if(prefs.style!=='home'){change({style:'home'});updateChoices();}});
    shared.addEventListener('click',()=>{if(prefs.style!=='blocks'){change({style:'blocks'});updateChoices();}});
    updateChoices();
    return()=>{appearance.destroy();themePicker?.destroy();themePicker=null;};
  }},
  {id:'structure',title:'Structure',description:'Densité et confort de lecture',keywords:'compact normal spacieux taille cartes',open:false,decorate(body){
    const host=el('div');body.append(host);return mountDensityPicker(host,{value:prefs.density,onChange:density=>change({density})});
  }},
  {id:'household',title:'Notre foyer',description:'Nom, membres et profil actif',open:false,fields:[
    {kind:'info',label:house+' · '+people.join(' & ')},
    {kind:'info',label:(connected?'Mon profil : ':'Profil local actif : ')+people[actor]},
    {kind:'action',key:'house',label:connected?'Modifier le nom du foyer':'Modifier le nom et les membres',action:'house'},
    ...(connected?[{kind:'action',key:'profile',label:'Gérer mon profil',action:'link'}]:[{kind:'action',key:'switch',label:'Changer de profil de démonstration',action:'switch'}])
  ]},
  {id:'link',title:'Connexion LINK',description:'Profils et foyer partagé',open:false,fields:[
    {kind:'info',label:connection||'Foyer privé, profils séparés et invitations.'},
    {kind:'action',key:'link',label:connected?'Notre connexion et nos profils':'Créer ou rejoindre un foyer',action:'link'}
  ]},
  {id:'migration',title:'Sauvegarde & migration',description:'Chiffrement local · récupération du foyer existant',open:false,decorate:onMigration},
  {id:'data',title:'Données et sauvegarde · ancien JSON',description:'Exporter les données de ce navigateur',open:false,fields:[
    {kind:'info',label:connected?'Les données communes sont enregistrées dans le foyer LINK. L’export reste disponible.':'Les données de démonstration restent sur cet appareil.'},
    {kind:'action',key:'export',label:'Exporter mes données (JSON)',action:'export'}
  ]}
 ],
 onAction:async({action})=>{
   if(action==='link'){onLink();return 'Foyer ouvert.';}
   if(action==='house'){onHouse();return 'Éditeur ouvert.';}
   if(action==='switch'){onSwitch();return 'Profil modifié.';}
   if(action==='export'){onExport();return 'Export préparé.';}
 },
 onUpdate:({report})=>onUpdate({currentVersion:version,report}),
 about:'HOME · L’art de vivre à deux. Foyer privé · BLOCKS 0.18.0. Sur iPhone : Safari → Partager → Sur l’écran d’accueil.'
 });
 return {destroy:()=>control.destroy(),refreshAppearance:()=>themePicker?.update({appearance:document.documentElement.dataset.appearance})};
}
