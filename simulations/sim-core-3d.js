/**
 * NỀN TẢNG MÔ PHỎNG 3D DÙNG CHUNG — VẬT LÝ XUÂN TRƯỜNG (VLXT)
 * Phiên bản PhET-3D Studio Engine:
 * - Tương thích ngược 100% với tất cả mô hình VLXTSimBase3D hiện có.
 * - Hỗ trợ Kéo-Thả đạo cụ 3D trực tiếp (Raycaster + Plane), Vật lý trường từ lưỡng cực & ống dây thật,
 *   Đạo cụ PhET-3D chi tiết (Nam châm trong suốt thấy 12 miền từ, Lưới kim B đổi độ sáng theo |B|,
 *   La bàn kéo thả, Trường kế coban đo B/Bx/By/θ, Cuộn dây đồng TubeGeometry + hạt electron,
 *   Bóng đèn tỏa tia sáng, Vôn kế kim) và Bảng điều khiển PhET bên phải + Nút Reset cam.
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
      this.usePhetUI = !!options.usePhetUI;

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

      // Dragging state (PhET-3D Direct Manipulation)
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

      // 1. Scene
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(this.usePhetUI ? 0x04070f : 0x070d1e);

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
        'background:rgba(15,23,42,0.84)',
        'border:1px solid rgba(148,163,184,0.24)',
        'padding:7px 10px', 'border-radius:8px',
        'font-size:11.5px', 'line-height:1.45', 'color:#e2e8f0',
        'pointer-events:none', 'z-index:20',
        'display:flex', 'flex-direction:column', 'gap:3px',
        'text-align:left', 'max-width:295px',
        'box-shadow:0 2px 8px rgba(0,0,0,0.28)'
      ].join(';');
      this.container.appendChild(this.legendOverlay);

      // 7. 2D Plot Canvas Overlay
      this.plotWrap = document.createElement('div');
      this.plotWrap.className = 'sim-plot-overlay';
      this.plotWrap.style.cssText = [
        'position:absolute',
        this.usePhetUI ? 'bottom:48px' : 'bottom:10px',
        this.usePhetUI ? 'left:10px' : 'right:10px',
        'background:rgba(10,16,32,0.90)',
        'border:1px solid rgba(148,163,184,0.28)',
        'border-radius:8px', 'padding:6px',
        'z-index:21', 'display:none', 'pointer-events:none',
        'box-shadow:0 2px 8px rgba(0,0,0,0.3)'
      ].join(';');
      this.plotCanvas = document.createElement('canvas');
      this.plotCanvas.width = 236;
      this.plotCanvas.height = 148;
      this.plotCanvas.style.cssText = 'display:block;width:216px;height:136px;';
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
      const amb = new THREE.AmbientLight(0xffffff, 0.78);
      this.scene.add(amb);

      const dir1 = new THREE.DirectionalLight(0xffffff, 0.9);
      dir1.position.set(6, 10, 8);
      this.scene.add(dir1);

      const dir2 = new THREE.DirectionalLight(0x93c5fd, 0.45);
      dir2.position.set(-7, -4, -6);
      this.scene.add(dir2);
    }

    // ════════════════════════════════════════════════════════════
    // HỆ THỐNG KÉO-THẢ ĐẠO CỤ 3D TRỰC TIẾP (PHET DIRECT DRAGGING)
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
            // Convert world target to parent local space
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
    // ĐỒ HOẠ & UI ĐIỀU KHIỂN (TƯƠNG THÍCH CẢ LEGACY VÀ PHET-3D UI)
    // ════════════════════════════════════════════════════════════
    getControlsContainer() {
      if (this.usePhetUI && this.phetDock) {
        return this.phetDock;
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
        // Right Dock chuẩn PhET
        this.phetDock = document.createElement('div');
        this.phetDock.className = 'phet-right-dock';
        this.phetDock.style.cssText = [
          'position:absolute', 'top:10px', 'right:10px', 'width:218px',
          'max-height:calc(100% - 96px)', 'overflow-y:auto',
          'display:flex', 'flex-direction:column', 'gap:8px', 'z-index:26'
        ].join(';');
        this.container.appendChild(this.phetDock);

        // Nút Reset tròn màu cam chuẩn PhET
        this.phetResetBtn = document.createElement('button');
        this.phetResetBtn.type = 'button';
        this.phetResetBtn.title = 'Đặt lại thí nghiệm';
        this.phetResetBtn.innerHTML = '&#x21BA;';
        this.phetResetBtn.style.cssText = [
          'position:absolute', 'bottom:46px', 'right:12px', 'z-index:26',
          'width:36px', 'height:36px', 'border-radius:50%',
          'background:#f97316', 'border:2px solid #ffedd5',
          'color:#ffffff', 'font-size:19px', 'font-weight:800', 'line-height:1',
          'cursor:pointer', 'display:flex', 'align-items:center', 'justify-content:center',
          'box-shadow:0 2px 6px rgba(0,0,0,0.35)'
        ].join(';');
        this.phetResetBtn.onclick = () => this.onResetAll();
        this.container.appendChild(this.phetResetBtn);

        // Bottom Screen Bar chuẩn PhET
        this.tabBar = document.createElement('div');
        this.tabBar.className = 'phet-bottom-tabs';
        this.tabBar.style.cssText = [
          'position:absolute', 'bottom:0', 'left:0', 'right:0', 'height:38px',
          'background:#0f172a', 'border-top:1px solid #334155',
          'display:flex', 'align-items:center', 'justify-content:center', 'gap:6px',
          'padding:0 10px', 'z-index:25', 'overflow-x:auto'
        ].join(';');

        this.scenes.forEach((sc, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = sc.label;
          btn.style.cssText = 'background:transparent;border:1px solid transparent;color:#cbd5e1;padding:4px 12px;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;font-family:inherit;';
          btn.onclick = () => this.switchScene(idx);
          this.tabBar.appendChild(btn);
          this.tabButtons.push(btn);
        });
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

    // ── PhET Right-Panel UI Helpers ──
    makePhetCard(title) {
      const card = document.createElement('div');
      card.style.cssText = [
        'background:#e8f0fe', 'border:1.5px solid #93b4e8', 'border-radius:10px',
        'padding:8px 10px', 'color:#0f172a', 'font-size:12px',
        'display:flex', 'flex-direction:column', 'gap:6px',
        'box-shadow:0 2px 8px rgba(0,0,0,0.32)'
      ].join(';');
      if (title) {
        const h = document.createElement('div');
        h.textContent = title;
        h.style.cssText = 'font-size:12.5px;font-weight:800;color:#0f172a;border-bottom:1px solid #cbd5e1;padding-bottom:4px;';
        card.appendChild(h);
      }
      return card;
    }

    makePhetCheckbox(label, checked, onChange) {
      const lbl = document.createElement('label');
      lbl.style.cssText = 'display:flex;align-items:center;gap:7px;cursor:pointer;font-size:12px;font-weight:700;color:#0f172a;user-select:none;';
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.checked = !!checked;
      inp.style.cssText = 'width:15px;height:15px;accent-color:#1d4ed8;cursor:pointer;flex-shrink:0;';
      inp.onchange = () => onChange(inp.checked);
      const sp = document.createElement('span');
      sp.textContent = label;
      lbl.appendChild(inp);
      lbl.appendChild(sp);
      return lbl;
    }

    makePhetStepperSlider(label, min, max, step, value, unit, onChange) {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
      const top = document.createElement('div');
      top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:700;color:#1e293b;';
      const lEl = document.createElement('span');
      lEl.textContent = label;
      const vEl = document.createElement('span');
      vEl.textContent = `${value}${unit}`;
      vEl.style.cssText = 'background:#ffffff;border:1px solid #94a3b8;padding:1px 6px;border-radius:4px;font-weight:800;color:#0f172a;';
      top.appendChild(lEl);
      top.appendChild(vEl);

      const bar = document.createElement('div');
      bar.style.cssText = 'display:flex;align-items:center;gap:4px;';
      const btnDec = document.createElement('button');
      btnDec.type = 'button';
      btnDec.textContent = '◄';
      btnDec.style.cssText = 'width:22px;height:22px;border:1px solid #94a3b8;background:#ffffff;border-radius:5px;font-size:10px;cursor:pointer;color:#0f172a;';
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = String(min);
      inp.max = String(max);
      inp.step = String(step);
      inp.value = String(value);
      inp.style.cssText = 'flex:1;min-width:0;accent-color:#1d4ed8;cursor:pointer;';
      const btnInc = document.createElement('button');
      btnInc.type = 'button';
      btnInc.textContent = '►';
      btnInc.style.cssText = 'width:22px;height:22px;border:1px solid #94a3b8;background:#ffffff;border-radius:5px;font-size:10px;cursor:pointer;color:#0f172a;';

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

    makePhetActionBtn(label, onClick, bg = '#dbeafe', color = '#0f172a') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.style.cssText = `width:100%;padding:6px 8px;border-radius:7px;border:1px solid #64748b;background:${bg};color:${color};font-size:11.5px;font-weight:800;cursor:pointer;text-align:center;font-family:inherit;`;
      btn.onclick = onClick;
      return btn;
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
      const padL = 32, padB = 24, padT = 22, padR = 14;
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
    // TOÁN VẬT LÝ TRƯỜNG TỪ THỰC (PHET-GRADE MAGNETIC DIPOLE & COIL)
    // ════════════════════════════════════════════════════════════
    evalDipoleField(point, magPos, momentDir, halfL = 1.15, halfH = 0.30, halfD = 0.28, strengthScale = 1.0) {
      const dx = point.x - magPos.x;
      const dy = point.y - magPos.y;
      const dz = point.z - magPos.z;
      const m = momentDir.clone().normalize();

      // Kiểm tra nếu điểm nằm trong lòng thanh nam châm (theo hệ trục thanh)
      const projAlong = dx * m.x + dy * m.y + dz * m.z;
      const perpSq = Math.max(0, dx * dx + dy * dy + dz * dz - projAlong * projAlong);
      if (Math.abs(projAlong) < halfL * 0.92 && perpSq < halfH * halfH * 0.95) {
        return m.clone().multiplyScalar(8.5 * strengthScale);
      }

      // Mô hình 2 cực từ (+q_m ở đầu N, -q_m ở đầu S) cho trường cực kỳ sát thực tế quanh thanh dài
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
      // Xấp xỉ lưỡng cực + cực từ tại 2 đầu ống dây có hướng theo trục X
      const len = Math.max(0.5, turns * 0.26);
      const strength = (currentA / 5.0) * (turns / 3.0) * 1.15;
      if (Math.abs(strength) < 0.001) return new THREE.Vector3(0, 0, 0);
      const dir = new THREE.Vector3(strength >= 0 ? 1 : -1, 0, 0);
      return this.evalDipoleField(point, coilPos, dir, len * 0.55, radius * 0.8, radius * 0.8, Math.abs(strength));
    }

    // ════════════════════════════════════════════════════════════
    // ĐẠO CỤ PHET-3D CHI TIẾT & SẮC NÉT
    // ════════════════════════════════════════════════════════════
    createLetterCanvasTex(letter, bgHex, textHex = '#ffffff') {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, 122, 122);
      ctx.fillStyle = textHex;
      ctx.font = 'bold 78px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, 64, 68);
      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    createSmallDipoleDiamond(len = 0.28, wid = 0.09) {
      const g = new THREE.Group();
      const nCone = new THREE.Mesh(
        new THREE.ConeGeometry(wid, len * 0.5, 4),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 1.0 })
      );
      nCone.rotation.z = -Math.PI / 2;
      nCone.position.x = len * 0.25;
      const sCone = new THREE.Mesh(
        new THREE.ConeGeometry(wid, len * 0.5, 4),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 1.0 })
      );
      sCone.rotation.z = Math.PI / 2;
      sCone.position.x = -len * 0.25;
      g.add(nCone, sCone);
      g._nMat = nCone.material;
      g._sMat = sCone.material;
      return g;
    }

    createPhetBarMagnet(length = 2.3, height = 0.60, depth = 0.54) {
      const grp = new THREE.Group();
      const half = length / 2;

      const texN = this.createLetterCanvasTex('N', '#dc2626');
      const texS = this.createLetterCanvasTex('S', '#1d4ed8');
      const redPlain = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.15, transparent: true, opacity: 1 });
      const redFace = new THREE.MeshStandardMaterial({ map: texN, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 1 });
      const bluePlain = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35, metalness: 0.15, transparent: true, opacity: 1 });
      const blueFace = new THREE.MeshStandardMaterial({ map: texS, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 1 });

      const nMesh = new THREE.Mesh(
        new THREE.BoxGeometry(half, height, depth),
        [redPlain, redPlain, redFace, redPlain, redFace, redPlain]
      );
      nMesh.position.x = half / 2;

      const sMesh = new THREE.Mesh(
        new THREE.BoxGeometry(half, height, depth),
        [bluePlain, bluePlain, blueFace, bluePlain, blueFace, bluePlain]
      );
      sMesh.position.x = -half / 2;

      const edgeWire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(length, height, depth)),
        new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.55 })
      );

      // 12 kim miền từ nhỏ bên trong lòng nam châm (2 hàng x 6 cột)
      const innerGroup = new THREE.Group();
      innerGroup.visible = false;
      for (let r = -0.13; r <= 0.14; r += 0.26) {
        for (let c = -0.88; c <= 0.89; c += 0.35) {
          const mini = this.createSmallDipoleDiamond(0.28, 0.055);
          mini.position.set(c, r, 0);
          innerGroup.add(mini);
        }
      }

      grp.add(nMesh, sMesh, edgeWire, innerGroup);

      const allShellMats = [redPlain, redFace, bluePlain, blueFace];
      grp.setSeeInside = (flag) => {
        innerGroup.visible = !!flag;
        allShellMats.forEach(m => {
          m.opacity = flag ? 0.25 : 1.0;
          m.depthWrite = !flag;
        });
      };
      grp.setFlipped = (flipped) => {
        grp.rotation.y = flipped ? Math.PI : 0;
      };
      return grp;
    }

    createBFieldNeedleGrid(opts = {}) {
      const cols = opts.cols || 13;
      const rows = opts.rows || 9;
      const layers = opts.layers || 1;
      const spanX = opts.spanX || 9.2;
      const spanY = opts.spanY || 5.2;
      const spanZ = opts.spanZ || 2.2;

      const gridGroup = new THREE.Group();
      const needles = [];

      for (let l = 0; l < layers; l++) {
        const z = layers === 1 ? 0 : -spanZ / 2 + (l / Math.max(1, layers - 1)) * spanZ;
        for (let r = 0; r < rows; r++) {
          const y = -spanY / 2 + (r / Math.max(1, rows - 1)) * spanY;
          for (let c = 0; c < cols; c++) {
            const x = -spanX / 2 + (c / Math.max(1, cols - 1)) * spanX;
            const d = this.createSmallDipoleDiamond(0.32, 0.068);
            d.position.set(x, y, z);
            gridGroup.add(d);
            needles.push({ mesh: d, layer: l });
          }
        }
      }

      const xAxis = new THREE.Vector3(1, 0, 0);
      gridGroup.updateField = (evalBFn, strengthScale = 0.75, show3DLayers = false) => {
        const worldPos = new THREE.Vector3();
        for (const n of needles) {
          if (layers > 1 && !show3DLayers && Math.abs(n.mesh.position.z) > 0.05) {
            n.mesh.visible = false;
            continue;
          }
          n.mesh.visible = strengthScale > 0.01;
          if (!n.mesh.visible) continue;

          worldPos.copy(n.mesh.position);
          const B = evalBFn(worldPos);
          const mag = B.length();
          if (mag > 1e-5) {
            const dir = B.clone().divideScalar(mag);
            n.mesh.quaternion.setFromUnitVectors(xAxis, dir);
          }
          // Độ sáng tỉ lệ theo |B| chuẩn PhET: sát cực rực rỡ, xa mờ dần
          const alpha = THREE.MathUtils.clamp(Math.pow(mag / 1.4, 0.42) * strengthScale, 0.07, 1.0);
          n.mesh._nMat.opacity = alpha;
          n.mesh._sMat.opacity = alpha * 0.92;
        }
      };

      return gridGroup;
    }

    createPhetCompass3D(radius = 0.56) {
      const grp = new THREE.Group();
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.06, 14, 36),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.65, roughness: 0.25 })
      );
      const face = new THREE.Mesh(
        new THREE.CylinderGeometry(radius - 0.03, radius - 0.03, 0.06, 32),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
      );
      face.rotation.x = Math.PI / 2;
      face.position.z = -0.02;
      grp.add(rim, face);

      // 8 chấm chia độ quanh vành la bàn
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(i % 2 === 0 ? 0.042 : 0.026, 8, 8),
          new THREE.MeshBasicMaterial({ color: i === 0 ? 0xef4444 : 0xe2e8f0 })
        );
        dot.position.set(Math.cos(a) * (radius - 0.11), Math.sin(a) * (radius - 0.11), 0.025);
        grp.add(dot);
      }

      const needlePivot = new THREE.Group();
      needlePivot.position.z = 0.04;
      const needle = this.createSmallDipoleDiamond(radius * 1.42, 0.11);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.05, 14),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7 })
      );
      cap.rotation.x = Math.PI / 2;
      needlePivot.add(needle, cap);
      grp.add(needlePivot);

      let curAngle = 0;
      grp.updateNeedle = (Bvec) => {
        if (!Bvec || Bvec.lengthSq() < 1e-8) return;
        const targetAngle = Math.atan2(Bvec.y, Bvec.x);
        // Smooth shortest angular interpolation
        let diff = targetAngle - curAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        curAngle += diff * 0.25;
        needlePivot.rotation.z = curAngle;
      };
      return grp;
    }

    createPhetFieldMeter3D() {
      const grp = new THREE.Group();

      // Thân máy xanh dương coban chuẩn PhET
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 1.38, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35, metalness: 0.2 })
      );
      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.76, 1.39, 0.25)),
        new THREE.LineBasicMaterial({ color: 0x93c5fd })
      );
      grp.add(body, border);

      // Đầu dò chữ thập (+) gắn phía trên thân máy tại (0, +0.92, 0)
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.36, 10),
        new THREE.MeshStandardMaterial({ color: 0x93c5fd, metalness: 0.6 })
      );
      stem.position.y = 0.74;
      const probeRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.032, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
      );
      probeRing.position.y = 0.98;
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.028, 0.02), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
      crossH.position.y = 0.98;
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.22, 0.02), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
      crossV.position.y = 0.98;
      grp.add(stem, probeRing, crossH, crossV);

      // Màn hình đọc thông số Canvas Texture sắc nét
      const cvs = document.createElement('canvas');
      cvs.width = 320; cvs.height = 240;
      const ctx = cvs.getContext('2d');
      const tex = new THREE.CanvasTexture(cvs);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.58, 1.22),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      screen.position.z = 0.125;
      grp.add(screen);

      grp.getProbeWorldPos = () => {
        const p = new THREE.Vector3(0, 0.98, 0);
        grp.localToWorld(p);
        return p;
      };

      grp.updateReading = (Bvec) => {
        const bx = Bvec ? Bvec.x : 0;
        const by = Bvec ? Bvec.y : 0;
        const b = Math.hypot(bx, by);
        const deg = b > 1e-4 ? (Math.atan2(by, bx) * 180) / Math.PI : 0;

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 320, 240);
        ctx.fillStyle = '#1e40af';
        ctx.fillRect(0, 0, 320, 44);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Từ trường (B)', 160, 30);

        const rows = [
          ['B', `${b.toFixed(2)} G`, '#fbbf24'],
          ['Bx', `${bx.toFixed(2)} G`, '#38bdf8'],
          ['By', `${by.toFixed(2)} G`, '#34d399'],
          ['θ', `${deg.toFixed(1)}°`, '#f8fafc']
        ];
        rows.forEach(([k, val, col], idx) => {
          const y = 78 + idx * 42;
          ctx.textAlign = 'left';
          ctx.fillStyle = '#cbd5e1';
          ctx.font = 'bold 22px system-ui, sans-serif';
          ctx.fillText(k, 22, y);
          ctx.textAlign = 'right';
          ctx.fillStyle = col;
          ctx.font = 'bold 23px monospace';
          ctx.fillText(val, 298, y);
        });
        tex.needsUpdate = true;
      };

      grp.updateReading(new THREE.Vector3(0, 0, 0));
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
      const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.72, roughness: 0.25 });
      const tube = new THREE.Mesh(tubeGeo, copperMat);
      grp.add(tube);

      // Các hạt electron xanh da trời chạy dọc đường xoắn ốc của ống đồng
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

    createIncandescentBulb3D() {
      const grp = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.20, 0.34, 18),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 })
      );
      base.position.y = -0.34;
      const glass = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 24, 24),
        new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.28, roughness: 0.1 })
      );
      glass.position.y = 0.14;

      const filMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0xfacc15, emissiveIntensity: 0 });
      const filament = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 18, Math.PI), filMat);
      filament.position.y = 0.08;
      grp.add(base, glass, filament);

      // 16 tia sáng vàng cam tỏa ra quanh bóng đèn chuẩn PhET (Zero AI glow)
      const raysGroup = new THREE.Group();
      raysGroup.position.y = 0.16;
      const rayMeshes = [];
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const rayMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfacc15 : 0xfb923c, transparent: true, opacity: 0 });
        const ray = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.55, 0.036), rayMat);
        ray.rotation.z = ang - Math.PI / 2;
        ray.userData.ang = ang;
        raysGroup.add(ray);
        rayMeshes.push(ray);
      }
      grp.add(raysGroup);

      grp.setBrightness = (level) => {
        const b = THREE.MathUtils.clamp(level, 0, 1.2);
        filMat.emissiveIntensity = b * 1.8;
        rayMeshes.forEach(r => {
          r.visible = b > 0.03;
          if (!r.visible) return;
          const lenScale = 0.25 + b * 1.25;
          r.scale.y = lenScale;
          const dist = 0.56 + lenScale * 0.26;
          r.position.set(Math.cos(r.userData.ang) * dist, Math.sin(r.userData.ang) * dist, 0);
          r.material.opacity = Math.min(1, b * 1.15);
        });
      };
      return grp;
    }

    createAnalogVoltmeter3D(title = 'Hiệu điện thế') {
      const grp = new THREE.Group();
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 1.15, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4 })
      );
      grp.add(box);

      const cvs = document.createElement('canvas');
      cvs.width = 256; cvs.height = 170;
      const ctx = cvs.getContext('2d');
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 256, 170);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, 0, 256, 34);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, 128, 23);

      // Vạch chia cung tròn
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(128, 145, 86, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('−', 36, 108);
      ctx.fillStyle = '#0f172a';
      ctx.fillText('0', 128, 56);
      ctx.fillStyle = '#16a34a';
      ctx.fillText('+', 220, 108);

      const tex = new THREE.CanvasTexture(cvs);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.98), new THREE.MeshBasicMaterial({ map: tex }));
      face.position.z = 0.115;
      grp.add(face);

      const needlePivot = new THREE.Group();
      needlePivot.position.set(0, -0.34, 0.13);
      const needle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.02), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
      needle.position.y = 0.25;
      needlePivot.add(needle);
      grp.add(needlePivot);

      let curVal = 0;
      grp.setVoltage = (normSigned) => {
        const clamped = THREE.MathUtils.clamp(normSigned, -1, 1);
        curVal += (clamped - curVal) * 0.28;
        needlePivot.rotation.z = -curVal * 1.05;
      };
      return grp;
    }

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
      return this.createPhetBarMagnet(length, height, depth);
    }

    create3DHand(mode = 'left-flat') {
      const hand = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.55, metalness: 0.05 });
      const palmAccentMat = new THREE.MeshStandardMaterial({ color: 0xe0ac69, roughness: 0.6 });
      const cuffMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });

      const makeSeg = (rTop, rBot, len, mat = skinMat) => new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 14), mat);

      if (mode === 'right-grip') {
        const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.45, 16), cuffMat);
        wrist.position.set(0.55, -0.55, 0);
        wrist.rotation.z = Math.PI / 2;
        hand.add(wrist);

        const palm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 0.55), skinMat);
        palm.position.set(0.28, -0.05, 0);
        hand.add(palm);

        const thumbBase = makeSeg(0.10, 0.12, 0.68);
        thumbBase.position.set(0.28, 0.55, 0.22);
        const thumbTip = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 12), skinMat);
        thumbTip.position.set(0.28, 0.89, 0.22);
        hand.add(thumbBase, thumbTip);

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

      const isLeft = (mode === 'left-flat');
      const thumbSign = isLeft ? 1 : -1;

      const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.42), cuffMat);
      wrist.position.set(0, 0, -0.78);
      hand.add(wrist);

      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.92), skinMat);
      palm.position.set(0, 0, -0.15);
      hand.add(palm);

      const palmPad = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.05, 0.72), palmAccentMat);
      palmPad.position.set(0, 0.12, -0.15);
      hand.add(palmPad);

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

      const thumbLen = 0.72;
      const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, thumbLen, 12), skinMat);
      thumb.rotation.z = Math.PI / 2;
      thumb.position.set(thumbSign * (0.43 + thumbLen / 2), 0, -0.05);
      const tTip = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), skinMat);
      tTip.position.set(thumbSign * (0.43 + thumbLen), 0, -0.05);
      hand.add(thumb, tTip);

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
      [this.tabBar, this.legendOverlay, this.plotWrap, this.controlBar, this.phetDock, this.phetResetBtn].forEach(el => {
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
