export const defaultLibraryProject={id:'day4-jepang',name:'Day 4 Jepang'};

const globalAssets=new Set([
  'SFX-SHURIKEN','SFX-KATON','SFX-PAPER-A','SFX-CERAMIC-B','SFX-SPRING-C',
  'FX-TEAR-A','FX-PRINT-A','FX-INK-T3','FX-SEAL-T1','VO-01','MUS-02','MUS-03','MUS-04',
  'ART-T1-seal','ART-T4-impact-hatching',
  ...Array.from({length:9},(_,index)=>'ART-T4-flame-cel-'+String(index+1).padStart(2,'0')),
]);
const seriesAssets=new Set([
  'FX-HEAT-B','FX-MASCOT-C','MUS-A','MUS-B','MUS-C','VO-A','VO-B','VO-C',
  'SFX-A','SFX-B','SFX-C','SFX-02','SFX-03','SFX-04','SFX-04-2','SFX-05',
  'ART-C-ready','ART-C-leap','ART-C-panic','ART-C-star',
]);

export function libraryLocation(asset) {
  if(asset.id.startsWith('IMPORT-')) return {scope:asset.scope || 'private',projectId:asset.projectId};
  if(globalAssets.has(asset.id)) return {scope:'global'};
  if(seriesAssets.has(asset.id)) return {scope:'project',projectId:defaultLibraryProject.id};
  return null;
}

export function availableInLibrary(asset,{projectId,includePrivate=false}={}) {
  return asset.scope==='global' || (asset.scope==='project' && asset.projectId===projectId) ||
    (asset.scope==='private' && includePrivate);
}
