/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 10: PHƯƠNG TRÌNH TRẠNG THÁI KHÍ LÍ TƯỞNG
 * Mã bài: B557b8fccbc72
 *   1. Biến đổi đồng thời (p, V, T) trên xi-lanh có áp kế & nhiệt kế thực
 *   2. Kiểm chứng bất biến p₁V₁/T₁ = p₂V₂/T₂ = p₃V₃/T₃ qua biểu đồ cột
 *   3. Đồ thị (p, V) chuyển trạng thái kèm đường đẳng nhiệt gốc T₁ = 300K & T hiện tại
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB10PtTrangThai = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB10PtTrangThai extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // p * V / T = 0.01 (atm·L/K) -> chuẩn: V = 3.0 L, T = 300 K => p = 1.00 atm
      this.volL = 3.0;
      this.tempK = 300;
      this.presetIdx = 0;
      this.presets = [
        { label: 'Trạng thái (1): V=3.0L, T=300K', V: 3.0, T: 300 },
        { label: 'Trạng thái (2): V=1.5L, T=450K', V: 1.5, T: 450 },
        { label: 'Trạng thái (3): V=4.5L, T=600K', V: 4.5, T: 600 }
      ];
      this.rigs = [];
      this.init();
    }

    getPressure() {
      return (0.01 * this.tempK) / this.volL;
    }

    getSceneConfigs() {
      return [
        { id: 'state-eq', label: '1. Biến đổi (p, V, T)', cameraPos: [0.35, 2.0, 7.6], cameraTarget: [0.25, 0.05, 0] },
        { id: 'invariant', label: '2. Kiểm chứng pV/T = const', cameraPos: [0.35, 2.0, 7.6], cameraTarget: [0.25, 0.05, 0] },
        { id: 'pv-chart', label: '3. Đồ thị trạng thái (p, V)', cameraPos: [0.35, 2.0, 7.6], cameraTarget: [0.25, 0.05, 0] }
      ];
    }

    buildScenes() {
      for (let s = 0; s < 3; s++) {
        const g = this.sceneGroups[s];
        g.add(this.createLabBenchGrid3D({ y: -2.0 }));

        const app = this.createGasLabApparatus3D({ radius: 1.30, height: 3.0 });
        g.add(app.group);

        const particles = this.createGasParticles(28, app.radius - 0.04, app.minY, 0.4, 0x38bdf8);
        particles.forEach((p) => g.add(p));

        this.rigs.push({ app, particles });
      }
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Chọn trạng thái kiểm chứng');
        this.presets.forEach((pr, i) => {
          c1.appendChild(this.makeVLXTActionBtn(pr.label, () => {
            this.presetIdx = i;
            this.volL = pr.V;
            this.tempK = pr.T;
            this.refreshControls();
            this.updateLegend();
          }, this.presetIdx === i));
        });
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
      } else {
        const c1 = this.makeVLXTCard('Thông số trạng thái (p, V, T)');
        c1.appendChild(this.makeVLXTStepperSlider('Thể tích V', 1.2, 5.0, 0.2, this.volL, ' L', (v) => {
          this.volL = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTStepperSlider('Nhiệt độ T', 150, 750, 25, this.tempK, ' K', (v) => {
          this.tempK = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
      }
      this.drawChart();
    }

    drawChart() {
      if (this.currentSceneIdx === 0) {
        this.hidePlot();
        return;
      }
      if (this.currentSceneIdx === 1) {
        this.showPlot((ctx, w, h) => {
          const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'TT', 'pV/T', 'Bất biến = 0.010');
          const barW = plotW * 0.18;
          this.presets.forEach((pr, idx) => {
            const x = padL + (idx + 0.5) * (plotW / 3.2);
            const bh = plotH * 0.68;
            ctx.fillStyle = idx === this.presetIdx ? '#fbbf24' : '#34d399';
            ctx.fillRect(x, padT + plotH - bh, barW, bh);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = 'bold 12px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`(${idx + 1})`, x + barW / 2, padT + plotH - bh - 5);
          });
        });
        return;
      }
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'V(L)', 'p(atm)', 'Đồ thị (p, V)');
        const mapX = (V) => padL + ((V - 1.0) / 4.2) * plotW;
        const mapY = (p) => padT + plotH - (Math.min(p, 5.0) / 5.0) * plotH * 0.92;

        // Đường đẳng nhiệt tham chiếu T1 = 300 K (nét đứt)
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let V = 1.2; V <= 5.0; V += 0.15) {
          const p = (0.01 * 300) / V;
          const x = mapX(V), y = mapY(p);
          if (V === 1.2) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        // Đường đẳng nhiệt qua T hiện tại
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let V = 1.2; V <= 5.0; V += 0.15) {
          const p = (0.01 * this.tempK) / V;
          const x = mapX(V), y = mapY(p);
          if (V === 1.2) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Điểm gốc (1) & Điểm hiện tại (2)
        const x1 = mapX(3.0), y1 = mapY(1.0);
        const pNow = this.getPressure();
        const x2 = mapX(this.volL), y2 = mapY(pNow);
        ctx.strokeStyle = 'rgba(251,191,36,0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.arc(x1, y1, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.fillText('(1)', x1 + 6, y1 - 4);

        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(x2, y2, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('(2)', x2 + 7, y2 - 4);
      });
    }

    onResetAll() {
      this.volL = 3.0;
      this.tempK = 300;
      this.presetIdx = 0;
      this.isPaused = false;
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      const p = this.getPressure();
      const inv = ((p * this.volL) / this.tempK).toFixed(4);
      return `<strong style="color:#38bdf8">PHƯƠNG TRÌNH TRẠNG THÁI: pV/T = const</strong>
        <div>• V = <b>${this.volL.toFixed(1)} L</b> | T = <b>${this.tempK} K</b></div>
        <div>• Áp suất đo trên áp kế: <b style="color:#fbbf24">${p.toFixed(2)} atm</b></div>
        <div>• Hằng số trạng thái p·V/T = <b style="color:#34d399">${inv}</b> atm·L/K</div>`;
    }

    update(dt) {
      const idx = this.currentSceneIdx;
      const item = this.rigs[idx];
      if (!item) return;

      const pNow = this.getPressure();
      item.app.setPistonByNorm((this.volL - 1.2) / 3.8);
      item.app.setPressure(pNow);
      item.app.setTemperature(this.tempK);
      if (this.tempK > 340) item.app.setThermalMode('hot', (this.tempK - 300) / 450);
      else if (this.tempK < 260) item.app.setThermalMode('cold', (300 - this.tempK) / 150);
      else item.app.setThermalMode('neutral');
      item.app.updateEffects(dt);

      const spd = Math.sqrt(this.tempK / 300);
      this.stepGasParticles(item.particles, item.app.radius - 0.04, item.app.minY, item.app.piston.position.y - 0.09, spd, dt);

      const hotRatio = THREE.MathUtils.clamp((this.tempK - 150) / 600, 0, 1);
      const col = new THREE.Color().setHSL(0.55 - hotRatio * 0.52, 0.9, 0.58);
      item.particles.forEach((pt) => pt.material.color.copy(col));

      if (idx > 0) this.drawChart();
    }
  }

  return SimB10PtTrangThai;
});
