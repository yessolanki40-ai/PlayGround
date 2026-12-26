import * as THREE from 'three';

// Bell & Beyond: a compact, self-contained first-person school day.
const canvas = document.querySelector('#world');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#b8d5d7');
scene.fog = new THREE.Fog('#d9e3dc', 28, 62);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 100);
const clock = new THREE.Clock();
const world = new THREE.Group();
scene.add(world);
scene.add(new THREE.HemisphereLight('#fff4d8', '#718779', 2.05));
const sun = new THREE.DirectionalLight('#fff0cb', 2.2);
sun.position.set(-8, 18, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -23; sun.shadow.camera.right = 23;
sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -24;
sun.shadow.bias = -0.0004;
scene.add(sun);

const mat = (color, roughness = 0.82, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const M = {
  plaster: mat('#f4ead4'), cream: mat('#fff4dc'), floor: mat('#c9b99b'), tile: mat('#d9cdb6'),
  dark: mat('#38504d'), wood: mat('#986b4a'), woodLight: mat('#c29568'), green: mat('#678b72'),
  glass: mat('#9fd4d8', .28, { emissive: '#234c51', emissiveIntensity: .12 }), white: mat('#fff8e9'),
  black: mat('#263b3d'), metal: mat('#627875', .4), chalk: mat('#243d3a'), gold: mat('#e7b85f'),
};
const rooms = [
  { name: 'Class 7A', teacher: 'Ms. Meera', subject: 'Homeroom', cx: -7, cz: -10, side: -1, color: '#9fc9a8', wall: '#d9e9ce' },
  { name: 'Science Lab', teacher: 'Mr. Raman', subject: 'Science', cx: 7, cz: -10, side: 1, color: '#9bc6d0', wall: '#d9e8e6' },
  { name: 'Library', teacher: 'Mrs. D’Souza', subject: 'Reading', cx: -7, cz: 0, side: -1, color: '#dfb47a', wall: '#f0e0c5' },
  { name: 'Art Room', teacher: 'Ms. Kavya', subject: 'Art', cx: 7, cz: 0, side: 1, color: '#dc9e89', wall: '#f0d9ce' },
  { name: 'Computer Lab', teacher: 'Mr. Dev', subject: 'Computing', cx: -7, cz: 10, side: -1, color: '#9ba9d1', wall: '#dce0f0' },
  { name: 'Staff Room', teacher: 'Mrs. Iyer', subject: 'Life Skills', cx: 7, cz: 10, side: 1, color: '#c0abcf', wall: '#e8dced' },
];
const PERIODS = ['Assembly', 'Language', 'Mathematics', 'Science', 'Lunch break', 'Arts & games'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const missions = [
  [['Class 7A', 'Say hello to your class teacher', 'Find Ms. Meera in Class 7A and introduce yourself to your new homeroom.', '👋', 0], ['Library', 'Choose a book for reading time', 'Visit the library and ask Mrs. D’Souza to help you find a good story.', '📚', 2]],
  [['Science Lab', 'Be a lab helper', 'Meet Mr. Raman and help set out the magnifying glasses for today’s lesson.', '🔬', 1], ['Snack stop', 'Take a proper lunch break', 'Head to the canteen trolley in the corridor for a snack and a drink.', '🥭', 'snack']],
  [['Art Room', 'Make a colour wheel', 'Visit Ms. Kavya and choose the colours you want to use for your wheel.', '🎨', 3], ['Class 7A', 'Share one kind thought', 'Find your classmates and share something encouraging with Ms. Meera.', '💛', 0]],
  [['Computer Lab', 'Learn the lab rules', 'Ask Mr. Dev how to take care of the computers before class begins.', '💻', 4], ['Snack stop', 'Recharge before the last lesson', 'Grab a snack from the corridor trolley and take a moment to relax.', '🍌', 'snack']],
  [['Library', 'Return a borrowed book', 'Bring a book back to the library desk and check in with Mrs. D’Souza.', '📖', 2], ['Science Lab', 'Look closely', 'Join Mr. Raman for a tiny observation challenge in the science lab.', '🧪', 1]],
  [['Staff Room', 'Ask for a study tip', 'Mrs. Iyer has a useful tip for getting organised this term. Go say hello!', '✏️', 5], ['Class 7A', 'Help tidy your table', 'Head back to Class 7A and help Ms. Meera get the room ready for tomorrow.', '🧹', 0]],
  [['Art Room', 'Make a paper bookmark', 'Choose a pattern with Ms. Kavya and make something for your library book.', '✂️', 3], ['Snack stop', 'Drink some water', 'The canteen trolley is open. Pick up a snack and a glass of water.', '🥤', 'snack']],
  [['Computer Lab', 'Practice a safe search', 'Meet Mr. Dev and learn how to find a reliable fact online.', '🌐', 4], ['Library', 'Find a fact about India', 'Ask Mrs. D’Souza to help you find one new thing to share with the class.', '🇮🇳', 2]],
  [['Science Lab', 'Build a paper bridge', 'Work with Mr. Raman to test a small paper bridge. Every idea counts!', '🌉', 1], ['Staff Room', 'Plan a calm afternoon', 'Mrs. Iyer can help you make a simple plan for the rest of your school day.', '🌱', 5]],
  [['Class 7A', 'Tell the class what you learned', 'Visit Ms. Meera and share one thing you are proud of this term.', '⭐', 0], ['Art Room', 'Make a term-end card', 'Finish the term with Ms. Kavya by making a card for someone at school.', '💌', 3]],
];

let active = false, paused = false, pointer = false, modalTask = false;
let day = 0, taskIndex = 0, period = 0, clockSec = 0, gameTime = 0, step = 0;
const periodLength = 78;
let health = 100, hunger = 82, pressure = 18, toastTimer = 0;
let yaw = 0, pitch = 0;
const player = { x: 0, y: 1.62, z: 14.6, speed: 4.1, radius: .32 };
const keys = {};
const collision = [], doors = [], interactables = [], teachers = [];
let objective = null, marker = null;

function box(parent, x, y, z, w, h, d, material, options = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  parent.add(mesh);
  return mesh;
}
function cylinder(parent, x, y, z, rTop, rBottom, h, material, segments = 12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, segments), material);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function sphere(parent, x, y, z, radius, material, sx = 1, sy = 1, sz = 1) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), material);
  mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.castShadow = true; parent.add(mesh); return mesh;
}
function labelTexture(text, color = '#fff4dc', ink = '#29423d', width = 512, height = 128) {
  const c = document.createElement('canvas'); c.width = width; c.height = height;
  const ctx = c.getContext('2d'); ctx.fillStyle = color; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.floor(height * .32)}px Arial`; ctx.fillText(text, width / 2, height / 2, width - 24);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: .8 });
}
function addCollision(minX, maxX, minZ, maxZ) { collision.push({ minX, maxX, minZ, maxZ }); }

function buildWorld() {
  // Grounds, corridor, and the warm courtyard glimpsed beyond the two open ends.
  box(world, 0, -.18, 0, 27, .35, 42, M.green);
  box(world, 0, -.015, 0, 6.3, .16, 34, M.tile);
  for (let z = -16; z <= 16; z += 2) box(world, 0, .071, z, 6.15, .012, .035, mat('#c7baa2'));
  box(world, 0, -.04, -21, 24, .1, 5, mat('#c1d8b2'));
  box(world, 0, -.04, 21, 24, .1, 5, mat('#c1d8b2'));
  for (let x = -10; x <= 10; x += 4) {
    cylinder(world, x, .65, -21, .13, .19, 1.3, M.wood);
    sphere(world, x, 1.65, -21, .9, mat('#547f5a'), 1.15, 1.3, 1.1);
    cylinder(world, x, .65, 21, .13, .19, 1.3, M.wood);
    sphere(world, x, 1.65, 21, .9, mat('#547f5a'), 1.15, 1.3, 1.1);
  }
  box(world, 0, 4.7, 0, 25, .38, 39, mat('#d5c4a5'));
  // Long corridor walls with six doorway gaps.
  for (const side of [-1, 1]) {
    const x = side * 3.15;
    for (let z = -16; z <= 16; z += 2) {
      if ([-10, 0, 10].some(cz => Math.abs(cz - z) < 1.25)) continue;
      box(world, x, 1.65, z, .3, 3.3, 2.05, M.plaster);
      addCollision(x - .2, x + .2, z - 1.04, z + 1.04);
    }
    // Painted wall band and bright clerestory trim.
    box(world, x - side * .17, .42, 0, .07, .2, 34, M.gold, { castShadow: false });
    box(world, x - side * .17, 3.05, 0, .07, .1, 34, M.woodLight, { castShadow: false });
  }
  // Courtyard-facing end walls, leaving a central walk-through opening.
  for (const z of [-17, 17]) {
    box(world, -8.3, 1.7, z, 9.4, 3.4, .3, M.plaster);
    box(world, 8.3, 1.7, z, 9.4, 3.4, .3, M.plaster);
    addCollision(-13, -3.6, z - .2, z + .2); addCollision(3.6, 13, z - .2, z + .2);
  }
  // Decorative corridor windows, lamps, benches, notice board and canteen station.
  for (const side of [-1, 1]) for (const z of [-14, -6, 4, 14]) {
    const wx = side * 3.27;
    box(world, wx, 2.05, z, .08, 1.05, 1.45, M.glass, { castShadow: false });
    box(world, wx + side * .055, 2.05, z, .035, .08, 1.52, M.woodLight, { castShadow: false });
    box(world, wx + side * .055, 2.05, z, .035, 1.12, .08, M.woodLight, { castShadow: false });
  }
  for (const z of [-12, -4, 4, 12]) {
    box(world, 0, 4.35, z, 1.45, .08, .48, M.woodLight);
    sphere(world, 0, 4.16, z, .27, mat('#ffe8aa', .35, { emissive: '#ffcf71', emissiveIntensity: .7 }), 1.25, .28, 1.25);
  }
  // Notice board and snack trolley.
  box(world, 2.82, 1.65, 6, .12, 1.35, 2.1, M.wood);
  box(world, 2.72, 1.66, 6, .08, 1.12, 1.85, mat('#b9c9a2'));
  box(world, 2.58, 1.55, 6.3, .08, .42, .42, labelTexture('SCHOOL NOTICES', '#e8d7a7', '#4b5943'));
  const trolley = new THREE.Group(); trolley.position.set(-2.1, 0, 2.5); world.add(trolley);
  box(trolley, 0, .82, 0, 1.15, .12, .75, M.woodLight);
  box(trolley, 0, 1.02, 0, 1.05, .3, .67, mat('#f2c16e'));
  for (const x of [-.4, .4]) for (const z of [-.25, .25]) cylinder(trolley, x, .2, z, .1, .1, .16, M.metal);
  box(trolley, 0, 1.22, -.08, .92, .22, .38, labelTexture('SNACKS  •  पानी', '#fff0cf', '#584633', 512, 128));
  interactables.push({ type: 'snack', position: new THREE.Vector3(-2.1, 0, 2.5) });

  for (const room of rooms) buildRoom(room);
  // Student desks and welcoming school-colour details in the corridor.
  const welcome = box(world, 0, 1.75, -16.82, 2.5, 1.4, .12, M.wood);
  welcome.material = labelTexture('RIVERSIDE  •  LEARN TOGETHER', '#f3e5c8', '#2f5349');
  buildPlayerHands();
}

function buildRoom(r) {
  const g = new THREE.Group(); g.position.set(r.cx, 0, r.cz); world.add(g);
  box(g, 0, -.03, 0, 7.8, .12, 8, mat(r.wall));
  // Side and rear walls; the corridor-facing wall has an intentionally open doorway.
  box(g, 0, 1.65, -4, 7.8, 3.3, .22, M.plaster);
  box(g, r.side * 3.85, 1.65, 0, .22, 3.3, 8.2, M.plaster);
  box(g, -r.side * 3.85, 1.65, 0, .22, 3.3, 8.2, M.plaster);
  addCollision(r.cx - 4.05, r.cx + 4.05, r.cz - 4.15, r.cz - 3.82);
  addCollision(r.cx + r.side * 3.78, r.cx + r.side * 4.08, r.cz - 4.15, r.cz + 4.15);
  addCollision(r.cx - r.side * 4.08, r.cx - r.side * 3.78, r.cz - 4.15, r.cz + 4.15);
  // Exterior windows with wood frames.
  const outerX = r.cx - r.side * 3.9;
  for (const z of [-2.4, 2.3]) {
    box(g, -r.side * 3.92, 2.1, z, .05, .95, 1.3, M.glass, { castShadow: false });
    box(g, -r.side * 3.86, 2.1, z, .06, 1.05, .08, M.woodLight, { castShadow: false });
    box(g, -r.side * 3.86, 2.1, z, .06, .08, 1.38, M.woodLight, { castShadow: false });
  }
  // Door panel on a hinge. In the open position it rests along the wall.
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-r.side * 3.79, .02, 1.05); g.add(doorPivot);
  const leaf = box(doorPivot, r.side * .9, 1.1, 0, 1.8, 2.2, .11, mat('#a9754f'));
  box(doorPivot, r.side * 1.68, 1.1, -.005, .035, 1.9, .025, M.gold, { castShadow: false });
  sphere(doorPivot, r.side * .22, 1.08, -.08, .065, M.gold, 1, 1, .7);
  const door = { pivot: doorPivot, open: false, goal: 0, room: r }; doors.push(door); r.door = doorPivot;
  addCollision(r.cx - 4.05, r.cx + 4.05, r.cz + 3.82, r.cz + 4.15);
  // Sign above the doorway.
  const sign = box(g, -r.side * 3.64, 2.75, 1.05, .13, .46, 1.65, labelTexture(r.name.toUpperCase(), r.color, '#2c4541'));
  sign.rotation.y = r.side < 0 ? -Math.PI / 2 : Math.PI / 2;
  // Chalkboard and room title.
  const boardX = -r.side * 3.72;
  box(g, boardX, 1.85, -1.25, .1, 1.32, 2.5, M.wood);
  box(g, boardX + r.side * .065, 1.85, -1.25, .04, 1.12, 2.28, M.chalk);
  const boardText = box(g, boardX + r.side * .095, 2.06, -1.25, .025, .54, 1.95, labelTexture(r.subject.toUpperCase(), '#28413c', '#f2e8d1'));
  boardText.rotation.y = r.side < 0 ? -Math.PI / 2 : Math.PI / 2;
  if (r.name === 'Library') buildBookshelf(g, r.side);
  if (r.name === 'Science Lab') buildLabTables(g);
  if (r.name === 'Computer Lab') buildComputers(g);
  if (r.name === 'Art Room') buildArtSupplies(g);
  if (r.name === 'Staff Room') buildStaffFurniture(g);
  if (r.name === 'Class 7A') buildDesks(g);
  // Plants bring a little life to every room.
  const pot = cylinder(g, 2.8, .31, -3.0, .26, .3, .52, mat('#bd7952'));
  for (let i = 0; i < 3; i++) sphere(g, 2.8 + (i - 1) * .2, .8 + (i % 2) * .1, -3.0, .3, mat('#5f8e63'), .8, 1.2, .8);
  interactables.push({ type: 'room', room: r, position: new THREE.Vector3(r.cx - r.side * 1.0, 0, r.cz + .85) });
  const teacher = makeTeacher(r); teachers.push(teacher); g.userData.teacher = teacher;
}

function buildDesks(g) {
  for (const z of [-2.3, -.25, 1.8]) for (const x of [-1.7, .35, 2.25]) {
    box(g, x, .72, z, 1.18, .12, .76, M.woodLight);
    for (const dx of [-.48, .48]) for (const dz of [-.27, .27]) box(g, x + dx, .36, z + dz, .07, .68, .07, M.wood);
    box(g, x, .4, z + .65, .72, .09, .3, M.wood);
  }
}
function buildBookshelf(g, side) {
  for (let y = .55; y <= 2.05; y += .52) {
    box(g, side * 2.55, y, -2.5, .46, .08, 2.35, M.woodLight);
    for (let i = 0; i < 8; i++) box(g, side * 2.55, y + .22, -3.48 + i * .28, .3, .36, .19, mat(['#a85743','#d3a74f','#678c72','#60819b','#aa7190'][i % 5]));
  }
}
function buildLabTables(g) {
  for (const z of [-2, .6, 2.5]) {
    box(g, 1.6, .9, z, 2.7, .14, 1.15, M.woodLight);
    for (const x of [.45, 2.75]) box(g, x, .43, z, .1, .85, .1, M.metal);
    for (const x of [1.0, 2.1]) cylinder(g, x, 1.16, z, .17, .13, .4, M.glass);
  }
}
function buildComputers(g) {
  for (const z of [-2.3, -.1, 2.1]) for (const x of [.25, 2.2]) {
    box(g, x, .82, z, 1.42, .12, .76, M.woodLight);
    box(g, x, 1.28, z - .15, .72, .76, .08, M.black);
    box(g, x, 1.29, z - .1, .61, .56, mat('#8dc4c0', .4, { emissive: '#315d59', emissiveIntensity: .18 }));
    box(g, x, 1.03, z + .2, .46, .05, .28, M.white);
  }
}
function buildArtSupplies(g) {
  for (const z of [-1.9, .8, 2.5]) {
    box(g, 1.75, .83, z, 2.45, .13, 1.2, M.woodLight);
    for (const x of [.75, 2.75]) box(g, x, .43, z, .09, .78, .09, M.wood);
    for (let i = 0; i < 4; i++) cylinder(g, .95 + i * .42, 1.02, z, .09, .12, .26, mat(['#e37c68','#e8c452','#72a681','#748fc0'][i]));
  }
}
function buildStaffFurniture(g) {
  box(g, 1.7, .8, -.8, 2.4, .13, 1.1, M.woodLight);
  for (const x of [.75, 2.65]) box(g, x, .4, -.8, .1, .76, .1, M.wood);
  for (let i = 0; i < 3; i++) box(g, 1.05 + i * .55, 1.1, -.8, .42, .45, .04, mat(['#c86d55','#679079','#e0b65c'][i]));
  box(g, 1.7, .47, 1.9, 1.8, .12, .72, mat('#c68162'));
}

function makeTeacher(r) {
  const root = new THREE.Group(); root.position.set(r.cx - r.side * 1.9, 0, r.cz - 1.2); world.add(root);
  const body = new THREE.Group(); root.add(body);
  const shirt = mat(r.color), skin = mat('#bd8668'), trousers = mat('#536975'), hair = mat('#342f2a');
  cylinder(body, 0, 1.03, 0, .34, .4, .78, shirt, 10);
  sphere(body, 0, 1.62, 0, .29, skin, .9, 1.05, .9);
  sphere(body, 0, 1.79, -.035, .285, hair, 1, .52, .95);
  sphere(body, -.105, 1.64, .245, .025, M.black, 1, 1, .45);
  sphere(body, .105, 1.64, .245, .025, M.black, 1, 1, .45);
  cylinder(body, -.16, .39, 0, .13, .15, .6, trousers, 8);
  cylinder(body, .16, .39, 0, .13, .15, .6, trousers, 8);
  const badge = box(body, .2, 1.18, .29, .13, .17, .025, M.gold);
  root.userData.name = r.teacher;
  return { root, body, name: r.teacher, room: r, target: r, baseSpeed: 1.15, phase: Math.random() * 5, home: root.position.clone(), badge };
}

function buildPlayerHands() {
  const hands = new THREE.Group(); camera.add(hands); scene.add(camera);
  const skin = mat('#b98265');
  const cuff = mat('#f6f0dd');
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, .48, 10), mat('#4e7d68'));
  sleeve.rotation.z = -.33; sleeve.position.set(-.25, -.38, -.62); hands.add(sleeve);
  const hand = sphere(hands, -.17, -.57, -.62, .14, skin, 1, .8, .8);
  const cuffMesh = new THREE.Mesh(new THREE.CylinderGeometry(.125, .14, .12, 10), cuff);
  cuffMesh.rotation.z = -.33; cuffMesh.position.set(-.22, -.29, -.62); hands.add(cuffMesh);
  hands.position.set(.05, -.03, -.08);
}

function roomAt(x, z) {
  return rooms.find(r => Math.abs(x - r.cx) < 3.75 && Math.abs(z - r.cz) < 4.1) || null;
}
function blocked(x, z) {
  if (Math.abs(x) > 12.8 || z < -18.5 || z > 18.5) return true;
  for (const c of collision) {
    if (x > c.minX - player.radius && x < c.maxX + player.radius && z > c.minZ - player.radius && z < c.maxZ + player.radius) return true;
  }
  for (const d of doors) {
    if (d.open) continue;
    const r = d.room;
    const wx = r.cx - r.side * 3.16;
    if (Math.abs(x - wx) < .34 + player.radius && Math.abs(z - r.cz) < 1.13 + player.radius) return true;
  }
  return false;
}
function closestInteractable() {
  let best = null, dist = 2.35;
  const px = player.x, pz = player.z;
  for (const item of interactables) {
    const d = Math.hypot(px - item.position.x, pz - item.position.z);
    if (d < dist) { dist = d; best = { item, dist }; }
  }
  for (const t of teachers) {
    const d = Math.hypot(px - t.root.position.x, pz - t.root.position.z);
    if (d < dist) { dist = d; best = { teacher: t, dist }; }
  }
  return best;
}

function assignTeachers() {
  const roomOrder = [...rooms];
  for (let i = roomOrder.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1)); [roomOrder[i], roomOrder[j]] = [roomOrder[j], roomOrder[i]];
  }
  teachers.forEach((t, i) => { t.target = roomOrder[(i + period + day) % roomOrder.length]; });
}
function currentMission() { return missions[day][taskIndex]; }
function nextObjective() {
  const mission = currentMission();
  objective = mission[4] === 'snack' ? { snack: true, room: -1 } : { snack: false, room: mission[4] };
  if (marker) { world.remove(marker); marker = null; }
  let target;
  if (objective.snack) target = new THREE.Vector3(-2.1, 0, 2.5);
  else { const r = rooms[objective.room]; target = new THREE.Vector3(r.cx - r.side * 1.0, 0, r.cz + .85); }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(.5, .045, 8, 24), mat('#ffd166', .4, { emissive: '#ffb934', emissiveIntensity: .5 }));
  halo.rotation.x = -Math.PI / 2; halo.position.copy(target); halo.position.y = .14; world.add(halo);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.035, .16, 1.6, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe28a', transparent: true, opacity: .24, side: THREE.DoubleSide }));
  beam.position.copy(target); beam.position.y = .95; world.add(beam);
  marker = new THREE.Group(); marker.add(halo, beam); marker.position.set(0, 0, 0); // Marker meshes are already world-positioned.
  marker.userData.target = target;
  updateObjectiveUI(); updateMap();
}

function updateObjectiveUI() {
  const mission = currentMission();
  document.querySelector('#objtitle').textContent = mission[0];
  document.querySelector('#objcopy').textContent = mission[1] + ' — ' + mission[2];
  document.querySelector('#taskprogress').textContent = `${taskIndex} of 2 tasks complete`;
  document.querySelectorAll('.pip').forEach((pip, i) => pip.classList.toggle('done', i < taskIndex));
  document.querySelector('#daybadge').textContent = `DAY ${day + 1} / 10`;
  document.querySelector('#periodlabel').textContent = PERIODS[period];
  document.querySelector('#dateLabel').textContent = `${DAYS[day]} · ${formatClock()}`;
  document.querySelector('#periodnum').textContent = String(period + 1);
}
function formatClock() {
  const mins = Math.min(59, Math.floor(clockSec / periodLength * 9));
  const hour = 8 + period + Math.floor(mins / 60);
  return `${String(hour).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
}
function updateHUD() {
  document.querySelector('#healthnum').textContent = String(Math.round(health));
  document.querySelector('#hungernum').textContent = String(Math.round(hunger));
  document.querySelector('#pressnum').textContent = String(Math.round(pressure));
  document.querySelector('#healthbar').style.width = `${health}%`;
  document.querySelector('#hungerbar').style.width = `${hunger}%`;
  document.querySelector('#pressurebar').style.width = `${pressure}%`;
  document.querySelector('#timeLabel').textContent = formatClock();
  document.querySelector('#dateLabel').textContent = `${DAYS[day]} · ${formatClock()}`;
  document.querySelector('#periodlabel').textContent = PERIODS[period];
  document.querySelector('#periodnum').textContent = String(period + 1);
}
function showToast(text) {
  const el = document.querySelector('#toast'); el.textContent = text; el.classList.add('show'); toastTimer = 2.8;
}
function updateMap() {
  const c = document.querySelector('#map'), ctx = c.getContext('2d'), w = c.width, h = c.height;
  ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#f1ead8'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#d9d1bc'; ctx.fillRect(25, 83, 260, 24);
  for (const r of rooms) {
    const x = 155 + r.cx * 7.8, y = 95 + r.cz * 7.4;
    ctx.fillStyle = r.color; ctx.fillRect(x - 20, y - 23, 40, 42);
    ctx.strokeStyle = '#fff7e8'; ctx.lineWidth = 4; ctx.strokeRect(x - 20, y - 23, 40, 42);
  }
  ctx.fillStyle = '#517d73'; ctx.fillRect(30, 38, 250, 8); ctx.fillRect(30, 142, 250, 8);
  ctx.fillStyle = '#d1c7ae'; ctx.fillRect(155, 28, 5, 137);
  const px = 155 + player.x * 7.8, py = 95 + player.z * 7.4;
  ctx.beginPath(); ctx.fillStyle = '#2eb885'; ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  if (objective) {
    let target = objective.snack ? { x: -2.1, z: 2.5 } : rooms[objective.room];
    const mx = 155 + (objective.snack ? target.x : target.cx) * 7.8;
    const my = 95 + (objective.snack ? target.z : target.cz) * 7.4;
    ctx.fillStyle = '#f1a738'; ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.PI / 4); ctx.fillRect(-4, -4, 8, 8); ctx.restore();
  }
  for (const t of teachers) {
    ctx.fillStyle = '#6877b6'; ctx.beginPath(); ctx.arc(155 + t.root.position.x * 7.8, 95 + t.root.position.z * 7.4, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#36524d'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center'; ctx.fillText('N', 155, 17); ctx.fillText('COURTYARD', 155, 183);
}

function doInteract() {
  if (!active || modalTask) return;
  const found = closestInteractable();
  if (!found) { showToast('Move closer to a teacher, doorway or snack trolley'); return; }

  if (found.teacher) {
    const t = found.teacher;
    openTaskModal('TEACHER', t.name, `You greet ${t.name}. “${teacherLine(t.room)}”`, '🏫');
    maybeCompleteTask('room', t.room);
    return;
  }
  const item = found.item;
  if (item.type === 'snack') {
    if (objective?.snack) {
      openTaskModal('CANTEEN', 'Lunch break', 'You choose a fresh mango snack and a glass of water. A few quiet minutes help you feel ready again.', '🥭');
      completeTask();
    } else {
      hunger = Math.min(100, hunger + 18); health = Math.min(100, health + 3); pressure = Math.max(0, pressure - 8);
      showToast('Snack enjoyed · hunger improved'); updateHUD();
    }
    return;
  }
  if (item.type === 'room') {
    const r = item.room;
    // Doorway entry is a direct interaction: open the nearest door, and let the room's teacher/objective handle the task.
    const nearestDoor = doors.find(d => d.room === r);
    if (nearestDoor) {
      nearestDoor.open = !nearestDoor.open;
      nearestDoor.goal = nearestDoor.open ? -Math.PI / 2 : 0;
      showToast(nearestDoor.open ? `${r.name} door open` : `${r.name} door closed`);
    }
    openTaskModal(r.name.toUpperCase(), r.teacher, `“Welcome to ${r.name}.” ${roomLine(r)}`, r.subject === 'Reading' ? '📚' : r.subject === 'Science' ? '🔬' : r.subject === 'Art' ? '🎨' : r.subject === 'Computing' ? '💻' : '🏫');
    maybeCompleteTask('room', r);
  }
}

function maybeCompleteTask(kind, r) {
  if (objective && !objective.snack && objective.room === rooms.indexOf(r) && kind === 'room') completeTask();
}

function teacherLine(r) {
  const lines = {
    'Class 7A': 'Take a breath, settle in, and be kind to one another.',
    'Science Lab': 'Observe carefully, ask one good question, and stay curious.',
    'Library': 'A quiet story can take you somewhere wonderful.',
    'Art Room': 'There is no single right way to begin a bright idea.',
    'Computer Lab': 'Be patient with technology and thoughtful about every click.',
    'Staff Room': 'A good plan is a little kindness to your future self.',
  };
  return lines[r.name] || 'I am glad you came by.';
}
function roomLine(r) {
  const lines = {
    'Class 7A': 'Your desk is ready, and the day is full of possibilities.',
    'Science Lab': 'The tools are laid out for careful experiments.',
    'Library': 'Shelves of stories wait beneath the soft lights.',
    'Art Room': 'Paint, paper and bright ideas cover the worktables.',
    'Computer Lab': 'Screens glow softly while a lesson waits to begin.',
    'Staff Room': 'A quiet chair and a cup of tea make a useful pause.',
  };
  return lines[r.name] || 'The room is ready for you.';
}

function openTaskModal(kicker, title, copy, icon) {
  modalTask = true;
  const el = document.querySelector('#taskmodal');
  el.querySelector('.taskkicker').textContent = kicker;
  el.querySelector('.tasktitle').textContent = title;
  el.querySelector('.taskcopy').textContent = copy;
  el.querySelector('.taskicon').textContent = icon;
  el.classList.add('open');
  if (document.pointerLockElement) document.exitPointerLock?.();
}
function closeTaskModal() {
  document.querySelector('#taskmodal').classList.remove('open'); modalTask = false;
}

function completeTask() {
  if (taskIndex >= 2) return;
  taskIndex++;
  hunger = Math.max(0, hunger - 2); pressure = Math.max(0, pressure - 7); health = Math.min(100, health + 2);
  closeTaskModal();
  showToast(taskIndex === 2 ? 'Both tasks complete · day finished!' : 'Task complete · one more to go');
  updateHUD();

  if (taskIndex >= 2) {
    setTimeout(() => openDayModal(), 700);
  } else {
    nextObjective();
  }
}

function openDayModal() {
  active = false;
  const mission = missions[day];
  document.querySelector('#dayeyebrow').textContent = `DAY ${day + 1} COMPLETE`;
  document.querySelector('#daytitle').textContent = day === 9 ? 'Term complete!' : 'A good day, tucked away.';
  document.querySelector('#daycopy').textContent = day === 9
    ? 'You learned, helped and found your way around Riverside. The whole ten-day term is complete.'
    : `You finished “${mission[0][1]}” and “${mission[1][1]}”. Rest, then begin the next school day.`;
  document.querySelector('#daymodal').classList.add('open');
  document.querySelector('#daystats').textContent = `Health ${Math.round(health)} · Hunger ${Math.round(hunger)} · Pressure ${Math.round(pressure)} · 2 tasks done`;
}

function advanceDay() {
  document.querySelector('#daymodal').classList.remove('open');
  if (day >= 9) {
    document.querySelector('#schoolend').classList.add('show');
    return;
  }
  day++; taskIndex = 0; period = day % PERIODS.length; clockSec = 0;
  hunger = Math.max(55, hunger - 8); pressure = Math.min(100, pressure + 4);
  assignTeachers(); active = true; paused = false;
  nextObjective(); updateHUD();
  canvas.requestPointerLock?.();
}

// Desktop controls
canvas.addEventListener('click', () => {
  if (active && !modalTask && !document.querySelector('#daymodal').classList.contains('open') && !document.querySelector('#schoolend').classList.contains('show')) canvas.requestPointerLock?.();
});
document.addEventListener('pointerlockchange', () => { pointer = document.pointerLockElement === canvas; });
document.addEventListener('mousemove', e => {
  if (pointer && active && !modalTask) { yaw -= e.movementX * .0022; pitch = Math.max(-1.25, Math.min(1.25, pitch - e.movementY * .0018)); }
});
document.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyE' && !e.repeat && active && !document.querySelector('#daymodal').classList.contains('open')) doInteract();
  if (e.code === 'Escape' && modalTask) closeTaskModal();
});
document.addEventListener('keyup', e => { keys[e.code] = false; });

// Touch: left pad controls movement and right side swipes look.
const joy = document.querySelector('#joybase'), knob = document.querySelector('#joyknob');
let joyId = null, joyOrigin = null;
joy?.addEventListener('touchstart', e => {
  const touch = e.changedTouches[0]; joyId = touch.identifier;
  const r = joy.getBoundingClientRect(); joyOrigin = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; e.prevent?e.prevent():null;
}, { passive: false });
joy?.addEventListener('touchmove', e => {
  e.preventDefault();
  for (const t of e.changedTouches) if (t.identifier === joyId) {
    let dx = t.clientX - joyOrigin.x, dy = t.clientY - joyOrigin.y;
    const len = Math.hypot(dx, dy), max = 38; if (len > max) { dx *= max / len; dy *= max / len; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    joyData.x = dx / max; joyData.y = dy / max;
  }
}, { passive: false });
joy?.addEventListener('touchend', e => {
  for (const t of e.changedTouches) if (t.identifier === joyId) {
    joyId = null; joyData.x = 0; joyData.y = 0; knob.style.transform = 'translate(0,0)';
  }
});
const joyData = { x: 0, y: 0 };
let lookId = null, lastLook = null;
canvas.addEventListener('touchstart', e => {
  for (const t of e.changedTouches) {
    if (t.clientX > innerWidth * .46 && lookId === null) { lookId = t.identifier; lastLook = { x: t.clientX, y: t.clientY }; }
  }
}, { passive: true });
canvas.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) if (t.identifier === lookId) {
    yaw -= (t.clientX - lastLook.x) * .004;
    pitch = Math.max(-1.25, Math.min(1.25, pitch - (t.clientY - lastLook.y) * .003));
    lastLook = { x: t.clientX, y: t.clientY }; e.preventDefault();
  }
}, { passive: false });
canvas.addEventListener('touchend', e => { for (const t of e.changedTouches) if (t.identifier === lookId) { lookId = null; lastLook = null; } });

document.querySelector('#interactBtn')?.addEventListener('click', doInteract);
document.querySelector('#taskok')?.addEventListener('click', () => {
  // A teacher/room interaction only completes if it matches the current objective.
  closeTaskModal();
});
document.querySelector('#taskclose')?.addEventListener('click', closeTaskModal);
document.querySelector('#daynext')?.addEventListener('click', advanceDay);
document.querySelector('#replay')?.addEventListener('click', () => location.reload());

const startBtn = document.querySelector('#startBtn');
startBtn.addEventListener('click', () => {
  document.querySelector('#overlay').classList.add('hidden');
  active = true; assignTeachers(); nextObjective(); updateHUD();
  canvas.requestPointerLock?.();
});

function resize() {
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .05);
  gameTime += dt;
  if (active && !modalTask) {
    clockSec += dt;
    if (clockSec >= periodLength) { clockSec = 0; period = (period + 1) % PERIODS.length; assignTeachers(); updateHUD(); }
    hunger = Math.max(0, hunger - dt * .025); pressure = Math.min(100, pressure + dt * .012);
    if (hunger < 22) health = Math.max(0, health - dt * .018);

    let mx = 0, mz = 0;
    if (keys.KeyW || keys.ArrowUp) mz -= 1;
    if (keys.KeyS || keys.ArrowDown) mz += 1;
    if (keys.KeyA || keys.ArrowLeft) mx -= 1;
    if (keys.KeyD || keys.ArrowRight) mx += 1;
    mx += joyData.x; mz += joyData.y;
    if (mx || mz) {
      const len = Math.hypot(mx, mz); mx /= len; mz /= len;
      const speed = player.speed * (keys.ShiftLeft || keys.ShiftRight ? 1.42 : 1);
      const sin = Math.sin(yaw), cos = Math.cos(yaw);
      const dx = (mx * cos - mz * sin) * speed * dt;
      const dz = (mx * sin + mz * cos) * speed * dt;
      if (!blocked(player.x + dx, player.z)) player.x += dx;
      if (!blocked(player.x, player.z + dz)) player.z += dz;
    }

    for (const t of teachers) {
      const target = t.target;
      const tx = target.cx - target.side * 1.9, tz = target.cz - 1.2;
      const dx = tx - t.root.position.x, dz = tz - t.root.position.z;
      const d = Math.hypot(dx, dz);
      if (d > .28) { t.root.position.x += dx / d * dt * t.baseSpeed; t.root.position.z += dz / d * dt * t.baseSpeed; t.root.rotation.y = Math.atan2(dx, dz); }
      else { t.root.rotation.y += Math.sin(gameTime + t.phase) * dt * .12; }
      t.body.position.y = Math.sin(gameTime * 2.2 + t.phase) * .025;
    }

    for (const d of doors) d.pivot.rotation.y += (d.goal - d.pivot.rotation.y) * Math.min(1, dt * 7);
    if (marker) {
      const target = marker.userData.target;
      for (const child of marker.children) {
        if (child.geometry?.type === 'TorusGeometry') child.rotation.z += dt * .8;
      }
      marker.position.y = Math.sin(gameTime * 2) * .03;
    }
  }

  camera.position.set(player.x, player.y, player.z);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) document.querySelector('#toast').classList.remove('show'); }
  updateMap();
  renderer.render(scene, camera);
}

buildWorld();
resize();
camera.position.set(player.x, player.y, player.z);
updateMap();
updateHUD();
animate();
