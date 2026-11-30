/**
 * MÔ HÌNH 3D BÀI 11: ĐỊNH LUẬT BOYLE – QUÁ TRÌNH ĐẲNG NHIỆT
 * Mã bài: B4ca24b64572f
 * Công thức: p.V = const (khi T = const)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB11Boyle = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB11Boyle extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.volL = 3.0; // 1.0 .. 5.0 L
      this.tempK = 300; // 300K or 600K
      this.bubbleDepth = 10.0; // m (0..10m)
      this.bubbleMesh = null;
      this.s1Rig = null; this.s1Particles = [];
      this.s2Rig = null; this.s2Particles = [];
      this.init();
    }

    getPressureAtm() {
      // p.V = 3.0 * (T/300)
      return (3.0 * (this.tempK / 300)) / this.volL;
    }

    getSceneConfigs() {
      return [
        { id: 'isothermal', label: '1. Nén/Dãn đẳng nhiệt', cameraPos: [0, 2.1, 7.0], cameraTarget: [0, 0.2, 0] },
        { id: 'hyperbola', label: '2. Đường đẳng nhiệt T1, T2', cameraPos: [0, 2.1, 7.0], cameraTarget: [0, 0.2, 0] },
        { id: 'bubble', label: '3. Bọt khí từ đáy hồ', cameraPos: [0, 1.5, 6.8], cameraTarget: [0, 0.2, 0] }
      ];
    }

    buildScenes() {
      // Scene 1: Xilanh đặt trong bể ổn nhiệt xanh
      const g1 = this.sceneGroups[0];
      const bath = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 2.2, 1.4, 32, 1, true),
        new THREE.MeshPhysicalMaterial({ color: 0x0284c7, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })
      );
      bath.position.y = -1.0;
      g1.add(bath);
      this.s1Rig = this.createCylinderRig(1.3, 3.2);
      g1.add(this.s1Rig.group);
      this.s1Particles = this.createGasParticles(26, 1.28, this.s1Rig.minY, 0.5, 0x38bdf8);
      this.s1Particles.forEach(p => g1.add(p));

      // Scene 2: Xilanh + 2 đường đẳng nhiệt T1 < T2
      const g2 = this.sceneGroups[1];
      this.s2Rig = this.createCylinderRig(1.3, 3.2);
      this.s2Rig.group.position.x = -1.2;
      g2.add(this.s2Rig.group);
      this.s2Particles = this.createGasParticles(24, 1.28, this.s2Rig.minY, 0.5, 0x38bdf8);
      this.s2Particles.forEach(p => {
        p.position.x -= 1.2;
        g2.add(p);
      });

      // Scene 3: Bể nước sâu + bọt khí nổi lên
      const g3 = this.sceneGroups[2];
      const tank = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(2.6, 4.0, 2.0)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8 })
      );
      const water = new THREE.Mesh(
        new THREE.BoxGeometry(2.56, 3.8, 1.96),
        new THREE.MeshPhysicalMaterial({ color: 0x0369a1, transparent: true, opacity: 0.18, depthWrite: false })
      );
      water.position.y = -0.05;
      g3.add(tank, water);

      this.bubbleMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 24, 24),
        new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.65, roughness: 0.1, metalness: 0.1 })
      );
      g3.add(this.bubbleMesh);

      const lblTop = this.createLabelSprite('Mặt nước (p0 = 1 atm)', '#7dd3fc');
      lblTop.position.set(0, 2.25, 0);
      const lblBot = this.createLabelSprite('Đáy hồ (p = p0 + ρgh)', '#93c5fd');
      lblBot.position.set(0, -2.25, 0);
      g3.add(lblTop, lblBot);
    }

    renderControls(box) {
      const r = this.makeRow(8);
      if (this.currentSceneIdx === 0) {
        r.appendChild(this.makeSlider('Thể tích V', 1.0, 5.0, 0.2, this.volL, 'L', (v) => {
          this.volL = v;
          this.updateLegend();
        }));
      } else if (this.currentSceneIdx === 1) {
        r.appendChild(this.makeSlider('Thể tích V', 1.0, 5.0, 0.2, this.volL, 'L', (v) => {
          this.volL = v;
          this.updateLegend();
        }));
        r.appendChild(this.makeButton('Đường T₁ = 300 K', () => { this.tempK = 300; this.refreshControls(); this.updateLegend(); }, this.tempK === 300));
        r.appendChild(this.makeButton('Đường T₂ = 600 K', () => { this.tempK = 600; this.refreshControls(); this.updateLegend(); }, this.tempK === 600));
      } else {
        r.appendChild(this.makeSlider('Độ sâu h', 0, 20, 1, this.bubbleDepth, 'm', (v) => {
          this.bubbleDepth = v;
          this.updateLegend();
        }));
      }
      box.appendChild(r);
      this.drawPlot();
    }

    drawPlot() {
      if (this.currentSceneIdx === 2) {
        this.hidePlot();
        return;
      }
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'V (L)', 'p (atm)', 'Đường Hyperbol đẳng nhiệt');
        const mapX = (V) => padL + ((V - 0.8) / 4.6) * plotW;
        const mapY = (p) => padT + plotH - (Math.min(p, 6.0) / 6.0) * plotH;

        const drawCurve = (T, color, width) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          for (let V = 1.0; V <= 5.0; V += 0.12) {
            const p = (3.0 * (T / 300)) / V;
            const x = mapX(V), y = mapY(p);
            if (V === 1.0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        };

        drawCurve(300, '#38bdf8', this.tempK === 300 ? 2.4 : 1.3);
        if (this.currentSceneIdx === 1) drawCurve(600, '#f97316', this.tempK === 600 ? 2.4 : 1.3);

        const pNow = this.getPressureAtm();
        const cx = mapX(this.volL), cy = mapY(pNow);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
      });
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 2) {
        const p = 1 + this.bubbleDepth * 0.1; // ~1 atm per 10m
        const vRatio = 1 / p;
        return `<strong style="color:#38bdf8">BỌT KHÍ NỔI LÊN MẶT NƯỚC</strong>
          <div>• Độ sâu h = <b>${this.bubbleDepth} m</b> → p = <b>${p.toFixed(2)} atm</b></div>
          <div>• Thể tích bọt khí V = <b style="color:#fbbf24">${(vRatio * 100).toFixed(0)}% V₀</b></div>
          <div>• Càng lên cao, p giảm → bọt khí nở to dần</div>`;
      }
      const p = this.getPressureAtm();
      const pv = p * this.volL;
      return `<strong style="color:#38bdf8">ĐỊNH LUẬT BOYLE (T = ${this.tempK} K)</strong>
        <div>• V = <b>${this.volL.toFixed(1)} L</b> | p = <b style="color:#fbbf24">${p.toFixed(2)} atm</b></div>
        <div>• Tích p·V = <b style="color:#34d399">${pv.toFixed(2)} atm·L</b> (Hằng số)</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0 || this.currentSceneIdx === 1) {
        const rig = this.currentSceneIdx === 0 ? this.s1Rig : this.s2Rig;
        const parts = this.currentSceneIdx === 0 ? this.s1Particles : this.s2Particles;
        const targetY = -1.1 + ((this.volL - 1.0) / 4.0) * 2.3;
        rig.piston.position.y += (targetY - rig.piston.position.y) * 0.12;
        const spd = Math.sqrt(this.tempK / 300);

        const xOff = this.currentSceneIdx === 1 ? -1.2 : 0;
        if (xOff !== 0) parts.forEach(p => { p.position.x -= xOff; });
        this.stepGasParticles(parts, rig.radius, rig.minY, rig.piston.position.y - 0.08, spd, dt);
        if (xOff !== 0) parts.forEach(p => { p.position.x += xOff; });
        this.drawPlot();
      } else if (this.bubbleMesh) {
        const yPos = 1.65 - (this.bubbleDepth / 20) * 3.3;
        this.bubbleMesh.position.y += (yPos - this.bubbleMesh.position.y) * 0.1;
        const p = 1 + this.bubbleDepth * 0.1;
        const scale = Math.pow(1 / p, 1 / 3) * 1.45;
        this.bubbleMesh.scale.set(scale, scale, scale);
      }
    }
  }

  return SimB11Boyle;
});
