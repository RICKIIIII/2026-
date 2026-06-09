let video;
let handPose;
let hands = [];
let fishes = [];
let trashes = [];
let tires = []; // 新增：大型垃圾(廢棄輪胎)陣列
let jellyfishes = []; // 新增：水母陣列
let bubbles = []; // 新增：用來存放泡沫特效的陣列
let score = 0;
let bgBubbles = []; // 新增：背景不斷上浮的泡泡
let seaweeds = [];  // 新增：海草
let corals = [];    // 新增：珊瑚
let shells = [];    // 新增：貝殼
let lightReflections = []; // 新增：水面波光陣列
let modelLoaded = false; // 新增：用來判斷 AI 模型是否載入完成
let timeLeft = 60; // 新增：倒數 60 秒計時器
let lastTime = 0;  // 新增：用來記錄時間的變數
let scoreShakeTimer = 0; // 新增：用來控制記分板受傷震動的計時器
let gameOver = false;    // 新增：用來記錄遊戲是否結束狀態
let gameStarted = false; // 新增：記錄遊戲是否已經開始

function setup() {
  createCanvas(960, 720); // 放大畫布尺寸
  
  // 開啟電腦攝影機 (移除 {flipped:true} 寫法以確保相容舊版 p5.js)
  video = createCapture(VIDEO, function() {
    console.log("攝影機請求已發出 / 成功開啟！");
  });
  video.size(960, 720); // 配合畫布放大視訊尺寸
  video.hide(); // 隱藏預設的 HTML 視訊元素，我們只在 canvas 繪製需要的部分
  
  // 改在 setup 載入模型，避免卡住整個網頁。載入完成後會呼叫 modelReady
  handPose = ml5.handPose({ flipped: true }, modelReady);

  // 隨機產生 8 隻魚
  for (let i = 0; i < 8; i++) {
    fishes.push(new Fish());
  }

  // 隨機產生 15 個垃圾
  for (let i = 0; i < 15; i++) {
    trashes.push(new Trash());
  }

  // 隨機產生 2 個大型垃圾(廢棄輪胎)
  for (let i = 0; i < 2; i++) {
    tires.push(new Tire());
  }

  // 隨機產生 3 隻水母
  for (let i = 0; i < 3; i++) {
    jellyfishes.push(new Jellyfish());
  }

  // 產生背景泡泡
  for (let i = 0; i < 30; i++) {
    bgBubbles.push({ x: random(width), y: random(height), size: random(5, 15), speedY: random(0.5, 2) });
  }
  // 產生海草
  let seaweedColors = ['#069e2d', '#058e3f', '#04773b', '#036016', '#03440c'];
  for (let i = 0; i < 8; i++) {
    let swColor = color(random(seaweedColors));
    swColor.setAlpha(200); // 設定半透明度
    seaweeds.push({ x: random(50, width - 50), h: random(100, 250), color: swColor });
  }
  // 產生珊瑚
  let coralColors = ['#e76f51', '#f4a261', '#e07a5f', '#f2cc8f', '#f8ad9d'];
  for (let i = 0; i < 6; i++) {
    let cColor = color(random(coralColors));
    cColor.setAlpha(220); // 讓珊瑚稍微有些通透感
    corals.push({ x: random(50, width - 50), h: random(60, 120), color: cColor });
  }
  // 產生貝殼
  let shellColors = ['#fefae0', '#fae1dd', '#fdf0d5', '#fff1e6', '#fde2e4'];
  for (let i = 0; i < 10; i++) {
    let sColor = color(random(shellColors));
    sColor.setAlpha(230);
    shells.push({ x: random(20, width - 20), y: random(height - 50, height - 10), size: random(15, 30), color: sColor });
  }

  // 產生水面波光
  for (let i = 0; i < 30; i++) {
    lightReflections.push({
      x: random(width),
      y: random(height * 0.5), // 集中在水面上半部
      w: random(60, 150),      // 波光的寬度
      offset: random(TWO_PI),  // 用來讓閃爍時間錯開的隨機變數
      speed: random(0.02, 0.05)// 閃爍的速度
    });
  }
}

// 當模型成功從網路下載並載入完成時，會自動執行這個函式
function modelReady() {
  console.log("手部辨識模型已載入！");
  modelLoaded = true; // 標記模型已載入
  // 啟動手部辨識，開始偵測視訊畫面中的手
  handPose.detectStart(video, gotHands);
}

function gotHands(results) {
  hands = results;
}

function draw() {
  // === 新增：偵測是否直接用 file:/// 開啟網頁 ===
  if (window.location.protocol === 'file:') {
    background(200, 50, 50);
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(24);
    text("⚠️ 錯誤：瀏覽器阻擋了攝影機 ⚠️\n\n因為您是直接點開網頁 (網址為 file:///)\n基於安全政策，瀏覽器會強制封鎖攝影機！\n\n請改用 VS Code 的「Live Server」開啟，\n或將程式碼貼到 p5.js Web Editor 測試。", width / 2, height / 2);
    return; // 終止後續繪製
  }

  // === 新增：偵測是否在非安全環境 (例如 http://192.168.x.x) ===
  if (!window.isSecureContext) {
    background(200, 150, 50);
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(20);
    text("⚠️ 錯誤：非安全連線 (瀏覽器強制封鎖攝影機) ⚠️\n\n目前的網址不是 localhost，因此無法使用影像辨識。\n請確認您上方網址列使用的是 http://127.0.0.1:5500\n請勿使用區域網路 IP (如 192.168.x.x)。", width / 2, height / 2);
    return; // 終止後續繪製
  }

  // 1. 把攝影機畫面畫在最底層，並利用座標變換將它「水平翻轉」(像照鏡子)
  push();
  translate(width, 0);
  scale(-1, 1);
  image(video, 0, 0, width, height);
  pop();

  // 2. 疊加一層半透明的深藍色，做出「在海底」的視覺效果 (#014f86)
  let seaColor = color('#014f86');
  seaColor.setAlpha(200);
  fill(seaColor);
  rect(0, 0, width, height);

  // === 新增：繪製豐富的海底背景細節 ===
  drawBackgroundDetails();

  // 3. 如果 AI 模型還沒準備好，就在畫面上顯示等待提示，並暫停後續的繪製
  if (!modelLoaded) {
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(24);
    text("正在等待攝影機權限與載入 AI 模型...", width / 2, height / 2);
    lastTime = millis(); // 確保模型載入完成後，才開始真正倒數
    return;
  }

  // === 新增：如果遊戲尚未開始，顯示標題畫面 ===
  if (!gameStarted) {
    drawStartScreen();
    lastTime = millis(); // 確保開始前不倒數
    return;
  }

  // === 新增：每經過 1000 毫秒 (1秒) 就把剩餘時間減 1 ===
  if (millis() - lastTime >= 1000) {
    timeLeft--;
    lastTime = millis();
  }

  // 讓所有的魚游動並顯示
  for (let fish of fishes) {
    fish.update();
    fish.show();
  }

  // 讓所有的水母游動並顯示
  for (let jf of jellyfishes) {
    jf.update();
    jf.show();
  }

  // 讓所有的垃圾漂浮並顯示 (使用倒序迴圈以方便在碰到時做刪除)
  for (let i = trashes.length - 1; i >= 0; i--) {
    let trash = trashes[i];
    trash.update();
    trash.show();
  }

  // 更新與顯示泡沫特效
  for (let i = bubbles.length - 1; i >= 0; i--) {
    let b = bubbles[i];
    b.update();
    b.show();
    if (b.alpha <= 0) {
      bubbles.splice(i, 1); // 如果泡沫完全透明了就從陣列移除
    }
  }

  // 預設所有大型垃圾為未觸碰狀態
  for (let tire of tires) {
    tire.isHovered = false;
  }

  // 手部辨識與碰撞偵測邏輯
  if (hands.length > 0) {
    let hand = hands[0]; // 取得偵測到的第一隻手
    
    // 將所有辨識到的手指關節點畫得低調一點，以免搶走特效風采
    for (let j = 0; j < hand.keypoints.length; j++) {
      let keypoint = hand.keypoints[j];
      fill(255, 255, 255, 80); // 改為白色半透明小圓點
      noStroke();
      circle(keypoint.x, keypoint.y, 6);
    }

    // 取得食指指尖 (index_finger_tip) 的 X 和 Y 座標
    let indexFinger = hand.index_finger_tip;
    let px = indexFinger.x;
    let py = indexFinger.y;

    // === 新增：指尖發光魔法特效 ===
    let magicColor = color('#ffd670'); // 金黃色魔法光暈

    // 定義一個畫魔法光暈的輔助函式
    let drawMagicGlow = (x, y) => {
      noStroke();
      // 1. 畫多層半透明漸層圓圈，做出發光感 (Glow)
      for (let r = 60; r > 0; r -= 10) {
        let alpha = map(r, 0, 60, 0, 150);
        fill(red(magicColor), green(magicColor), blue(magicColor), alpha);
        circle(x, y, r + sin(frameCount * 0.1) * 5); // 光暈會輕微呼吸縮放
      }
      // 2. 中心亮點
      fill(255, 255, 255, 250);
      circle(x, y, 12);
      
      // 3. 畫幾顆環繞的小光點 (Orbiting Sparkles)
      for(let i = 0; i < 3; i++) {
        let angle = frameCount * 0.08 + (i * TWO_PI / 3); // 旋轉角度
        let orbitR = 25 + sin(frameCount * 0.15) * 5;     // 環繞半徑也會縮放
        fill(magicColor);
        circle(x + cos(angle) * orbitR, y + sin(angle) * orbitR, 6);
      }
    };

    // 套用魔法特效到食指
    drawMagicGlow(px, py);
    // ============================

    // 檢查指尖座標是否與垃圾發生碰撞
    for (let i = trashes.length - 1; i >= 0; i--) {
      let trash = trashes[i];
      // 計算手指與垃圾中心的距離
      let d = dist(px, py, trash.x, trash.y);
      // 如果手指碰到垃圾
      if (d < trash.size / 2 + 15) {
        // 在垃圾的位置產生 10 個泡沫
        for (let b = 0; b < 10; b++) {
          bubbles.push(new Bubble(trash.x, trash.y));
        }
        trashes.splice(i, 1); // 將該垃圾從陣列中移除
        score += 3;           // 清除垃圾加 3 分
      }
    }

    // 檢查指尖座標是否與魚類發生碰撞
    for (let i = fishes.length - 1; i >= 0; i--) {
      let fish = fishes[i];
      let d = dist(px, py, fish.x, fish.y);
      // 如果手指碰到魚，且魚目前不在受傷狀態 (給予短暫無敵時間，避免連續扣分)
      if (d < fish.size / 2 + 15 && fish.hitTimer === 0) {
        // 產生少許泡沫當作驚嚇特效
        for (let b = 0; b < 5; b++) {
          bubbles.push(new Bubble(fish.x, fish.y));
        }
        fish.hitTimer = 30;       // 設定魚受傷狀態持續 30 個 frame (約 0.5 秒)
        scoreShakeTimer = 30;     // 設定記分板震動與閃紅持續 30 個 frame
        score -= 1;               // 碰到魚扣 1 分
      }
    }
    
    // 檢查指尖座標是否與水母發生碰撞
    for (let i = jellyfishes.length - 1; i >= 0; i--) {
      let jf = jellyfishes[i];
      let d = dist(px, py, jf.x, jf.y);
      // 如果手指碰到水母，扣更多分數
      if (d < jf.size / 2 + 15 && jf.hitTimer === 0) {
        for (let b = 0; b < 8; b++) {
          bubbles.push(new Bubble(jf.x, jf.y)); // 驚嚇泡沫
        }
        jf.hitTimer = 30;         // 給予受傷無敵時間
        scoreShakeTimer = 30;     // 記分板震動
        score -= 5;               // 碰到水母扣 5 分！
      }
    }

    // 檢查指尖座標是否與大型垃圾(輪胎)發生碰撞
    for (let tire of tires) {
      let d = dist(px, py, tire.x, tire.y);
      // 如果指尖在輪胎範圍內，設定為被觸碰
      if (d < tire.size / 2 + 20) {
        tire.isHovered = true;
      }
    }
  } // === 手部辨識結束 ===

  // 處理大型垃圾(輪胎)的更新、顯示與清除邏輯
  for (let i = tires.length - 1; i >= 0; i--) {
    let tire = tires[i];
    
    // 如果被摸到，進度增加；否則進度快速倒退
    if (tire.isHovered) {
      tire.hoverTime++;
    } else {
      if (tire.hoverTime > 0) tire.hoverTime -= 2;
    }
    
    tire.update();
    tire.show();
    
    // 如果停留滿 120 幀 (約 2 秒)
    if (tire.hoverTime >= 120) {
      for (let b = 0; b < 25; b++) {
        bubbles.push(new Bubble(tire.x, tire.y)); // 產生大量泡沫
      }
      tires.splice(i, 1);
      score += 10; // 清除大型垃圾獲得高分 10 分
    }
  }

  // 顯示上方記分板與計時器
  push(); // 儲存目前的座標狀態
  let scoreColor = color(255); // 預設文字顏色為白色
  // 處理碰到魚時的記分板震動與閃爍特效
  if (scoreShakeTimer > 0) {
    translate(random(-5, 5), random(-5, 5)); // 記分板隨機抖動
    if (scoreShakeTimer % 6 < 3) {
      scoreColor = color(255, 50, 50); // 每隔幾幀切換成紅色閃爍
    }
    scoreShakeTimer--;
  }

  // 替 UI 加上高質感的「毛玻璃」陰影與微光邊框
  drawingContext.shadowBlur = 15;
  drawingContext.shadowColor = color(0, 150);
  fill(0, 0, 0, 120);
  stroke(255, 255, 255, 60); // 邊緣高光
  strokeWeight(1.5);
  rect(width / 2 - 150, 10, 300, 50, 15);
  drawingContext.shadowBlur = 0; // 畫完記得重置陰影
  
  noStroke();
  fill(scoreColor); // 使用動態決定的文字顏色
  textSize(24);
  textAlign(CENTER, CENTER);
  text(`分數: ${score} | 剩餘時間: ${timeLeft}s`, width / 2, 35);
  pop(); // 恢復座標狀態
  
  // === 新增：如果時間到了，顯示遊戲結束訊息 ===
  if (timeLeft <= 0) {
    drawGameOver("時間到！", `最終成績: ${score} 分`, color(255, 100, 100));
    return;
  }

  // 如果垃圾與大型垃圾全部清空了，顯示過關訊息
  if (trashes.length === 0 && tires.length === 0) {
    drawGameOver("海洋感謝你！", `最終成績: ${score} 分 (剩餘 ${timeLeft} 秒)`, color(100, 255, 100));
    return;
  }
}

// --- 繪製海底背景細節 ---
function drawBackgroundDetails() {
  // 0. 繪製從上方灑落的光束 (God Rays)
  noStroke();
  for (let i = 0; i < 5; i++) {
    let alpha = 10 + sin(frameCount * 0.02 + i) * 10; // 光線透明度變化
    fill(255, 255, 255, alpha);
    beginShape();
    vertex(i * 250 - 100, 0);
    vertex(i * 250 + 100, 0);
    let bottomX1 = i * 250 - 50 + sin(frameCount * 0.01 + i) * 150;
    let bottomX2 = i * 250 + 250 + sin(frameCount * 0.015 + i) * 150;
    vertex(bottomX2, height);
    vertex(bottomX1, height);
    endShape(CLOSE);
  }

  // 0.5 繪製波光粼粼的水面反光 (Caustics)
  for (let lr of lightReflections) {
    let alpha = 15 + sin(frameCount * lr.speed + lr.offset) * 15;
    fill(255, 255, 255, alpha);
    let w = lr.w + sin(frameCount * lr.speed + lr.offset) * 20; // 寬度微微縮放
    ellipse(lr.x, lr.y, w, 6);
  }

  // 1. 繪製後方深色沙丘 (增加層次與陰影)
  drawingContext.shadowBlur = 15;
  drawingContext.shadowColor = color(0, 100);
  fill(160, 130, 100, 255); 
  noStroke();
  beginShape();
  vertex(0, height);
  for (let x = 0; x <= width + 50; x += 50) {
    vertex(x, height - 90 + sin(x * 0.015) * 20);
  }
  vertex(width, height);
  endShape(CLOSE);
  drawingContext.shadowBlur = 0;

  // 2. 繪製背景不斷往上漂的泡泡
  fill(255, 255, 255, 100);
  noStroke();
  for (let b of bgBubbles) {
    b.y -= b.speedY;
    b.x += sin(frameCount * 0.02 + b.y) * 0.5; // 隨水流左右飄動
    circle(b.x, b.y, b.size);
    if (b.y < -20) { // 飄出畫面後從底部重生
      b.y = height + 20;
      b.x = random(width);
    }
  }

  // 3. 繪製珊瑚 (增加邊框、斑點細節與立體感)
  strokeJoin(ROUND);
  strokeCap(ROUND);
  for (let c of corals) {
    let baseColor = c.color;
    let shadowCol = color(red(baseColor)*0.6, green(baseColor)*0.6, blue(baseColor)*0.6);
    
    drawingContext.shadowBlur = 15;
    drawingContext.shadowColor = color(0, 80);
    
    // 畫底層陰影/粗輪廓 (深色)
    stroke(shadowCol);
    strokeWeight(18);
    noFill();
    line(c.x, height - 30, c.x - 10, height - 30 - c.h);
    line(c.x - 5, height - 30 - c.h * 0.4, c.x - 30, height - 30 - c.h * 0.7);
    line(c.x - 8, height - 30 - c.h * 0.6, c.x + 20, height - 30 - c.h * 0.85);
    drawingContext.shadowBlur = 0;
    
    // 畫表層亮面 (亮色)
    stroke(baseColor);
    strokeWeight(10);
    line(c.x, height - 30, c.x - 10, height - 30 - c.h);
    line(c.x - 5, height - 30 - c.h * 0.4, c.x - 30, height - 30 - c.h * 0.7);
    line(c.x - 8, height - 30 - c.h * 0.6, c.x + 20, height - 30 - c.h * 0.85);
    
    // 畫珊瑚上的小細節(孔洞斑點)
    noStroke();
    fill(255, 255, 255, 90);
    circle(c.x - 5, height - 30 - c.h * 0.3, 5);
    circle(c.x - 20, height - 30 - c.h * 0.6, 4);
    circle(c.x + 8, height - 30 - c.h * 0.7, 6);
  }

  // 4. 繪製海草 (改為充滿生機的葉片狀，消除蚯蚓感)
  for (let s of seaweeds) {
    let baseColor = s.color;
    let lightColor = color(red(baseColor)*1.3, green(baseColor)*1.3, blue(baseColor)*1.3, alpha(baseColor));
    
    drawingContext.shadowBlur = 10;
    drawingContext.shadowColor = color(0, 80);
    
    // 畫海草主體 (有機多邊形，底部寬、頂部尖)
    fill(baseColor);
    noStroke();
    beginShape();
    // 右半邊邊緣向上
    for (let i = 0; i <= s.h; i += 15) {
      let wave = sin(frameCount * 0.04 + s.x + i * 0.05) * (i * 0.15);
      // 越往上越細 (tapering)，並加入邊緣不規則的扭動感 (ruffled edges)
      let leafWidth = map(i, 0, s.h, 22, 2) + sin(frameCount * 0.06 + i * 0.1) * 6;
      vertex(s.x + wave + leafWidth, height - 30 - i);
    }
    // 頂端尖刺
    let topWave = sin(frameCount * 0.04 + s.x + s.h * 0.05) * (s.h * 0.15);
    vertex(s.x + topWave, height - 30 - s.h - 15);
    
    // 左半邊邊緣向下
    for (let i = s.h; i >= 0; i -= 15) {
      let wave = sin(frameCount * 0.04 + s.x + i * 0.05) * (i * 0.15);
      let leafWidth = map(i, 0, s.h, 22, 2) + sin(frameCount * 0.06 + i * 0.1) * 6;
      vertex(s.x + wave - leafWidth, height - 30 - i);
    }
    endShape();
    drawingContext.shadowBlur = 0;
    
    // 海草中間的亮色葉脈 (細緻的曲線)
    noFill();
    stroke(lightColor);
    strokeWeight(2.5);
    beginShape();
    for (let i = 0; i <= s.h * 0.9; i += 20) {
      let wave = sin(frameCount * 0.04 + s.x + i * 0.05) * (i * 0.15);
      vertex(s.x + wave, height - 30 - i);
    }
    endShape();
  }

  // 1.5 繪製前方淺色沙丘 (將珊瑚海草夾在中間，產生前後景深)
  drawingContext.shadowBlur = 15;
  drawingContext.shadowColor = color(0, 100);
  fill(210, 180, 140, 255);
  noStroke();
  beginShape();
  vertex(0, height);
  for (let x = 0; x <= width + 50; x += 50) {
    vertex(x, height - 50 + sin(x * 0.02 + 100) * 25);
  }
  vertex(width, height);
  endShape(CLOSE);
  drawingContext.shadowBlur = 0;

  // 5. 繪製貝殼 (加上陰影、立體高光與厚度)
  for (let sh of shells) {
    drawingContext.shadowBlur = 10;
    drawingContext.shadowColor = color(0, 100);
    
    // 貝殼主體
    fill(sh.color); // 貝殼質感色
    stroke(120, 100, 80, 150);
    strokeWeight(2);
    arc(sh.x, sh.y, sh.size, sh.size - 5, PI, TWO_PI);
    drawingContext.shadowBlur = 0;
    
    // 貝殼上的立體紋路 (亮暗雙線)
    for(let a = PI + 0.2; a < TWO_PI - 0.2; a += 0.3) {
       stroke(255, 200); // 亮邊反光
       strokeWeight(2);
       line(sh.x, sh.y, sh.x + cos(a)*sh.size/2, sh.y + sin(a)*(sh.size-5)/2);
       
       stroke(120, 100, 80, 100); // 暗部陰影
       strokeWeight(1.5);
       line(sh.x+2, sh.y, sh.x+2 + cos(a)*sh.size/2, sh.y + sin(a)*(sh.size-5)/2);
    }
    
    // 底部連接處的厚度
    fill(200, 180, 160, 200);
    noStroke();
    ellipse(sh.x, sh.y, sh.size * 0.4, 8);
  }
}

// --- 標題畫面與教學邏輯 ---
function drawStartScreen() {
  push();
  // 畫出半透明黑色遮罩
  fill(0, 0, 0, 160);
  noStroke();
  rect(0, 0, width, height);

  // 標題對話框底板 (帶有發光與毛玻璃質感)
  drawingContext.shadowBlur = 20;
  drawingContext.shadowColor = color(0, 150);
  fill(20, 50, 80, 220);
  stroke(100, 200, 255, 150);
  strokeWeight(2);
  rectMode(CENTER);
  rect(width / 2, height / 2, 720, 500, 20);
  drawingContext.shadowBlur = 0;

  // 標題
  textAlign(CENTER, CENTER);
  textSize(48);
  fill(150, 230, 255);
  text("🌊 守護蔚藍：海洋環保大作戰 🌊", width / 2, height / 2 - 180);
  
  // 規則區塊
  textSize(24);
  fill(255, 220, 100);
  text("【 遊戲規則 】", width / 2, height / 2 - 100);
  textSize(20);
  fill(240);
  text("利用食指上的魔法光暈碰觸並消除海洋垃圾！\n小心避開魚類與水母，碰觸會扣分。\n大型廢棄輪胎需要手指「持續停留 2 秒」才能清除。", width / 2, height / 2 - 40);

  // 教學意義區塊
  textSize(24);
  fill(100, 255, 150);
  text("【 拯救海洋 】", width / 2, height / 2 + 50);
  textSize(20);
  fill(240);
  text("每年有成千上萬噸的塑膠流入大海，危害著美麗的海洋生物。\n透過遊戲我們學會清理，但在現實中，\n請從「減少一次性塑膠」做起，一起守護蔚藍大海！", width / 2, height / 2 + 110);

  // 閃爍的開始提示
  if (frameCount % 60 < 30) {
    textSize(28);
    fill(255, 150, 150);
    text(">> 點擊畫面開始遊戲 <<", width / 2, height / 2 + 200);
  }
  pop();
}

// --- 遊戲結束畫面與重新開始邏輯 ---
function drawGameOver(title, subtitle, titleColor) {
  // 1. 畫出半透明黑色遮罩
  fill(0, 0, 0, 180);
  noStroke();
  rect(0, 0, width, height);

  // 2. 顯示標題與副標題
  textAlign(CENTER, CENTER);
  textSize(48);
  fill(titleColor);
  text(title, width / 2, height / 2 - 50);
  
  textSize(32);
  fill(255);
  text(subtitle, width / 2, height / 2 + 10);

  // 3. 畫出「重新開始」按鈕
  fill(255, 200, 0);
  rect(width / 2 - 75, height / 2 + 70, 150, 50, 10);
  fill(0);
  textSize(24);
  text("重新開始", width / 2, height / 2 + 95);

  gameOver = true;
  noLoop(); // 定格畫面
}

// 當玩家使用滑鼠點擊時觸發
function mousePressed() {
  // 如果遊戲尚未開始且模型已載入，點擊任意處開始遊戲
  if (!gameStarted && modelLoaded) {
    gameStarted = true;
    lastTime = millis();
    return;
  }

  // 如果遊戲已經結束，檢查是否點擊了「重新開始」按鈕
  if (gameOver) {
    let btnX = width / 2 - 75;
    let btnY = height / 2 + 70;
    let btnW = 150;
    let btnH = 50;
    
    // 判斷滑鼠座標是否在按鈕的方形範圍內
    if (mouseX > btnX && mouseX < btnX + btnW && mouseY > btnY && mouseY < btnY + btnH) {
      resetGame();
    }
  }
}

// 重置遊戲所有狀態
function resetGame() {
  score = 0;
  timeLeft = 60;
  scoreShakeTimer = 0;
  fishes = [];
  trashes = [];
  tires = [];
  jellyfishes = [];
  bubbles = [];

  // 重新產生魚群與垃圾
  for (let i = 0; i < 8; i++) fishes.push(new Fish());
  for (let i = 0; i < 15; i++) trashes.push(new Trash());
  for (let i = 0; i < 2; i++) tires.push(new Tire());
  for (let i = 0; i < 3; i++) jellyfishes.push(new Jellyfish());

  gameOver = false;
  lastTime = millis(); // 重置計時器基準
  loop(); // 恢復畫面更新 (解除定格)
}

// --- 大型垃圾(廢棄輪胎)的 Class ---
class Tire {
  constructor() {
    this.x = random(width);
    this.y = random(-200, height);
    this.speedY = random(0.2, 0.6); // 輪胎比較重，沉得比一般垃圾稍微快或慢
    this.size = random(150, 200);   // 超級巨大化
    this.hoverTime = 0;             // 用來記錄手指連續停留的幀數
    this.isHovered = false;         // 當下是否有被碰到
  }

  update() {
    this.y += this.speedY;
    this.x += sin(frameCount * 0.01 + this.y) * 0.2;

    if (this.y > height + this.size) {
      this.y = -this.size;
      this.x = random(width);
    }
  }

  show() {
    push();
    translate(this.x, this.y);
    
    // 畫輪胎本身 (持續緩慢旋轉)
    push();
    rotate(frameCount * 0.005);
    stroke(50, 150); // 深灰色並加上透明度
    strokeWeight(40); // 將輪胎大幅加粗
    noFill();
    drawingContext.shadowBlur = 15;       // 加入厚重陰影
    drawingContext.shadowColor = color(0, 150);
    circle(0, 0, this.size);
    drawingContext.shadowBlur = 0;
    
    // 輪胎的胎紋
    stroke(20);
    strokeWeight(8); // 配合輪胎加粗，胎紋也跟著加粗
    for(let a = 0; a < TWO_PI; a += PI/4) {
       let r1 = this.size / 2 - 18; // 調整胎紋長度以符合粗輪胎
       let r2 = this.size / 2 + 18;
       line(cos(a)*r1, sin(a)*r1, cos(a)*r2, sin(a)*r2);
    }
    
    // 輪胎橡膠的圓弧反光高光
    stroke(255, 40);
    strokeWeight(8); // 高光也加粗
    arc(0, 0, this.size, this.size, PI, PI + HALF_PI);
    
    // 金屬輪圈內框
    stroke(120, 150);
    strokeWeight(6);
    circle(0, 0, this.size - 35); // 配合輪胎厚度縮小內框半徑
    pop();
    
    // 如果手指正在觸碰，畫出外圍的「綠色進度條」光圈
    if (this.hoverTime > 0) {
      noFill();
      stroke(100, 255, 100, 200); // 半透明綠色
      strokeWeight(5);
      // map 函式：將 0~120 的進度，轉換成 0~360度(TWO_PI) 的弧度
      let angle = map(this.hoverTime, 0, 120, 0, TWO_PI);
      arc(0, 0, this.size + 30, this.size + 30, -HALF_PI, -HALF_PI + angle);
    }
    pop();
  }
}

// --- 泡沫的 Class ---
class Bubble {
  constructor(x, y) {
    this.x = x + random(-15, 15);
    this.y = y + random(-15, 15);
    this.size = random(5, 15);
    this.speedX = random(-1, 1);
    this.speedY = random(-1, -3); // 往上浮
    this.alpha = 255;
  }

  update() {
    this.x += this.speedX;
    this.y += this.speedY;
    this.alpha -= 8; // 逐漸變透明
  }

  show() {
    // 玻璃泡泡質感：半透明內層 + 實體邊框
    stroke(255, this.alpha);
    strokeWeight(1.5);
    fill(255, 255, 255, this.alpha * 0.15);
    circle(this.x, this.y, this.size);
    // 高光反光點
    noStroke();
    fill(255, this.alpha);
    circle(this.x - this.size * 0.2, this.y - this.size * 0.2, this.size * 0.3);
  }
}

// --- 水母的 Class ---
class Jellyfish {
  constructor() {
    this.x = random(width);
    this.y = random(height, height + 200); // 從畫面下方產生
    this.speed = random(0.5, 1.5);
    this.size = random(30, 50);
    // 半透明的夢幻水母色系
    let jellyColors = ['#c8b6ff', '#e7c6ff', '#ffd6ff', '#bde0fe', '#ffcbf2'];
    this.color = color(random(jellyColors));
    this.color.setAlpha(180);
    this.hitTimer = 0;            // 受傷狀態計時器
    this.offset = random(TWO_PI); // 讓每隻水母的游動頻率錯開
  }

  update() {
    // 如果受傷，加速逃跑
    let currentSpeed = this.speed;
    if (this.hitTimer > 0) {
      currentSpeed *= 3;
      this.hitTimer--;
    }

    this.y -= currentSpeed; // 往上浮動
    this.x += sin(frameCount * 0.03 + this.offset) * 1; // 左右搖擺

    // 游出水面後，從海底重新出現
    if (this.y < -this.size - 50) {
      this.y = height + this.size;
      this.x = random(width);
    }
  }

  show() {
    push();
    translate(this.x, this.y);

    let displayColor = this.color;
    if (this.hitTimer > 0) {
      translate(random(-5, 5), random(-5, 5)); // 抖動
      if (this.hitTimer % 6 < 3) {
        displayColor = color(255, 50, 50, 200); // 閃紅
      }
    }

    // 畫水母的傘狀身體 (半圓形)
    drawingContext.shadowBlur = 20;               // 自帶螢光發光特效
    drawingContext.shadowColor = displayColor;
    fill(displayColor);
    noStroke();
    arc(0, 0, this.size, this.size, PI, TWO_PI);
    drawingContext.shadowBlur = 0;                // 重置陰影

    // 畫水母的觸手 (幾條會蠕動的線)
    stroke(displayColor);
    strokeWeight(3);
    noFill();
    // 均勻分佈幾根觸手
    for (let i = -this.size / 2 + 5; i <= this.size / 2 - 5; i += 12) {
      beginShape();
      for (let y = 0; y < this.size * 1.2; y += 5) {
        // 觸手會有像波浪一樣的擺動
        let wave = sin(frameCount * 0.1 + this.offset + y * 0.1) * 4;
        vertex(i + wave, y);
      }
      endShape();
    }

    // 水母頭部的水潤高光
    noStroke();
    fill(255, 255, 255, 120);
    ellipse(0, -this.size * 0.25, this.size * 0.5, this.size * 0.15);

    pop();
  }
}

// --- 魚類的 Class ---
class Fish {
  constructor() {
    this.x = random(width);
    this.y = random(height - 100);
    this.speed = random(1, 3);
    this.size = random(20, 40);
    // 給魚套用指定的隨機顏色配置
    let fishColors = ['#cdb4db', '#ffc8dd', '#ffafcc', '#bde0fe', '#a2d2ff'];
    this.color = color(random(fishColors));
    this.direction = random() > 0.5 ? 1 : -1; // 1 向右, -1 向左
    this.hitTimer = 0; // 新增：魚受傷狀態的計時器
  }

  update() {
    // 如果在受傷狀態，稍微加快逃跑速度，並遞減計時器
    let currentSpeed = this.speed;
    if (this.hitTimer > 0) {
      currentSpeed *= 2; // 受到驚嚇游比較快
      this.hitTimer--;
    }

    this.x += currentSpeed * this.direction;
    // 游出螢幕後，讓牠從另一邊繞回來
    if (this.x > width + this.size) this.x = -this.size;
    else if (this.x < -this.size) this.x = width + this.size;
    
    // 利用 sin 函數讓魚有一點上下浮動的感覺
    this.y += sin(frameCount * 0.05 + this.x) * 0.5;
  }

  show() {
    push();
    translate(this.x, this.y);
    // 如果魚是往左游 (direction 為 -1)，我們就水平翻轉圖片
    if (this.direction === -1) {
      scale(-1, 1);
    }
    
    // 處理受傷特效 (抖動與閃紅)
    let displayColor = this.color;
    let isHit = this.hitTimer > 0;
    if (isHit) {
      translate(random(-5, 5), random(-5, 5)); // 魚隨機抖動
      if (this.hitTimer % 6 < 3) {
        displayColor = color(255, 50, 50); // 魚身閃爍紅色
      }
    }
    
    // 利用相同的 fill 與 stroke，加上 ROUND 屬性，讓魚身跟尾巴無縫融合且邊角圓滑
    drawingContext.shadowBlur = 12; // 加入輕微實體陰影
    drawingContext.shadowColor = color(0, 60);
    stroke(displayColor);
    strokeWeight(8);     // 將邊框加粗，讓魚更有份量跟圓潤感
    strokeJoin(ROUND);   // 將線條連接處設為圓弧狀
    fill(displayColor);
    
    // 畫魚尾巴 (預設畫在左側，往內縮一點確保與身體無縫連接)
    let tailX = -this.size / 2 + 2;
    triangle(tailX, 0, tailX - 15, -12, tailX - 15, 12);
    
    // 畫魚身 (橢圓形)
    ellipse(0, 0, this.size, this.size / 1.5);
    drawingContext.shadowBlur = 0; // 重置陰影

    // 加入魚背部的凝膠感高光 (Glossy highlight)
    noStroke();
    fill(255, 255, 255, 100);
    ellipse(0, -this.size * 0.2, this.size * 0.6, this.size * 0.12);

    // 畫眼睛
    let eyeX = this.size / 4;
    let eyeY = -this.size / 8;
    let eyeSize = this.size / 4;

    if (isHit) {
      // 受傷狀態：眼睛變成 < 的形狀
      noFill();
      stroke(0); // 黑色線條
      strokeWeight(2);
      beginShape();
      vertex(eyeX + 3, eyeY - 4);
      vertex(eyeX - 3, eyeY);
      vertex(eyeX + 3, eyeY + 4);
      endShape();
    } else {
      // 正常狀態：白底眼眶 + 黑色眼珠
      noStroke();
      fill(255);
      circle(eyeX, eyeY, eyeSize);         // 畫眼白
      fill(0);
      circle(eyeX + 2, eyeY, eyeSize / 2); // 畫黑眼珠 (稍微靠右，看起來在往前看)
    }
    
    pop();
  }
}

// --- 垃圾的 Class ---
class Trash {
  constructor() {
    this.x = random(width);
    this.y = random(-200, height);
    this.speedY = random(0.2, 1.2);
    this.size = random(120, 180); // 讓垃圾變得超級大，更容易點擊！
    // 隨機決定垃圾的種類：'bottle' (寶特瓶), 'tissue' (衛生紙), 'bag' (塑膠袋)
    this.type = random(['bottle', 'tissue', 'bag']);
    // 為了讓衛生紙有自然的隨機皺褶，我們在產生時預先計算好多邊形的半徑比例
    if (this.type === 'tissue') {
      this.pts = [];
      for (let i = 0; i < 10; i++) {
        this.pts.push(random(0.7, 1.2));
      }
    }
  }

  update() {
    this.y += this.speedY;                           // 慢慢往下沉
    this.x += sin(frameCount * 0.02 + this.y) * 0.5; // 左右隨波逐流

    // 如果沉到海底最下方，讓它從上方重新出現
    if (this.y > height + this.size) {
      this.y = -this.size;
      this.x = random(width);
    }
  }

  show() {
    push();
    translate(this.x, this.y);
    rotate(frameCount * 0.01); // 讓垃圾自己微微旋轉
    
    // 根據垃圾種類繪製不同的圖形
    if (this.type === 'bottle') {
      let w = this.size * 0.35;
      let h = this.size * 0.8;
      
      // 1. 寶特瓶身 (使用貝茲曲線繪製流線型瓶身)
      fill(150, 200, 255, 80); // 統一透明度，避免邊緣打結
      stroke(200, 255, 255, 220);
      strokeWeight(6); 
      beginShape();
      vertex(-w * 0.2, -h * 0.5); // 左側瓶頸
      vertex(w * 0.2, -h * 0.5);  // 右側瓶頸
      bezierVertex(w * 0.2, -h * 0.3, w * 0.5, -h * 0.2, w * 0.5, h * 0.4); // 右側瓶身
      bezierVertex(w * 0.5, h * 0.5, w * 0.3, h * 0.5, 0, h * 0.5);         // 右下瓶底
      bezierVertex(-w * 0.3, h * 0.5, -w * 0.5, h * 0.5, -w * 0.5, h * 0.4); // 左下瓶底
      bezierVertex(-w * 0.5, -h * 0.2, -w * 0.2, -h * 0.3, -w * 0.2, -h * 0.5); // 左側瓶身
      endShape(CLOSE);
      
      // 2. 紅色瓶蓋 (畫在身體之上，避免透明藍色疊加產生暗色塊)
      fill(255, 50, 50);
      noStroke();
      rectMode(CENTER);
      rect(0, -h * 0.5 - 4, w * 0.4, 8, 3);
      
      // 3. 寶特瓶包裝標籤 (改為不透明，避免與瓶身透明疊加產生色塊)
      fill(255, 255, 255, 240); 
      noStroke();
      rect(0, 0, w * 0.95, h * 0.3); // 白色標籤底
      fill(50, 150, 255, 240);
      rect(0, 0, w * 0.95, h * 0.08); // 藍色裝飾條
      
      // 4. 寶特瓶左側的玻璃反光 (改為流線型高光線條，取代原本的方形色塊)
      noFill();
      stroke(255, 200);
      strokeWeight(4);
      beginShape();
      vertex(-w * 0.35, -h * 0.15);
      bezierVertex(-w * 0.45, h * 0.1, -w * 0.4, h * 0.3, -w * 0.25, h * 0.45);
      endShape();
    } else if (this.type === 'tissue') {
      // 揉成一團的衛生紙 (使用 curveVertex 繪製蓬鬆有機形狀)
      fill(240, 240, 240, 120); // 增加透明度
      stroke(200, 150); 
      strokeWeight(8); // 衛生紙換上粗邊框
      beginShape();
      let steps = this.pts.length;
      for (let i = 0; i < steps + 3; i++) { // +3 是為了讓 curveVertex 曲線完美閉合
        let idx = i % steps;
        let angle = idx * TWO_PI / steps;
        let r = (this.size * 0.4) * this.pts[idx];
        curveVertex(cos(angle) * r, sin(angle) * r);
      }
      endShape();

      // 衛生紙內部的皺褶線條
      noFill();
      stroke(180, 100);
      strokeWeight(4); // 內部皺褶稍微加粗
      beginShape();
      curveVertex(-this.size * 0.2, -this.size * 0.1);
      curveVertex(-this.size * 0.2, -this.size * 0.1);
      curveVertex(this.size * 0.1, 0);
      curveVertex(-this.size * 0.1, this.size * 0.2);
      curveVertex(this.size * 0.2, this.size * 0.1);
      curveVertex(this.size * 0.2, this.size * 0.1);
      endShape();
    } else if (this.type === 'bag') {
      let w = this.size * 0.5;
      let h = this.size * 0.6;
      
      // 塑膠袋的兩個提把
      noFill();
      stroke(220, 220, 220, 200);
      strokeWeight(6); // 粗提把
      arc(-w * 0.25, -h * 0.3, w * 0.4, h * 0.5, PI, TWO_PI);
      arc(w * 0.25, -h * 0.3, w * 0.4, h * 0.5, PI, TWO_PI);
      
      // 塑膠袋本體 (改為 bezierVertex 確保邊緣不會打結產生色塊)
      fill(220, 220, 220, 90); 
      stroke(255, 200);
      strokeWeight(6); 
      beginShape();
      vertex(-w * 0.45, -h * 0.3); // 左上
      vertex(w * 0.45, -h * 0.3);  // 右上
      // 右側邊緣
      bezierVertex(w * 0.6, -h * 0.1, w * 0.5, h * 0.3, w * 0.3, h * 0.5);
      // 底部邊緣
      bezierVertex(0, h * 0.6, -w * 0.3, h * 0.5, -w * 0.5, h * 0.4);
      // 左側邊緣
      bezierVertex(-w * 0.7, h * 0.2, -w * 0.6, -h * 0.1, -w * 0.45, -h * 0.3);
      endShape(CLOSE);
      
      // 塑膠袋表面的反光/皺褶線條 (改為單純的弧線，不產生重疊塊)
      strokeWeight(3); 
      stroke(255, 180);
      noFill();
      beginShape();
      curveVertex(-w * 0.2, -h * 0.1);
      bezierVertex(-w * 0.1, h * 0.1, w * 0.1, h * 0.2, w * 0.2, h * 0.3);
      endShape();
    }
    drawingContext.shadowBlur = 0;
    pop();
  }
}
