window.BAND_TRACKS = [
  { title: 'Demo 1', description: '', src: 'track-1-021226.mp3', duration: 239 },
  { title: 'Demo 2', description: '', src: 'track-2-021226.mp3', duration: 200 },
  { title: 'Demo 3', description: '', src: 'track-3-021226.mp3', duration: 242 }
];

for (let n = 4; n <= 9; n++) window.BAND_TRACKS.push({title: "Demo " + n, encrypted: "demo-" + n + ".bin?v=" + (n === 4 ? "dec28-v1" : "dec27")});
