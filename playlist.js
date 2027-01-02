import original from "./music.json";
import first from "./music-source.js";

// Overlap the tails with the next intro, before its first vocal phrase.
export default [
  {...original, src:first, overlap:6},
  { title:"Song: Tollef - Take Our Time", src:"/music/take-our-time.mp3", link:"https://ncs.io/takeourtime", overlap:4.3 },
  { title:"Song: Hoober - Higher (feat. Vanessa Campagna)", src:"/music/higher.mp3", link:"https://ncs.io/hhigher", overlap:5.4 },
  { title:"Song: Beave - Talk", src:"/music/talk.mp3", link:"https://ncs.io/talk", overlap:5.8 },
  { title:"Song: OBLVYN - A Mere Blip In Your Timeline", src:"/music/timeline.mp3", link:"https://ncs.io/timeline", overlap:9 },
  { title:"Song: Outwild x She Is Jules - Golden", src:"/music/golden.mp3", link:"https://ncs.io/golden", overlap:7 }
].map(track=>({credit:original.credit,label:original.label,...track}));
