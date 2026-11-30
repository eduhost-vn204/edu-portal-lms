/**
 * NỀN TẢNG MÔ PHỎNG 3D DÙNG CHUNG — VẬT LÝ XUÂN TRƯỜNG (VLXT 3D LAB STUDIO)
 * - Tương thích ngược 100% với toàn bộ mô hình VLXTSimBase3D hiện có (B9–B14, B22–B23, B27–B28, B31–B35).
 * - Phong cách thiết bị phòng thí nghiệm 3D độc quyền VLXT:
 *   + Bàn quang học 3D (VLXT Optical Bench), Lưới vectơ trụ-nón đổi màu theo phổ cường độ |B|,
 *   + Nam châm N — VLXT — S với miền từ mũi tên vàng khi soi bên trong,
 *   + Cảm biến Hall cầm tay góc nghiêng 35° đo từ trường đơn vị chuẩn SGK mT,
 *   + La bàn vỏ đồng thau, Nguồn điện đa năng DC/AC để bàn,
 *   + Đèn dây tóc + LED phân cực I(+)/I(-), Điện kế/Mili-Vôn kế nghiêng 45°,
 *   + Bảng điều khiển VLXT Lab Console tối giản sắc nét — Zero AI Glow.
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

  function isObjectVisibleInTree(obj) {
    let cur = obj;
    while (cur) {
      if (cur.visible === false) return false;
      cur = cur.parent;
    }
    return true;
  }

  class VLXTSimBase3D {
    constructor(container, options = {}) {
      this.container = container;
      this.options = options;
      this.isModal = !!options.isModal;
      this.usePhetUI = !!(options.usePhetUI || options.useLabUI);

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

      // Direct 3D manipulation state
      this._draggables = [];
      this._dragState = null;
      this._raycaster = typeof THREE !== 'undefined' ? new THREE.Raycaster() : null;
      this._pointerNdc = typeof THREE !== 'undefined' ? new THREE.Vector2() : null;

      if (options.autoInit !== false && new.target === VLXTSimBase3D) {
        this.init();
      }
    }

    getSceneConfigs() {
      return [{ id: 'main', label: 'Mô hình 3D' }];
    }

    buildScenes() {}
    renderControls() {}
    getLegendHtml() { return ''; }
    update() {}
    onResetAll() {
      this.resetCamera();
    }

    init() {
      if (!this.container) return;
      const width = this.container.clientWidth || 420;
      const height = this.container.clientHeight || 340;

      // 1. Scene (Nền phòng thí nghiệm xanh đen VLXT sắc nét)
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(this.usePhetUI ? 0x060b16 : 0x070d1e);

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
      this.renderer.domElement.style.touchAction = 'none';
      this.container.appendChild(this.renderer.domElement);

      // 4. OrbitControls
      if (typeof THREE.OrbitControls !== 'undefined') {
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.06;
        this.controls.minDistance = 2.4;
        this.controls.maxDistance = 30;
      }

      // 5. Lights
      this.setupLights();

      // 6. HUD Overlay (top-left)
      this.legendOverlay = document.createElement('div');
      this.legendOverlay.className = 'sim-legend-overlay';
      this.legendOverlay.style.cssText = [
        'position:absolute',
        this.usePhetUI ? 'top:10px' : 'top:44px',
        'left:10px',
        'background:rgba(15,23,42,0.88)',
        'border:1px solid rgba(56,189,248,0.24)',
        'padding:7px 10px', 'border-radius:8px',
        'font-size:11.5px', 'line-height:1.45', 'color:#e2e8f0',
        'pointer-events:none', 'z-index:20',
        'display:flex', 'flex-direction:column', 'gap:3px',
        'text-align:left', 'max-width:280px',
        'box-shadow:0 2px 8px rgba(0,0,0,0.3)'
      ].join(';');
      this.container.appendChild(this.legendOverlay);

      // 7. 2D Plot Canvas Overlay
      this.plotWrap = document.createElement('div');
      this.plotWrap.className = 'sim-plot-overlay';
      this.plotWrap.style.cssText = [
        'position:absolute',
        this.usePhetUI ? 'bottom:50px' : 'bottom:10px',
        this.usePhetUI ? 'left:10px' : 'right:10px',
        'background:rgba(10,16,32,0.92)',
        'border:1px solid rgba(56,189,248,0.28)',
        'border-radius:8px', 'padding:6px',
        'z-index:21', 'display:none', 'pointer-events:none',
        'box-shadow:0 2px 8px rgba(0,0,0,0.3)'
      ].join(';');
      this.plotCanvas = document.createElement('canvas');
      this.plotCanvas.width = 240;
      this.plotCanvas.height = 150;
      this.plotCanvas.style.cssText = 'display:block;width:220px;height:138px;';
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
      this.setupPointerDrag();
      this.switchScene(0);

      // 9. Resize Observer & Window Resize
      this.onResize = this.onResize.bind(this);
      window.addEventListener('resize', this.onResize);
      if (typeof ResizeObserver !== 'undefined') {
        this._resizeObs = new ResizeObserver(() => this.onResize());
        this._resizeObs.observe(this.container);
      }

      // 10. Start Loop
      this.animate = this.animate.bind(this);
      this.animId = requestAnimationFrame(this.animate);
    }

    setupLights() {
      const amb = new THREE.AmbientLight(0xffffff, 0.80);
      this.scene.add(amb);

      const dir1 = new THREE.DirectionalLight(0xffffff, 0.92);
      dir1.position.set(6, 11, 8);
      this.scene.add(dir1);

      const dir2 = new THREE.DirectionalLight(0x7dd3fc, 0.42);
      dir2.position.set(-7, -3, -6);
      this.scene.add(dir2);
    }

    // ════════════════════════════════════════════════════════════
    // HỆ THỐNG KÉO-THẢ ĐẠO CỤ 3D TRỰC TIẾP (RAYCASTER + PLANE)
    // ════════════════════════════════════════════════════════════
    registerDraggable(object3D, opts = {}) {
      if (!object3D) return;
      this._draggables.push({
        object3D,
        planeNormal: (opts.planeNormal || new THREE.Vector3(0, 0, 1)).clone().normalize(),
        planePoint: (opts.planePoint || new THREE.Vector3(0, 0, 0)).clone(),
        bounds: opts.bounds || { minX: -5.5, maxX: 3.5, minY: -3.2, maxY: 3.2, minZ: -3, maxZ: 3 },
        onDragStart: opts.onDragStart || null,
        onDrag: opts.onDrag || null,
        onDragEnd: opts.onDragEnd || null
      });
    }

    clearDraggables() {
      this._draggables = [];
      this._dragState = null;
    }

    _updatePointerNdc(clientX, clientY) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this._pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this._pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    }

    _pickDraggable(clientX, clientY) {
      if (!this._draggables.length || !this._raycaster || !this.camera) return null;
      this._updatePointerNdc(clientX, clientY);
      this._raycaster.setFromCamera(this._pointerNdc, this.camera);

      const activeTargets = this._draggables.filter(d => isObjectVisibleInTree(d.object3D));
      if (!activeTargets.length) return null;

      let best = null;
      let bestDist = Infinity;
      for (const item of activeTargets) {
        const hits = this._raycaster.intersectObject(item.object3D, true);
        if (hits.length > 0 && hits[0].distance < bestDist) {
          bestDist = hits[0].distance;
          best = { item, hitPoint: hits[0].point };
        }
      }
      return best;
    }

    setupPointerDrag() {
      const dom = this.renderer.domElement;
      this._onPointerDown = (e) => {
        if (e.button !== undefined && e.button !== 0 && e.pointerType !== 'touch') return;
        const picked = this._pickDraggable(e.clientX, e.clientY);
        if (!picked) return;

        const { item } = picked;
        const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(
          item.planeNormal,
          item.object3D.getWorldPosition(new THREE.Vector3())
        );
        this._updatePointerNdc(e.clientX, e.clientY);
        this._raycaster.setFromCamera(this._pointerNdc, this.camera);
        const intersectPt = new THREE.Vector3();
        this._raycaster.ray.intersectPlane(plane, intersectPt);

        const worldPos = item.object3D.getWorldPosition(new THREE.Vector3());
        const offset = worldPos.sub(intersectPt);

        this._dragState = { item, plane, offset };
        if (this.controls) this.controls.enabled = false;
        dom.style.cursor = 'grabbing';
        if (dom.setPointerCapture && e.pointerId !== undefined) {
          try { dom.setPointerCapture(e.pointerId); } catch (_) {}
        }
        if (item.onDragStart) item.onDragStart(item.object3D.position);
      };

      this._onPointerMove = (e) => {
        if (this._dragState) {
          this._updatePointerNdc(e.clientX, e.clientY);
          this._raycaster.setFromCamera(this._pointerNdc, this.camera);
          const pt = new THREE.Vector3();
          if (this._raycaster.ray.intersectPlane(this._dragState.plane, pt)) {
            pt.add(this._dragState.offset);
            const parent = this._dragState.item.object3D.parent;
            if (parent) parent.worldToLocal(pt);
            const b = this._dragState.item.bounds;
            if (b) {
              if (typeof b.minX === 'number') pt.x = THREE.MathUtils.clamp(pt.x, b.minX, b.maxX);
              if (typeof b.minY === 'number') pt.y = THREE.MathUtils.clamp(pt.y, b.minY, b.maxY);
              if (typeof b.minZ === 'number') pt.z = THREE.MathUtils.clamp(pt.z, b.minZ, b.maxZ);
            }
            this._dragState.item.object3D.position.copy(pt);
            if (this._dragState.item.onDrag) this._dragState.item.onDrag(pt);
          }
          return;
        }
        const hovered = this._pickDraggable(e.clientX, e.clientY);
        dom.style.cursor = hovered ? 'grab' : 'default';
      };

      this._onPointerUp = (e) => {
        if (!this._dragState) return;
        const st = this._dragState;
        this._dragState = null;
        if (this.controls) this.controls.enabled = true;
        dom.style.cursor = 'grab';
        if (dom.releasePointerCapture && e.pointerId !== undefined) {
          try { dom.releasePointerCapture(e.pointerId); } catch (_) {}
        }
        if (st.item.onDragEnd) st.item.onDragEnd(st.item.object3D.position);
      };

      dom.addEventListener('pointerdown', this._onPointerDown);
      dom.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
    }

    // ════════════════════════════════════════════════════════════
    // ĐỒ HOẠ & UI ĐIỀU KHIỂN (VLXT LAB CONSOLE + LEGACY COMPAT)
    // ════════════════════════════════════════════════════════════
    getControlsContainer() {
      if (this.usePhetUI && this.labDock) {
        return this.labDock;
      }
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
      if (this.usePhetUI) {
        scope.querySelectorAll('.sim-hud-hint').forEach(el => { el.style.display = 'none'; });
      }
      if (!scope.hasAttribute('data-keep-formula')) {
        scope.querySelectorAll('.sim-formula-box').forEach(fb => { fb.style.display = 'none'; });
      }
    }

    restoreDefaultToolbars() {
      const scope = this.container.closest('.sim-modal-content') || this.container.closest('.sim-sidebar-card') || this.container.parentElement;
      if (!scope) return;
      scope.querySelectorAll('.sim-toolbar').forEach(tb => { tb.style.display = ''; });
      scope.querySelectorAll('.sim-hud-hint').forEach(el => { el.style.display = ''; });
      scope.querySelectorAll('.sim-formula-box').forEach(fb => { fb.style.display = ''; });
      scope.querySelectorAll('.sim-custom-controls').forEach(box => {
        if (box.parentElement) box.parentElement.removeChild(box);
      });
    }

    buildUI() {
      this.tabButtons = [];
      if (this.usePhetUI) {
        // VLXT Lab Console Dock (Dark Glass + Cyan Border)
        this.labDock = document.createElement('div');
        this.labDock.className = 'vlxt-lab-dock';
        this.labDock.style.cssText = [
          'position:absolute', 'top:10px', 'right:10px', 'width:228px',
          'max-height:calc(100% - 62px)', 'overflow-y:auto',
          'display:flex', 'flex-direction:column', 'gap:8px', 'z-index:26'
        ].join(';');
        this.phetDock = this.labDock;
        this.container.appendChild(this.labDock);

        // Bottom VLXT Lab Studio Navigation Bar + Flat Reset Button
        this.tabBar = document.createElement('div');
        this.tabBar.className = 'vlxt-bottom-bar';
        this.tabBar.style.cssText = [
          'position:absolute', 'bottom:0', 'left:0', 'right:0', 'height:40px',
          'background:rgba(10,16,32,0.96)', 'border-top:1px solid rgba(56,189,248,0.26)',
          'display:flex', 'align-items:center', 'justify-content:center', 'gap:10px',
          'padding:0 12px', 'z-index:25'
        ].join(';');

        const tabsWrap = document.createElement('div');
        tabsWrap.style.cssText = 'display:flex;align-items:center;gap:6px;overflow-x:auto;flex:0 1 auto;min-width:0;';

        this.scenes.forEach((sc, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = sc.label;
          btn.style.cssText = 'background:transparent;border:1px solid transparent;color:#cbd5e1;padding:4px 12px;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;font-family:inherit;transition:background 0.15s,border-color 0.15s;';
          btn.onclick = () => this.switchScene(idx);
          tabsWrap.appendChild(btn);
          this.tabButtons.push(btn);
        });

        this.labResetBtn = document.createElement('button');
        this.labResetBtn.type = 'button';
        this.labResetBtn.className = 'vlxt-reset-btn';
        this.labResetBtn.title = 'Đặt lại bàn thí nghiệm';
        this.labResetBtn.textContent = '↺ Đặt lại';
        this.labResetBtn.style.cssText = [
          'flex-shrink:0', 'padding:4px 11px', 'border-radius:6px',
          'background:#1e293b', 'border:1px solid rgba(56,189,248,0.35)',
          'color:#38bdf8', 'font-size:12px', 'font-weight:700',
          'cursor:pointer', 'white-space:nowrap', 'font-family:inherit'
        ].join(';');
        this.labResetBtn.onclick = () => this.onResetAll();

        this.tabBar.appendChild(tabsWrap);
        this.tabBar.appendChild(this.labResetBtn);
        this.container.appendChild(this.tabBar);
      } else {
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
      }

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

    toggleSlowMo() { this.slowMo = !this.slowMo; this.updateLegend(); return this.slowMo; }
    togglePause() { this.isPaused = !this.isPaused; this.refreshControls(); return this.isPaused; }
    toggleTemp() { this.hotMode = !this.hotMode; this.updateLegend(); return this.hotMode; }
    toggleMode() {
      this.focusMode = !this.focusMode;
      if (this.scenes.length > 1) this.switchScene((this.currentSceneIdx + 1) % this.scenes.length);
      return this.focusMode;
    }

    // ── VLXT Lab Console Dark-Glass Helpers (cùng chữ ký với makePhet* để tương thích 100%) ──
    makeVLXTCard(title) {
      const card = document.createElement('div');
      card.style.cssText = [
        'background:rgba(15,23,42,0.90)',
        'border:1px solid rgba(56,189,248,0.26)',
        'border-radius:10px', 'padding:8px 10px',
        'color:#f1f5f9', 'font-size:12px',
        'display:flex', 'flex-direction:column', 'gap:6px',
        'box-shadow:0 2px 8px rgba(0,0,0,0.32)'
      ].join(';');
      if (title) {
        const h = document.createElement('div');
        h.textContent = title;
        h.style.cssText = 'font-size:12px;font-weight:800;color:#38bdf8;border-bottom:1px solid rgba(56,189,248,0.20);padding-bottom:4px;letter-spacing:0.2px;';
        card.appendChild(h);
      }
      return card;
    }
    makePhetCard(title) { return this.makeVLXTCard(title); }

    makeVLXTCheckbox(label, checked, onChange) {
      const lbl = document.createElement('label');
      lbl.style.cssText = 'display:flex;align-items:center;gap:7px;cursor:pointer;font-size:11.8px;font-weight:600;color:#e2e8f0;user-select:none;';
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.checked = !!checked;
      inp.style.cssText = 'width:15px;height:15px;accent-color:#0ea5e9;cursor:pointer;flex-shrink:0;';
      inp.onchange = () => onChange(inp.checked);
      const sp = document.createElement('span');
      sp.textContent = label;
      lbl.appendChild(inp);
      lbl.appendChild(sp);
      return lbl;
    }
    makePhetCheckbox(label, checked, onChange) { return this.makeVLXTCheckbox(label, checked, onChange); }

    makeVLXTStepperSlider(label, min, max, step, value, unit, onChange) {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
      const top = document.createElement('div');
      top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:600;color:#cbd5e1;';
      const lEl = document.createElement('span');
      lEl.textContent = label;
      const vEl = document.createElement('span');
      vEl.textContent = `${value}${unit}`;
      vEl.style.cssText = 'background:#091020;border:1px solid rgba(56,189,248,0.35);padding:1px 6px;border-radius:4px;font-weight:800;color:#38bdf8;font-variant-numeric:tabular-nums;';
      top.appendChild(lEl);
      top.appendChild(vEl);

      const bar = document.createElement('div');
      bar.style.cssText = 'display:flex;align-items:center;gap:4px;';
      const btnDec = document.createElement('button');
      btnDec.type = 'button';
      btnDec.textContent = '−';
      btnDec.style.cssText = 'width:22px;height:22px;border:1px solid rgba(56,189,248,0.30);background:#1e293b;border-radius:5px;font-size:12px;font-weight:800;cursor:pointer;color:#e2e8f0;line-height:1;';
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = String(min);
      inp.max = String(max);
      inp.step = String(step);
      inp.value = String(value);
      inp.style.cssText = 'flex:1;min-width:0;accent-color:#0ea5e9;cursor:pointer;';
      const btnInc = document.createElement('button');
      btnInc.type = 'button';
      btnInc.textContent = '+';
      btnInc.style.cssText = 'width:22px;height:22px;border:1px solid rgba(56,189,248,0.30);background:#1e293b;border-radius:5px;font-size:12px;font-weight:800;cursor:pointer;color:#e2e8f0;line-height:1;';

      const setVal = (nv) => {
        const clamped = Math.max(min, Math.min(max, Math.round(nv / step) * step));
        inp.value = String(clamped);
        vEl.textContent = `${clamped}${unit}`;
        onChange(clamped);
      };
      inp.oninput = () => {
        const v = parseFloat(inp.value);
        vEl.textContent = `${v}${unit}`;
        onChange(v);
      };
      btnDec.onclick = () => setVal(parseFloat(inp.value) - step);
      btnInc.onclick = () => setVal(parseFloat(inp.value) + step);

      bar.appendChild(btnDec);
      bar.appendChild(inp);
      bar.appendChild(btnInc);
      wrap.appendChild(top);
      wrap.appendChild(bar);
      return wrap;
    }
    makePhetStepperSlider(label, min, max, step, value, unit, onChange) {
      return this.makeVLXTStepperSlider(label, min, max, step, value, unit, onChange);
    }

    makeVLXTActionBtn(label, onClick, isActive = false, activeColor = '#0284c7') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      let bg = '#1e293b';
      let border = '1px solid rgba(56,189,248,0.32)';
      let color = '#f1f5f9';
      if (isActive === true) {
        bg = activeColor;
        border = '1px solid #38bdf8';
        color = '#ffffff';
      } else if (typeof isActive === 'string') {
        if (isActive === '#fde68a') {
          bg = '#b45309'; border = '1px solid #f59e0b'; color = '#ffffff';
        } else if (isActive !== '#dbeafe') {
          bg = isActive;
        }
      }
      btn.style.cssText = `width:100%;padding:6px 8px;border-radius:7px;border:${border};background:${bg};color:${color};font-size:11.5px;font-weight:700;cursor:pointer;text-align:center;font-family:inherit;transition:background 0.15s;`;
      btn.onclick = onClick;
      return btn;
    }
    makePhetActionBtn(label, onClick, bgOrActive = false, color = null) {
      const b = this.makeVLXTActionBtn(label, onClick, bgOrActive);
      if (color && color !== '#0f172a') b.style.color = color;
      return b;
    }

    // ── Legacy Flat EdTech Helpers (Giữ nguyên cho B9-B14, B22-B23, B27-B28, B31-B35) ──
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

    // ── 2D Realtime Plot Helpers ──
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
      const padL = 34, padB = 24, padT = 22, padR = 14;
      ctx.fillStyle = '#091020';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(148,163,184,0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        const gy = padT + ((h - padT - padB) * i) / 4;
        ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(w - padR, gy); ctx.stroke();
        const gx = padL + ((w - padL - padR) * i) / 4;
        ctx.beginPath(); ctx.moveTo(gx, padT); ctx.lineTo(gx, h - padB); ctx.stroke();
      }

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

    // ════════════════════════════════════════════════════════════
    // TOÁN VẬT LÝ TRƯỜNG TỪ THỰC (LƯỠNG CỰC & ỐNG DÂY SOLENOID)
    // ════════════════════════════════════════════════════════════
    evalDipoleField(point, magPos, momentDir, halfL = 1.15, halfH = 0.30, halfD = 0.28, strengthScale = 1.0) {
      const dx = point.x - magPos.x;
      const dy = point.y - magPos.y;
      const dz = point.z - magPos.z;
      const m = momentDir.clone().normalize();

      const projAlong = dx * m.x + dy * m.y + dz * m.z;
      const perpSq = Math.max(0, dx * dx + dy * dy + dz * dz - projAlong * projAlong);
      if (Math.abs(projAlong) < halfL * 0.92 && perpSq < halfH * halfH * 0.95) {
        return m.clone().multiplyScalar(8.5 * strengthScale);
      }

      const poleDist = halfL * 0.80;
      const pN = new THREE.Vector3(magPos.x + m.x * poleDist, magPos.y + m.y * poleDist, magPos.z + m.z * poleDist);
      const pS = new THREE.Vector3(magPos.x - m.x * poleDist, magPos.y - m.y * poleDist, magPos.z - m.z * poleDist);

      const rN = point.clone().sub(pN);
      const rS = point.clone().sub(pS);
      const dN2 = rN.lengthSq() + 0.14;
      const dS2 = rS.lengthSq() + 0.14;

      const bN = rN.multiplyScalar(1 / Math.pow(dN2, 1.5));
      const bS = rS.multiplyScalar(1 / Math.pow(dS2, 1.5));
      return bN.sub(bS).multiplyScalar(3.6 * strengthScale);
    }

    evalSolenoidField(point, coilPos, turns, currentA, radius = 0.72) {
      const len = Math.max(0.5, turns * 0.26);
      const strength = (currentA / 5.0) * (turns / 3.0) * 1.15;
      if (Math.abs(strength) < 0.001) return new THREE.Vector3(0, 0, 0);
      const dir = new THREE.Vector3(strength >= 0 ? 1 : -1, 0, 0);
      return this.evalDipoleField(point, coilPos, dir, len * 0.55, radius * 0.8, radius * 0.8, Math.abs(strength));
    }

    // ════════════════════════════════════════════════════════════
    // BỘ ĐẠO CỤ PHÒNG THÍ NGHIỆM 3D ĐỘC QUYỀN VLXT LAB STUDIO
    // ════════════════════════════════════════════════════════════
    createLabBenchGrid3D(opts = {}) {
      const y = typeof opts.y === 'number' ? opts.y : -2.35;
      const w = opts.width || 16;
      const d = opts.depth || 7.5;
      const grp = new THREE.Group();

      const tableTop = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.12, d),
        new THREE.MeshStandardMaterial({ color: 0x0b1324, roughness: 0.72, metalness: 0.22 })
      );
      tableTop.position.set(0, y - 0.07, 0);

      const grid = new THREE.GridHelper(w, 32, 0x1e3a5f, 0x162238);
      grid.position.set(0, y + 0.002, 0);
      grid.scale.z = d / w;

      const frontRail = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.035, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.55, roughness: 0.35 })
      );
      frontRail.position.set(0, y - 0.015, d / 2);

      grp.add(tableTop, grid, frontRail);
      return grp;
    }

    createLetterCanvasTex(letter, bgHex, textHex = '#ffffff', subTag = '') {
      const c = document.createElement('canvas');
      c.width = 160; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 160, 128);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 5;
      ctx.strokeRect(3, 3, 154, 122);
      ctx.fillStyle = textHex;
      ctx.font = `bold ${letter.length > 2 ? 40 : 72}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, 80, subTag ? 54 : 66);
      if (subTag) {
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillText(subTag, 80, 102);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    createVLXTBarMagnet(length = 2.35, height = 0.62, depth = 0.54) {
      const grp = new THREE.Group();
      const bandW = 0.34;
      const halfPole = (length - bandW) / 2;

      const texN = this.createLetterCanvasTex('N', '#e11d48', '#ffffff');
      const texS = this.createLetterCanvasTex('S', '#0284c7', '#ffffff');
      const texBand = this.createLetterCanvasTex('VLXT', '#334155', '#38bdf8');

      const redPlain = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.32, metalness: 0.18, transparent: true, opacity: 1 });
      const redFace = new THREE.MeshStandardMaterial({ map: texN, roughness: 0.32, metalness: 0.12, transparent: true, opacity: 1 });
      const bluePlain = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32, metalness: 0.18, transparent: true, opacity: 1 });
      const blueFace = new THREE.MeshStandardMaterial({ map: texS, roughness: 0.32, metalness: 0.12, transparent: true, opacity: 1 });
      const bandMat = new THREE.MeshStandardMaterial({ map: texBand, roughness: 0.25, metalness: 0.65, transparent: true, opacity: 1 });
      const bandSideMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.25, metalness: 0.72, transparent: true, opacity: 1 });

      const nMesh = new THREE.Mesh(
        new THREE.BoxGeometry(halfPole, height, depth),
        [redPlain, redPlain, redFace, redPlain, redFace, redPlain]
      );
      nMesh.position.x = bandW / 2 + halfPole / 2;

      const sMesh = new THREE.Mesh(
        new THREE.BoxGeometry(halfPole, height, depth),
        [bluePlain, bluePlain, blueFace, bluePlain, blueFace, bluePlain]
      );
      sMesh.position.x = -(bandW / 2 + halfPole / 2);

      const centerBand = new THREE.Mesh(
        new THREE.BoxGeometry(bandW, height + 0.03, depth + 0.03),
        [bandSideMat, bandSideMat, bandMat, bandSideMat, bandMat, bandSideMat]
      );

      const edgeWire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(length, height, depth)),
        new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.55 })
      );

      // 10 mũi tên spin miền từ màu vàng kim bên trong tinh thể nam châm (thay thế kim hình thoi)
      const innerGroup = new THREE.Group();
      innerGroup.visible = false;
      const spinMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.25 });
      const shaftGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.20, 8);
      const coneGeo = new THREE.ConeGeometry(0.056, 0.12, 10);

      for (const rY of [-0.14, 0.14]) {
        for (let i = 0; i < 5; i++) {
          const cX = -0.80 + i * 0.40;
          const sp = new THREE.Group();
          const sh = new THREE.Mesh(shaftGeo, spinMat);
          sh.rotation.z = -Math.PI / 2;
          sh.position.x = -0.04;
          const hd = new THREE.Mesh(coneGeo, spinMat);
          hd.rotation.z = -Math.PI / 2;
          hd.position.x = 0.11;
          sp.add(sh, hd);
          sp.position.set(cX, rY, 0);
          innerGroup.add(sp);
        }
      }

      grp.add(nMesh, sMesh, centerBand, edgeWire, innerGroup);

      const allShellMats = [redPlain, redFace, bluePlain, blueFace, bandMat, bandSideMat];
      grp.setSeeInside = (flag) => {
        innerGroup.visible = !!flag;
        allShellMats.forEach(m => {
          m.opacity = flag ? 0.22 : 1.0;
          m.depthWrite = !flag;
        });
      };
      grp.setFlipped = (flipped) => {
        grp.rotation.y = flipped ? Math.PI : 0;
      };
      return grp;
    }
    createPhetBarMagnet(length = 2.35, height = 0.62, depth = 0.54) {
      return this.createVLXTBarMagnet(length, height, depth);
    }

    createVLXTVectorArrow3D() {
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 8), mat);
      shaft.rotation.z = -Math.PI / 2;
      shaft.position.x = -0.04;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.12, 10), mat);
      cone.rotation.z = -Math.PI / 2;
      cone.position.x = 0.11;
      g.add(shaft, cone);
      g._mat = mat;
      return g;
    }

    createVLXTVectorFieldGrid(opts = {}) {
      const cols = opts.cols || 13;
      const rows = opts.rows || 9;
      const layers = opts.layers || 1;
      const spanX = opts.spanX || 8.8;
      const spanY = opts.spanY || 4.8;
      const spanZ = opts.spanZ || 2.2;

      const gridGroup = new THREE.Group();
      const vectors = [];

      for (let l = 0; l < layers; l++) {
        const z = layers === 1 ? 0 : -spanZ / 2 + (l / Math.max(1, layers - 1)) * spanZ;
        for (let r = 0; r < rows; r++) {
          const y = -spanY / 2 + (r / Math.max(1, rows - 1)) * spanY;
          for (let c = 0; c < cols; c++) {
            const x = -spanX / 2 + (c / Math.max(1, cols - 1)) * spanX;
            const arr = this.createVLXTVectorArrow3D();
            arr.position.set(x, y, z);
            gridGroup.add(arr);
            vectors.push({ mesh: arr, layer: l });
          }
        }
      }

      // Phổ màu cường độ trường VLXT: Xanh dương (yếu) -> Lục lam -> Xanh lá -> Cam -> Đỏ (mạnh)
      const cLow = new THREE.Color(0x3b82f6);
      const cMid = new THREE.Color(0x10b981);
      const cWarm = new THREE.Color(0xf59e0b);
      const cHigh = new THREE.Color(0xef4444);
      const tmpColor = new THREE.Color();
      const xAxis = new THREE.Vector3(1, 0, 0);

      gridGroup.updateField = (evalBFn, strengthScale = 0.75, show3DLayers = false) => {
        const worldPos = new THREE.Vector3();
        for (const v of vectors) {
          if (layers > 1 && !show3DLayers && Math.abs(v.mesh.position.z) > 0.05) {
            v.mesh.visible = false;
            continue;
          }
          v.mesh.visible = strengthScale > 0.01;
          if (!v.mesh.visible) continue;

          worldPos.copy(v.mesh.position);
          const B = evalBFn(worldPos);
          const mag = B.length();
          if (mag > 1e-5) {
            const dir = B.clone().divideScalar(mag);
            v.mesh.quaternion.setFromUnitVectors(xAxis, dir);
          }

          const norm = THREE.MathUtils.clamp(Math.pow(mag / 2.2, 0.45) * strengthScale, 0, 1);
          if (norm < 0.35) {
            tmpColor.copy(cLow).lerp(cMid, norm / 0.35);
          } else if (norm < 0.70) {
            tmpColor.copy(cMid).lerp(cWarm, (norm - 0.35) / 0.35);
          } else {
            tmpColor.copy(cWarm).lerp(cHigh, (norm - 0.70) / 0.30);
          }
          v.mesh._mat.color.copy(tmpColor);
          v.mesh._mat.opacity = 0.24 + norm * 0.76;
          const sc = 0.65 + norm * 0.55;
          v.mesh.scale.set(sc, sc * 0.92, sc * 0.92);
        }
      };

      return gridGroup;
    }
    createBFieldNeedleGrid(opts = {}) { return this.createVLXTVectorFieldGrid(opts); }

    createVLXTTableCompass3D(radius = 0.56) {
      const grp = new THREE.Group();
      // Vỏ đồng thau + vành bezel
      const housing = new THREE.Mesh(
        new THREE.CylinderGeometry(radius + 0.05, radius + 0.07, 0.14, 36),
        new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.72, roughness: 0.28 })
      );
      housing.rotation.x = Math.PI / 2;
      housing.position.z = -0.05;

      const bezel = new THREE.Mesh(
        new THREE.TorusGeometry(radius + 0.02, 0.045, 14, 36),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.78, roughness: 0.22 })
      );

      // Mặt la bàn in chữ B-Đ-N-T sắc nét
      const cvs = document.createElement('canvas');
      cvs.width = 256; cvs.height = 256;
      const ctx = cvs.getContext('2d');
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(128, 128, 114, 0, Math.PI * 2); ctx.stroke();

      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.strokeStyle = i % 4 === 0 ? '#f59e0b' : '#475569';
        ctx.lineWidth = i % 4 === 0 ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96);
        ctx.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112);
        ctx.stroke();
      }
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ef4444'; ctx.fillText('N', 128, 28);
      ctx.fillStyle = '#94a3b8'; ctx.fillText('S', 128, 228);
      ctx.fillStyle = '#38bdf8'; ctx.fillText('E', 228, 128);
      ctx.fillStyle = '#38bdf8'; ctx.fillText('W', 28, 128);

      const faceTex = new THREE.CanvasTexture(cvs);
      const face = new THREE.Mesh(
        new THREE.CircleGeometry(radius - 0.01, 32),
        new THREE.MeshBasicMaterial({ map: faceTex })
      );
      face.position.z = 0.025;
      grp.add(housing, bezel, face);

      // Kim la bàn thuôn nhọn Đỏ - Bạc
      const needlePivot = new THREE.Group();
      needlePivot.position.z = 0.055;
      const nTip = new THREE.Mesh(
        new THREE.ConeGeometry(0.075, radius * 0.78, 8),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
      );
      nTip.rotation.z = -Math.PI / 2;
      nTip.position.x = radius * 0.38;

      const sTip = new THREE.Mesh(
        new THREE.ConeGeometry(0.075, radius * 0.78, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 })
      );
      sTip.rotation.z = Math.PI / 2;
      sTip.position.x = -radius * 0.38;

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.04, 14),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.75 })
      );
      cap.rotation.x = Math.PI / 2;
      needlePivot.add(nTip, sTip, cap);
      grp.add(needlePivot);

      let curAngle = 0;
      grp.updateNeedle = (Bvec) => {
        if (!Bvec || Bvec.lengthSq() < 1e-8) return;
        const targetAngle = Math.atan2(Bvec.y, Bvec.x);
        let diff = targetAngle - curAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        curAngle += diff * 0.25;
        needlePivot.rotation.z = curAngle;
      };
      return grp;
    }
    createPhetCompass3D(radius = 0.56) { return this.createVLXTTableCompass3D(radius); }

    createVLXTHallProbe3D() {
      const grp = new THREE.Group();

      // Thân cảm biến cầm tay màu than chì VLXT + viền cyan
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.88, 1.38, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.35 })
      );
      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.90, 1.40, 0.24)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8 })
      );
      grp.add(body, border);

      // Đầu dò Hall nghiêng 35° gắn ở góc trên bên trái kết thúc tại điểm cảm biến xanh lá
      const wandGroup = new THREE.Group();
      wandGroup.position.set(-0.45, 0.68, 0);
      wandGroup.rotation.z = (35 * Math.PI) / 180;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.025, 0.58, 12),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.22 })
      );
      stem.position.y = 0.28;
      const tipCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.09, 12),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
      );
      tipCollar.position.y = 0.10;
      const sensorDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 14, 14),
        new THREE.MeshBasicMaterial({ color: 0x10b981 })
      );
      sensorDot.position.y = 0.59;
      wandGroup.add(stem, tipCollar, sensorDot);
      grp.add(wandGroup);

      // Màn hình OLED hiển thị đơn vị SGK Việt Nam: mT (milliTesla)
      const cvs = document.createElement('canvas');
      cvs.width = 340; cvs.height = 248;
      const ctx = cvs.getContext('2d');
      const tex = new THREE.CanvasTexture(cvs);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.70, 1.22),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      screen.position.z = 0.12;
      grp.add(screen);

      grp.getProbeWorldPos = () => {
        const p = new THREE.Vector3();
        sensorDot.getWorldPosition(p);
        return p;
      };

      grp.updateReading = (Bvec) => {
        const scaleMT = 1.25; // Chuyển sang đơn vị mT trực quan cho chương trình Lý 12
        const bx = (Bvec ? Bvec.x : 0) * scaleMT;
        const by = (Bvec ? Bvec.y : 0) * scaleMT;
        const b = Math.hypot(bx, by);
        const deg = b > 1e-4 ? (Math.atan2(by, bx) * 180) / Math.PI : 0;

        ctx.fillStyle = '#091020';
        ctx.fillRect(0, 0, 340, 248);
        ctx.fillStyle = '#0369a1';
        ctx.fillRect(0, 0, 340, 44);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CẢM BIẾN HALL (mT)', 170, 29);

        const rows = [
          ['|B|', `${b.toFixed(2)} mT`, '#fbbf24'],
          ['Bx', `${bx.toFixed(2)} mT`, '#38bdf8'],
          ['By', `${by.toFixed(2)} mT`, '#10b981'],
          ['Góc α', `${deg.toFixed(1)}°`, '#f1f5f9']
        ];
        rows.forEach(([k, val, col], idx) => {
          const y = 80 + idx * 42;
          ctx.textAlign = 'left';
          ctx.fillStyle = '#94a3b8';
          ctx.font = 'bold 21px system-ui, sans-serif';
          ctx.fillText(k, 20, y);
          ctx.textAlign = 'right';
          ctx.fillStyle = col;
          ctx.font = 'bold 22px monospace';
          ctx.fillText(val, 320, y);
        });
        tex.needsUpdate = true;
      };

      grp.updateReading(new THREE.Vector3(0, 0, 0));
      return grp;
    }
    createPhetFieldMeter3D() { return this.createVLXTHallProbe3D(); }

    createVLXTPowerSupply3D() {
      const grp = new THREE.Group();
      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(1.52, 0.72, 0.56),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.35 })
      );
      const trim = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.53, 0.73, 0.57)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8 })
      );

      // Cọc đấu dây Đỏ (+) & Đen (-)
      const postRed = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
      );
      postRed.rotation.x = Math.PI / 2;
      postRed.position.set(0.54, -0.18, 0.32);

      const postBlack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
      );
      postBlack.rotation.x = Math.PI / 2;
      postBlack.position.set(-0.54, -0.18, 0.32);

      // Dây đồng dẫn xuống ống dây
      const leadMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7, roughness: 0.25 });
      const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.65, 10), leadMat);
      l1.position.set(-0.54, -0.52, 0);
      const l2 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.65, 10), leadMat);
      l2.position.set(0.54, -0.52, 0);

      // Màn hình LED nguồn
      const cvs = document.createElement('canvas');
      cvs.width = 256; cvs.height = 104;
      const ctx = cvs.getContext('2d');
      const tex = new THREE.CanvasTexture(cvs);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.32, 0.48),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      screen.position.set(0, 0.08, 0.285);

      grp.add(chassis, trim, postRed, postBlack, l1, l2, screen);

      grp.setDisplay = (text, isAC = false) => {
        ctx.fillStyle = '#091020';
        ctx.fillRect(0, 0, 256, 104);
        ctx.fillStyle = isAC ? '#0284c7' : '#0f172a';
        ctx.fillRect(0, 0, 256, 26);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isAC ? 'NGUỒN XOAY CHIỀU (AC)' : 'NGUỒN MỘT CHIỀU VLXT', 128, 18);

        ctx.fillStyle = isAC ? '#38bdf8' : '#10b981';
        ctx.font = 'bold 34px monospace';
        ctx.fillText(text, 128, 72);
        tex.needsUpdate = true;
      };
      grp.setDisplay('+10.0 V DC', false);
      return grp;
    }

    createCopperCoil3D(opts = {}) {
      const radius = opts.radius || 0.72;
      const turns = opts.turns || 4;
      const pitch = opts.pitch || 0.28;
      const wireRadius = opts.wireRadius || 0.055;
      const electronCount = opts.electronCount || Math.max(12, turns * 6);

      const grp = new THREE.Group();
      const totalLen = turns * pitch;
      const pts = [];
      const steps = turns * 28;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const ang = u * turns * Math.PI * 2;
        const x = -totalLen / 2 + u * totalLen;
        pts.push(new THREE.Vector3(x, Math.cos(ang) * radius, Math.sin(ang) * radius));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, steps * 2, wireRadius, 10, false);
      const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.74, roughness: 0.24 });
      const tube = new THREE.Mesh(tubeGeo, copperMat);
      grp.add(tube);

      const electrons = [];
      const eGeo = new THREE.SphereGeometry(wireRadius * 1.15, 10, 10);
      const eMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      for (let i = 0; i < electronCount; i++) {
        const m = new THREE.Mesh(eGeo, eMat);
        const phase = i / electronCount;
        m.position.copy(curve.getPointAt(phase));
        grp.add(m);
        electrons.push({ mesh: m, phase });
      }

      grp.stepElectrons = (dt, speedSigned) => {
        for (const e of electrons) {
          e.phase = (e.phase + dt * speedSigned) % 1;
          if (e.phase < 0) e.phase += 1;
          e.mesh.position.copy(curve.getPointAt(e.phase));
        }
      };
      return grp;
    }

    createVLXTLedLampStand3D() {
      const grp = new THREE.Group();

      // Đế hộp VLXT chứa 2 đèn LED phân cực I(+) và I(-) + bóng dây tóc trung tâm
      const stand = new THREE.Mesh(
        new THREE.BoxGeometry(1.26, 0.32, 0.46),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.38 })
      );
      stand.position.y = -0.30;
      const bezel = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.27, 0.33, 0.47)),
        new THREE.LineBasicMaterial({ color: 0x475569 })
      );
      bezel.position.y = -0.30;

      // Vòm thủy tinh bóng đèn dây tóc ở giữa
      const socket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.21, 0.16, 18),
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 })
      );
      socket.position.y = -0.08;
      const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.25, roughness: 0.12 });
      const glass = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 22), glassMat);
      glass.position.y = 0.25;

      const coreMat = new THREE.MeshStandardMaterial({ color: 0x64748b, emissive: 0xfacc15, emissiveIntensity: 0 });
      const coreGlow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), coreMat);
      coreGlow.position.y = 0.24;

      // Vòng sáng đồng tâm dịu mắt bên trong chao đèn (không vẽ 16 que tia PhET)
      const haloMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0, side: THREE.DoubleSide });
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.56, 28), haloMat);
      halo.position.set(0, 0.25, -0.02);

      // LED Đỏ bên trái: I(+) | LED Xanh lá bên phải: I(-)
      const ledPosMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 0 });
      const ledPos = new THREE.Mesh(new THREE.SphereGeometry(0.10, 14, 14), ledPosMat);
      ledPos.position.set(-0.42, -0.10, 0.14);

      const ledNegMat = new THREE.MeshStandardMaterial({ color: 0x052e16, emissive: 0x10b981, emissiveIntensity: 0 });
      const ledNeg = new THREE.Mesh(new THREE.SphereGeometry(0.10, 14, 14), ledNegMat);
      ledNeg.position.set(0.42, -0.10, 0.14);

      // Nhãn mặt trước đế đèn
      const cvs = document.createElement('canvas');
      cvs.width = 256; cvs.height = 64;
      const ctx = cvs.getContext('2d');
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 256, 64);
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f87171'; ctx.fillText('I (+)', 48, 32);
      ctx.fillStyle = '#cbd5e1'; ctx.fillText('VLXT', 128, 32);
      ctx.fillStyle = '#34d399'; ctx.fillText('I (−)', 208, 32);
      const plateTex = new THREE.CanvasTexture(cvs);
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.25), new THREE.MeshBasicMaterial({ map: plateTex }));
      plate.position.set(0, -0.30, 0.236);

      grp.add(stand, bezel, socket, glass, coreGlow, halo, ledPos, ledNeg, plate);

      grp.setCurrentSigned = (normSigned) => {
        const mag = THREE.MathUtils.clamp(Math.abs(normSigned), 0, 1.2);
        coreMat.emissiveIntensity = mag * 1.9;
        coreMat.color.setHex(mag > 0.08 ? 0xfef08a : 0x64748b);
        halo.visible = mag > 0.05;
        haloMat.opacity = Math.min(0.45, mag * 0.42);
        halo.scale.setScalar(0.85 + mag * 0.45);

        if (normSigned > 0.04) {
          ledPosMat.emissiveIntensity = Math.min(2.2, mag * 2.2);
          ledPosMat.color.setHex(0xef4444);
          ledNegMat.emissiveIntensity = 0;
          ledNegMat.color.setHex(0x052e16);
        } else if (normSigned < -0.04) {
          ledNegMat.emissiveIntensity = Math.min(2.2, mag * 2.2);
          ledNegMat.color.setHex(0x10b981);
          ledPosMat.emissiveIntensity = 0;
          ledPosMat.color.setHex(0x450a0a);
        } else {
          ledPosMat.emissiveIntensity = 0;
          ledNegMat.emissiveIntensity = 0;
          ledPosMat.color.setHex(0x450a0a);
          ledNegMat.color.setHex(0x052e16);
        }
      };

      grp.setBrightness = (level) => {
        grp.setCurrentSigned(Math.abs(level));
      };

      return grp;
    }
    createIncandescentBulb3D() { return this.createVLXTLedLampStand3D(); }

    createVLXTBenchMeter3D(title = 'Mili-Vôn kế (mV)') {
      const grp = new THREE.Group();
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, 1.18, 0.28),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.36, metalness: 0.38 })
      );
      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.80, 1.20, 0.30)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8 })
      );
      grp.add(box, border);

      const cvs = document.createElement('canvas');
      cvs.width = 280; cvs.height = 180;
      const ctx = cvs.getContext('2d');
      ctx.fillStyle = '#091020';
      ctx.fillRect(0, 0, 280, 180);
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(0, 0, 280, 34);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, 140, 23);

      // Cung chia độ rõ nét
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(140, 152, 92, Math.PI * 1.16, Math.PI * 1.84);
      ctx.stroke();

      for (let i = -4; i <= 4; i++) {
        const a = -Math.PI / 2 + i * 0.22;
        ctx.strokeStyle = i === 0 ? '#facc15' : '#94a3b8';
        ctx.lineWidth = i === 0 ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(140 + Math.cos(a) * 80, 152 + Math.sin(a) * 80);
        ctx.lineTo(140 + Math.cos(a) * 94, 152 + Math.sin(a) * 94);
        ctx.stroke();
      }

      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('−', 38, 114);
      ctx.fillStyle = '#facc15';
      ctx.fillText('0', 140, 54);
      ctx.fillStyle = '#10b981';
      ctx.fillText('+', 242, 114);

      const tex = new THREE.CanvasTexture(cvs);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.04), new THREE.MeshBasicMaterial({ map: tex }));
      face.position.z = 0.145;
      grp.add(face);

      const needlePivot = new THREE.Group();
      needlePivot.position.set(0, -0.36, 0.16);
      const needle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.58, 0.02), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      needle.position.y = 0.26;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      cap.rotation.x = Math.PI / 2;
      needlePivot.add(needle, cap);
      grp.add(needlePivot);

      let curVal = 0;
      grp.setVoltage = (normSigned) => {
        const clamped = THREE.MathUtils.clamp(normSigned, -1, 1);
        curVal += (clamped - curVal) * 0.28;
        needlePivot.rotation.z = -curVal * 1.05;
      };
      return grp;
    }
    createAnalogVoltmeter3D(title = 'Mili-Vôn kế (mV)') { return this.createVLXTBenchMeter3D(title); }

    // ── Legacy Geometry Helpers (Giữ nguyên 100%) ──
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
      return this.createVLXTBarMagnet(length, height, depth);
    }

    create3DHand(mode = 'left-flat') {
      const hand = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2be96, roughness: 0.56, metalness: 0.03 });
      const palmShadeMat = new THREE.MeshStandardMaterial({ color: 0xe6a57e, roughness: 0.62, metalness: 0.02 });
      const nailMat = new THREE.MeshStandardMaterial({ color: 0xfce7d6, roughness: 0.32, metalness: 0.05 });
      const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.48, metalness: 0.05 });
      const cuffTrimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.50, metalness: 0.04 });

      const yAxis = new THREE.Vector3(0, 1, 0);

      // Hàm dựng ngón tay nhiều đốt khớp cầu-trụ mượt kèm móng tay ở đốt cuối
      const buildArticulatedFinger = (pts, radii, nailNormal) => {
        const fg = new THREE.Group();
        for (let i = 0; i < pts.length; i++) {
          const joint = new THREE.Mesh(
            new THREE.SphereGeometry(radii[i], 16, 14),
            i === 0 ? palmShadeMat : skinMat
          );
          joint.position.copy(pts[i]);
          fg.add(joint);

          if (i < pts.length - 1) {
            const p0 = pts[i];
            const p1 = pts[i + 1];
            const diff = p1.clone().sub(p0);
            const len = diff.length();
            if (len > 1e-4) {
              const seg = new THREE.Mesh(
                new THREE.CylinderGeometry(radii[i + 1], radii[i], len, 16),
                skinMat
              );
              seg.position.copy(p0).add(p1).multiplyScalar(0.5);
              seg.quaternion.setFromUnitVectors(yAxis, diff.clone().normalize());
              fg.add(seg);
            }
          }
        }

        // Móng tay bầu dục dẹt đặt trên mặt lưng đốt xa
        if (nailNormal && pts.length >= 2) {
          const pPrev = pts[pts.length - 2];
          const pTip = pts[pts.length - 1];
          const rTip = radii[radii.length - 1];
          const dirTip = pTip.clone().sub(pPrev).normalize();
          const nUp = nailNormal.clone().normalize();
          // Trực giao hóa nUp theo dirTip
          const orthoUp = nUp.clone().sub(dirTip.clone().multiplyScalar(nUp.dot(dirTip))).normalize();
          const right = new THREE.Vector3().crossVectors(orthoUp, dirTip).normalize();

          const nail = new THREE.Mesh(new THREE.SphereGeometry(rTip * 0.72, 12, 10), nailMat);
          nail.position.copy(pPrev).lerp(pTip, 0.65).addScaledVector(orthoUp, rTip * 0.85);
          const rotM = new THREE.Matrix4().makeBasis(right, orthoUp, dirTip);
          nail.quaternion.setFromRotationMatrix(rotM);
          nail.scale.set(0.84, 0.26, 1.18);
          fg.add(nail);
        }
        return fg;
      };

      // Hàm dựng đoạn cẳng tay + cổ tay áo thuôn elip
      const buildForearm = (wristPt, elbowPt) => {
        const ag = new THREE.Group();
        const dir = elbowPt.clone().sub(wristPt);
        const totalLen = dir.length();
        const dirN = dir.clone().normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(yAxis, dirN);

        // Cổ tay da nối vào tay áo
        const skinLen = totalLen * 0.36;
        const wristArm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, skinLen, 18), skinMat);
        wristArm.position.copy(wristPt).addScaledVector(dirN, skinLen * 0.5);
        wristArm.quaternion.copy(quat);
        wristArm.scale.set(1.18, 1.0, 0.64);
        ag.add(wristArm);

        // Viền cổ tay áo blouse trắng
        const trimLen = totalLen * 0.14;
        const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.255, trimLen, 18), cuffTrimMat);
        trim.position.copy(wristPt).addScaledVector(dirN, skinLen + trimLen * 0.45);
        trim.quaternion.copy(quat);
        trim.scale.set(1.22, 1.0, 0.70);
        ag.add(trim);

        // Ống tay áo xanh
        const sleeveLen = totalLen * 0.54;
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, sleeveLen, 18), sleeveMat);
        sleeve.position.copy(wristPt).addScaledVector(dirN, skinLen + trimLen * 0.85 + sleeveLen * 0.5);
        sleeve.quaternion.copy(quat);
        sleeve.scale.set(1.22, 1.0, 0.72);
        ag.add(sleeve);
        return ag;
      };

      if (mode === 'right-grip') {
        // Bàn tay phải nắm dây dẫn thẳng (dòng I hướng +Y, B quay ngược chiều kim đồng hồ nhìn từ trên)
        // Cẳng tay đến từ bên phải (+X), lòng bàn tay úp từ phía sau (-Z), ngón cái chỉ lên (+Y),
        // 4 ngón khum vòng qua trái (-X) sang trước (+Z) và chỉ mũi về bên phải (+X).
        hand.add(buildForearm(new THREE.Vector3(0.42, -0.08, -0.04), new THREE.Vector3(1.06, -0.34, 0.04)));

        // Cổ tay bo tròn
        const wristBridge = new THREE.Mesh(new THREE.SphereGeometry(0.20, 18, 14), skinMat);
        wristBridge.position.set(0.36, -0.06, -0.05);
        wristBridge.scale.set(1.05, 1.15, 0.72);
        hand.add(wristBridge);

        // Gót bàn tay & cạnh ngoài phải ôm phía phải-sau dây dẫn (cách tâm dây r >= 0.16)
        const heelPalm = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), skinMat);
        heelPalm.position.set(0.24, -0.04, -0.14);
        heelPalm.scale.set(0.68, 1.16, 0.72);
        heelPalm.rotation.y = 0.45;
        hand.add(heelPalm);

        // Vòm mu/lòng bàn tay uốn phía sau dây dẫn (-Z)
        const backArch = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 16), skinMat);
        backArch.position.set(0.01, 0.01, -0.22);
        backArch.scale.set(1.04, 1.14, 0.44);
        hand.add(backArch);

        // Đệm lòng bàn tay áp phía sau dây
        const innerPad = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), palmShadeMat);
        innerPad.position.set(0.04, 0.01, -0.17);
        innerPad.scale.set(0.95, 1.02, 0.36);
        hand.add(innerPad);

        // Cơ mô cái (Thenar) bên phải-trước dẫn lên gốc ngón cái
        const thenar = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), palmShadeMat);
        thenar.position.set(0.24, 0.05, 0.07);
        thenar.scale.set(0.84, 1.18, 0.82);
        hand.add(thenar);

        // Ngón cái duỗi thẳng lên +Y song song dây dẫn (móng quay ra trước-phải)
        hand.add(buildArticulatedFinger(
          [
            new THREE.Vector3(0.24, 0.08, 0.10),
            new THREE.Vector3(0.23, 0.34, 0.12),
            new THREE.Vector3(0.21, 0.60, 0.11),
            new THREE.Vector3(0.20, 0.85, 0.09)
          ],
          [0.105, 0.084, 0.070, 0.058],
          new THREE.Vector3(0.35, 0.0, 0.94)
        ));

        // 4 ngón tay khum 3 đốt ôm quanh dây (dây có bán kính 0.085, ngón đi ở bán kính ~0.22)
        const gripSpecs = [
          { y: 0.23, r: 0.215, radii: [0.074, 0.066, 0.058, 0.050], tEnd: 0.96 }, // Ngón trỏ
          { y: 0.07, r: 0.225, radii: [0.078, 0.070, 0.061, 0.053], tEnd: 0.85 }, // Ngón giữa
          { y: -0.09, r: 0.215, radii: [0.072, 0.064, 0.056, 0.048], tEnd: 0.98 }, // Ngón áp út
          { y: -0.24, r: 0.200, radii: [0.062, 0.055, 0.048, 0.041], tEnd: 1.24 }  // Ngón út
        ];
        gripSpecs.forEach((fg) => {
          const thetas = [3.95, 2.95, 1.90, fg.tEnd];
          const pts = thetas.map((th, idx) => new THREE.Vector3(
            Math.cos(th) * fg.r,
            fg.y + (idx === 3 ? -0.01 : 0),
            Math.sin(th) * fg.r
          ));
          const nNorm = new THREE.Vector3(Math.cos(fg.tEnd), 0, Math.sin(fg.tEnd));
          hand.add(buildArticulatedFinger(pts, fg.radii, nNorm));
        });

        return hand;
      }

      // Chế độ duỗi phẳng: 'left-flat' (B22, thumbSign = +1) hoặc 'right-flat' (B24, thumbSign = -1)
      // Lòng bàn tay ngửa lên +Y, 4 ngón duỗi dọc +Z, ngón cái choãi ngang theo thumbSign * (+X).
      const isLeft = (mode === 'left-flat');
      const thumbSign = isLeft ? 1 : -1;

      // Cẳng tay & cổ tay áo mượt
      hand.add(buildForearm(new THREE.Vector3(0, 0, -0.44), new THREE.Vector3(0, -0.03, -1.16)));

      // Khớp cổ tay elip nối liền vào bàn tay
      const wristOval = new THREE.Mesh(new THREE.SphereGeometry(0.30, 18, 14), skinMat);
      wristOval.position.set(0, -0.01, -0.42);
      wristOval.scale.set(1.02, 0.36, 0.72);
      hand.add(wristOval);

      // Lòng bàn tay (Metacarpal dome mượt, tuyệt đối không dùng hình hộp)
      const palmBody = new THREE.Mesh(new THREE.SphereGeometry(0.47, 24, 18), skinMat);
      palmBody.position.set(0, 0, -0.06);
      palmBody.scale.set(0.92, 0.23, 0.96);
      hand.add(palmBody);

      // Đệm gồ khớp bàn-ngón (Knuckle arch) giúp gốc 4 ngón nối mượt vào bàn tay
      const knuckleArch = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), skinMat);
      knuckleArch.position.set(-thumbSign * 0.01, 0, 0.20);
      knuckleArch.scale.set(0.95, 0.22, 0.38);
      hand.add(knuckleArch);

      // Sắc độ hồng ấm lòng bàn tay mặt +Y
      const palmHollow = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), palmShadeMat);
      palmHollow.position.set(-thumbSign * 0.02, 0.08, -0.02);
      palmHollow.scale.set(0.84, 0.12, 0.86);
      hand.add(palmHollow);

      // Cơ mô cái (Thenar eminence) nối cổ tay sang gốc ngón cái
      const thenarPad = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), palmShadeMat);
      thenarPad.position.set(thumbSign * 0.24, 0.02, -0.18);
      thenarPad.scale.set(1.06, 0.44, 1.18);
      thenarPad.rotation.y = thumbSign * 0.35;
      hand.add(thenarPad);

      // Cơ mô út (Hypothenar eminence) dọc cạnh ngoài phía ngón út
      const hypoPad = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), palmShadeMat);
      hypoPad.position.set(-thumbSign * 0.29, 0.015, -0.12);
      hypoPad.scale.set(0.72, 0.42, 1.48);
      hand.add(hypoPad);

      // 4 ngón tay 3 đốt khớp giải phẫu (từ phía ngón cái: Trỏ -> Giữa -> Áp út -> Út)
      const fingerSpecs = [
        { u: 0.275, z0: 0.26, len: 0.78, splay: 0.020, radii: [0.082, 0.072, 0.064, 0.055] }, // Ngón trỏ
        { u: 0.095, z0: 0.28, len: 0.88, splay: 0.002, radii: [0.085, 0.075, 0.066, 0.057] }, // Ngón giữa
        { u: -0.095, z0: 0.26, len: 0.80, splay: -0.016, radii: [0.079, 0.070, 0.062, 0.053] }, // Ngón áp út
        { u: -0.270, z0: 0.21, len: 0.62, splay: -0.032, radii: [0.067, 0.059, 0.052, 0.044] }  // Ngón út
      ];
      const dorsalNailNormal = new THREE.Vector3(0, -1, 0);
      fingerSpecs.forEach((f) => {
        const x0 = f.u * thumbSign;
        const pts = [
          new THREE.Vector3(x0, 0.0, f.z0),
          new THREE.Vector3(x0 + f.splay * 0.45 * thumbSign, 0.012, f.z0 + f.len * 0.42),
          new THREE.Vector3(x0 + f.splay * 0.80 * thumbSign, 0.022, f.z0 + f.len * 0.74),
          new THREE.Vector3(x0 + f.splay * thumbSign, 0.018, f.z0 + f.len)
        ];
        hand.add(buildArticulatedFinger(pts, f.radii, dorsalNailNormal));
      });

      // Ngón cái choãi 90° theo hướng thumbSign * (+X)
      hand.add(buildArticulatedFinger(
        [
          new THREE.Vector3(thumbSign * 0.25, -0.005, -0.18),
          new THREE.Vector3(thumbSign * 0.47, 0.006, -0.07),
          new THREE.Vector3(thumbSign * 0.75, 0.015, -0.04),
          new THREE.Vector3(thumbSign * 1.00, 0.020, -0.03)
        ],
        [0.112, 0.092, 0.078, 0.066],
        new THREE.Vector3(0, -0.86, -0.50)
      ));

      return hand;
    }

    createCylinderRig(radius = 1.45, height = 3.2) {
      const grp = new THREE.Group();
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd, transparent: true, opacity: 0.16, roughness: 0.15, metalness: 0.05,
        side: THREE.DoubleSide, depthWrite: false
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
        m.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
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
      if (this.renderer && this.renderer.domElement) {
        this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
        this.renderer.domElement.removeEventListener('pointermove', this._onPointerMove);
      }
      window.removeEventListener('pointerup', this._onPointerUp);
      if (this._resizeObs) {
        try { this._resizeObs.disconnect(); } catch (_) {}
      }
      this.clearDraggables();
      this.restoreDefaultToolbars();
      [this.tabBar, this.legendOverlay, this.plotWrap, this.controlBar, this.labDock, this.labResetBtn].forEach(el => {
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
