/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 14: PHƯƠNG TRÌNH CLAPEYRON – MENDELEEV
 * Mã bài: B4f80e5e236f5
 *   1. Bơm thêm số mol n bằng bơm tay 3D nối van vào xi-lanh + Áp kế đồng hồ thực
 *   2. So sánh 2 buồng song song (H₂ nhẹ vs He/O₂/CO₂) + biểu đồ cột 2D v_rms (m/s)
 *   3. Tính nhanh pV = (m/M)RT với thanh khối lượng m (g) & thể tích V (L)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB14Clapeyron = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const GAS_TYPES = {
    H2: { name: 'Hiđrô (H₂)', M: 2, color: 0x38bdf8, radius: 0.06 },
    He: { name: 'Heli (He)', M: 4, color: 0xa78bfa, radius: 0.075 },
    O2: { name: 'Oxi (O₂)', M: 32, color: 0xf87171, radius: 0.10 },
    CO2: { name: 'CO₂', M: 44, color: 0x34d399, radius: 0.115 }
  };

  class SimB14Clapeyron extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      this.moles = 1.0; // 0.5 .. 3.0 mol
      this.volL = 10.0; // 5 .. 25 L
      this.tempK = 300; // 200 .. 600 K
      this.massG = 32;  // g
      this.gasKey = 'O2';
      this.s1App = null; this.s1Parts = [];
      this.s3App = null; this.s3Parts = [];
      this.s2LeftParts = [];
      this.s2RightParts = [];
      this.s2RightLbl = null;
      this.init();
    }

    getPressureAtm() {
      const n = this.currentSceneIdx === 2 ? (this.massG / GAS_TYPES[this.gasKey].M) : this.moles;
      return (n * 0.082 * this.tempK) / this.volL;
    }

    getVrms(M_gmol) {
      // v_rms = sqrt(3 R T / M_kg) với M_kg = M_gmol * 1e-3
      return Math.sqrt((3 * 8.314 * this.tempK) / (M_gmol * 0.001));
    }

    getSceneConfigs() {
      return [
        { id: 'moles', label: '1. Bơm thêm số mol n', cameraPos: [0.35, 2.0, 7.8], cameraTarget: [0.15, 0.05, 0] },
        { id: 'compare-gas', label: '2. So sánh H₂, He, O₂, CO₂', cameraPos: [0.35, 1.9, 7.6], cameraTarget: [0.25, 0.05, 0] },
        { id: 'mass-calc', label: '3. Công thức pV = (m/M)RT', cameraPos: [0.35, 2.0, 7.8], cameraTarget: [0.15, 0.05, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1: XI-LANH + BƠM TAY 3D + ÁP KẾ ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.0 }));
      this.s1App = this.createGasLabApparatus3D({ radius: 1.28, height: 3.0, withPump: true });
      g1.add(this.s1App.group);
      this.s1Parts = this.createGasParticles(45, this.s1App.radius - 0.04, this.s1App.minY, 0.5, 0x38bdf8);
      this.s1Parts.forEach((p) => g1.add(p));

      // ── CẢNH 2: 2 BUỒNG SONG SONG (TRÁI: H₂ NHẸ vs PHẢI: KHÍ ĐANG CHỌN) ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -1.95 }));

      const frameL = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(2.3, 2.3, 1.9)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8 })
      );
      frameL.position.x = -1.55;
      const frameR = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(2.3, 2.3, 1.9)),
        new THREE.LineBasicMaterial({ color: 0xf87171 })
      );
      frameR.position.x = 1.55;
      const lblL = this.createLabelSprite('H₂ (M = 2 g/mol)', '#7dd3fc', 'rgba(12,74,110,0.92)');
      lblL.position.set(-1.55, 1.50, 0);
      this.s2RightLbl = this.createLabelSprite('O₂ (M = 32 g/mol)', '#fca5a5', 'rgba(127,29,29,0.92)');
      this.s2RightLbl.position.set(1.55, 1.50, 0);
      g2.add(frameL, frameR, lblL, this.s2RightLbl);

      for (let i = 0; i < 18; i++) {
        const ml = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
        ml.position.set(-1.55 + (Math.random() - 0.5) * 1.9, (Math.random() - 0.5) * 1.9, (Math.random() - 0.5) * 1.5);
        ml.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        g2.add(ml);
        this.s2LeftParts.push(ml);

        const mr = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), new THREE.MeshStandardMaterial({ color: 0xf87171 }));
        mr.position.set(1.55 + (Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 1.4);
        mr.userData.vel = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        g2.add(mr);
        this.s2RightParts.push(mr);
      }

      // ── CẢNH 3: pV = (m/M)RT ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -2.0 }));
      this.s3App = this.createGasLabApparatus3D({ radius: 1.28, height: 3.0 });
      g3.add(this.s3App.group);
      this.s3Parts = this.createGasParticles(45, this.s3App.radius - 0.04, this.s3App.minY, 0.5, 0xf87171);
      this.s3Parts.forEach((p) => g3.add(p));
    }

    syncRightCompareGas() {
      const g2 = this.sceneGroups[1];
      if (!g2) return;
      const gas = GAS_TYPES[this.gasKey] || GAS_TYPES.O2;
      if (this.s2RightLbl) {
        g2.remove(this.s2RightLbl);
      }
      this.s2RightLbl = this.createLabelSprite(`${this.gasKey} (M = ${gas.M} g/mol)`, '#fde68a', 'rgba(15,23,42,0.92)');
      this.s2RightLbl.position.set(1.55, 1.50, 0);
      g2.add(this.s2RightLbl);
      this.enforceReadableSpriteScales();

      const scale = gas.radius / 0.095;
      this.s2RightParts.forEach((pt) => {
        pt.material.color.setHex(gas.color);
        pt.scale.setScalar(scale);
      });
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Bơm thêm số mol n');
        c1.appendChild(this.makeVLXTActionBtn('⛽ Bơm thêm +0.5 mol', () => {
          this.moles = Math.min(3.0, +(this.moles + 0.5).toFixed(2));
          if (this.s1App) this.s1App.triggerPumpStroke();
          this.refreshControls();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Số mol n', 0.5, 3.0, 0.25, this.moles, ' mol', (v) => {
          if (v > this.moles && this.s1App) this.s1App.triggerPumpStroke();
          this.moles = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Thể tích V', 5, 25, 1, this.volL, ' L', (v) => {
          this.volL = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Nhiệt độ T', 200, 600, 25, this.tempK, ' K', (v) => {
          this.tempK = v;
          this.updateLegend();
        }));
        dock.appendChild(c1);
        this.hidePlot();
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('So sánh tốc độ phân tử');
        c1.appendChild(this.makeVLXTStepperSlider('Nhiệt độ T', 200, 600, 25, this.tempK, ' K', (v) => {
          this.tempK = v;
          this.drawComparePlot();
          this.updateLegend();
        }));
        Object.keys(GAS_TYPES).forEach((k) => {
          const info = GAS_TYPES[k];
          c1.appendChild(this.makeVLXTActionBtn(`${k} (M = ${info.M} g/mol)`, () => {
            this.gasKey = k;
            this.syncRightCompareGas();
            this.refreshControls();
            this.updateLegend();
          }, this.gasKey === k));
        });
        dock.appendChild(c1);
        this.drawComparePlot();
      } else {
        const c1 = this.makeVLXTCard('Công thức pV = (m/M)RT');
        Object.keys(GAS_TYPES).forEach((k) => {
          c1.appendChild(this.makeVLXTActionBtn(`${k} (M = ${GAS_TYPES[k].M})`, () => {
            this.gasKey = k;
            this.refreshControls();
            this.updateLegend();
          }, this.gasKey === k));
        });
        c1.appendChild(this.makeVLXTStepperSlider('Khối lượng m', 4, 88, 4, this.massG, ' g', (v) => {
          this.massG = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Thể tích V', 5, 25, 1, this.volL, ' L', (v) => {
          this.volL = v;
          this.updateLegend();
        }));
        dock.appendChild(c1);
        this.hidePlot();
      }
    }

    drawComparePlot() {
      if (this.currentSceneIdx !== 1) return;
      this.showPlot((ctx, w, h) => {
        const vH2 = Math.round(this.getVrms(2));
        const gasR = GAS_TYPES[this.gasKey] || GAS_TYPES.O2;
        const vR = Math.round(this.getVrms(gasR.M));
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'Khí', 'v_rms', `T=${this.tempK}K (m/s)`);
        const maxV = Math.max(2500, vH2 * 1.15);
        const barW = plotW * 0.24;
        const h1 = (vH2 / maxV) * plotH * 0.85;
        const h2 = (vR / maxV) * plotH * 0.85;
        const x1 = padL + plotW * 0.18, x2 = padL + plotW * 0.58;

        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x1, padT + plotH - h1, barW, h1);
        ctx.fillStyle = '#' + gasR.color.toString(16).padStart(6, '0');
        ctx.fillRect(x2, padT + plotH - h2, barW, h2);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`H₂ ${vH2}`, x1 + barW / 2, Math.max(padT + 14, padT + plotH - h1 - 6));
        ctx.fillText(`${this.gasKey} ${vR}`, x2 + barW / 2, Math.max(padT + 14, padT + plotH - h2 - 6));
      });
    }

    onResetAll() {
      this.moles = 1.0;
      this.volL = 10.0;
      this.tempK = 300;
      this.massG = 32;
      this.gasKey = 'O2';
      this.isPaused = false;
      this.syncRightCompareGas();
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      const gas = GAS_TYPES[this.gasKey];
      if (this.currentSceneIdx === 1) {
        const vH2 = Math.round(this.getVrms(2));
        const vR = Math.round(this.getVrms(gas.M));
        return `<strong style="color:#38bdf8">TỐC ĐỘ PHÂN TỬ: v<sub>rms</sub> = √(3RT / M)</strong>
          <div>• Cùng T = <b>${this.tempK} K</b>: Khí nhẹ <b style="color:#38bdf8">H₂</b> (${vH2} m/s) vs <b>${this.gasKey}</b> (${vR} m/s)</div>
          <div>• Phân tử khối lượng mol M càng nhỏ → chuyển động nhiệt càng nhanh</div>`;
      }
      const p = this.getPressureAtm();
      const nVal = this.currentSceneIdx === 2 ? (this.massG / gas.M) : this.moles;
      return `<strong style="color:#38bdf8">CLAPEYRON–MENDELEEV: pV = nRT = (m/M)RT</strong>
        <div>• Khí: <b>${this.currentSceneIdx === 0 ? 'Không khí' : gas.name}</b> | n = <b>${nVal.toFixed(2)} mol</b></div>
        <div>• V = <b>${this.volL} L</b> | T = <b>${this.tempK} K</b> → p = <b style="color:#fbbf24">${p.toFixed(2)} atm</b></div>`;
    }

    update(dt) {
      const idx = this.currentSceneIdx;
      if (idx === 1) {
        const stepL = dt * 2.4 * Math.sqrt(this.tempK / 300) * 1.8;
        const gasR = GAS_TYPES[this.gasKey] || GAS_TYPES.O2;
        const stepR = dt * 2.4 * Math.sqrt(this.tempK / 300) * Math.sqrt(2 / gasR.M) * 1.8;

        for (const p of this.s2LeftParts) {
          p.position.addScaledVector(p.userData.vel, stepL);
          if (p.position.x > -1.55 + 1.05 || p.position.x < -1.55 - 1.05) {
            p.position.x = THREE.MathUtils.clamp(p.position.x, -2.60, -0.50);
            p.userData.vel.x *= -1;
          }
          if (Math.abs(p.position.y) > 1.05) { p.position.y = Math.sign(p.position.y) * 1.05; p.userData.vel.y *= -1; }
          if (Math.abs(p.position.z) > 0.85) { p.position.z = Math.sign(p.position.z) * 0.85; p.userData.vel.z *= -1; }
        }
        for (const p of this.s2RightParts) {
          p.position.addScaledVector(p.userData.vel, stepR);
          if (p.position.x > 1.55 + 1.02 || p.position.x < 1.55 - 1.02) {
            p.position.x = THREE.MathUtils.clamp(p.position.x, 0.53, 2.57);
            p.userData.vel.x *= -1;
          }
          if (Math.abs(p.position.y) > 1.02) { p.position.y = Math.sign(p.position.y) * 1.02; p.userData.vel.y *= -1; }
          if (Math.abs(p.position.z) > 0.82) { p.position.z = Math.sign(p.position.z) * 0.82; p.userData.vel.z *= -1; }
        }
        return;
      }

      const app = idx === 0 ? this.s1App : this.s3App;
      const parts = idx === 0 ? this.s1Parts : this.s3Parts;
      if (!app) return;

      const gas = GAS_TYPES[this.gasKey];
      const nVal = idx === 2 ? (this.massG / gas.M) : this.moles;
      const visibleCount = Math.min(45, Math.max(6, Math.round(nVal * 14)));
      const pNow = this.getPressureAtm();

      app.setPistonByNorm((this.volL - 5) / 20);
      app.setPressure(pNow);
      app.setTemperature(this.tempK);
      app.setThermalMode(this.tempK >= 360 ? 'hot' : (this.tempK <= 240 ? 'cold' : 'neutral'), 0.6);
      app.updateEffects(dt);

      const spd = Math.sqrt(this.tempK / 300) * (idx === 2 ? Math.sqrt(32 / gas.M) * 0.85 : 1.0);
      const colHex = idx === 2 ? gas.color : 0x38bdf8;
      const sc = idx === 2 ? (gas.radius / 0.075) : 1.0;

      parts.forEach((pt, i) => {
        pt.visible = i < visibleCount;
        pt.material.color.setHex(colHex);
        pt.scale.setScalar(sc);
      });
      this.stepGasParticles(parts.filter((p) => p.visible), app.radius - 0.04, app.minY, app.piston.position.y - 0.1, spd, dt);
    }
  }

  return SimB14Clapeyron;
});
