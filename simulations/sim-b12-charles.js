/**
 * MÔ HÌNH 3D BÀI 12: ĐỊNH LUẬT CHARLES – QUÁ TRÌNH ĐẲNG ÁP
 * Mã bài: Bfbfa62b6cbf1
 * Công thức: V / T = const (khi p = const)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB12Charles = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB12Charles extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.tempK = 300; // 150 .. 600 K
      this.plotCelsius = false;
      this.burnerOn = true;
      this.rig1 = null; this.p1 = [];
      this.rig2 = null; this.p2 = [];
      this.balloon = null;
      this.init();
    }

    getVolumeL() {
      // V / T = 0.01 L/K -> tại 300 K thì V = 3.0 L
      return 0.01 * this.tempK;
    }

    getSceneConfigs() {
      return [
        { id: 'isobaric', label: '1. Piston đẳng áp', cameraPos: [0, 2.2, 7.2], cameraTarget: [0, 0.2, 0] },
        { id: 'vt-chart', label: '2. Đồ thị V(T) & -273°C', cameraPos: [0, 2.2, 7.2], cameraTarget: [0, 0.2, 0] },
        { id: 'balloon', label: '3. Khinh khí cầu', cameraPos: [0, 1.8, 7.5], cameraTarget: [0, 0.4, 0] }
      ];
    }

    buildScenes() {
      for (let s = 0; s < 2; s++) {
        const g = this.sceneGroups[s];
        const rig = this.createCylinderRig(1.35, 3.4);
        if (s === 1) rig.group.position.x = -1.2;
        g.add(rig.group);

        // Quả nặng cố định đặt trên tay cầm piston tạo áp suất p = const
        const weight = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.45, 0.35, 24),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.3 })
        );
        weight.position.y = 1.85;
        rig.piston.add(weight);

        const parts = this.createGasParticles(26, 1.32, rig.minY, 0.4, 0x38bdf8);
        parts.forEach(p => {
          if (s === 1) p.position.x -= 1.2;
          g.add(p);
        });

        if (s === 0) { this.rig1 = rig; this.p1 = parts; }
        else { this.rig2 = rig; this.p2 = parts; }
      }

      // Scene 3: Khinh khí cầu bay lên khi đốt nóng không khí bên trong
      const g3 = this.sceneGroups[2];
      this.balloon = new THREE.Group();
      const env = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 24, 24),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45, transparent: true, opacity: 0.88 })
      );
      env.scale.set(1, 1.25, 1);
      env.position.y = 0.8;
      const basket = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.42, 0.6),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
      );
      basket.position.y = -0.95;
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.45, 12),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
      );
      flame.position.y = -0.45;
      this.balloonFlame = flame;
      this.balloon.add(env, basket, flame);
      g3.add(this.balloon);

      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 10),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -2.2;
      g3.add(ground);
    }

    renderControls(box) {
      const r = this.makeRow(8);
      if (this.currentSceneIdx < 2) {
        r.appendChild(this.makeSlider('Nhiệt độ T', 150, 600, 25, this.tempK, 'K', (v) => {
          this.tempK = v;
          this.updateLegend();
        }));
        if (this.currentSceneIdx === 1) {
          r.appendChild(this.makeButton(this.plotCelsius ? 'Trục t (°C)' : 'Trục T (K)', () => {
            this.plotCelsius = !this.plotCelsius;
            this.refreshControls();
          }, true));
        }
      } else {
        r.appendChild(this.makeButton(this.burnerOn ? '🔥 Đang đốt khí nóng (Bay lên)' : '❄️ Tắt lửa (Hạ xuống)', () => {
          this.burnerOn = !this.burnerOn;
          this.tempK = this.burnerOn ? 450 : 280;
          this.refreshControls();
          this.updateLegend();
        }, this.burnerOn, this.burnerOn ? '#dc2626' : '#0284c7'));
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
        const title = this.plotCelsius ? 'Đồ thị V - t (°C)' : 'Đồ thị V - T (K)';
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, this.plotCelsius ? 't°C' : 'T(K)', 'V(L)', title);
        const minT = 0, maxT = 650;
        const mapX = (T) => padL + ((T - minT) / (maxT - minT)) * plotW;
        const mapY = (V) => padT + plotH - (V / 6.5) * plotH;

        // Dotted extrapolation to 0 K (-273 °C)
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(mapX(0), mapY(0));
        ctx.lineTo(mapX(150), mapY(1.5));
        ctx.stroke();
        ctx.setLineDash([]);

        // Solid line 150..600 K
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(mapX(150), mapY(1.5));
        ctx.lineTo(mapX(600), mapY(6.0));
        ctx.stroke();

        const V = this.getVolumeL();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(mapX(this.tempK), mapY(V), 5, 0, Math.PI * 2); ctx.fill();
        if (this.plotCelsius) {
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('-273°C', mapX(0) + 2, mapY(0) - 4);
        }
      });
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 2) {
        return `<strong style="color:#f59e0b">ỨNG DỤNG: KHINH KHÍ CẦU</strong>
          <div>• Đốt nóng làm không khí dãn nở (V tăng, ρ giảm)</div>
          <div>• Khối lượng riêng nhỏ hơn không khí ngoài → Lực đẩy Ác-si-mét thắng trọng lực</div>`;
      }
      const V = this.getVolumeL();
      const tC = (this.tempK - 273.15).toFixed(0);
      return `<strong style="color:#38bdf8">ĐỊNH LUẬT CHARLES (p = const)</strong>
        <div>• T = <b>${this.tempK} K</b> (${tC} °C)</div>
        <div>• V = <b style="color:#fbbf24">${V.toFixed(2)} L</b> | V/T = <b style="color:#34d399">0.010 L/K</b></div>`;
    }

    update(dt) {
      if (this.currentSceneIdx < 2) {
        const rig = this.currentSceneIdx === 0 ? this.rig1 : this.rig2;
        const parts = this.currentSceneIdx === 0 ? this.p1 : this.p2;
        const targetY = -1.0 + ((this.tempK - 150) / 450) * 2.2;
        rig.piston.position.y += (targetY - rig.piston.position.y) * 0.12;
        const spd = Math.sqrt(this.tempK / 300);

        const xOff = this.currentSceneIdx === 1 ? -1.2 : 0;
        if (xOff !== 0) parts.forEach(p => { p.position.x -= xOff; });
        this.stepGasParticles(parts, rig.radius, rig.minY, rig.piston.position.y - 0.08, spd, dt);
        if (xOff !== 0) parts.forEach(p => { p.position.x += xOff; });
        this.drawPlot();
      } else if (this.balloon) {
        const targetY = this.burnerOn ? 0.9 : -0.8;
        this.balloon.position.y += (targetY - this.balloon.position.y) * 0.04;
        this.balloon.position.y += Math.sin(this.time * 2) * 0.004;
        this.balloonFlame.visible = this.burnerOn;
      }
    }
  }

  return SimB12Charles;
});
