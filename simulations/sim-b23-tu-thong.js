/**
 * MÔ HÌNH 3D BÀI 23: TỪ THÔNG Φ = N.B.S.cos(α)
 * Mã bài: B03a8c3d57055
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB23TuThong = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB23TuThong extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.alphaDeg = 30; // góc hợp bởi (n, B)
      this.turnsN = 3;
      this.fieldB = 0.5;
      this.autoSpin = false;
      this.frameGroups = [];
      this.coilWireGroups = [];
      this.init();
    }

    getFluxMwb() {
      const S = 0.04; // m^2 (20cm x 20cm)
      return this.turnsN * this.fieldB * S * Math.cos((this.alphaDeg * Math.PI) / 180) * 1000; // mWb
    }

    getSceneConfigs() {
      return [
        { id: 'flux-angle', label: '1. Góc α = (n, B)', cameraPos: [2.5, 2.2, 6.2], cameraTarget: [0, 0, 0] },
        { id: 'flux-params', label: '2. Thay đổi N, B, α', cameraPos: [2.5, 2.2, 6.2], cameraTarget: [0, 0, 0] },
        { id: 'flux-graph', label: '3. Đồ thị Φ(α)', cameraPos: [2.4, 2.0, 6.4], cameraTarget: [0, 0, 0] }
      ];
    }

    buildScenes() {
      for (let s = 0; s < 3; s++) {
        const g = this.sceneGroups[s];
        // Các đường sức từ B chạy dọc trục +X
        for (let y = -1.0; y <= 1.0; y += 0.5) {
          for (let z = -0.6; z <= 0.6; z += 0.6) {
            g.add(this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-2.6, y, z), 5.2, 0x38bdf8, (y === 1.0 && z === 0) ? 'B' : null, 0.018));
          }
        }

        const frame = new THREE.Group();
        const coilGroup = new THREE.Group();
        this.coilWireGroups.push(coilGroup);
        const surface = new THREE.Mesh(
          new THREE.PlaneGeometry(2.0, 2.0),
          new THREE.MeshPhysicalMaterial({ color: 0x10b981, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
        );
        surface.rotation.y = Math.PI / 2;

        // Pháp tuyến n hướng +X khi alpha = 0
        const normalArrow = this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 0), 1.65, 0x10b981, 'n', 0.04);
        frame.add(coilGroup, surface, normalArrow);
        g.add(frame);
        this.frameGroups.push(frame);
      }
      this.rebuildCoilLoops();
    }

    rebuildCoilLoops() {
      if (!this.coilWireGroups) return;
      const coilMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65, roughness: 0.25 });
      this.coilWireGroups.forEach((grp) => {
        while (grp.children.length) grp.remove(grp.children[0]);
        for (let i = 0; i < this.turnsN; i++) {
          const ox = (i - (this.turnsN - 1) / 2) * 0.09;
          const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.052, 2.0), coilMat); topBar.position.set(ox, 1.0, 0);
          const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.052, 2.0), coilMat); botBar.position.set(ox, -1.0, 0);
          const fBar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 2.0, 0.052), coilMat); fBar.position.set(ox, 0, 1.0);
          const bBar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 2.0, 0.052), coilMat); bBar.position.set(ox, 0, -1.0);
          grp.add(topBar, botBar, fBar, bBar);
        }
      });
    }

    renderControls(box) {
      const r = this.makeRow(6);
      if (this.currentSceneIdx === 0 || this.currentSceneIdx === 2) {
        r.appendChild(this.makeSlider('Góc α', 0, 180, 5, this.alphaDeg, '°', (v) => {
          this.alphaDeg = v;
          this.autoSpin = false;
          this.updateLegend();
        }));
        r.appendChild(this.makeButton(this.autoSpin ? '⏸ Dừng quay' : '🔄 Quay tự động', () => {
          this.autoSpin = !this.autoSpin;
          this.refreshControls();
        }, this.autoSpin));
      } else {
        r.appendChild(this.makeSlider('Số vòng N', 1, 8, 1, this.turnsN, 'vòng', (v) => {
          this.turnsN = v;
          this.rebuildCoilLoops();
          this.updateLegend();
        }));
        r.appendChild(this.makeSlider('Từ trường B', 0.1, 1.0, 0.1, this.fieldB, 'T', (v) => { this.fieldB = v; this.updateLegend(); }));
        r.appendChild(this.makeSlider('Góc α', 0, 180, 5, this.alphaDeg, '°', (v) => { this.alphaDeg = v; this.updateLegend(); }));
      }
      box.appendChild(r);
      this.drawFluxPlot();
    }

    drawFluxPlot() {
      if (this.currentSceneIdx !== 2) {
        this.hidePlot();
        return;
      }
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'α (°)', 'Φ', 'Đồ thị Φ(α) = Φmax·cosα');
        const midY = padT + plotH / 2;
        const maxPhi = this.turnsN * this.fieldB * 0.04 * 1000;
        const mapX = (a) => padL + (a / 180) * plotW;
        const mapY = (phi) => midY - (phi / (maxPhi || 1)) * (plotH * 0.42);

        // Zero line
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(padL + plotW, midY); ctx.stroke();

        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let a = 0; a <= 180; a += 4) {
          const val = maxPhi * Math.cos((a * Math.PI) / 180);
          const x = mapX(a), y = mapY(val);
          if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(mapX(this.alphaDeg), mapY(this.getFluxMwb()), 5, 0, Math.PI * 2); ctx.fill();
      });
    }

    getLegendHtml() {
      const phi = this.getFluxMwb();
      const note = Math.abs(this.alphaDeg - 90) < 4
        ? '<span style="color:#fbbf24">Khung song song B → Φ = 0</span>'
        : (this.alphaDeg < 5 ? '<span style="color:#34d399">Khung vuông góc B → |Φ| cực đại</span>' : `cos(${this.alphaDeg}°) = ${Math.cos((this.alphaDeg * Math.PI) / 180).toFixed(2)}`);
      return `<strong style="color:#10b981">TỪ THÔNG: Φ = N·B·S·cosα</strong>
        <div>• α = (n⃗, B⃗) = <b>${this.alphaDeg.toFixed(0)}°</b> (${note})</div>
        <div>• N = ${this.turnsN} vòng | B = ${this.fieldB.toFixed(1)} T | S = 0.04 m²</div>
        <div>• Từ thông Φ = <b style="color:#fbbf24">${phi.toFixed(1)} mWb</b></div>`;
    }

    update(dt) {
      if (this.autoSpin && !this.isPaused) {
        this.alphaDeg = (this.alphaDeg + dt * 36) % 180;
        this.updateLegend();
      }
      const f = this.frameGroups[this.currentSceneIdx];
      if (f) {
        f.rotation.y = (this.alphaDeg * Math.PI) / 180;
      }
      if (this.currentSceneIdx === 2) this.drawFluxPlot();
    }
  }

  return SimB23TuThong;
});
