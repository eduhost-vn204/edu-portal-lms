/**
 * MÔ HÌNH 3D BÀI 13: ĐỊNH LUẬT GAY-LUSSAC – QUÁ TRÌNH ĐẲNG TÍCH
 * Mã bài: B24bbd84d8ea9
 * Công thức: p / T = const (khi V = const)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB13GayLussac = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB13GayLussac extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.tempK = 300; // 150 .. 750 K
      this.volMode = 'V1'; // 'V1' (nhỏ) | 'V2' (lớn)
      this.rigs = [];
      this.needles = [];
      this.steamGroup = null;
      this.init();
    }

    getPressure() {
      const k = this.volMode === 'V1' ? 0.005 : 0.003;
      return k * this.tempK;
    }

    getSceneConfigs() {
      return [
        { id: 'isochoric', label: '1. Bình kín đẳng tích', cameraPos: [0, 2.0, 6.8], cameraTarget: [0, 0.1, 0] },
        { id: 'pt-chart', label: '2. Đồ thị p(T) với V1 < V2', cameraPos: [0, 2.0, 7.0], cameraTarget: [0, 0.1, 0] },
        { id: 'pressure-cooker', label: '3. Van nồi áp suất', cameraPos: [0, 2.0, 6.8], cameraTarget: [0, 0.2, 0] }
      ];
    }

    buildScenes() {
      for (let s = 0; s < 3; s++) {
        const g = this.sceneGroups[s];
        const rig = this.createCylinderRig(1.35, 3.0);
        rig.piston.position.y = 0.85; // Chốt cứng thể tích
        if (s === 1) rig.group.position.x = -1.2;
        g.add(rig.group);

        // Chốt khóa cơ khí giữ piston đứng yên (V = const)
        const lockBar = new THREE.Mesh(
          new THREE.BoxGeometry(3.1, 0.14, 0.28),
          new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.4, roughness: 0.4 })
        );
        lockBar.position.y = 1.65;
        rig.group.add(lockBar);

        // Đồng hồ áp kế gắn cạnh trên bình
        const gauge = new THREE.Group();
        gauge.position.set(1.65, 1.1, 0);
        const dial = new THREE.Mesh(
          new THREE.CylinderGeometry(0.48, 0.48, 0.12, 24),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
        );
        dial.rotation.x = Math.PI / 2;
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.48, 0.05, 10, 24),
          new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 })
        );
        const needle = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.36, 0.04),
          new THREE.MeshBasicMaterial({ color: 0xdc2626 })
        );
        needle.position.set(0, 0.12, 0.08);
        const needlePivot = new THREE.Group();
        needlePivot.add(needle);
        gauge.add(dial, rim, needlePivot);
        rig.group.add(gauge);
        this.needles.push(needlePivot);

        const parts = this.createGasParticles(28, 1.32, rig.minY, 0.72, 0x38bdf8);
        parts.forEach(p => {
          if (s === 1) p.position.x -= 1.2;
          g.add(p);
        });

        this.rigs.push({ rig, parts });

        if (s === 2) {
          this.steamGroup = new THREE.Group();
          for (let k = 0; k < 10; k++) {
            const puff = new THREE.Mesh(
              new THREE.SphereGeometry(0.11, 10, 10),
              new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.65 })
            );
            puff.position.set((Math.random() - 0.5) * 0.35, 1.9 + k * 0.22, (Math.random() - 0.5) * 0.25);
            this.steamGroup.add(puff);
          }
          g.add(this.steamGroup);
        }
      }
    }

    renderControls(box) {
      const r = this.makeRow(8);
      r.appendChild(this.makeSlider('Nhiệt độ T', 150, 750, 25, this.tempK, 'K', (v) => {
        this.tempK = v;
        this.updateLegend();
      }));
      if (this.currentSceneIdx === 1) {
        r.appendChild(this.makeButton('V₁ (Thể tích nhỏ)', () => { this.volMode = 'V1'; this.refreshControls(); this.updateLegend(); }, this.volMode === 'V1'));
        r.appendChild(this.makeButton('V₂ (Thể tích lớn)', () => { this.volMode = 'V2'; this.refreshControls(); this.updateLegend(); }, this.volMode === 'V2'));
      }
      box.appendChild(r);
      this.drawPlot();
    }

    drawPlot() {
      if (this.currentSceneIdx !== 1) {
        this.hidePlot();
        return;
      }
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'T (K)', 'p (atm)', 'Đồ thị đẳng tích p - T');
        const mapX = (T) => padL + (T / 800) * plotW;
        const mapY = (p) => padT + plotH - (p / 4.2) * plotH;

        const drawLine = (slope, color, lw) => {
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(mapX(0), mapY(0)); ctx.lineTo(mapX(150), mapY(slope * 150)); ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          ctx.beginPath(); ctx.moveTo(mapX(150), mapY(slope * 150)); ctx.lineTo(mapX(750), mapY(slope * 750)); ctx.stroke();
        };

        drawLine(0.005, '#38bdf8', this.volMode === 'V1' ? 2.5 : 1.3);
        drawLine(0.003, '#34d399', this.volMode === 'V2' ? 2.5 : 1.3);

        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(mapX(this.tempK), mapY(this.getPressure()), 5, 0, Math.PI * 2); ctx.fill();
      });
    }

    getLegendHtml() {
      const p = this.getPressure();
      const ratio = (p / this.tempK).toFixed(4);
      if (this.currentSceneIdx === 2) {
        const alert = p >= 2.5 ? '<span style="color:#f87171;font-weight:700">MỞ VAN XẢ ÁP!</span>' : '<span style="color:#34d399">Đóng kín an toàn</span>';
        return `<strong style="color:#f59e0b">NỒI ÁP SUẤT (Ngưỡng xả 2.5 atm)</strong>
          <div>• p = <b>${p.toFixed(2)} atm</b> | Trạng thái: ${alert}</div>
          <div>• Đun nóng đẳng tích → p tăng tỉ lệ thuận T</div>`;
      }
      return `<strong style="color:#38bdf8">ĐỊNH LUẬT GAY-LUSSAC (V = const)</strong>
        <div>• T = <b>${this.tempK} K</b> → p = <b style="color:#fbbf24">${p.toFixed(2)} atm</b></div>
        <div>• Tỉ số p/T = <b style="color:#34d399">${ratio} atm/K</b> (Không đổi)</div>`;
    }

    update(dt) {
      const idx = this.currentSceneIdx;
      const item = this.rigs[idx];
      if (!item) return;

      const spd = Math.sqrt(this.tempK / 300);
      const xOff = idx === 1 ? -1.2 : 0;
      if (xOff !== 0) item.parts.forEach(p => { p.position.x -= xOff; });
      this.stepGasParticles(item.parts, item.rig.radius, item.rig.minY, 0.72, spd, dt);
      if (xOff !== 0) item.parts.forEach(p => { p.position.x += xOff; });

      const pNow = this.getPressure();
      if (this.needles[idx]) {
        const ang = THREE.MathUtils.clamp(1.2 - (pNow / 4.0) * 2.4, -1.3, 1.3);
        this.needles[idx].rotation.z = ang;
      }

      const hotRatio = THREE.MathUtils.clamp((this.tempK - 150) / 600, 0, 1);
      const col = new THREE.Color().setHSL(0.55 - hotRatio * 0.52, 0.9, 0.58);
      item.parts.forEach(pt => pt.material.color.copy(col));

      if (idx === 2 && this.steamGroup) {
        this.steamGroup.visible = pNow >= 2.5;
        if (this.steamGroup.visible) {
          this.steamGroup.children.forEach((puff, k) => {
            puff.position.y = 1.85 + ((this.time * 1.4 + k * 0.25) % 2.0);
          });
        }
      }
      if (idx === 1) this.drawPlot();
    }
  }

  return SimB13GayLussac;
});
