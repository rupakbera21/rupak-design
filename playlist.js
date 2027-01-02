import original from "./music.json";
import first from "./music-source.js";

// Overlap the tails with the next intro, before its first vocal phrase.
export default [
  {...original, src:first, overlap:6.4, tail:5, db:-.8},
  { title:"Song: Tollef - Take Our Time", src:"/music/take-our-time.mp3", link:"https://ncs.io/takeourtime", overlap:4.3, offset:1.9, tail:1.2, db:-1.6 },
  { title:"Song: Hoober - Higher (feat. Vanessa Campagna)", src:"/music/higher.mp3", link:"https://ncs.io/hhigher", overlap:5.4, tail:1.4, db:-1.3 },
  { title:"Song: Beave - Talk", src:"/music/talk.mp3", link:"https://ncs.io/talk", overlap:5.8, tail:.9, db:-1.4 },
  { title:"Song: OBLVYN - A Mere Blip In Your Timeline", src:"/music/timeline.mp3", link:"https://ncs.io/timeline", overlap:8, tail:.6, db:0 },
  { title:"Song: Outwild x She Is Jules - Golden", src:"/music/golden.mp3", link:"https://ncs.io/golden", overlap:6.6, tail:2.3, db:-3.6 }
].map(track=>({credit:original.credit,label:original.label,...track}));
