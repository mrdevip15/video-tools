export const crew = [
  {name:'Wambo', role:'Cut Editor', task:'Susun shot dan jaga durasi adegan makan.', editor:'filmcraft', color:'#8cbcff'},
  {name:'Wumbo', role:'Beat Editor', task:'Cari downbeat dan pasang marker cut.', editor:'filmcraft', color:'#f2bb64'},
  {name:'Sponge', role:'Art Director', task:'Gambar pose, lettering, dan aset 2D.', editor:'figcraft', color:'#f3de76'},
  {name:'Bob', role:'Animator', task:'Atur pose, timing, dan keyframe.', editor:'effectcraft', color:'#89d9ab'},
  {name:'Rick', role:'Compositor', task:'Satukan VFX dengan footage dan cahaya adegan.', editor:'effectcraft', color:'#be9cf4'},
  {name:'Pat', role:'Music Editor', task:'Susun cue musik dan beri ruang untuk dialog.', editor:'filmcraft', color:'#eca6c6'},
  {name:'Rambo', role:'Sound Designer', task:'Tempatkan shuriken, foley, dan impact jurus.', editor:'filmcraft', color:'#f59778'},
];

export function crewMember(name) {
  return crew.find(person=>person.name.toLowerCase()===name.trim().toLowerCase());
}
