/** FORGE 2 candidate — deterministic, read-only roadmap projection. */
export function ticketState(ticket) {
  if (!ticket || !Number.isSafeInteger(ticket.number) || ticket.pull_request) return 'unknown';
  if (ticket.state === 'closed') {
    // Older GitHub Issues may have no state_reason; do not infer missing data from a missing issue.
    return ['not_planned','duplicate'].includes(ticket.state_reason) ? 'cancelled' : 'done';
  }
  if (ticket.state !== 'open') return 'unknown';
  if (ticket.workflow === 'doing') return 'doing';
  return 'todo';
}
export function normalizeIssue(issue) {
  if(!issue || !Number.isSafeInteger(issue.number) || issue.number < 40 || issue.pull_request) return null;
  let metadata = {};
  const markers = [...String(issue.body || '').matchAll(/<!-- FORGE_META:\s*(\{[^\n]+\})\s*-->/g)];
  if (markers.length === 1) {
    try {
      const parsed = JSON.parse(markers[0][1]);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) metadata = parsed;
    } catch {}
  }
  return {number:issue.number,title:String(issue.title || ''),state:issue.state,state_reason:issue.state_reason,
    workflow:metadata.workflow,project:typeof metadata.project === 'string' ? metadata.project : 'GENERAL',
    updated_at:issue.updated_at};
}
export function projectRoadmap(roadmap, tickets) {
  const phaseById = new Map(roadmap.phases.map(p => [p.id,p]));
  if (phaseById.size !== roadmap.phases.length) throw Error('DUPLICATE_PHASE');
  const issueById = new Map();
  for (const ticket of tickets) {
    if (issueById.has(ticket.number)) throw Error('DUPLICATE_TICKET');
    issueById.set(ticket.number,ticket);
  }
  const projections = new Map();
  const stack = new Set();
  function evaluate(id) {
    if (projections.has(id)) return projections.get(id);
    if (stack.has(id)) throw Error('DEPENDENCY_CYCLE');
    const p = phaseById.get(id);
    if (!p) throw Error('UNKNOWN_DEPENDENCY');
    stack.add(id);
    const dependencies = (p.dependsOn || []).map(evaluate);
    const blockedBy = dependencies.filter(dep => dep.status !== 'done').map(dep => dep.id);
    const refs = [...new Set(p.tickets || [])];
    if(refs.some(n => !Number.isSafeInteger(n) || n < 40)) throw Error('INVALID_TICKET_REF');
    const issueStates = refs.map(number => ({number,state:ticketState(issueById.get(number))}));
    const gates = p.gates || [];
    if(new Set(gates.map(g=>g.id)).size!==gates.length)throw Error('DUPLICATE_GATE');
    const passed = gates.filter(g=>g.status==='passed' && typeof g.evidence==='string' && g.evidence.trim().length>0).length;
    const completeTickets = issueStates.filter(t=>t.state==='done').length;
    const missing = issueStates.filter(t=>t.state==='unknown').length;
    const cancelled = issueStates.filter(t=>t.state==='cancelled').length;
    const total = refs.length+gates.length;
    const completed = completeTickets+passed;
    const hasWork = issueStates.some(t=>t.state==='doing'||t.state==='done') || passed>0;
    let status = 'todo';
    if (blockedBy.length || cancelled || gates.some(g=>g.status==='failed')) status='blocked';
    else if(missing || !total) status='unknown';
    else if(completed===total) status='done';
    else if(completeTickets===refs.length && gates.length>passed) status='review';
    else if(hasWork) status='doing';
    const result={...p,tickets:refs,issueStates,blockedBy,completed,total,completeTickets,passed,missing,cancelled,status};
    stack.delete(id);projections.set(id,result);return result;
  }
  const phases = roadmap.phases.map(p=>evaluate(p.id));
  const uniqueTickets=[...new Set(phases.flatMap(p=>p.tickets))];
  const uniqueDone=uniqueTickets.filter(n=>ticketState(issueById.get(n))==='done').length;
  const donePhases=phases.filter(p=>p.status==='done').length;
  const status=!phases.length?'unknown':donePhases===phases.length?'done':phases.some(p=>p.status==='doing' || p.status==='review')?'doing':phases.some(p=>p.status==='blocked')?'blocked':phases.some(p=>p.status==='unknown')?'unknown':'todo';
  return {...roadmap,phases,uniqueTickets,uniqueDone,donePhases,status,progress:phases.length?Math.round(donePhases/phases.length*100):null};
}
export function projectAll(roadmaps,tickets) {
  if(new Set(roadmaps.map(r=>r.id)).size!==roadmaps.length)throw Error('DUPLICATE_ROADMAP');
  return roadmaps.map(r=>projectRoadmap(r,tickets));
}
export function checkpoint(data) {
  const clean = value => String(value??'').trim();
  const required = ['id','at','ticket','summary','tests','decision','risks','reference','next'];
  const keys=['id','at','summary','tests','decision','risks','reference','next'];
  if(required.some(k=>!clean(data?.[k])) || !Number.isSafeInteger(data.ticket) || data.ticket<40 ||
      !Number.isFinite(Date.parse(data.at))) throw Error('INVALID_CHECKPOINT');
  if (keys.some(k=>clean(data[k]).length>2000)) throw Error('CHECKPOINT_TOO_LONG');
  return Object.freeze({ticket:data.ticket,...Object.fromEntries(keys.map(k=>[k,clean(data[k])]))});
}
export function appendCheckpoint(existing, raw) {
  const item=checkpoint(raw);
  if(existing.some(e=>e.id===item.id))throw Error('CHECKPOINT_DUPLICATE');
  return [...existing,item];
}
