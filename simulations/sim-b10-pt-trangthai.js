/**
 * MÔ HÌNH 3D BÀI 10: PHƯƠNG TRÌNH TRẠNG THÁI KHÍ LÍ TƯỞNG
 * Mã bài: B557b8fccbc72
 * Công thức: p1.V1/T1 = p2.V2/T2 = const
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB10PtTrangThai = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB10PtTrangThai extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      // p * V / T = const = 1.0 (atm * L / K) -> chuẩn: V=3.0 L, T=300 K => p=1.00 atm => pV/T = 0.01
      this.volL = 3.0;
      this.tempK = 300;
      this.presetIdx = 0;
      this.presets = [
        { label: 'Trạng thái (1)', V: 3.0, T: 300 },
        { label: 'Trạng thái (2)', V: 1.5, T: 450 },
        { label: 'Trạng thái (3)', V: 4.5, T: 600 }
      ];
      this.rigs = [];
      this.init();
    }

    getPressure() {
      // pV/T = 0.01 (atm.L/K)
      return (0.01 * this.tempK) / this.volL;
    }

    getSceneConfigs() {
      return [
        { id: 'state-eq', label: '1. Biến đổi (p, V, T)', cameraPos: [0, 2.2, 7.2], cameraTarget: [0, 0.2, 0] },
        { id: 'invariant', label: '2. Kiểm chứng pV/T = const', cameraPos: [0, 2.2, 7.4], cameraTarget: [0, 0.2, 0] },
        { id: 'pv-chart', label: '3. Đồ thị trạng thái (p, V)', cameraPos: [0, 2.2, 7.2], cameraTarget: [0, 0.2, 0] }
      ];
    }

    buildScenes() {
      for (let s = 0; s < 3; s++) {
        const g = this.sceneGroups[s];
        const rig = this.createCylinderRig(1.4, 3.2);
        g.add(rig.group);

        const particles = this.createGasParticles(28, 1.38, rig.minY, 0.5, 0x38bdf8);
        particles.forEach(p => g.add(p));

        const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.4 });
        const flameRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 10, 28), flameMat);
        flameRing.rotation.x = Math.PI / 2;
        flameRing.position.y = -1.78;
        g.add(flameRing);

        this.rigs.push({ rig, particles, flameRing, flameMat });
      }
    }

    renderControls(box) {
      if (this.currentSceneIdx === 1) {
        const r = this.makeRow(6);
        this.presets.forEach((pr, i) => {
          r.appendChild(this.makeButton(`${pr.label}: V=${pr.V}L, T=${pr.T}K`, () => {
            this.presetIdx = i;
            this.volL = pr.V;
            this.tempK = pr.T;
            this.refreshControls();
            this.updateLegend();
          }, this.presetIdx === i));
        });
        box.appendChild(r);
      } else {
        const r1 = this.makeRow(8);
        r1.appendChild(this.makeSlider('Thể tích V', 1.2, 5.0, 0.2, this.volL, 'L', (v) => {
          this.volL = v;
          this.updateLegend();
        }));
        r1.appendChild(this.makeSlider('Nhiệt độ T', 150, 750, 25, this.tempK, 'K', (v) => {
          this.tempK = v;
          this.updateLegend();
        }));
        box.appendChild(r1);
      }
      this.drawChart();
    }

    drawChart() {
      if (this.currentSceneIdx !== 2) {
        this.hidePlot();
        return;
      }
      this.showPlot((ctx, w, h) => {
        const { padL, padB, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'V (L)', 'p (atm)', 'Đồ thị trạng thái p - V');
        const mapX = (V) => padL + ((V - 1.0) / 4.2) * plotW;
        const mapY = (p) => padT + plotH - (Math.min(p, 5.0) / 5.0) * plotH;

        // Draw isotherm through current T
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let V = 1.2; V <= 5.0; V += 0.15) {
          const p = (0.01 * this.tempK) / V;
          const x = mapX(V), y = mapY(p);
          if (V === 1.2) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Reference state (1)
        const x1 = mapX(3.0), y1 = mapY(1.0);
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.arc(x1, y1, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('(1)', x1 + 5, y1 - 3);

        // Current state (2)
        const pNow = this.getPressure();
        const x2 = mapX(this.volL), y2 = mapY(pNow);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(x2, y2, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('(2)', x2 + 6, y2 - 3);
      });
    }

    getLegendHtml() {
      const p = this.getPressure();
      const inv = (p * this.volL / this.tempK).toFixed(4);
      return `<strong style="color:#38bdf8">PHƯƠNG TRÌNH TRẠNG THÁI</strong>
        <div>• V = <b>${this.volL.toFixed(1)} L</b> | T = <b>${this.tempK} K</b></div>
        <div>• Áp suất p = <b style="color:#fbbf24">${p.toFixed(2)} atm</b></div>
        <div>• Tỉ số pV/T = <b style="color:#34d399">${inv}</b> atm·L/K (Không đổi)</div>`;
    }

    update(dt) {
      const idx = this.currentSceneIdx;
      const item = this.rigs[idx];
      if (!item) return;

      const targetPistonY = -1.1 + ((this.volL - 1.2) / 3.8) * 2.3;
      item.rig.piston.position.y += (targetPistonY - item.rig.piston.position.y) * 0.12;
      const spd = Math.sqrt(this.tempK / 300);
      this.stepGasParticles(item.particles, item.rig.radius, item.rig.minY, item.rig.piston.position.y - 0.08, spd, dt);

      const hotRatio = THREE.MathUtils.clamp((this.tempK - 150) / 600, 0, 1);
      const col = new THREE.Color().setHSL(0.55 - hotRatio * 0.52, 0.9, 0.58);
      item.particles.forEach(p => p.material.color.copy(col));
      item.flameRing.visible = this.tempK > 300;
      item.flameMat.opacity = 0.25 + hotRatio * 0.65;

      if (idx === 2) this.drawChart();
    }
  }

  return SimB10PtTrangThai;
});
