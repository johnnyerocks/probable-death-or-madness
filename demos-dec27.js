window.BAND_TRACKS = [
  { title: 'Demo 1', description: '', src: 'track-1-021226.mp3', duration: 239 },
  { title: 'Demo 2', description: '', src: 'track-2-021226.mp3', duration: 200 },
  { title: 'Demo 3', description: '', src: 'track-3-021226.mp3', duration: 242 },
  { title: 'Demo 4', description: '', src: 'demo-4-291226.mp3?v=301226', duration: 252 }
];

for (let n = 5; n <= 10; n++) window.BAND_TRACKS.push({title: "Demo " + n, encrypted: "demo-" + n + ".bin?v=dec27"});
