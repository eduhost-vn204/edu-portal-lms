/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 12: ĐỊNH LUẬT CHARLES – QUÁ TRÌNH ĐẲNG ÁP
 * Mã bài: Bfbfa62b6cbf1
 *   1. Thí nghiệm Charles: Xi-lanh có quả nặng đẳng áp + bể nước (nước đá / phòng / nước nóng) + nhiệt kế & áp kế thực
 *   2. Đồ thị V(T) & V(t°C) ngoại suy về 0 K (−273,15°C), so sánh 2 đường đẳng áp p₁ < p₂
 *   3. Ứng dụng Khinh khí cầu kèm 2 vectơ lực F_A (Ác-si-mét) vs P (Trọng lực)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB12Charles = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB12Charles extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      this.tempK = 300; // 150 .. 600 K
      this.pressMode = 'p1'; // 'p1' (1 atm) | 'p2' (2 atm)
      this.plotCelsius = false;
      this.burnerOn = true;

      this.app1 = null; this.p1 = [];
      this.app2 = null; this.p2 = [];
      this.balloon = null;
      this.balloonFlame = null;
      this.faArrow = null;
      this.pArrow = null;
      this.init();
    }

    getVolumeL() {
      const pAtm = (this.currentSceneIdx === 1 && this.pressMode === 'p2') ? 2.0 : 1.0;
      return (0.01 * this.tempK) / pAtm;
    }

    getSceneConfigs() {
      return [
        { id: 'isobaric', label: '1. Piston đẳng áp', cameraPos: [0.35, 2.0, 7.6], cameraTarget: [0.25, 0.05, 0] },
        { id: 'vt-chart', label: '2. Đồ thị V(T) & -273°C', cameraPos: [0.35, 2.0, 7.6], cameraTarget: [0.25, 0.05, 0] },
        { id: 'balloon', label: '3. Khinh khí cầu', cameraPos: [0.35, 1.85, 7.8], cameraTarget: [0.2, 0.2, 0] }
      ];
    }

    buildScenes() {
      for (let s = 0; s < 2; s++) {
        const g = this.sceneGroups[s];
        g.add(this.createLabBenchGrid3D({ y: -2.05 }));
        const app = this.createGasLabApparatus3D({ radius: 1.30, height: 3.1, weight: true, waterBath: true });
        g.add(app.group);

        const parts = this.createGasParticles(26, app.radius - 0.04, app.minY, 0.4, 0x38bdf8);
        parts.forEach((p) => g.add(p));
        if (s === 0) { this.app1 = app; this.p1 = parts; }
        else { this.app2 = app; this.p2 = parts; }
      }

      // ── CẢNH 3: KHINH KHÍ CẦU ĐỦ CẤU TRÚC & VECTƠ LỰC F_A vs P ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -2.25 }));

      this.balloon = new THREE.Group();
      const stripeColors = [0xef4444, 0xf97316, 0x38bdf8, 0xfacc15];
      for (let i = 0; i < 4; i++) {
        const seg = new THREE.Mesh(
          new THREE.SphereGeometry(1.12, 20, 16, (i * Math.PI) / 2, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: stripeColors[i], roughness: 0.42, transparent: true, opacity: 0.90, side: THREE.DoubleSide })
        );
        seg.scale.set(1, 1.25, 1);
        seg.position.y = 0.78;
        this.balloon.add(seg);
      }
      const throat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.24, 0.26, 20, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x475569, side: THREE.DoubleSide })
      );
      throat.position.y = -0.52;

      const basket = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.44, 0.66),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 })
      );
      basket.position.y = -1.18;

      // 4 dây cáp treo giỏ
      [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]].forEach(([rx, rz]) => {
        const rope = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(rx * 1.15, -0.45, rz * 1.15),
            new THREE.Vector3(rx, -0.96, rz)
          ]),
          new THREE.LineBasicMaterial({ color: 0xcbd5e1 })
        );
        this.balloon.add(rope);
      });

      this.balloonFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.20, 0.46, 14),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
      );
      this.balloonFlame.position.y = -0.68;

      this.faArrow = this.createArrow3D(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1.55, 0.35, 0), 1.45, 0x10b981, 'Fₐ (Ác-si-mét)', 0.04);
      this.pArrow = this.createArrow3D(new THREE.Vector3(0, -1, 0), new THREE.Vector3(-1.55, 0.35, 0), 1.05, 0xef4444, 'P (Trọng lực)', 0.04);

      this.balloon.add(throat, basket, this.balloonFlame, this.faArrow, this.pArrow);
      g3.add(this.balloon);
    }

    renderControls(dock) {
      if (this.currentSceneIdx < 2) {
        const c1 = this.makeVLXTCard('Thí nghiệm Charles (p = const)');
        c1.appendChild(this.makeVLXTStepperSlider('Nhiệt độ T', 150, 600, 25, this.tempK, ' K', (v) => {
          this.tempK = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn('🧊 Nước đá (273 K)', () => { this.tempK = 273; this.refreshControls(); this.updateLegend(); }, this.tempK === 273));
        c1.appendChild(this.makeVLXTActionBtn('💧 Nước phòng (300 K)', () => { this.tempK = 300; this.refreshControls(); this.updateLegend(); }, this.tempK === 300));
        c1.appendChild(this.makeVLXTActionBtn('🔥 Nước nóng (373 K)', () => { this.tempK = 373; this.refreshControls(); this.updateLegend(); }, this.tempK === 373));
        if (this.currentSceneIdx === 1) {
          c1.appendChild(this.makeVLXTActionBtn(this.plotCelsius ? 'Đổi trục T (K)' : 'Đổi trục t (°C)', () => {
            this.plotCelsius = !this.plotCelsius;
            this.refreshControls();
          }, this.plotCelsius));
          c1.appendChild(this.makeVLXTActionBtn('Áp suất p₁ = 1.0 atm', () => { this.pressMode = 'p1'; this.refreshControls(); this.updateLegend(); }, this.pressMode === 'p1'));
          c1.appendChild(this.makeVLXTActionBtn('Áp suất p₂ = 2.0 atm', () => { this.pressMode = 'p2'; this.refreshControls(); this.updateLegend(); }, this.pressMode === 'p2'));
        }
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
      } else {
        const c1 = this.makeVLXTCard('Điều khiển khinh khí cầu');
        c1.appendChild(this.makeVLXTActionBtn(this.burnerOn ? '🔥 Đang đốt khí nóng (Bay lên)' : '❄️ Tắt đầu đốt (Hạ xuống)', () => {
          this.burnerOn = !this.burnerOn;
          this.tempK = this.burnerOn ? 450 : 280;
          this.refreshControls();
          this.updateLegend();
        }, this.burnerOn, this.burnerOn ? '#dc2626' : '#0284c7'));
        dock.appendChild(c1);
      }
      this.drawPlot();
    }

    drawPlot() {
      if (this.currentSceneIdx !== 1) {
        this.hidePlot();
        return;
      }
      this.showPlot((ctx, w, h) => {
        const title = this.plotCelsius ? 'V theo t (°C)' : 'V theo T (K)';
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, this.plotCelsius ? 't°C' : 'T(K)', 'V(L)', title);
        const minT = 0, maxT = 650;
        const mapX = (T) => padL + ((T - minT) / (maxT - minT)) * plotW;
        const mapY = (V) => padT + plotH - (V / 6.5) * plotH * 0.92;

        const drawIsobar = (pAtm, color, lw, lbl, lx, ly) => {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(mapX(0), mapY(0));
          ctx.lineTo(mapX(150), mapY((0.01 * 150) / pAtm));
          ctx.stroke();
          ctx.restore();

          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(mapX(150), mapY((0.01 * 150) / pAtm));
          ctx.lineTo(mapX(600), mapY((0.01 * 600) / pAtm));
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.font = 'bold 12px system-ui, sans-serif';
          ctx.fillText(lbl, lx, ly);
        };

        drawIsobar(1.0, '#38bdf8', this.pressMode === 'p1' ? 2.6 : 1.5, 'p₁', mapX(500), mapY(5.0) - 8);
        drawIsobar(2.0, '#34d399', this.pressMode === 'p2' ? 2.6 : 1.5, 'p₂ > p₁', mapX(450), mapY(2.25) + 16);

        const V = this.getVolumeL();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(mapX(this.tempK), mapY(V), 5.6, 0, Math.PI * 2); ctx.fill();
        if (this.plotCelsius) {
          ctx.fillStyle = '#cbd5e1';
          ctx.font = 'bold 12px system-ui, sans-serif';
          ctx.fillText('-273°C', mapX(0) + 4, mapY(0) - 6);
        }
      });
    }

    onResetAll() {
      this.tempK = 300;
      this.pressMode = 'p1';
      this.plotCelsius = false;
      this.burnerOn = true;
      this.isPaused = false;
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 2) {
        return `<strong style="color:#f59e0b">ỨNG DỤNG: KHINH KHÍ CẦU (ĐẲNG ÁP)</strong>
          <div>• Đốt nóng làm không khí trong cầu dãn nở (V tăng → khối lượng riêng ρ giảm)</div>
          <div>• Lực đẩy Ác-si-mét <b style="color:#10b981">F<sub>A</sub></b> ${this.burnerOn ? '&gt; Trọng lực <b style="color:#ef4444">P</b> → Bay lên!' : '&lt; Trọng lực <b style="color:#ef4444">P</b> → Hạ xuống!'}</div>`;
      }
      const pAtm = (this.currentSceneIdx === 1 && this.pressMode === 'p2') ? 2.0 : 1.0;
      const V = this.getVolumeL();
      const tC = (this.tempK - 273.15).toFixed(0);
      return `<strong style="color:#38bdf8">ĐỊNH LUẬT CHARLES (p = ${pAtm.toFixed(1)} atm — ĐẲNG ÁP)</strong>
        <div>• Nhiệt độ T = <b>${this.tempK} K</b> (${tC} °C)</div>
        <div>• Thể tích V = <b style="color:#fbbf24">${V.toFixed(2)} L</b> | Tỉ số V/T = <b style="color:#34d399">${(V / this.tempK).toFixed(4)} L/K</b></div>`;
    }

    update(dt) {
      if (this.currentSceneIdx < 2) {
        const app = this.currentSceneIdx === 0 ? this.app1 : this.app2;
        const parts = this.currentSceneIdx === 0 ? this.p1 : this.p2;
        const pAtm = (this.currentSceneIdx === 1 && this.pressMode === 'p2') ? 2.0 : 1.0;
        const vNorm = THREE.MathUtils.clamp((this.getVolumeL() - 0.75) / 5.25, 0, 1);

        app.setPistonByNorm(vNorm);
        app.setPressure(pAtm);
        app.setTemperature(this.tempK);
        if (this.tempK >= 330) app.setThermalMode('hot', (this.tempK - 300) / 300);
        else if (this.tempK <= 275) app.setThermalMode('cold', (300 - this.tempK) / 150);
        else app.setThermalMode('neutral');
        app.updateEffects(dt);

        const spd = Math.sqrt(this.tempK / 300);
        this.stepGasParticles(parts, app.radius - 0.04, app.minY, app.piston.position.y - 0.09, spd, dt);

        const hotRatio = THREE.MathUtils.clamp((this.tempK - 150) / 450, 0, 1);
        const col = new THREE.Color().setHSL(0.55 - hotRatio * 0.52, 0.9, 0.58);
        parts.forEach((pt) => pt.material.color.copy(col));
        this.drawPlot();
      } else if (this.balloon) {
        const targetY = this.burnerOn ? 0.55 : -0.80;
        this.balloon.position.y += (targetY - this.balloon.position.y) * 0.04;
        this.balloon.position.y += Math.sin(this.time * 2) * 0.004;
        this.balloonFlame.visible = this.burnerOn;
        if (this.faArrow) {
          this.faArrow._setVector(new THREE.Vector3(0, 1, 0), this.burnerOn ? 1.55 : 0.85);
        }
      }
    }
  }

  return SimB12Charles;
});
