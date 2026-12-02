/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 13: ĐỊNH LUẬT GAY-LUSSAC – QUÁ TRÌNH ĐẲNG TÍCH
 * Mã bài: B24bbd84d8ea9
 *   1. Bình kín chốt cơ khí V = const + Áp kế chia vạch + Nhiệt kế + Đế lửa/đá
 *   2. Đồ thị p(T) hai đường đẳng tích V₁ < V₂ (dịch chuyển thật vị trí chốt bình trong 3D)
 *   3. Ứng dụng: Nồi áp suất thật có quai cầm, áp kế, van an toàn bật mở & phun hơi khi p ≥ 2.5 atm
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB13GayLussac = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB13GayLussac extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      this.tempK = 300; // 150 .. 750 K
      this.volMode = 'V1'; // 'V1' (nhỏ 2.0L) | 'V2' (lớn 3.3L)
      this.apps = [];
      this.parts = [];
      this.cookerValve = null;
      this.cookerNeedle = null;
      this.cookerFlame = null;
      this.steamGroup = null;
      this.init();
    }

    getPressure() {
      const k = this.volMode === 'V1' ? 0.005 : 0.003;
      return k * this.tempK;
    }

    getSceneConfigs() {
      return [
        { id: 'isochoric', label: '1. Bình kín đẳng tích', cameraPos: [0.35, 2.0, 7.6], cameraTarget: [0.25, 0.05, 0] },
        { id: 'pt-chart', label: '2. Đồ thị p(T) với V₁ < V₂', cameraPos: [0.35, 2.0, 7.6], cameraTarget: [0.25, 0.05, 0] },
        { id: 'pressure-cooker', label: '3. Van nồi áp suất', cameraPos: [0.35, 2.0, 7.2], cameraTarget: [0.25, 0.1, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1 & 2: BÌNH KÍN CHỐT CỨNG + ÁP KẾ & NHIỆT KẾ ──
      for (let s = 0; s < 2; s++) {
        const g = this.sceneGroups[s];
        g.add(this.createLabBenchGrid3D({ y: -2.0 }));

        const app = this.createGasLabApparatus3D({ radius: 1.30, height: 3.0, locked: true });
        g.add(app.group);

        const parts = this.createGasParticles(28, app.radius - 0.04, app.minY, 0.45, 0x38bdf8);
        parts.forEach((p) => g.add(p));
        this.apps.push(app);
        this.parts.push(parts);
      }

      // ── CẢNH 3: NỒI ÁP SUẤT KIM LOẠI + BẾP LỬA + VAN XẢ HƠI AN TOÀN ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -2.0 }));

      const potBody = new THREE.Mesh(
        new THREE.CylinderGeometry(1.42, 1.34, 1.85, 32),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.26 })
      );
      potBody.position.y = -0.35;

      const potLid = new THREE.Mesh(
        new THREE.CylinderGeometry(1.48, 1.48, 0.22, 32),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.3 })
      );
      potLid.position.y = 0.66;

      // Hai quai cầm cách nhiệt đen
      [-1.72, 1.72].forEach((hx) => {
        const handle = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.18, 0.36),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75 })
        );
        handle.position.set(hx, 0.35, 0);
        g3.add(handle);
      });

      // Đồng hồ áp kế có mặt số trên nắp nồi
      const gStand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.42, 12),
        new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7 })
      );
      gStand.position.set(-0.55, 0.96, 0);
      const ckCvs = document.createElement('canvas');
      ckCvs.width = 256; ckCvs.height = 256;
      const ckCtx = ckCvs.getContext('2d');
      ckCtx.fillStyle = '#0f172a';
      ckCtx.beginPath(); ckCtx.arc(128, 128, 120, 0, Math.PI * 2); ckCtx.fill();
      ckCtx.strokeStyle = '#38bdf8'; ckCtx.lineWidth = 6;
      ckCtx.beginPath(); ckCtx.arc(128, 128, 110, Math.PI * 0.75, Math.PI * 1.85); ckCtx.stroke();
      ckCtx.strokeStyle = '#ef4444'; ckCtx.lineWidth = 8;
      ckCtx.beginPath(); ckCtx.arc(128, 128, 110, Math.PI * 1.85, Math.PI * 2.25); ckCtx.stroke();
      ckCtx.fillStyle = '#f8fafc'; ckCtx.font = 'bold 20px system-ui, sans-serif';
      ckCtx.textAlign = 'center'; ckCtx.textBaseline = 'middle';
      for (let v = 0; v <= 4; v++) {
        const a = Math.PI * 0.75 + (v / 4) * Math.PI * 1.5;
        ckCtx.fillText(String(v), 128 + Math.cos(a) * 74, 128 + Math.sin(a) * 74);
      }
      ckCtx.fillStyle = '#fbbf24'; ckCtx.fillText('atm', 128, 198);
      const gDial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.44, 0.44, 0.12, 24),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35 })
      );
      gDial.rotation.x = Math.PI / 2;
      gDial.position.set(-0.55, 1.35, 0);
      const gFace = new THREE.Mesh(new THREE.CircleGeometry(0.41, 24), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ckCvs) }));
      gFace.position.set(-0.55, 1.35, 0.065);
      const gRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.44, 0.04, 10, 24),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 })
      );
      gRim.position.set(-0.55, 1.35, 0);
      this.cookerNeedle = new THREE.Group();
      this.cookerNeedle.position.set(-0.55, 1.35, 0.08);
      const nBar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.32, 0.02), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      nBar.position.y = 0.12;
      this.cookerNeedle.add(nBar);

      // Van xả áp an toàn bên phải nắp nồi
      this.cookerValve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 0.34, 18),
        new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.45, roughness: 0.35 })
      );
      this.cookerValve.position.set(0.45, 0.92, 0);

      // Ngọn lửa bếp dưới đáy nồi (rõ ràng trước thân nồi)
      this.cookerFlame = new THREE.Group();
      this.cookerFlame.position.set(0, -1.42, 0.65);
      [-0.55, 0, 0.55].forEach((fx, fi) => {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(0.20, fi === 1 ? 0.44 : 0.34, 12),
          new THREE.MeshBasicMaterial({ color: fi === 1 ? 0xfef08a : 0xf97316 })
        );
        cone.position.set(fx, 0, 0);
        this.cookerFlame.add(cone);
      });

      this.steamGroup = new THREE.Group();
      for (let k = 0; k < 10; k++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.72 })
        );
        puff.position.set(0.45 + (Math.random() - 0.5) * 0.28, 1.2 + k * 0.20, (Math.random() - 0.5) * 0.22);
        this.steamGroup.add(puff);
      }

      const lblValve = this.createLabelSprite('Van xả áp (2.5 atm)', '#fecaca', 'rgba(127,29,29,0.92)');
      lblValve.position.set(0.95, 1.48, 0.25);

      g3.add(potBody, potLid, gStand, gDial, gFace, gRim, this.cookerNeedle, this.cookerValve, this.cookerFlame, this.steamGroup, lblValve);
    }

    renderControls(dock) {
      const c1 = this.makeVLXTCard('Thí nghiệm Gay-Lussac (V = const)');
      c1.appendChild(this.makeVLXTStepperSlider('Nhiệt độ T', 150, 750, 25, this.tempK, ' K', (v) => {
        this.tempK = v;
        this.updateLegend();
      }));
      if (this.currentSceneIdx === 1) {
        c1.appendChild(this.makeVLXTActionBtn('V₁ = 2.0 L (Thể tích nhỏ)', () => {
          this.volMode = 'V1';
          this.refreshControls();
          this.updateLegend();
        }, this.volMode === 'V1'));
        c1.appendChild(this.makeVLXTActionBtn('V₂ = 3.3 L (Thể tích lớn)', () => {
          this.volMode = 'V2';
          this.refreshControls();
          this.updateLegend();
        }, this.volMode === 'V2'));
      }
      if (this.currentSceneIdx === 2) {
        c1.appendChild(this.makeVLXTActionBtn('🔥 Đun tới ngưỡng xả (550 K)', () => {
          this.tempK = 550;
          this.refreshControls();
          this.updateLegend();
        }, this.tempK >= 500));
      }
      c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
      dock.appendChild(c1);
      this.drawPlot();
    }

    drawPlot() {
      if (this.currentSceneIdx !== 1) {
        this.hidePlot();
        return;
      }
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'T(K)', 'p(atm)', 'Đẳng tích p - T');
        const mapX = (T) => padL + (T / 800) * plotW;
        const mapY = (p) => padT + plotH - (p / 4.2) * plotH * 0.92;

        const drawLine = (slope, color, lw, lbl, lx, ly) => {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(mapX(0), mapY(0)); ctx.lineTo(mapX(150), mapY(slope * 150)); ctx.stroke();
          ctx.restore();

          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          ctx.beginPath(); ctx.moveTo(mapX(150), mapY(slope * 150)); ctx.lineTo(mapX(750), mapY(slope * 750)); ctx.stroke();

          ctx.fillStyle = color;
          ctx.font = 'bold 12px system-ui, sans-serif';
          ctx.fillText(lbl, lx, ly);
        };

        drawLine(0.005, '#38bdf8', this.volMode === 'V1' ? 2.6 : 1.5, 'V₁ (nhỏ)', mapX(470), mapY(0.005 * 600) - 8);
        drawLine(0.003, '#34d399', this.volMode === 'V2' ? 2.6 : 1.5, 'V₂ (lớn)', mapX(530), mapY(0.003 * 550) + 16);

        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(mapX(this.tempK), mapY(this.getPressure()), 5.6, 0, Math.PI * 2); ctx.fill();
      });
    }

    onResetAll() {
      this.tempK = 300;
      this.volMode = 'V1';
      this.isPaused = false;
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      const p = this.getPressure();
      const ratio = (p / this.tempK).toFixed(4);
      if (this.currentSceneIdx === 2) {
        const alert = p >= 2.5
          ? '<span style="color:#f87171;font-weight:800">VAN XẢ HƠI ĐANG MỞ!</span>'
          : '<span style="color:#34d399;font-weight:700">Đóng kín an toàn</span>';
        return `<strong style="color:#f59e0b">NỒI ÁP SUẤT ĐẲNG TÍCH (Ngưỡng van 2.5 atm)</strong>
          <div>• T = <b>${this.tempK} K</b> → Áp suất p = <b style="color:#fbbf24">${p.toFixed(2)} atm</b></div>
          <div>• Trạng thái van: ${alert}</div>`;
      }
      const vStr = this.volMode === 'V1' ? '2.0 L' : '3.3 L';
      return `<strong style="color:#38bdf8">ĐỊNH LUẬT GAY-LUSSAC (V = ${vStr} — ĐẲNG TÍCH)</strong>
        <div>• Nhiệt độ T = <b>${this.tempK} K</b> → Áp suất p = <b style="color:#fbbf24">${p.toFixed(2)} atm</b></div>
        <div>• Tỉ số p/T = <b style="color:#34d399">${ratio} atm/K</b> (Không đổi)</div>`;
    }

    update(dt) {
      const idx = this.currentSceneIdx;
      const pNow = this.getPressure();

      if (idx < 2) {
        const app = this.apps[idx];
        const parts = this.parts[idx];
        if (!app) return;

        const normV = (idx === 1 && this.volMode === 'V2') ? 0.85 : 0.48;
        app.setPistonByNorm(normV);
        app.setPressure(pNow);
        app.setTemperature(this.tempK);
        if (this.tempK >= 340) app.setThermalMode('hot', (this.tempK - 300) / 450);
        else if (this.tempK <= 265) app.setThermalMode('cold', (300 - this.tempK) / 150);
        else app.setThermalMode('neutral');
        app.updateEffects(dt);

        const spd = Math.sqrt(this.tempK / 300);
        this.stepGasParticles(parts, app.radius - 0.04, app.minY, app.piston.position.y - 0.09, spd, dt);

        const hotRatio = THREE.MathUtils.clamp((this.tempK - 150) / 600, 0, 1);
        const col = new THREE.Color().setHSL(0.55 - hotRatio * 0.52, 0.9, 0.58);
        parts.forEach((pt) => pt.material.color.copy(col));
        if (idx === 1) this.drawPlot();
      } else {
        // Cảnh 3: Nồi áp suất
        if (this.cookerNeedle) {
          this.cookerNeedle.rotation.z = Math.PI * 0.75 - Math.min(1, pNow / 4.2) * Math.PI * 1.5;
        }
        if (this.cookerFlame) {
          this.cookerFlame.visible = this.tempK > 280;
          const sc = 0.65 + THREE.MathUtils.clamp((this.tempK - 280) / 470, 0, 1) * 0.7;
          this.cookerFlame.scale.setScalar(sc);
        }
        const venting = pNow >= 2.5;
        if (this.cookerValve) {
          this.cookerValve.position.y = venting ? (1.06 + Math.sin(this.time * 24) * 0.04) : 0.92;
        }
        if (this.steamGroup) {
          this.steamGroup.visible = venting;
          if (venting) {
            this.steamGroup.children.forEach((puff, k) => {
              puff.position.y = 1.2 + ((this.time * 1.8 + k * 0.25) % 2.1);
            });
          }
        }
      }
    }
  }

  return SimB13GayLussac;
});
