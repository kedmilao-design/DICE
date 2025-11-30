//Perfect! Now here's the COMPLETE JavaScript code without cuts. Copy this entire code into your script.js file:
let scene, camera, renderer, dice, light, isRolling = false;
let menuScene, menuCamera, menuRenderer, menuDice;
let player1Name = 'Player 1', player2Name = 'Player 2';
let player1Health = 100, player2Health = 100;
let currentTurn = 1;
let player1LastRoll = 0, player2LastRoll = 0;
let diceVelocity = new THREE.Vector3();
let diceAngularVelocity = new THREE.Vector3();
let graphicsQuality = 'medium';
let rimLight1, rimLight2, rimLight3, rimLight4;
let hasSettled = false;
let coins = 5000;
let player1Luck = 0, player2Luck = 0;
let ownedSkins = [];
let currentSkin = 'default';
let shopScenes = {};

const diceSkins = {
  default: { color: 0xffffff, roughness: 0.3, metalness: 0.2 },
  rare1: { color: 0xff3366, roughness: 0.15, metalness: 0.6 },
  rare2: { color: 0x3366ff, roughness: 0.15, metalness: 0.6 },
  epic1: { color: 0xddddff, roughness: 0.08, metalness: 0.75 },
  epic2: { color: 0x33ff88, roughness: 0.08, metalness: 0.75 },
  legendary1: { color: 0xffd700, roughness: 0.02, metalness: 0.95 },
  legendary2: { color: 0xaa00ff, roughness: 0.02, metalness: 0.95 }
};

const qualitySettings = {
  low: {
    shadowMapSize: 1024,
    shadowCameraNear: 0.5,
    shadowCameraFar: 20,
    shadowBias: -0.001,
    antialiasing: false,
    reflections: false,
    rimLights: false,
    metalness: 0,
    roughness: 0.8,
    lightIntensity: 2.5,
    floorReflection: false
  },
  medium: {
    shadowMapSize: 2048,
    shadowCameraNear: 0.5,
    shadowCameraFar: 20,
    shadowBias: -0.0005,
    antialiasing: true,
    reflections: false,
    rimLights: false,
    metalness: 0.2,
    roughness: 0.4,
    lightIntensity: 3,
    floorReflection: false
  },
  high: {
    shadowMapSize: 4096,
    shadowCameraNear: 0.5,
    shadowCameraFar: 20,
    shadowBias: -0.0003,
    antialiasing: true,
    reflections: true,
    rimLights: true,
    metalness: 0.3,
    roughness: 0.2,
    lightIntensity: 3.5,
    floorReflection: true
  },
  ultra: {
    shadowMapSize: 4096,
    shadowCameraNear: 0.5,
    shadowCameraFar: 20,
    shadowBias: -0.0002,
    antialiasing: true,
    reflections: true,
    rimLights: true,
    metalness: 0.4,
    roughness: 0.15,
    lightIntensity: 4,
    floorReflection: true
  },
  hd: {
    shadowMapSize: 8192,
    shadowCameraNear: 0.5,
    shadowCameraFar: 20,
    shadowBias: -0.00005,
    antialiasing: true,
    reflections: true,
    rimLights: true,
    metalness: 0.9,
    roughness: 0.01,
    lightIntensity: 7,
    floorReflection: true
  }
};

function checkOrientation() {
  const warning = document.getElementById('orientation-warning');
  if (window.innerWidth > window.innerHeight) {
    warning.classList.remove('show');
  } else {
    warning.classList.add('show');
  }
}

window.addEventListener('resize', checkOrientation);
window.addEventListener('orientationchange', checkOrientation);
checkOrientation();

function updateCoinsDisplay() {
  const shopCoins = document.getElementById('shop-coins-amount');
  if (shopCoins) shopCoins.textContent = coins;
}

function createDotTexture(dotCount) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 512);
  
  ctx.fillStyle = '#000000';
  const dotRadius = 35;
  const positions = {
    1: [[256, 256]],
    2: [[160, 160], [352, 352]],
    3: [[160, 160], [256, 256], [352, 352]],
    4: [[160, 160], [352, 160], [160, 352], [352, 352]],
    5: [[160, 160], [352, 160], [256, 256], [160, 352], [352, 352]],
    6: [[160, 130], [352, 130], [160, 256], [352, 256], [160, 382], [352, 382]]
  };
  
  const dots = positions[dotCount];
  dots.forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
    ctx.fill();
  });
  
  return new THREE.CanvasTexture(canvas);
}

function createDiceGeometry() {
  const geometry = new THREE.BoxGeometry(1.5, 1.5, 1.5, 35, 35, 35);
  const positions = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  
  for (let i = 0; i < positions.count; i++) {
    vertex.fromBufferAttribute(positions, i);
    const dx = Math.abs(vertex.x);
    const dy = Math.abs(vertex.y);
    const dz = Math.abs(vertex.z);
    const cornerDist = Math.sqrt(dx*dx + dy*dy + dz*dz);
    
    if (cornerDist > 1.0) {
      const scale = 1.0 + (cornerDist - 1.0) * 0.25;
      vertex.normalize().multiplyScalar(scale);
    }
    positions.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function initShopPreviews() {
  document.querySelectorAll('.dice-preview').forEach(canvas => {
    const skinId = canvas.dataset.skin;
    const skin = diceSkins[skinId];
    
    const previewScene = new THREE.Scene();
    const previewCamera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
    previewCamera.position.set(2.5, 2, 3.5);
    previewCamera.lookAt(0, 0, 0);
    
    const previewRenderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    previewRenderer.setSize(180, 180);
    previewRenderer.setClearColor(0x000000, 0);
    
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    previewScene.add(ambientLight);
    
    const spotLight = new THREE.SpotLight(0xffffff, 2);
    spotLight.position.set(3, 5, 3);
    previewScene.add(spotLight);
    
    const pointLight1 = new THREE.PointLight(0x4488ff, 1, 15);
    pointLight1.position.set(-3, 3, 3);
    previewScene.add(pointLight1);
    
    const pointLight2 = new THREE.PointLight(0xff4488, 0.8, 15);
    pointLight2.position.set(3, 3, -3);
    previewScene.add(pointLight2);
    
    const geometry = createDiceGeometry();
    const materials = [
      new THREE.MeshStandardMaterial({ map: createDotTexture(3), color: skin.color, roughness: skin.roughness, metalness: skin.metalness }),
      new THREE.MeshStandardMaterial({ map: createDotTexture(4), color: skin.color, roughness: skin.roughness, metalness: skin.metalness }),
      new THREE.MeshStandardMaterial({ map: createDotTexture(1), color: skin.color, roughness: skin.roughness, metalness: skin.metalness }),
      new THREE.MeshStandardMaterial({ map: createDotTexture(6), color: skin.color, roughness: skin.roughness, metalness: skin.metalness }),
      new THREE.MeshStandardMaterial({ map: createDotTexture(2), color: skin.color, roughness: skin.roughness, metalness: skin.metalness }),
      new THREE.MeshStandardMaterial({ map: createDotTexture(5), color: skin.color, roughness: skin.roughness, metalness: skin.metalness })
    ];
    
    const previewDice = new THREE.Mesh(geometry, materials);
    previewScene.add(previewDice);
    
    shopScenes[skinId] = { scene: previewScene, camera: previewCamera, renderer: previewRenderer, dice: previewDice };
    
    function animatePreview() {
      requestAnimationFrame(animatePreview);
      previewDice.rotation.x += 0.008;
      previewDice.rotation.y += 0.012;
      previewRenderer.render(previewScene, previewCamera);
    }
    animatePreview();
  });
}

function initMenuScene() {
  const canvas = document.getElementById('menu-canvas');
  
  menuScene = new THREE.Scene();
  menuCamera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
  menuCamera.position.set(2, 1.5, 3);
  menuCamera.lookAt(0, 0, 0);
  
  menuRenderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  menuRenderer.setSize(200, 200);
  menuRenderer.setClearColor(0x000000, 0);
  
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
  menuScene.add(ambientLight);
  
  const spotLight = new THREE.SpotLight(0xffffff, 2);
  spotLight.position.set(2, 5, 2);
  menuScene.add(spotLight);
  
  const pointLight = new THREE.PointLight(0x4488ff, 1, 15);
  pointLight.position.set(-2, 3, 2);
  menuScene.add(pointLight);
  
  const geometry = createDiceGeometry();
  const settings = qualitySettings[graphicsQuality];
  const materials = [
    new THREE.MeshStandardMaterial({ map: createDotTexture(3), roughness: settings.roughness, metalness: settings.metalness }),
    new THREE.MeshStandardMaterial({ map: createDotTexture(4), roughness: settings.roughness, metalness: settings.metalness }),
    new THREE.MeshStandardMaterial({ map: createDotTexture(1), roughness: settings.roughness, metalness: settings.metalness }),
    new THREE.MeshStandardMaterial({ map: createDotTexture(6), roughness: settings.roughness, metalness: settings.metalness }),
    new THREE.MeshStandardMaterial({ map: createDotTexture(2), roughness: settings.roughness, metalness: settings.metalness }),
    new THREE.MeshStandardMaterial({ map: createDotTexture(5), roughness: settings.roughness, metalness: settings.metalness })
  ];
  
  menuDice = new THREE.Mesh(geometry, materials);
  menuDice.position.set(0, 0, 0);
  menuScene.add(menuDice);
  
  animateMenu();
}

function animateMenu() {
  requestAnimationFrame(animateMenu);
  
  if (menuDice) {
    menuDice.rotation.x += 0.005;
    menuDice.rotation.y += 0.008;
  }
  
  if (menuRenderer && menuScene && menuCamera) {
    menuRenderer.render(menuScene, menuCamera);
  }
}

function updateMenuDiceQuality() {
  if (!menuDice) return;
  
  const settings = qualitySettings[graphicsQuality];
  menuDice.material.forEach(mat => {
    mat.roughness = settings.roughness;
    mat.metalness = settings.metalness;
    mat.needsUpdate = true;
  });
}

initMenuScene();
updateCoinsDisplay();

document.getElementById('play-btn').addEventListener('click', function() {
  player1Name = document.getElementById('player1-input').value.trim() || 'Player 1';
  player2Name = document.getElementById('player2-input').value.trim() || 'Player 2';
  
  document.getElementById('player1-name').textContent = player1Name;
  document.getElementById('player2-name').textContent = player2Name;
  
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('game-screen').classList.add('active');
  document.getElementById('menu-btn').classList.add('show');
  
  if (!scene) {
    initGame();
  }
  resetGame();
  updateTurnUI();
});

document.getElementById('settings-btn').addEventListener('click', function() {
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('settings-screen').classList.remove('hidden');
});

document.getElementById('shop-btn').addEventListener('click', function() {
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('shop-screen').classList.remove('hidden');
  if (Object.keys(shopScenes).length === 0) {
    initShopPreviews();
  }
  updateShopUI();
});

document.getElementById('back-btn').addEventListener('click', function() {
  document.getElementById('settings-screen').classList.add('hidden');
  document.getElementById('main-menu').classList.remove('hidden');
});

document.getElementById('shop-back-btn').addEventListener('click', function() {
  document.getElementById('shop-screen').classList.add('hidden');
  document.getElementById('main-menu').classList.remove('hidden');
});

document.getElementById('menu-btn').addEventListener('click', function() {
  document.getElementById('game-screen').classList.remove('active');
  document.getElementById('menu-btn').classList.remove('show');
  document.getElementById('main-menu').classList.remove('hidden');
});

document.getElementById('command-input').addEventListener('keypress', function(e) {
  if (e.key === 'Enter') {
    const cmd = this.value.trim().toUpperCase();
    this.value = '';
    
    if (cmd === '/LUCK') {
      const player = Math.random() < 0.5 ? 1 : 2;
      if (player === 1) {
        player1Luck += 10;
        alert(`Player 1 received +10% Luck! Total: ${player1Luck}%`);
      } else {
        player2Luck += 10;
        alert(`Player 2 received +10% Luck! Total: ${player2Luck}%`);
      }
    } else if (cmd === '/COINS') {
      coins += 10000;
      updateCoinsDisplay();
      alert('Received 10,000 Coins!');
    }
  }
});

document.querySelectorAll('.graphics-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.graphics-btn').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    graphicsQuality = this.dataset.quality;
    
    updateMenuDiceQuality();
    
    if (scene) {
      updateGraphicsQuality();
    }
  });
});

function updateShopUI() {
  document.querySelectorAll('.shop-item').forEach(item => {
    const itemId = item.dataset.id;
    const buyBtn = item.querySelector('.buy-btn');
    
    if (ownedSkins.includes(itemId)) {
      buyBtn.textContent = 'OWNED';
      buyBtn.classList.add('owned');
      buyBtn.disabled = true;
    } else {
      const price = parseInt(buyBtn.dataset.price);
      buyBtn.disabled = coins < price;
    }
  });
}

document.querySelectorAll('.buy-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    const item = this.closest('.shop-item');
    const itemId = item.dataset.id;
    const skinId = this.dataset.skin;
    const price = parseInt(this.dataset.price);
    const luck = parseInt(this.dataset.luck);
    
    if (coins >= price && !ownedSkins.includes(itemId)) {
      coins -= price;
      ownedSkins.push(itemId);
      currentSkin = skinId;
      
      const player = Math.random() < 0.5 ? 1 : 2;
      if (player === 1) {
        player1Luck += luck;
      } else {
        player2Luck += luck;
      }
      
      updateCoinsDisplay();
      updateShopUI();
      
      if (dice) {
        applySkin();
      }
      
      alert(`Purchased! Player ${player} received +${luck}% Luck!`);
    }
  });
});

function applySkin() {
  if (!dice) return;
  
  const skin = diceSkins[currentSkin] || diceSkins.default;
  dice.material.forEach(mat => {
    mat.color.setHex(skin.color);
    mat.roughness = skin.roughness;
    mat.metalness = skin.metalness;
    mat.needsUpdate = true;
  });
}

function resetGame() {
  player1Health = 100;
  player2Health = 100;
  player1LastRoll = 0;
  player2LastRoll = 0;
  currentTurn = 1;
  isRolling = false;
  hasSettled = false;
  
  updateHealthBar(1, 100);
  updateHealthBar(2, 100);
  document.getElementById('player1-roll').textContent = 'Last roll: -';
  document.getElementById('player2-roll').textContent = 'Last roll: -';
  document.getElementById('roll-btn').disabled = false;
  
  const messageEl = document.getElementById('game-message');
  messageEl.classList.remove('show');
  
  if (dice) {
    dice.position.set(0, 0.6, 0);
    dice.rotation.set(0, 0, 0);
  }
}

function initGame() {
  const canvas = document.getElementById('game-canvas');
  
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 6, 10);
  camera.lookAt(0, 0, 0);
  
  const settings = qualitySettings[graphicsQuality];
  renderer = new THREE.WebGLRenderer({ 
    canvas: canvas, 
    antialias: settings.antialiasing 
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  
  const ambientLight = new THREE.AmbientLight(0x303030, 0.5);
  scene.add(ambientLight);
  
  light = new THREE.SpotLight(0xffffff, settings.lightIntensity);
  light.position.set(0, 10, 0);
  light.castShadow = true;
  light.shadow.mapSize.width = settings.shadowMapSize;
  light.shadow.mapSize.height = settings.shadowMapSize;
  light.shadow.camera.near = settings.shadowCameraNear;
  light.shadow.camera.far = settings.shadowCameraFar;
  light.shadow.bias = settings.shadowBias;
  light.angle = Math.PI / 4;
  light.penumbra = 0.3;
  light.distance = 25;
  scene.add(light);
  
  if (settings.rimLights) {
    rimLight1 = new THREE.PointLight(0x4488ff, 1.5, 30);
    rimLight1.position.set(10, 10, 10);
    scene.add(rimLight1);
    
    rimLight2 = new THREE.PointLight(0xff4488, 1.3, 30);
    rimLight2.position.set(-10, 10, -10);
    scene.add(rimLight2);
    
    rimLight3 = new THREE.PointLight(0x88ff44, 1, 25);
    rimLight3.position.set(10, 6, -10);
    scene.add(rimLight3);
    
    rimLight4 = new THREE.PointLight(0xff8844, 1, 25);
    rimLight4.position.set(-10, 6, 10);
    scene.add(rimLight4);
  }
  
  const floorGeometry = new THREE.PlaneGeometry(40, 40);
  const floorMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x1a6b3e,
    roughness: settings.floorReflection ? 0.1 : 0.5,
    metalness: settings.floorReflection ? 0.6 : 0.2,
    envMapIntensity: settings.floorReflection ? 2 : 0
  });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  
  createRealisticDice();
  applySkin();
  
  window.addEventListener('resize', onWindowResize);
  
  animate();
}

function updateGraphicsQuality() {
  const settings = qualitySettings[graphicsQuality];
  
  renderer.shadowMap.enabled = true;
  light.shadow.mapSize.width = settings.shadowMapSize;
  light.shadow.mapSize.height = settings.shadowMapSize;
  light.shadow.camera.near = settings.shadowCameraNear;
  light.shadow.camera.far = settings.shadowCameraFar;
  light.shadow.bias = settings.shadowBias;
  light.intensity = settings.lightIntensity;
  
  if (settings.rimLights && !rimLight1) {
    rimLight1 = new THREE.PointLight(0x4488ff, 1.5, 30);
    rimLight1.position.set(10, 10, 10);
    scene.add(rimLight1);
    
    rimLight2 = new THREE.PointLight(0xff4488, 1.3, 30);
    rimLight2.position.set(-10, 10, -10);
    scene.add(rimLight2);
    
    rimLight3 = new THREE.PointLight(0x88ff44, 1, 25);
    rimLight3.position.set(10, 6, -10);
    scene.add(rimLight3);
    
    rimLight4 = new THREE.PointLight(0xff8844, 1, 25);
    rimLight4.position.set(-10, 6, 10);
    scene.add(rimLight4);
  } else if (!settings.rimLights && rimLight1) {
    scene.remove(rimLight1);
    scene.remove(rimLight2);
    scene.remove(rimLight3);
    scene.remove(rimLight4);
    rimLight1 = null;
    rimLight2 = null;
    rimLight3 = null;
    rimLight4 = null;
  }
  
  scene.traverse(obj => {
    if (obj.isMesh && obj !== dice) {
      if (obj.material.color && obj.material.color.getHex() === 0x1a6b3e) {
        obj.material.roughness = settings.floorReflection ? 0.1 : 0.5;
        obj.material.metalness = settings.floorReflection ? 0.6 : 0.2;
        obj.material.envMapIntensity = settings.floorReflection ? 2 : 0;
        obj.material.needsUpdate = true;
      }
    }
  });
  
  if (dice) {
    dice.material.forEach(mat => {
      const baseMat = mat;
      baseMat.envMapIntensity = settings.reflections ? 2 : 0;
      baseMat.needsUpdate = true;
    });
  }
  
  applySkin();
}

function createRealisticDice() {
  const settings = qualitySettings[graphicsQuality];
  
  const geometry = new THREE.BoxGeometry(1.2, 1.2, 1.2, 35, 35, 35);
  const positions = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  
  for (let i = 0; i < positions.count; i++) {
    vertex.fromBufferAttribute(positions, i);
    const dx = Math.abs(vertex.x);
    const dy = Math.abs(vertex.y);
    const dz = Math.abs(vertex.z);
    const cornerDist = Math.sqrt(dx*dx + dy*dy + dz*dz);
    
    if (cornerDist > 0.8) {
      const scale = 0.8 + (cornerDist - 0.8) * 0.25;
      vertex.normalize().multiplyScalar(scale);
    }
    
    positions.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  geometry.computeVertexNormals();
  const materials = [
    new THREE.MeshStandardMaterial({ map: createDotTexture(3), roughness: settings.roughness, metalness: settings.metalness, envMapIntensity: settings.reflections ? 2 : 0 }),
    new THREE.MeshStandardMaterial({ map: createDotTexture(4), roughness: settings.roughness, metalness: settings.metalness, envMapIntensity: settings.reflections ? 2 : 0 }),
    new THREE.MeshStandardMaterial({ map: createDotTexture(1), roughness: settings.roughness, metalness: settings.metalness, envMapIntensity: settings.reflections ? 2 : 0 }),
    new THREE.MeshStandardMaterial({ map: createDotTexture(6), roughness: settings.roughness, metalness: settings.metalness, envMapIntensity: settings.reflections ? 2 : 0 }),
    new THREE.MeshStandardMaterial({ map: createDotTexture(2), roughness: settings.roughness, metalness: settings.metalness, envMapIntensity: settings.reflections ? 2 : 0 }),
    new THREE.MeshStandardMaterial({ map: createDotTexture(5), roughness: settings.roughness, metalness: settings.metalness, envMapIntensity: settings.reflections ? 2 : 0 })
  ];
  dice = new THREE.Mesh(geometry, materials);
  dice.position.set(0, 0.6, 0);
  dice.castShadow = true;
  dice.receiveShadow = true;
  scene.add(dice);
}

function getDiceTopFace() {
  const upVector = new THREE.Vector3(0, 1, 0);
  const rotationMatrix = new THREE.Matrix4().extractRotation(dice.matrix);
  const faces = [
    { normal: new THREE.Vector3(1, 0, 0), value: 3 },
    { normal: new THREE.Vector3(-1, 0, 0), value: 4 },
    { normal: new THREE.Vector3(0, 1, 0), value: 1 },
    { normal: new THREE.Vector3(0, -1, 0), value: 6 },
    { normal: new THREE.Vector3(0, 0, 1), value: 2 },
    { normal: new THREE.Vector3(0, 0, -1), value: 5 }
  ];
  let topFace = 1;
  let maxDot = -1;
  faces.forEach(face => {
    const rotatedNormal = face.normal.clone().applyMatrix4(rotationMatrix);
    const dot = rotatedNormal.dot(upVector);
    if (dot > maxDot) {
      maxDot = dot;
      topFace = face.value;
    }
  });
  return topFace;
}

function applyLuck(roll, player) {
  const luck = player === 1 ? player1Luck : player2Luck;
  if (luck > 0 && Math.random() * 100 < luck) {
    return Math.min(6, roll + 1);
  }
  return roll;
}

function rollDice() {
  if (isRolling) return;
  isRolling = true;
  hasSettled = false;
  document.getElementById('roll-btn').disabled = true;
  dice.position.set(0, 6, 0);
  diceVelocity.set((Math.random() - 0.5) * 0.25, -0.3, (Math.random() - 0.5) * 0.25);
  diceAngularVelocity.set((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7);
}

function finishRoll(result) {
  isRolling = false;
  hasSettled = true;
  result = applyLuck(result, currentTurn);
  if (currentTurn === 1) {
    player1LastRoll = result;
    document.getElementById('player1-roll').textContent = `Last roll: ${result}`;
  } else {
    player2LastRoll = result;
    document.getElementById('player2-roll').textContent = `Last roll: ${result}`;
  }
  showMessage(`${currentTurn === 1 ? player1Name : player2Name} rolled ${result}!`);
  setTimeout(() => {
    if (player1LastRoll > 0 && player2LastRoll > 0) {
      if (player1LastRoll > player2LastRoll) {
        player2Health = Math.max(0, player2Health - 10);
        updateHealthBar(2, player2Health);
        showMessage(`${player1Name} wins! ${player2Name} takes 10 damage!`);
      } else if (player2LastRoll > player1LastRoll) {
        player1Health = Math.max(0, player1Health - 10);
        updateHealthBar(1, player1Health);
        showMessage(`${player2Name} wins! ${player1Name} takes 10 damage!`);
      } else {
        showMessage(`Tie! No damage!`);
      }
      setTimeout(() => {
        if (player1Health <= 0) {
          showMessage(`${player2Name} WINS THE BATTLE! 🏆`, true);
          document.getElementById('roll-btn').disabled = true;
          return;
        } else if (player2Health <= 0) {
          showMessage(`${player1Name} WINS THE BATTLE! 🏆`, true);
          document.getElementById('roll-btn').disabled = true;
          return;
}
        player1LastRoll = 0;
        player2LastRoll = 0;
        currentTurn = 1;
        document.getElementById('player1-roll').textContent = `Last roll: -`;
        document.getElementById('player2-roll').textContent = `Last roll: -`;
        updateTurnUI();
        document.getElementById('roll-btn').disabled = false;
      }, 2500);
    } else {
      currentTurn = currentTurn === 1 ? 2 : 1;
      updateTurnUI();
      document.getElementById('roll-btn').disabled = false;
    }
  }, 2000);
}

function updateHealthBar(player, health) {
  const healthBar = document.getElementById(`player${player}-health`);
  const percentage = (health / 100) * 100;
  healthBar.style.width = percentage + '%';
  healthBar.textContent = health;
  healthBar.classList.remove('low', 'critical');
  if (health <= 30) {
    healthBar.classList.add('critical');
  } else if (health <= 50) {
    healthBar.classList.add('low');
  }
}

function updateTurnUI() {
  document.getElementById('player1-ui').classList.remove('active');
  document.getElementById('player2-ui').classList.remove('active');
  document.getElementById(`player${currentTurn}-ui`).classList.add('active');
}

function showMessage(text, permanent = false) {
  const messageEl = document.getElementById('game-message');
  messageEl.textContent = text;
  messageEl.classList.add('show');
  if (!permanent) {
    setTimeout(() => {
      messageEl.classList.remove('show');
    }, 2000);
  }
}

function animate() {
  requestAnimationFrame(animate);
  if (isRolling) {
    dice.rotation.x += diceAngularVelocity.x;
    dice.rotation.y += diceAngularVelocity.y;
    dice.rotation.z += diceAngularVelocity.z;
    dice.position.x += diceVelocity.x;
    dice.position.y += diceVelocity.y;
    dice.position.z += diceVelocity.z;
    diceVelocity.y -= 0.015;
    if (dice.position.y <= 0.6) {
      dice.position.y = 0.6;
      if (Math.abs(diceVelocity.y) > 0.025) {
        diceVelocity.y = -diceVelocity.y * 0.5;
        diceAngularVelocity.multiplyScalar(0.7);
      } else {
        diceVelocity.y = 0;
      }
    }
    diceVelocity.x *= 0.95;
    diceVelocity.z *= 0.95;
    diceAngularVelocity.multiplyScalar(0.96);
    const totalVelocity = diceVelocity.length() + diceAngularVelocity.length();
    if (!hasSettled && totalVelocity < 0.05 && dice.position.y <= 0.61) {
      const result = getDiceTopFace();
      finishRoll(result);
    }
  }
  light.position.x = dice.position.x;
  light.position.z = dice.position.z;
  light.target.position.copy(dice.position);
  light.target.updateMatrixWorld();
  renderer.render(scene, camera);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

document.getElementById('roll-btn').addEventListener('click', rollDice);          