// HOME pairing controller: background checks never block or overwrite a user action.
const newState=()=>({status:"unknown",checking:false,busy:false,confirm:null,code:"",expires:0,notice:"",error:false});
const validStatus=s=>["none","pending","paired"].includes(s);
const validCode=s=>typeof s==="string"&&/^[a-f0-9]{48}$/.test(s);
export function createCenterControl({api,change=()=>{},now=Date.now}){
 let owner=null,epoch=0,state=newState();
 const read=()=>({...state});
 const update=patch=>{state={...state,...patch};change(read());};
 const setOwner=next=>{if(owner===next)return;owner=next;epoch++;state=newState();change(read());};
 const valid=(id,person)=>id===epoch&&person===owner&&!!owner;
 async function refresh(){
  if(!owner||state.checking||state.busy||state.confirm)return;
  const id=++epoch,person=owner;update({checking:true});
  try{
   const result=await api("centerstatus");
   if(!valid(id,person))return;
   if(!validStatus(result?.state))throw Error("Réponse HOME invalide.");
   update({status:result.state,checking:false,...(result.state==="pending"?{}:{code:"",expires:0})});
  }catch(e){if(valid(id,person))update({checking:false,notice:e.message||"Impossible de vérifier CENTER. Réessaie.",error:true});}
 }
 function ask(action){
  if(!owner||state.busy||!["centerpair","centerrevoke"].includes(action))return;
  epoch++;update({checking:false,confirm:action,notice:"",error:false});
 }
 function cancel(){if(state.busy)return;update({confirm:null,notice:"",error:false});}
 async function execute(){
  if(!owner||state.busy||!state.confirm)return;
  const action=state.confirm,id=++epoch,person=owner;
  update({checking:false,busy:true,confirm:null,notice:action==="centerpair"?"Génération du code…":"Révocation en cours…",error:false});
  try{
   const result=await api(action);if(!valid(id,person))return;
   if(action==="centerpair"){
    if(result?.state!=="pending"||!validCode(result.code)||!Number.isFinite(result.expires)||result.expires<=now())throw Error("Code non reçu. Réessaie.");
    update({status:"pending",code:result.code,expires:result.expires,notice:"Code prêt. Copie-le puis ouvre CENTER.",error:false,busy:false});
   }else{
    if(result?.state!=="none")throw Error("Révocation non confirmée. Réessaie.");
    update({status:"none",code:"",expires:0,notice:"Accès CENTER révoqué.",error:false,busy:false});
   }
  }catch(e){if(valid(id,person))update({busy:false,notice:e.message||"Connexion indisponible. Réessaie.",error:true});}
 }
 return {read,setOwner,refresh,ask,cancel,execute};
}
