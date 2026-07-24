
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
    wallColors: {
      "1": "#8B4513",
      "2": "#2E86AB",
      "3": "#5E548E",
      "4": "#2A9D8F",
      "5": "#E76F51",
    },
    floorColor: "#555555",
    ceilColor: "#87CEEB",
    lastDistances: [],
  };

  // ---------- إنشاء الكانفاس فوق المسرح ----------
  function ensureCanvas() {
    if (state.canvas) return;

    const stageWrapper =
      document.querySelector(".stage-wrapper_stage-wrapper_1G3Rc") ||
      document.querySelector('[class*="stage-wrapper"]') ||
      document.body;

    const canvas = document.createElement("canvas");
    canvas.width = state.width;
    canvas.height = state.height;
    canvas.style.position = "absolute";
    canvas.style.top = "0px";
    canvas.style.left = "0px";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "300";
    canvas.style.width = "100%";
    canvas.style.height = "100%";

    stageWrapper.style.position =
      stageWrapper.style.position || "relative";
    stageWrapper.appendChild(canvas);

    state.canvas = canvas;
    state.ctx = canvas.getContext("2d");
  }

  function removeCanvas() {
    if (state.canvas && state.canvas.parentNode) {
      state.canvas.parentNode.removeChild(state.canvas);
    }
    state.canvas = null;
    state.ctx = null;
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
      return "1"; // خارج الخريطة = جدار
    }
    return state.map[iy][ix];
  }
  function isWall(x, y) {
    return cellAt(x, y) !== "0";
  }

  // خوارزمية DDA لإطلاق شعاع واحد وإرجاع المسافة ونوع الجدار وهل الاصطدام أفقي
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

      // تصحيح تأثير عين السمكة
      const correctedDist =
        result.dist * Math.cos(rayAngle - state.playerAngle);
      state.lastDistances.push(correctedDist);

      const wallHeight = Math.min(h, h / (correctedDist || 0.0001));
      const drawStart = h / 2 - wallHeight / 2;

      let color = state.wallColors[result.wallType] || "#999999";
      if (result.side === 1) {
        color = shadeColor(color, -25); // تظليل الجدران الجانبية
      }
      // تعتيم حسب البعد
      const fogFactor = Math.min(1, correctedDist / state.maxDepth);
      color = shadeColor(color, -fogFactor * 60);

      ctx.fillStyle = color;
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
          "---",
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
            opcode: "setWallColor",
            blockType: Scratch.BlockType.COMMAND,
            text: "اجعل لون الجدار رقم [NUM] هو [COLOR]",
            arguments: {
              NUM: { type: Scratch.ArgumentType.STRING, defaultValue: "1" },
              COLOR: { type: Scratch.ArgumentType.COLOR, defaultValue: "#8B4513" },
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
      };
    }

    // ----- عرض/إخفاء -----
    showDisplay(args) {
      state.width = Math.max(50, Math.round(Scratch.Cast.toNumber(args.W)));
      state.height = Math.max(50, Math.round(Scratch.Cast.toNumber(args.H)));
      removeCanvas();
      ensureCanvas();
      state.canvas.width = state.width;
      state.canvas.height = state.height;
      render();
    }
    hideDisplay() {
      removeCanvas();
    }

    // ----- الخريطة والألوان -----
    setMap(args) {
      const raw = Scratch.Cast.toString(args.MAP);
      const lines = raw
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length > 0);
      if (lines.length > 0) {
        state.map = lines;
      }
    }
    setWallColor(args) {
      const num = Scratch.Cast.toString(args.NUM);
      state.wallColors[num] = Scratch.Cast.toString(args.COLOR);
    }
    setFloorCeil(args) {
      state.floorColor = Scratch.Cast.toString(args.FLOOR);
      state.ceilColor = Scratch.Cast.toString(args.CEIL);
    }

    // ----- اللاعب -----
    setPlayerPos(args) {
      state.playerX = Scratch.Cast.toNumber(args.X);
      state.playerY = Scratch.Cast.toNumber(args.Y);
    }
    setPlayerAngle(args) {
      state.playerAngle = (Scratch.Cast.toNumber(args.ANGLE) * Math.PI) / 180;
    }
    turnPlayer(args) {
      state.playerAngle += (Scratch.Cast.toNumber(args.DEG) * Math.PI) / 180;
    }
    moveForward(args) {
      const dist = Scratch.Cast.toNumber(args.DIST);
      const nx = state.playerX + Math.cos(state.playerAngle) * dist;
      const ny = state.playerY + Math.sin(state.playerAngle) * dist;
      if (!isWall(nx, state.playerY)) state.playerX = nx;
      if (!isWall(state.playerX, ny)) state.playerY = ny;
    }
    moveSideways(args) {
      const dist = Scratch.Cast.toNumber(args.DIST);
      const strafeAngle = state.playerAngle + Math.PI / 2;
      const nx = state.playerX + Math.cos(strafeAngle) * dist;
      const ny = state.playerY + Math.sin(strafeAngle) * dist;
      if (!isWall(nx, state.playerY)) state.playerX = nx;
      if (!isWall(state.playerX, ny)) state.playerY = ny;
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
    }
    setRayCount(args) {
      state.numRays = Math.max(20, Math.min(400, Math.round(Scratch.Cast.toNumber(args.N))));
    }
    setMaxDepth(args) {
      state.maxDepth = Math.max(1, Scratch.Cast.toNumber(args.D));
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
