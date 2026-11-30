/**
 * NỀN TẢNG MÔ PHỎNG 3D DÙNG CHUNG — VẬT LÝ XUÂN TRƯỜNG (VLXT)
 * Cung cấp lớp cơ sở VLXTSimBase3D + bộ dựng hình học Vật Lý 3D (Bàn tay 3D, Xilanh Piston,
 * Nam châm, Vectơ 3D, Nhãn Sprite, Đồ thị 2D Canvas realtime) tương thích hoàn toàn với
 * Three.js r128, OrbitControls, baihoc.html (inline + modal) và mo-hinh.html.
 * Chuẩn EdTech phẳng, sắc nét, tương phản cao — Zero AI Glow.
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VLXTSimBase3D = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class VLXTSimBase3D {
    constructor(container, options = {}) {
      this.container = container;
      this.options = options;
      this.isModal = !!options.isModal;

      this.currentSceneIdx = 0;
      this.animId = null;
      this.time = 0;
      this.lastFrameTs = null;
      this.slowMo = false;
      this.isPaused = false;
      this.hotMode = false;
      this.focusMode = false;

      this.scenes = [];
      this.sceneGroups = [];
      this.tabButtons = [];
      this._plotConfig = null;
      this._disposables = [];

      // Child class should call this.init() after setting up state, or pass autoInit: false
      if (options.autoInit !== false && new.target === VLXTSimBase3D) {
        this.init();
      }
    }

    /**
     * Subclasses override getSceneConfigs() to return:
     * [{ id, label, cameraPos?: [x,y,z], cameraTarget?: [x,y,z], onEnter?: fn }]
     */
    getSceneConfigs() {
      return [{ id: 'main', label: 'Mô hình 3D' }];
    }

    /**
     * Subclasses override buildScenes() to populate this.sceneGroups[i]
     */
    buildScenes() {}

    /**
     * Subclasses override renderControls(targetBox) to populate buttons/sliders
     */
    renderControls() {}

    /**
     * Subclasses override getLegendHtml() to update HUD overlay
     */
    getLegendHtml() {
      return '';
    }

    /**
     * Subclasses override update(dt, elapsed) for 60 FPS animation
     */
    update() {}

    init() {
      if (!this.container) return;
      const width = this.container.clientWidth || 380;
      const height = this.container.clientHeight || 300;

      // 1. Scene (Nền đen tuyền vũ trụ sâu phẳng, không glow)
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x070d1e);

      // 2. Camera
      this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);

      // 3. Renderer
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.container.innerHTML = '';
      this.container.style.position = 'relative';
      this.renderer.domElement.style.display = 'block';
      this.renderer.domElement.style.width = '100%';
      this.renderer.domElement.style.height = '100%';
      this.container.appendChild(this.renderer.domElement);

      // 4. OrbitControls
      if (typeof THREE.OrbitControls !== 'undefined') {
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.06;
        this.controls.minDistance = 2.4;
        this.controls.maxDistance = 28;
      }

      // 5. Lights
      this.setupLights();

      // 6. HUD Overlay (top-left, crisp flat slate, no glow)
      this.legendOverlay = document.createElement('div');
      this.legendOverlay.className = 'sim-legend-overlay';
      this.legendOverlay.style.cssText = [
        'position:absolute', 'top:44px', 'left:10px',
        'background:rgba(15,23,42,0.82)',
        'border:1px solid rgba(148,163,184,0.22)',
        'padding:7px 10px', 'border-radius:8px',
        'font-size:11.5px', 'line-height:1.45', 'color:#e2e8f0',
        'pointer-events:none', 'z-index:20',
        'display:flex', 'flex-direction:column', 'gap:3px',
        'text-align:left', 'max-width:290px',
        'box-shadow:0 2px 8px rgba(0,0,0,0.28)'
      ].join(';');
      this.container.appendChild(this.legendOverlay);

      // 7. 2D Plot Canvas Overlay (bottom-right, optional per scene)
      this.plotWrap = document.createElement('div');
      this.plotWrap.className = 'sim-plot-overlay';
      this.plotWrap.style.cssText = [
        'position:absolute', 'bottom:10px', 'right:10px',
        'background:rgba(10,16,32,0.88)',
        'border:1px solid rgba(148,163,184,0.26)',
        'border-radius:8px', 'padding:6px',
        'z-index:21', 'display:none', 'pointer-events:none',
        'box-shadow:0 2px 8px rgba(0,0,0,0.3)'
      ].join(';');
      this.plotCanvas = document.createElement('canvas');
      this.plotCanvas.width = 230;
      this.plotCanvas.height = 148;
      this.plotCanvas.style.cssText = 'display:block;width:210px;height:135px;';
      this.plotWrap.appendChild(this.plotCanvas);
      this.container.appendChild(this.plotWrap);

      // 8. Build Scene Groups
      this.scenes = this.getSceneConfigs();
      this.sceneGroups = this.scenes.map(() => {
        const g = new THREE.Group();
        this.scene.add(g);
        return g;
      });

      this.buildScenes();
      this.buildUI();
      this.switchScene(0);

      // 9. Resize Observer & Window Resize
      this.onResize = this.onResize.bind(this);
      window.addEventListener('resize', this.onResize);
      if (typeof ResizeObserver !== 'undefined') {
        this._resizeObs = new ResizeObserver(() => this.onResize());
        this._resizeObs.observe(this.container);
      }

      // 10. Start Animation Loop
      this.animate = this.animate.bind(this);
      this.animId = requestAnimationFrame(this.animate);
    }

    setupLights() {
      const amb = new THREE.AmbientLight(0xffffff, 0.72);
      this.scene.add(amb);

      const dir1 = new THREE.DirectionalLight(0xffffff, 0.85);
      dir1.position.set(6, 10, 8);
      this.scene.add(dir1);

      const dir2 = new THREE.DirectionalLight(0x93c5fd, 0.42);
      dir2.position.set(-7, -4, -6);
      this.scene.add(dir2);
    }

    getControlsContainer() {
      const modalContent = this.container.closest('.sim-modal-content');
      if (modalContent) {
        const modalFooter = modalContent.querySelector('.sim-modal-footer');
        if (modalFooter) {
          let ctrlBox = modalFooter.querySelector('.sim-custom-controls');
          if (!ctrlBox) {
            ctrlBox = document.createElement('div');
            ctrlBox.className = 'sim-custom-controls';
            ctrlBox.style.cssText = 'max-width:760px;margin:0 auto;padding:6px 0;display:flex;flex-direction:column;gap:6px;align-items:center;width:100%;';
            modalFooter.appendChild(ctrlBox);
          }
          return ctrlBox;
        }
      }

      const sidebarCard = this.container.closest('.sim-sidebar-card') || this.container.parentElement;
      if (sidebarCard) {
        let ctrlBox = sidebarCard.querySelector('.sim-custom-controls');
        if (!ctrlBox) {
          ctrlBox = document.createElement('div');
          ctrlBox.className = 'sim-custom-controls';
          ctrlBox.style.cssText = 'padding:8px 10px;display:flex;flex-direction:column;gap:7px;align-items:center;width:100%;box-sizing:border-box;background:rgba(15,23,42,0.55);border-top:1px solid rgba(148,163,184,0.16);';
          const formulaBox = sidebarCard.querySelector('.sim-formula-box');
          if (formulaBox) sidebarCard.insertBefore(ctrlBox, formulaBox);
          else sidebarCard.appendChild(ctrlBox);
        }
        return ctrlBox;
      }
      return this.controlBar;
    }

    hideDefaultToolbars() {
      const scope = this.container.closest('.sim-modal-content') || this.container.closest('.sim-sidebar-card') || this.container.parentElement;
      if (!scope) return;
      scope.querySelectorAll('.sim-toolbar').forEach(tb => { tb.style.display = 'none'; });
      // Keep formula box visible if in mo-hinh.html, hide default redundant box in compact baihoc sidebar if desired
      if (!scope.hasAttribute('data-keep-formula')) {
        scope.querySelectorAll('.sim-formula-box').forEach(fb => { fb.style.display = 'none'; });
      }
    }

    restoreDefaultToolbars() {
      const scope = this.container.closest('.sim-modal-content') || this.container.closest('.sim-sidebar-card') || this.container.parentElement;
      if (!scope) return;
      scope.querySelectorAll('.sim-toolbar').forEach(tb => { tb.style.display = ''; });
      scope.querySelectorAll('.sim-formula-box').forEach(fb => { fb.style.display = ''; });
      scope.querySelectorAll('.sim-custom-controls').forEach(box => {
        if (box.parentElement) box.parentElement.removeChild(box);
      });
    }

    buildUI() {
      this.tabBar = document.createElement('div');
      this.tabBar.className = 'sim-tab-bar';
      this.tabBar.style.cssText = [
        'position:absolute', 'top:8px', 'left:50%', 'transform:translateX(-50%)',
        'display:flex', 'gap:4px', 'z-index:25',
        'background:rgba(15,23,42,0.88)',
        'padding:4px 5px', 'border-radius:10px',
        'border:1px solid rgba(148,163,184,0.24)',
        'box-shadow:0 2px 8px rgba(0,0,0,0.3)',
        'max-width:96%', 'overflow-x:auto'
      ].join(';');

      this.tabButtons = [];
      this.scenes.forEach((sc, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = sc.label;
        btn.style.cssText = 'background:transparent;border:1px solid transparent;color:#94a3b8;padding:4px 10px;border-radius:7px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background 0.15s,color 0.15s;';
        btn.onclick = () => this.switchScene(idx);
        this.tabBar.appendChild(btn);
        this.tabButtons.push(btn);
      });
      this.container.appendChild(this.tabBar);

      this.controlBar = document.createElement('div');
      this.controlBar.className = 'sim-ctrl-bar-fallback';
      this.controlBar.style.display = 'none';
      this.container.appendChild(this.controlBar);

      this.hideDefaultToolbars();
    }

    switchScene(idx) {
      if (idx < 0 || idx >= this.scenes.length) idx = 0;
      this.currentSceneIdx = idx;

      this.tabButtons.forEach((btn, i) => {
        if (i === idx) {
          btn.style.background = '#0284c7';
          btn.style.color = '#ffffff';
          btn.style.borderColor = '#38bdf8';
        } else {
          btn.style.background = 'transparent';
          btn.style.color = '#cbd5e1';
          btn.style.borderColor = 'transparent';
        }
      });

      this.sceneGroups.forEach((g, i) => {
        g.visible = (i === idx);
      });

      this.resetCamera();
      const sc = this.scenes[idx];
      if (sc && typeof sc.onEnter === 'function') sc.onEnter.call(this);

      this.hideDefaultToolbars();
      this.refreshControls();
      this.updateLegend();
    }

    refreshControls() {
      const box = this.getControlsContainer();
      if (!box) return;
      box.innerHTML = '';
      this.renderControls(box);
    }

    updateLegend() {
      if (!this.legendOverlay) return;
      const html = this.getLegendHtml();
      if (html) {
        this.legendOverlay.innerHTML = html;
        this.legendOverlay.style.display = 'flex';
      } else {
        this.legendOverlay.style.display = 'none';
      }
    }

    resetCamera() {
      if (!this.camera) return;
      const sc = this.scenes && this.scenes[this.currentSceneIdx];
      const pos = (sc && sc.cameraPos) || [0, 2.5, 7.6];
      const tgt = (sc && sc.cameraTarget) || [0, 0.2, 0];
      this.camera.position.set(pos[0], pos[1], pos[2]);
      if (this.controls) {
        this.controls.target.set(tgt[0], tgt[1], tgt[2]);
        this.controls.update();
      } else {
        this.camera.lookAt(tgt[0], tgt[1], tgt[2]);
      }
    }

    // ── Contract methods expected by baihoc.html & mo-hinh.html ──
    toggleSlowMo() {
      this.slowMo = !this.slowMo;
      this.updateLegend();
      return this.slowMo;
    }

    togglePause() {
      this.isPaused = !this.isPaused;
      this.refreshControls();
      return this.isPaused;
    }

    toggleTemp() {
      this.hotMode = !this.hotMode;
      this.updateLegend();
      return this.hotMode;
    }

    toggleMode() {
      this.focusMode = !this.focusMode;
      if (this.scenes.length > 1) {
        this.switchScene((this.currentSceneIdx + 1) % this.scenes.length);
      }
      return this.focusMode;
    }

    // ── UI Builder Helpers (Flat EdTech, Zero AI Glow) ──
    makeRow(gap = 6) {
      const row = document.createElement('div');
      row.style.cssText = `display:flex;gap:${gap}px;width:100%;justify-content:center;align-items:center;flex-wrap:wrap;`;
      return row;
    }

    makeButton(label, onClick, isActive = false, customBg = null) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      const bg = customBg || (isActive ? '#0284c7' : '#1e293b');
      const color = (isActive || customBg) ? '#ffffff' : '#e2e8f0';
      const border = isActive ? '1px solid #38bdf8' : '1px solid rgba(148,163,184,0.26)';
      btn.style.cssText = `background:${bg};border:${border};color:${color};padding:5px 10px;border-radius:7px;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background 0.15s;`;
      btn.onclick = onClick;
      return btn;
    }

    makeSlider(label, min, max, step, value, unit, onInput) {
      const wrap = document.createElement('label');
      wrap.style.cssText = 'display:flex;align-items:center;gap:8px;background:#0f172a;border:1px solid rgba(148,163,184,0.22);padding:4px 10px;border-radius:7px;font-size:11.5px;color:#e2e8f0;font-weight:600;';
      const lbl = document.createElement('span');
      lbl.textContent = label;
      lbl.style.color = '#94a3b8';
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = String(min);
      inp.max = String(max);
      inp.step = String(step);
      inp.value = String(value);
      inp.style.cssText = 'width:96px;accent-color:#38bdf8;cursor:pointer;';
      const valEl = document.createElement('span');
      valEl.textContent = `${value}${unit ? ' ' + unit : ''}`;
      valEl.style.cssText = 'color:#38bdf8;font-weight:700;min-width:52px;text-align:right;font-variant-numeric:tabular-nums;';
      inp.oninput = () => {
        const v = parseFloat(inp.value);
        valEl.textContent = `${v}${unit ? ' ' + unit : ''}`;
        onInput(v, valEl);
      };
      wrap.appendChild(lbl);
      wrap.appendChild(inp);
      wrap.appendChild(valEl);
      return wrap;
    }

    // ── 2D Realtime Plot Overlay Helpers ──
    showPlot(drawFn) {
      if (!this.plotWrap || !this.plotCanvas) return;
      this.plotWrap.style.display = 'block';
      const ctx = this.plotCanvas.getContext('2d');
      const w = this.plotCanvas.width;
      const h = this.plotCanvas.height;
      ctx.clearRect(0, 0, w, h);
      drawFn(ctx, w, h);
    }

    hidePlot() {
      if (this.plotWrap) this.plotWrap.style.display = 'none';
    }

    drawAxes2D(ctx, w, h, xLabel, yLabel, title) {
      const padL = 32, padB = 24, padT = 22, padR = 14;
      ctx.fillStyle = '#091020';
      ctx.fillRect(0, 0, w, h);

      // Grid
      ctx.strokeStyle = 'rgba(148,163,184,0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        const gy = padT + ((h - padT - padB) * i) / 4;
        ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(w - padR, gy); ctx.stroke();
        const gx = padL + ((w - padL - padR) * i) / 4;
        ctx.beginPath(); ctx.moveTo(gx, padT); ctx.lineTo(gx, h - padB); ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, padT - 4);
      ctx.lineTo(padL, h - padB);
      ctx.lineTo(w - padR + 4, h - padB);
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11px system-ui, sans-serif';
      if (title) ctx.fillText(title, padL, 14);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(yLabel, 4, padT + 4);
      ctx.fillText(xLabel, w - padR - 20, h - 6);

      return { padL, padB, padT, padR, plotW: w - padL - padR, plotH: h - padT - padB };
    }

    // ── Shared 3D Physics Geometry Helpers ──
    createLabelSprite(text, color = '#f8fafc', bgColor = 'rgba(15,23,42,0.88)') {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 80;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = bgColor;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      const r = 14, x = 8, y = 10, bw = 240, bh = 60;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + bw - r, y);
      ctx.quadraticCurveTo(x + bw, y, x + bw, y + r);
      ctx.lineTo(x + bw, y + bh - r);
      ctx.quadraticCurveTo(x + bw, y + bh, x + bw - r, y + bh);
      ctx.lineTo(x + r, y + bh);
      ctx.quadraticCurveTo(x, y + bh, x, y + bh - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 128, 41);

      const tex = new THREE.CanvasTexture(canvas);
      tex.needsUpdate = true;
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      const sp = new THREE.Sprite(mat);
      sp.scale.set(1.25, 0.39, 1);
      return sp;
    }

    createArrow3D(dirVec, originVec, length = 1.6, color = 0x38bdf8, labelText = null, radius = 0.045) {
      const grp = new THREE.Group();
      grp.position.copy(originVec);

      const dir = dirVec.clone().normalize();
      const headLen = Math.min(0.38, length * 0.32);
      const shaftLen = Math.max(0.1, length - headLen);

      const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.15 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, shaftLen, 14), mat);
      shaft.position.y = shaftLen / 2;
      const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.4, headLen, 16), mat);
      head.position.y = shaftLen + headLen / 2;

      const arrowInner = new THREE.Group();
      arrowInner.add(shaft);
      arrowInner.add(head);

      const up = new THREE.Vector3(0, 1, 0);
      const quat = new THREE.Quaternion().setFromUnitVectors(up, dir);
      arrowInner.quaternion.copy(quat);
      grp.add(arrowInner);

      if (labelText) {
        const lbl = this.createLabelSprite(labelText, '#' + color.toString(16).padStart(6, '0'));
        lbl.position.copy(dir.clone().multiplyScalar(length + 0.36));
        lbl.scale.set(0.95, 0.30, 1);
        grp.add(lbl);
      }

      grp._setVector = (newDir, newLen) => {
        const nd = newDir.clone().normalize();
        arrowInner.quaternion.setFromUnitVectors(up, nd);
        if (typeof newLen === 'number') {
          const s = Math.max(0.25, newLen / length);
          arrowInner.scale.set(1, s, 1);
        }
      };
      return grp;
    }

    createBarMagnet(length = 2.6, height = 0.68, depth = 0.68) {
      const grp = new THREE.Group();
      const half = length / 2;
      const nMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4, metalness: 0.2 });
      const sMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4, metalness: 0.2 });

      const nMesh = new THREE.Mesh(new THREE.BoxGeometry(half, height, depth), nMat);
      nMesh.position.x = half / 2;
      const sMesh = new THREE.Mesh(new THREE.BoxGeometry(half, height, depth), sMat);
      sMesh.position.x = -half / 2;

      grp.add(nMesh, sMesh);

      const lblN = this.createLabelSprite('N (Bắc)', '#fecaca', 'rgba(127,29,29,0.92)');
      lblN.position.set(half * 0.55, height * 0.85, 0);
      lblN.scale.set(0.95, 0.3, 1);
      const lblS = this.createLabelSprite('S (Nam)', '#bfdbfe', 'rgba(30,58,138,0.92)');
      lblS.position.set(-half * 0.55, height * 0.85, 0);
      lblS.scale.set(0.95, 0.3, 1);
      grp.add(lblN, lblS);

      return grp;
    }

    /**
     * Dựng mô hình Bàn tay 3D có khớp rõ ràng cho 3 quy tắc kinh điển:
     * - mode = 'left-flat': Bàn tay trái mở (lòng bàn tay hướng +Y đón B, 4 ngón chỉ +Z theo I, ngón cái choãi +X theo F)
     * - mode = 'right-flat': Bàn tay phải mở (lòng bàn tay hướng +Y đón B, ngón cái choãi +X theo v, 4 ngón chỉ +Z theo Ic)
     * - mode = 'right-grip': Bàn tay phải nắm quanh trục +Y (ngón cái chỉ +Y theo I, 4 ngón khum chiều ngược kim đồng hồ nhìn từ +Y theo B)
     */
    create3DHand(mode = 'left-flat') {
      const hand = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.55, metalness: 0.05 });
      const palmAccentMat = new THREE.MeshStandardMaterial({ color: 0xe0ac69, roughness: 0.6 });
      const cuffMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });

      const makeSeg = (rTop, rBot, len, mat = skinMat) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 14), mat);
        return m;
      };

      if (mode === 'right-grip') {
        // Nắm bàn tay phải quanh dây dẫn dọc trục Y
        const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.45, 16), cuffMat);
        wrist.position.set(0.55, -0.55, 0);
        wrist.rotation.z = Math.PI / 2;
        hand.add(wrist);

        const palm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 0.55), skinMat);
        palm.position.set(0.28, -0.05, 0);
        hand.add(palm);

        // Ngón cái duỗi dọc +Y (chiều dòng điện I)
        const thumbBase = makeSeg(0.10, 0.12, 0.68);
        thumbBase.position.set(0.28, 0.55, 0.22);
        const thumbTip = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 12), skinMat);
        thumbTip.position.set(0.28, 0.89, 0.22);
        hand.add(thumbBase, thumbTip);

        // 4 ngón tay khum vòng quanh trục Y theo chiều quy tắc nắm tay phải
        [-0.25, -0.08, 0.09, 0.26].forEach((yOff, idx) => {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.36, 0.075, 12, 24, Math.PI * 1.45),
            idx % 2 === 0 ? skinMat : palmAccentMat
          );
          ring.rotation.x = Math.PI / 2;
          ring.rotation.z = -0.3;
          ring.position.set(0, yOff, 0);
          hand.add(ring);
        });
        return hand;
      }

      // Bàn tay mở phẳng:
      // Mặc định: lòng bàn tay hướng +Y (để hứng đường sức đi từ dưới lên hoặc xoay bằng quaternion để hứng B bất kỳ),
      // 4 ngón tay duỗi về +Z, cổ tay ở -Z.
      const isLeft = (mode === 'left-flat');
      const thumbSign = isLeft ? 1 : -1;
      // Kiểm chứng giải phẫu thật:
      // - Tay trái (ngửa lòng bàn tay lên +Y, 4 ngón chỉ +Z): ngón cái nằm bên +X!
      //   Kiểm tra quy tắc bàn tay trái: B đi vào lòng bàn tay (+Y -> hướng lên xuyên lòng bàn tay, tức vectơ B = +Y),
      //   4 ngón chỉ I = +Z -> ngón cái chỉ +X = I x B? Chú ý hệ tọa độ tay phải của Three.js: Z x Y = -X, Y x Z = +X.
      //   Theo định luật Ampe F = I (L x B): với L = +Z, B = -Y (từ trên cắm xuống lòng bàn tay ngửa +Y),
      //   thì L x B = (+Z) x (-Y) = +X! Đúng 100% ngón cái tay trái ở +X!
      // - Tay phải (ngửa lòng bàn tay lên +Y, 4 ngón chỉ +Z): ngón cái nằm bên -X!
      //   Kiểm tra quy tắc bàn tay phải cảm ứng: B cắm xuống lòng bàn tay (-Y), ngón cái chỉ v = -X,
      //   lực Lorentz q(v x B) đẩy điện tích dương theo (-X) x (-Y) = +Z (chiều 4 ngón tay)! Đúng 100% giải phẫu & vật lý!

      const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.42), cuffMat);
      wrist.position.set(0, 0, -0.78);
      hand.add(wrist);

      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.92), skinMat);
      palm.position.set(0, 0, -0.15);
      hand.add(palm);

      // Gờ lòng bàn tay để phân biệt rõ mặt lòng vs mu bàn tay
      const palmPad = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.05, 0.72), palmAccentMat);
      palmPad.position.set(0, 0.12, -0.15);
      hand.add(palmPad);

      // 4 ngón tay chỉ hướng +Z
      const fingerSpecs = [
        { x: -0.30, len: 0.76 },
        { x: -0.10, len: 0.88 },
        { x: 0.10, len: 0.84 },
        { x: 0.30, len: 0.68 }
      ];
      fingerSpecs.forEach((f, idx) => {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, f.len, 12), idx % 2 === 0 ? skinMat : palmAccentMat);
        cyl.rotation.x = Math.PI / 2;
        cyl.position.set(f.x, 0, 0.31 + f.len / 2);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), skinMat);
        tip.position.set(f.x, 0, 0.31 + f.len);
        hand.add(cyl, tip);
      });

      // Ngón cái choãi vuông góc 90 độ theo trục X (trái: +X, phải: -X)
      const thumbLen = 0.72;
      const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, thumbLen, 12), skinMat);
      thumb.rotation.z = Math.PI / 2;
      thumb.position.set(thumbSign * (0.43 + thumbLen / 2), 0, -0.05);
      const tTip = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), skinMat);
      tTip.position.set(thumbSign * (0.43 + thumbLen), 0, -0.05);
      hand.add(thumb, tTip);

      return hand;
    }

    /**
     * Dựng Xilanh kính + Piston + Thanh đẩy dùng chung cho Chương 2
     */
    createCylinderRig(radius = 1.45, height = 3.2) {
      const grp = new THREE.Group();
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.16,
        roughness: 0.15,
        metalness: 0.05,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 32, 1, true), glassMat);
      grp.add(wall);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(radius + 0.08, radius + 0.12, 0.18, 32),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 })
      );
      base.position.y = -height / 2 - 0.08;
      grp.add(base);

      const topRing = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.05, 12, 32),
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.3 })
      );
      topRing.rotation.x = Math.PI / 2;
      topRing.position.y = height / 2;
      grp.add(topRing);

      const piston = new THREE.Group();
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(radius - 0.04, radius - 0.04, 0.18, 32),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.3 })
      );
      const seal = new THREE.Mesh(
        new THREE.TorusGeometry(radius - 0.03, 0.035, 10, 32),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 })
      );
      seal.rotation.x = Math.PI / 2;
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 1.5, 16),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.25 })
      );
      rod.position.y = 0.84;
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.14, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
      );
      handle.position.y = 1.6;
      piston.add(disc, seal, rod, handle);
      piston.position.y = 0.6;
      grp.add(piston);

      return { group: grp, piston, radius, minY: -height / 2 + 0.06 };
    }

    createGasParticles(count, radius, minY, maxY, color = 0x38bdf8) {
      const particles = [];
      const geo = new THREE.SphereGeometry(0.075, 10, 10);
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1 });
        const m = new THREE.Mesh(geo, mat);
        const angle = Math.random() * Math.PI * 2;
        const rr = Math.sqrt(Math.random()) * (radius - 0.18);
        m.position.set(
          Math.cos(angle) * rr,
          minY + 0.12 + Math.random() * Math.max(0.2, maxY - minY - 0.24),
          Math.sin(angle) * rr
        );
        const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        m.userData.vel = v;
        particles.push(m);
      }
      return particles;
    }

    stepGasParticles(particles, radius, minY, maxY, speedScale = 1.0, dt = 0.016) {
      const rLim = radius - 0.12;
      const step = dt * 2.2 * speedScale;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const v = p.userData.vel;
        p.position.x += v.x * step;
        p.position.y += v.y * step;
        p.position.z += v.z * step;

        const r2 = p.position.x * p.position.x + p.position.z * p.position.z;
        if (r2 > rLim * rLim) {
          const r = Math.sqrt(r2) || 1;
          const nx = p.position.x / r;
          const nz = p.position.z / r;
          p.position.x = nx * rLim;
          p.position.z = nz * rLim;
          const dot = v.x * nx + v.z * nz;
          v.x -= 2 * dot * nx;
          v.z -= 2 * dot * nz;
        }
        if (p.position.y > maxY - 0.12) {
          p.position.y = maxY - 0.12;
          v.y = -Math.abs(v.y);
        }
        if (p.position.y < minY + 0.10) {
          p.position.y = minY + 0.10;
          v.y = Math.abs(v.y);
        }
      }
    }

    animate(now) {
      this.animId = requestAnimationFrame(this.animate);
      if (!this.lastFrameTs) this.lastFrameTs = now;
      let dt = (now - this.lastFrameTs) / 1000;
      this.lastFrameTs = now;
      if (dt > 0.05) dt = 0.05;

      const effectiveDt = this.isPaused ? 0 : dt * (this.slowMo ? 0.35 : 1.0);
      this.time += effectiveDt;

      this.update(effectiveDt, this.time);

      if (this.controls) this.controls.update();
      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      }
    }

    onResize() {
      if (!this.container || !this.renderer || !this.camera) return;
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      if (w <= 0 || h <= 0) return;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    destroy() {
      if (this.animId) cancelAnimationFrame(this.animId);
      window.removeEventListener('resize', this.onResize);
      if (this._resizeObs) {
        try { this._resizeObs.disconnect(); } catch (_) {}
      }
      this.restoreDefaultToolbars();
      [this.tabBar, this.legendOverlay, this.plotWrap, this.controlBar].forEach(el => {
        if (el && el.parentNode) el.parentNode.removeChild(el);
      });
      if (this.controls && typeof this.controls.dispose === 'function') {
        try { this.controls.dispose(); } catch (_) {}
      }
      if (this.renderer) {
        try {
          if (this.renderer.domElement && this.renderer.domElement.parentNode) {
            this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
          }
          this.renderer.dispose();
        } catch (_) {}
      }
    }
  }

  return VLXTSimBase3D;
});
