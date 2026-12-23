import {AnnotationSession} from './manual-annotations-r15.mjs';
const PREFIX='emotion.manual-draft.v1:',MAX=3*1024*1024;
const key=source=>{if(!/^[a-f0-9]{64}$/.test(source?.sha256||''))throw Error('origem SHA-256 inválida');return PREFIX+source.sha256};
export function saveDraft(storage,session){const data=session.export(),raw=JSON.stringify(data);if(raw.length>MAX)throw Error('rascunho excede limite local');storage.setItem(key(data.source),raw);if(storage.getItem(key(data.source))!==raw)throw Error('falha de leitura local');return data.frames.length}
export function restoreDraft(storage,source){const raw=storage.getItem(key(source));if(raw==null)return null;if(raw.length>MAX)throw Error('rascunho excede limite local');const data=JSON.parse(raw);return AnnotationSession.load(data,source)}
export function removeDraft(storage,source){storage.removeItem(key(source));if(storage.getItem(key(source))!==null)throw Error('não foi possível apagar rascunho')}
