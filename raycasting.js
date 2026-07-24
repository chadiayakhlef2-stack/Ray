
(function (Scratch) {
  "use strict";

  if (!Scratch.extensions.unsandboxed) {
    throw new Error("هذا الإكستنشن يحتاج صلاحية 'unsandboxed' حتى يعمل");
  }

  const vm = Scratch.vm;
  const runtime = vm.runtime;

  // ---------- إعدادات عامة ----------
  const state = {
    map: [
      "11111111",
      "10000001",
      "10111001",
      "10100001",
      "10101101",
      "10001001",
      "10011101",
      "11111111",
    ],
    playerX: 3.5,
    playerY: 3.5,
    playerAngle: 0, // بالراديان
    fov: Math.PI / 3, // 60 درجة
    numRays: 120,
    maxDepth: 20,
    canvas: null,
    ctx: null,
    width: 480,
    height: 360,
    // تخزين الألوان والنسيج لكل خلية
    cellTextures: {
      "1": { color: "#8B4513", pattern: null },
      "2": { color: "#2E86AB", pattern: null },
      "3": { color: "#5E548E", pattern: null },
      "4": { color: "#2A9D8F", pattern: null },
      "5": { color: "#E76F51", pattern: null },
    },
    floorColor: "#555555",
    ceilColor: "#87CEEB",
    lastDistances: [],
    container: null,
    useTextures: true, // تفعيل النسيج
  };

  // ---------- إنشاء حاوية منفصلة للكانفاس ----------
  function createCanvasContainer() {
    if (state.container) return state.container;

    // إنشاء حاوية منفصلة تماماً
    const container = document.createElement("div");
    container.id = "raycasting-container";
    container.style.position = "fixed";
    container.style.top = "0";
    container.style.left = "0";
    container.style.width = state.width + "px";
    container.style.height = state.height + "px";
    container.style.zIndex = "9999";
    container.style.pointerEvents = "auto";
    container.style.backgroundColor = "transparent";
    container.style.border = "2px solid #ccc";
    container.style.boxSizing = "border-box";

    // إنشاء الكانفاس داخل الحاوية
    const canvas = document.createElement("canvas");
    canvas.id = "raycasting-canvas";
    canvas.width = state.width;
    canvas.height = state.height;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";

    // إضافة أزرار التحكم
    const controlPanel = document.createElement("div");
    controlPanel.id = "raycasting-controls";
    controlPanel.style.position = "absolute";
    controlPanel.style.bottom = "-35px";
    controlPanel.style.left = "0";
    controlPanel.style.display = "flex";
    controlPanel.style.gap = "5px";
    controlPanel.style.backgroundColor = "#f0f0f0";
    controlPanel.style.padding = "5px";
    controlPanel.style.borderRadius = "3px";
    controlPanel.style.zIndex = "10000";

    // زر إغلاق
    const closeBtn = document.createElement("button");
    closeBtn.textContent = "✕ إغلق";
    closeBtn.style.padding = "5px 10px";
    closeBtn.style.cursor = "pointer";
    closeBtn.onclick = () => hideDisplay();

    // زر نقل الشاشة
    const dragBtn = document.createElement("button");
    dragBtn.textContent = "☰ انقل";
    dragBtn.style.padding = "5px 10px";
    dragBtn.style.cursor = "move";

    // وظيفة السحب
    let isDragging = false;
    let offset = { x: 0, y: 0 };

    dragBtn.onmousedown = (e) => {
      isDragging = true;
      offset.x = e.clientX - container.offsetLeft;
      offset.y = e.clientY - container.offsetTop;
    };

    document.onmousemove = (e) => {
      if (isDragging) {
        container.style.left = (e.clientX - offset.x) + "px";
        container.style.top = (e.clientY - offset.y) + "px";
      }
    };

    document.onmouseup = () => {
      isDragging = false;
    };

    controlPanel.appendChild(dragBtn);
    controlPanel.appendChild(closeBtn);

    container.appendChild(canvas);
    container.appendChild(controlPanel);
    document.body.appendChild(container);

    state.canvas = canvas;
    state.ctx = canvas.getContext("2d");
    state.container = container;

    return container;
  }

  function ensureCanvas() {
    if (state.canvas) return;
    createCanvasContainer();
  }

  function removeCanvas() {
    if (state.container && state.container.parentNode) {
      state.container.parentNode.removeChild(state.container);
    }
    state.canvas = null;
    state.ctx = null;
    state.container = null;
  }

  // ---------- إنشاء نسيج محدد ----------
  function generatePattern(cellType, baseColor) {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");

    // رسم اللون الأساسي
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 64, 64);

    // إضافة نمط يختلف حسب نوع الخلية
    ctx.strokeStyle = shadeColor(baseColor, -30);
    ctx.lineWidth = 1;

    if (cellType === "1") {
      // طوب
      for (let i = 0; i < 64; i += 16) {
        ctx.strokeRect(i, 0, 16, 32);
        ctx.strokeRect(i + 8, 32, 16, 32);
      }
    } else if (cellType === "2") {
      // أفقي
      ctx.beginPath();
      for (let i = 0; i < 64; i += 8) {
        ctx.moveTo(0, i);
        ctx.lineTo(64, i);
      }
      ctx.stroke();
    } else if (cellType === "3") {
      // نقاط
      ctx.fillStyle = shadeColor(baseColor, -40);
      for (let i = 8; i < 64; i += 16) {
        for (let j = 8; j < 64; j += 16) {
          ctx.fillRect(i, j, 8, 8);
        }
      }
    } else if (cellType === "4") {
      // قطري
      ctx.beginPath();
      for (let i = -64; i < 128; i += 12) {
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 64, 64);
      }
      ctx.stroke();
    } else if (cellType === "5") {
      // شطرنج
      ctx.fillStyle = shadeColor(baseColor, -25);
      for (let i = 0; i < 64; i += 16) {
        for (let j = 0; j < 64; j += 16) {
          if ((i / 16 + j / 16) % 2 === 0) {
            ctx.fillRect(i, j, 16, 16);
          }
        }
      }
    }

    return canvas;
  }

  // ---------- منطق الخريطة ----------
  function mapWidth() {
    return state.map.length ? state.map[0].length : 0;
  }
  function mapHeight() {
    return state.map.length;
  }
  function cellAt(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (iy < 0 || iy >= mapHeight() || ix < 0 || ix >= mapWidth()) {
      return "1";
    }
    return state.map[iy][ix];
  }
  function isWall(x, y) {
    return cellAt(x, y) !== "0";
  }

  // خوارزمية DDA
  function castRay(rayAngle) {
    const rayDirX = Math.cos(rayAngle);
    const rayDirY = Math.sin(rayAngle);

    let mapX = Math.floor(state.playerX);
    let mapY = Math.floor(state.playerY);

    const deltaDistX = Math.abs(1 / (rayDirX || 1e-9));
    const deltaDistY = Math.abs(1 / (rayDirY || 1e-9));

    let stepX, stepY;
    let sideDistX, sideDistY;

    if (rayDirX < 0) {
      stepX = -1;
      sideDistX = (state.playerX - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1 - state.playerX) * deltaDistX;
    }
    if (rayDirY < 0) {
      stepY = -1;
      sideDistY = (state.playerY - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1 - state.playerY) * deltaDistY;
    }

    let hit = false;
    let side = 0;
    let wallType = "1";
    let steps = 0;

    while (!hit && steps < 256) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }
      const cell = cellAt(mapX, mapY);
      if (cell !== "0") {
        hit = true;
        wallType = cell;
      }
      steps++;
      const distSoFar = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
      if (distSoFar > state.maxDepth) {
        hit = true;
        wallType = "1";
      }
    }

    let perpDist;
    if (side === 0) {
      perpDist = (mapX - state.playerX + (1 - stepX) / 2) / (rayDirX || 1e-9);
    } else {
      perpDist = (mapY - state.playerY + (1 - stepY) / 2) / (rayDirY || 1e-9);
    }
    perpDist = Math.max(0.0001, Math.abs(perpDist));

    return { dist: perpDist, wallType, side };
  }

  // ---------- الرسم ----------
  function render() {
    ensureCanvas();
    const ctx = state.ctx;
    if (!ctx) return;

    const w = state.width;
    const h = state.height;

    ctx.clearRect(0, 0, w, h);

    // السماء والأرض
    ctx.fillStyle = state.ceilColor;
    ctx.fillRect(0, 0, w, h / 2);
    ctx.fillStyle = state.floorColor;
    ctx.fillRect(0, h / 2, w, h / 2);

    const numRays = Math.max(20, Math.min(400, state.numRays));
    const colWidth = w / numRays;
    state.lastDistances = [];

    for (let i = 0; i < numRays; i++) {
      const rayAngle =
        state.playerAngle - state.fov / 2 + (i / numRays) * state.fov;
      const result = castRay(rayAngle);

      const correctedDist =
        result.dist * Math.cos(rayAngle - state.playerAngle);
      state.lastDistances.push(correctedDist);

      const wallHeight = Math.min(h, h / (correctedDist || 0.0001));
      const drawStart = h / 2 - wallHeight / 2;

      let color = state.cellTextures[result.wallType]?.color || "#999999";

      // تطبيق النسيج إذا كان مفعلاً
      if (state.useTextures) {
        const textureData = state.cellTextures[result.wallType];
        if (textureData && textureData.pattern) {
          const pattern = ctx.createPattern(textureData.pattern, "repeat");
          ctx.fillStyle = pattern;

          // ضبط الحجم
          ctx.save();
          ctx.scale(wallHeight / 64, wallHeight / 64);
          ctx.fillRect(
            (i * colWidth) / (wallHeight / 64),
            (drawStart) / (wallHeight / 64),
            colWidth + 1,
            wallHeight
          );
          ctx.restore();
        } else {
          ctx.fillStyle = color;
          ctx.fillRect(i * colWidth, drawStart, colWidth + 1, wallHeight);
        }
      } else {
        ctx.fillStyle = color;
        ctx.fillRect(i * colWidth, drawStart, colWidth + 1, wallHeight);
      }

      // تظليل الجدران الجانبية
      if (result.side === 1) {
        ctx.fillStyle = shadeColor(color, -25);
        ctx.globalAlpha = 0.3;
        ctx.fillRect(i * colWidth, drawStart, colWidth + 1, wallHeight);
        ctx.globalAlpha = 1;
      }

      // تعتيم حسب البعد
      const fogFactor = Math.min(1, correctedDist / state.maxDepth);
      ctx.fillStyle = "rgba(0, 0, 0, " + (fogFactor * 0.4) + ")";
      ctx.fillRect(i * colWidth, drawStart, colWidth + 1, wallHeight);
    }
  }

  function shadeColor(hex, percent) {
    const num = parseInt(hex.replace("#", ""), 16);
    let r = (num >> 16) + percent;
    let g = ((num >> 8) & 0x00ff) + percent;
    let b = (num & 0x0000ff) + percent;
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));
    return (
      "#" +
      (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)
    );
  }

  // ---------- إخفاء الشاشة ----------
  function hideDisplay() {
    removeCanvas();
  }

  // ---------- الإكستنشن ----------
  class RaycastingExtension {
    getInfo() {
      return {
        id: "raycasting3d",
        name: "راي كاستنج (أسلوب دوم)",
        color1: "#4b2e83",
        color2: "#3a2266",
        blocks: [
          {
            opcode: "showDisplay",
            blockType: Scratch.BlockType.COMMAND,
            text: "أظهر شاشة الراي كاستنج بعرض [W] وارتفاع [H]",
            arguments: {
              W: { type: Scratch.ArgumentType.NUMBER, defaultValue: 480 },
              H: { type: Scratch.ArgumentType.NUMBER, defaultValue: 360 },
            },
          },
          {
            opcode: "hideDisplay",
            blockType: Scratch.BlockType.COMMAND,
            text: "إخفِ شاشة الراي كاستنج",
          },
          {
            opcode: "repositionDisplay",
            blockType: Scratch.BlockType.COMMAND,
            text: "ضع الشاشة عند س: [X] وص: [Y]",
            arguments: {
              X: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
              Y: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
            },
          },
          "---",
          {
            opcode: "toggleTextures",
            blockType: Scratch.BlockType.COMMAND,
            text: "[TOGGLE] النسيج/الأنماط على الجدران",
            arguments: {
              TOGGLE: {
                type: Scratch.ArgumentType.STRING,
                menu: "toggle_menu",
                defaultValue: "on",
              },
            },
          },
          {
            opcode: "setCellColor",
            blockType: Scratch.BlockType.COMMAND,
            text: "اجعل لون الخلية رقم [CELL] هو [COLOR]",
            arguments: {
              CELL: { type: Scratch.ArgumentType.STRING, defaultValue: "1" },
              COLOR: { type: Scratch.ArgumentType.COLOR, defaultValue: "#8B4513" },
            },
          },
          {
            opcode: "setCellTexture",
            blockType: Scratch.BlockType.COMMAND,
            text: "اجعل نسيج الخلية [CELL] من نوع [TEXTURE]",
            arguments: {
              CELL: { type: Scratch.ArgumentType.STRING, defaultValue: "1" },
              TEXTURE: {
                type: Scratch.ArgumentType.STRING,
                menu: "texture_menu",
                defaultValue: "brick",
              },
            },
          },
          {
            opcode: "setMap",
            blockType: Scratch.BlockType.COMMAND,
            text: "عيّن الخريطة إلى [MAP]",
            arguments: {
              MAP: {
                type: Scratch.ArgumentType.STRING,
                defaultValue:
                  "11111111\n10000001\n10111001\n10100001\n10101101\n10001001\n10011101\n11111111",
              },
            },
          },
          {
            opcode: "setFloorCeil",
            blockType: Scratch.BlockType.COMMAND,
            text: "اجعل لون الأرض [FLOOR] ولون السقف [CEIL]",
            arguments: {
              FLOOR: { type: Scratch.ArgumentType.COLOR, defaultValue: "#555555" },
              CEIL: { type: Scratch.ArgumentType.COLOR, defaultValue: "#87CEEB" },
            },
          },
          "---",
          {
            opcode: "setPlayerPos",
            blockType: Scratch.BlockType.COMMAND,
            text: "ضع اللاعب عند س: [X] ص: [Y]",
            arguments: {
              X: { type: Scratch.ArgumentType.NUMBER, defaultValue: 3.5 },
              Y: { type: Scratch.ArgumentType.NUMBER, defaultValue: 3.5 },
            },
          },
          {
            opcode: "setPlayerAngle",
            blockType: Scratch.BlockType.COMMAND,
            text: "اجعل زاوية اللاعب [ANGLE] درجة",
            arguments: {
              ANGLE: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
            },
          },
          {
            opcode: "turnPlayer",
            blockType: Scratch.BlockType.COMMAND,
            text: "دوّر اللاعب [DEG] درجة",
            arguments: {
              DEG: { type: Scratch.ArgumentType.NUMBER, defaultValue: 5 },
            },
          },
          {
            opcode: "moveForward",
            blockType: Scratch.BlockType.COMMAND,
            text: "حرّك اللاعب للأمام بمقدار [DIST]",
            arguments: {
              DIST: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0.1 },
            },
          },
          {
            opcode: "moveSideways",
            blockType: Scratch.BlockType.COMMAND,
            text: "حرّك اللاعب جانبيًا بمقدار [DIST]",
            arguments: {
              DIST: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0.1 },
            },
          },
          {
            opcode: "canMoveForward",
            blockType: Scratch.BlockType.BOOLEAN,
            text: "هل الطريق مفتوح للأمام بمقدار [DIST]؟",
            arguments: {
              DIST: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0.2 },
            },
          },
          "---",
          {
            opcode: "setFov",
            blockType: Scratch.BlockType.COMMAND,
            text: "اجعل مجال الرؤية (FOV) [FOV] درجة",
            arguments: {
              FOV: { type: Scratch.ArgumentType.NUMBER, defaultValue: 60 },
            },
          },
          {
            opcode: "setRayCount",
            blockType: Scratch.BlockType.COMMAND,
            text: "اجعل عدد الأشعة [N]",
            arguments: {
              N: { type: Scratch.ArgumentType.NUMBER, defaultValue: 120 },
            },
          },
          {
            opcode: "setMaxDepth",
            blockType: Scratch.BlockType.COMMAND,
            text: "اجعل أقصى مسافة رؤية [D]",
            arguments: {
              D: { type: Scratch.ArgumentType.NUMBER, defaultValue: 20 },
            },
          },
          "---",
          {
            opcode: "renderFrame",
            blockType: Scratch.BlockType.COMMAND,
            text: "ارسم الإطار الآن",
          },
          "---",
          {
            opcode: "getPlayerX",
            blockType: Scratch.BlockType.REPORTER,
            text: "موقع اللاعب س",
          },
          {
            opcode: "getPlayerY",
            blockType: Scratch.BlockType.REPORTER,
            text: "موقع اللاعب ص",
          },
          {
            opcode: "getPlayerAngle",
            blockType: Scratch.BlockType.REPORTER,
            text: "زاوية اللاعب",
          },
          {
            opcode: "getDistanceAt",
            blockType: Scratch.BlockType.REPORTER,
            text: "مسافة الشعاع رقم [I]",
            arguments: {
              I: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
            },
          },
          {
            opcode: "getCellAt",
            blockType: Scratch.BlockType.REPORTER,
            text: "قيمة الخلية عند س:[X] ص:[Y]",
            arguments: {
              X: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
              Y: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
            },
          },
        ],
        menus: {
          toggle_menu: ["on", "off"],
          texture_menu: ["brick", "horizontal", "dots", "diagonal", "chess"],
        },
      };
    }

    // ----- عرض/إخفاء -----
    showDisplay(args) {
      state.width = Math.max(50, Math.round(Scratch.Cast.toNumber(args.W)));
      state.height = Math.max(50, Math.round(Scratch.Cast.toNumber(args.H)));
      removeCanvas();
      createCanvasContainer();
      state.canvas.width = state.width;
      state.canvas.height = state.height;
      state.container.style.width = state.width + "px";
      state.container.style.height = state.height + "px";
      render();
    }

    hideDisplay() {
      hideDisplay();
    }

    repositionDisplay(args) {
      if (!state.container) return;
      const x = Math.round(Scratch.Cast.toNumber(args.X));
      const y = Math.round(Scratch.Cast.toNumber(args.Y));
      state.container.style.left = x + "px";
      state.container.style.top = y + "px";
    }

    // ----- النسيج والألوان -----
    toggleTextures(args) {
      const toggle = Scratch.Cast.toString(args.TOGGLE).toLowerCase();
      state.useTextures = toggle === "on";
      render();
    }

    setCellColor(args) {
      const cellNum = Scratch.Cast.toString(args.CELL);
      const color = Scratch.Cast.toString(args.COLOR);
      if (state.cellTextures[cellNum]) {
        state.cellTextures[cellNum].color = color;
        state.cellTextures[cellNum].pattern = generatePattern(cellNum, color);
      }
      render();
    }

    setCellTexture(args) {
      const cellNum = Scratch.Cast.toString(args.CELL);
      const textureType = Scratch.Cast.toString(args.TEXTURE).toLowerCase();

      const textureMap = {
        brick: "1",
        horizontal: "2",
        dots: "3",
        diagonal: "4",
        chess: "5",
      };

      if (state.cellTextures[cellNum]) {
        const color = state.cellTextures[cellNum].color;
        // تحديث النسيج
        if (textureType === "none") {
          state.cellTextures[cellNum].pattern = null;
        } else {
          // إعادة إنشاء النسيج
          state.cellTextures[cellNum].pattern = generatePattern(cellNum, color);
        }
      }
      render();
    }

    setMap(args) {
      const raw = Scratch.Cast.toString(args.MAP);
      const lines = raw
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length > 0);
      if (lines.length > 0) {
        state.map = lines;
      }
      render();
    }

    setFloorCeil(args) {
      state.floorColor = Scratch.Cast.toString(args.FLOOR);
      state.ceilColor = Scratch.Cast.toString(args.CEIL);
      render();
    }

    // ----- اللاعب -----
    setPlayerPos(args) {
      state.playerX = Scratch.Cast.toNumber(args.X);
      state.playerY = Scratch.Cast.toNumber(args.Y);
      render();
    }

    setPlayerAngle(args) {
      state.playerAngle = (Scratch.Cast.toNumber(args.ANGLE) * Math.PI) / 180;
      render();
    }

    turnPlayer(args) {
      state.playerAngle += (Scratch.Cast.toNumber(args.DEG) * Math.PI) / 180;
      render();
    }

    moveForward(args) {
      const dist = Scratch.Cast.toNumber(args.DIST);
      const nx = state.playerX + Math.cos(state.playerAngle) * dist;
      const ny = state.playerY + Math.sin(state.playerAngle) * dist;
      if (!isWall(nx, state.playerY)) state.playerX = nx;
      if (!isWall(state.playerX, ny)) state.playerY = ny;
      render();
    }

    moveSideways(args) {
      const dist = Scratch.Cast.toNumber(args.DIST);
      const strafeAngle = state.playerAngle + Math.PI / 2;
      const nx = state.playerX + Math.cos(strafeAngle) * dist;
      const ny = state.playerY + Math.sin(strafeAngle) * dist;
      if (!isWall(nx, state.playerY)) state.playerX = nx;
      if (!isWall(state.playerX, ny)) state.playerY = ny;
      render();
    }

    canMoveForward(args) {
      const dist = Scratch.Cast.toNumber(args.DIST);
      const nx = state.playerX + Math.cos(state.playerAngle) * dist;
      const ny = state.playerY + Math.sin(state.playerAngle) * dist;
      return !isWall(nx, ny);
    }

    // ----- إعدادات الرؤية -----
    setFov(args) {
      const deg = Scratch.Cast.toNumber(args.FOV);
      state.fov = (Math.max(10, Math.min(150, deg)) * Math.PI) / 180;
      render();
    }

    setRayCount(args) {
      state.numRays = Math.max(20, Math.min(400, Math.round(Scratch.Cast.toNumber(args.N))));
      render();
    }

    setMaxDepth(args) {
      state.maxDepth = Math.max(1, Scratch.Cast.toNumber(args.D));
      render();
    }

    // ----- الرسم -----
    renderFrame() {
      render();
    }

    // ----- تقارير -----
    getPlayerX() {
      return state.playerX;
    }

    getPlayerY() {
      return state.playerY;
    }

    getPlayerAngle() {
      return (state.playerAngle * 180) / Math.PI;
    }

    getDistanceAt(args) {
      const i = Math.round(Scratch.Cast.toNumber(args.I));
      if (i < 0 || i >= state.lastDistances.length) return 0;
      return state.lastDistances[i];
    }

    getCellAt(args) {
      const x = Scratch.Cast.toNumber(args.X);
      const y = Scratch.Cast.toNumber(args.Y);
      return cellAt(x, y);
    }
  }

  Scratch.extensions.register(new RaycastingExtension());
})(Scratch);
