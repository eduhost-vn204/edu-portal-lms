/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 11: ĐỊNH LUẬT BOYLE – QUÁ TRÌNH ĐẲNG NHIỆT
 * Mã bài: B4ca24b64572f
 *   1. Thí nghiệm Boyle: Xi-lanh chia vạch trong bể ổn nhiệt + Áp kế thực + Đồ thị Hyperbol (p, V)
 *   2. So sánh 2 đường đẳng nhiệt T₁ = 300K < T₂ = 600K
 *   3. Ứng dụng: Bọt khí nổi lên từ đáy hồ có thước đo độ sâu & chế độ tự nổi
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB11Boyle = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB11Boyle extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      this.volL = 3.0; // 1.0 .. 5.0 L
      this.tempK = 300; // 300K or 600K
      this.bubbleDepth = 12.0; // m (0..20m)
      this.autoRise = false;
      this.bubbleMesh = null;
      this.s1App = null; this.s1Particles = [];
      this.s2App = null; this.s2Particles = [];
      this.init();
    }

    getPressureAtm() {
      return (3.0 * (this.tempK / 300)) / this.volL;
    }

    getSceneConfigs() {
      return [
        { id: 'isothermal', label: '1. Nén/Dãn đẳng nhiệt', cameraPos: [0.35, 2.0, 7.6], cameraTarget: [0.25, 0.05, 0] },
        { id: 'hyperbola', label: '2. Đường đẳng nhiệt T₁, T₂', cameraPos: [0.35, 2.0, 7.6], cameraTarget: [0.25, 0.05, 0] },
        { id: 'bubble', label: '3. Bọt khí từ đáy hồ', cameraPos: [0.35, 1.5, 7.4], cameraTarget: [-0.70, 0.15, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1: XI-LANH TRONG BỂ ỔN NHIỆT T = 300 K + ÁP KẾ ĐỒNG HỒ ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.05 }));
      this.s1App = this.createGasLabApparatus3D({ radius: 1.30, height: 3.0, waterBath: true });
      g1.add(this.s1App.group);
      this.s1Particles = this.createGasParticles(28, this.s1App.radius - 0.04, this.s1App.minY, 0.4, 0x38bdf8);
      this.s1Particles.forEach((p) => g1.add(p));

      // ── CẢNH 2: ĐƯỜNG ĐẲNG NHIỆT T₁ < T₂ ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -2.05 }));
      this.s2App = this.createGasLabApparatus3D({ radius: 1.30, height: 3.0, waterBath: true });
      g2.add(this.s2App.group);
      this.s2Particles = this.createGasParticles(28, this.s2App.radius - 0.04, this.s2App.minY, 0.4, 0x38bdf8);
      this.s2Particles.forEach((p) => g2.add(p));

      // ── CẢNH 3: BỂ NƯỚC SÂU + THƯỚC ĐO + BỌT KHÍ ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -2.35 }));
      const tank = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(2.6, 3.8, 2.0)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8 })
      );
      const water = new THREE.Mesh(
        new THREE.BoxGeometry(2.56, 3.6, 1.96),
        new THREE.MeshPhysicalMaterial({ color: 0x0369a1, transparent: true, opacity: 0.20, depthWrite: false })
      );
      water.position.y = -0.05;
      g3.add(tank, water);

      // Thước chia độ sâu 0m..20m dọc thành phải bể
      const rCvs = document.createElement('canvas');
      rCvs.width = 128; rCvs.height = 512;
      const rCtx = rCvs.getContext('2d');
      rCtx.fillStyle = '#bae6fd';
      rCtx.strokeStyle = '#7dd3fc';
      rCtx.font = 'bold 28px system-ui, sans-serif';
      rCtx.textAlign = 'left';
      rCtx.textBaseline = 'middle';
      [0, 5, 10, 15, 20].forEach((m) => {
        const y = 36 + (m / 20) * 440;
        rCtx.lineWidth = 4;
        rCtx.beginPath(); rCtx.moveTo(8, y); rCtx.lineTo(42, y); rCtx.stroke();
        rCtx.fillText(`${m}m`, 48, y);
      });
      const ruler = new THREE.Mesh(
        new THREE.PlaneGeometry(0.55, 3.6),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(rCvs), transparent: true, depthWrite: false })
      );
      ruler.position.set(1.62, -0.05, 0.2);
      g3.add(ruler);

      this.bubbleMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 24, 24),
        new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.72, roughness: 0.08, metalness: 0.1 })
      );
      g3.add(this.bubbleMesh);

      const lblTop = this.createLabelSprite('Mặt nước (p₀ = 1 atm)', '#7dd3fc', 'rgba(12,74,110,0.92)');
      lblTop.position.set(0, 2.15, 0);
      const lblBot = this.createLabelSprite('Đáy hồ (p = p₀ + ρgh)', '#93c5fd', 'rgba(30,58,138,0.92)');
      lblBot.position.set(0, -2.15, 0);
      g3.add(lblTop, lblBot);
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Thí nghiệm Boyle (T = 300 K)');
        c1.appendChild(this.makeVLXTStepperSlider('Thể tích V', 1.0, 5.0, 0.2, this.volL, ' L', (v) => {
          this.volL = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('So sánh T₁ = 300K & T₂ = 600K');
        c1.appendChild(this.makeVLXTStepperSlider('Thể tích V', 1.0, 5.0, 0.2, this.volL, ' L', (v) => {
          this.volL = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn('Đường T₁ = 300 K', () => {
          this.tempK = 300;
          this.refreshControls();
          this.updateLegend();
        }, this.tempK === 300));
        c1.appendChild(this.makeVLXTActionBtn('Đường T₂ = 600 K', () => {
          this.tempK = 600;
          this.refreshControls();
          this.updateLegend();
        }, this.tempK === 600));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
      } else {
        const c1 = this.makeVLXTCard('Bọt khí từ đáy hồ');
        c1.appendChild(this.makeVLXTStepperSlider('Độ sâu h', 0, 20, 1, Math.round(this.bubbleDepth), ' m', (v) => {
          this.bubbleDepth = v;
          this.autoRise = false;
          this.refreshControls();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.autoRise ? '⏸ Dừng nổi' : '▶ Tự nổi từ đáy hồ', () => {
          this.autoRise = !this.autoRise;
          if (this.autoRise && this.bubbleDepth < 1) this.bubbleDepth = 20;
          this.refreshControls();
        }, this.autoRise));
        dock.appendChild(c1);
      }
      this.drawPlot();
    }

    drawPlot() {
      if (this.currentSceneIdx === 2) {
        this.showPlot((ctx, w, h) => {
          const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'h(m)', 'V/V₀', 'Bọt khí V(h)');
          const mapX = (d) => padL + (d / 20) * plotW;
          const mapY = (vr) => padT + plotH - vr * plotH * 0.88;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          for (let d = 0; d <= 20; d += 0.5) {
            const vr = 1 / (1 + d * 0.1);
            const x = mapX(d), y = mapY(vr);
            if (d === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          const vrNow = 1 / (1 + this.bubbleDepth * 0.1);
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath(); ctx.arc(mapX(this.bubbleDepth), mapY(vrNow), 5.5, 0, Math.PI * 2); ctx.fill();
        });
        return;
      }
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'V(L)', 'p(atm)', 'Đồ thị (p, V)');
        const pMax = this.currentSceneIdx === 0 ? 4.0 : 6.0;
        const mapX = (V) => padL + (V / 5.4) * plotW;
        const mapY = (p) => padT + plotH - (Math.min(p, pMax) / pMax) * plotH * 0.92;

        const drawCurve = (T, color, width) => {
          const C = 3.0 * (T / 300);
          const vStart = Math.max(0.45, C / pMax);
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          for (let V = vStart; V <= 5.201; V += 0.05) {
            const p = C / V;
            const x = mapX(V), y = mapY(p);
            if (V === vStart) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        };

        drawCurve(300, '#38bdf8', this.tempK === 300 ? 2.6 : 1.6);
        if (this.currentSceneIdx === 1) {
          drawCurve(600, '#f97316', this.tempK === 600 ? 2.6 : 1.6);
          ctx.font = 'bold 12px system-ui, sans-serif';
          ctx.fillStyle = '#38bdf8';
          ctx.fillText('T₁=300K', mapX(3.35), mapY(0.90) + 16);
          ctx.fillStyle = '#f97316';
          ctx.fillText('T₂=600K', mapX(3.10), mapY(1.94) - 8);
        }

        const pNow = (3.0 * ((this.currentSceneIdx === 0 ? 300 : this.tempK) / 300)) / this.volL;
        const cx = mapX(this.volL), cy = mapY(pNow);
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(251,191,36,0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(padL, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, padT + plotH);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(cx, cy, 5.8, 0, Math.PI * 2); ctx.fill();
      });
    }

    onResetAll() {
      this.volL = 3.0;
      this.tempK = 300;
      this.bubbleDepth = 12.0;
      this.autoRise = false;
      this.isPaused = false;
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 2) {
        const p = 1 + this.bubbleDepth * 0.1;
        const vRatio = 1 / p;
        return `<strong style="color:#38bdf8">BỌT KHÍ NỔI LÊN MẶT NƯỚC (p·V = const)</strong>
          <div>• Độ sâu h = <b>${this.bubbleDepth.toFixed(1)} m</b> → Áp suất p = <b>${p.toFixed(2)} atm</b></div>
          <div>• Thể tích bọt khí V = <b style="color:#fbbf24">${(vRatio * 100).toFixed(0)}% V₀</b></div>
          <div>• Càng lên gần mặt thoáng, p giảm → bọt khí nở to dần</div>`;
      }
      const curT = this.currentSceneIdx === 0 ? 300 : this.tempK;
      const p = (3.0 * (curT / 300)) / this.volL;
      const pv = p * this.volL;
      return `<strong style="color:#38bdf8">ĐỊNH LUẬT BOYLE (T = ${curT} K — ỔN NHIỆT)</strong>
        <div>• Thể tích V = <b>${this.volL.toFixed(1)} L</b> | Áp suất p = <b style="color:#fbbf24">${p.toFixed(2)} atm</b></div>
        <div>• Tích p·V = <b style="color:#34d399">${pv.toFixed(2)} atm·L</b> (Không đổi)</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0 || this.currentSceneIdx === 1) {
        const curT = this.currentSceneIdx === 0 ? 300 : this.tempK;
        const app = this.currentSceneIdx === 0 ? this.s1App : this.s2App;
        const parts = this.currentSceneIdx === 0 ? this.s1Particles : this.s2Particles;
        const pNow = (3.0 * (curT / 300)) / this.volL;

        app.setPistonByNorm((this.volL - 1.0) / 4.0);
        app.setPressure(pNow);
        app.setTemperature(curT);
        app.setThermalMode(curT >= 500 ? 'hot' : 'neutral', 0.6);
        app.updateEffects(dt);

        const spd = Math.sqrt(curT / 300);
        this.stepGasParticles(parts, app.radius - 0.04, app.minY, app.piston.position.y - 0.09, spd, dt);
        const colHex = curT >= 500 ? 0xf97316 : 0x38bdf8;
        parts.forEach((pt) => pt.material.color.setHex(colHex));
        this.drawPlot();
      } else if (this.bubbleMesh) {
        if (this.autoRise) {
          this.bubbleDepth -= dt * 3.8;
          if (this.bubbleDepth <= 0) this.bubbleDepth = 20.0;
          this.updateLegend();
        }
        const yPos = 1.55 - (this.bubbleDepth / 20) * 3.1;
        this.bubbleMesh.position.y += (yPos - this.bubbleMesh.position.y) * 0.14;
        const p = 1 + this.bubbleDepth * 0.1;
        const scale = Math.pow(1 / p, 1 / 3) * 1.48;
        this.bubbleMesh.scale.set(scale, scale, scale);
        this.drawPlot();
      }
    }
  }

  return SimB11Boyle;
});
