/**
 * MÔ HÌNH 3D BÀI 35: ĐỒ THỊ PHÓNG XẠ & ỨNG DỤNG ĐỊNH TUỔI CỔ VẬT
 * Mã bài: Bf0c2006a6c22
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB35DoThiPX = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB35DoThiPX extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.halfLives = 0; // t / T trong [0..4]
      this.autoRun = true;
      this.c14Ratio = 25; // % C14 còn lại (tối đa 100%, 50%=5730 năm, 25%=11460 năm)
      this.atoms = [];
      this.beamTarget = null;
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'half-life', label: '1. Phân rã N = N₀·2^(-t/T)', cameraPos: [0, 2.0, 6.8], cameraTarget: [0, 0, 0] },
        { id: 'c14-dating', label: '2. Định tuổi cổ vật ¹⁴C', cameraPos: [0, 1.8, 6.0], cameraTarget: [0, 0, 0] },
        { id: 'nuclear-med', label: '3. Y học hạt nhân (Xạ trị)', cameraPos: [0, 2.0, 6.2], cameraTarget: [0, 0, 0] }
      ];
    }

    buildScenes() {
      // Scene 1: Khối 64 hạt nhân (4x4x4) phân rã ngẫu nhiên
      const g1 = this.sceneGroups[0];
      const geo = new THREE.SphereGeometry(0.18, 12, 12);
      const order = [];
      for (let i = 0; i < 64; i++) order.push(i);
      // Deterministic shuffle so replay is consistent
      for (let i = 63; i > 0; i--) {
        const j = (i * 37 + 13) % (i + 1);
        [order[i], order[j]] = [order[j], order[i]];
      }
      let idx = 0;
      for (let x = 0; x < 4; x++) {
        for (let y = 0; y < 4; y++) {
          for (let z = 0; z < 4; z++) {
            const mat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 });
            const m = new THREE.Mesh(geo, mat);
            m.position.set(-1.3 + (x - 1.5) * 0.58, (y - 1.5) * 0.58, (z - 1.5) * 0.58);
            m.userData.rank = order[idx++];
            g1.add(m);
            this.atoms.push(m);
          }
        }
      }

      // Scene 2: Cổ vật gỗ + đồng hồ đo tỉ lệ C14
      const g2 = this.sceneGroups[1];
      const wood = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.65, 2.4, 20),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 })
      );
      wood.rotation.z = Math.PI / 3;
      g2.add(wood);
      const lbl = this.createLabelSprite('Mẫu gỗ cổ vật chứa ¹⁴C (T = 5730 năm)', '#fde68a');
      lbl.position.set(0, 1.35, 0);
      lbl.scale.set(2.8, 0.5, 1);
      g2.add(lbl);

      // Scene 3: Chiếu chùm tia gamma hội tụ diệt khối u (Y học)
      const g3 = this.sceneGroups[2];
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.4, 24, 24),
        new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16, depthWrite: false })
      );
      const tumor = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xef4444 })
      );
      tumor.position.set(0.2, 0.1, 0);
      g3.add(body, tumor);

      [-0.8, 0, 0.8].forEach(ang => {
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 4.2, 10),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.75 })
        );
        beam.rotation.z = Math.PI / 2 + ang * 0.5;
        beam.position.set(0.2, 0.1, 0);
        g3.add(beam);
      });
    }

    renderControls(box) {
      const r = this.makeRow(6);
      if (this.currentSceneIdx === 0) {
        r.appendChild(this.makeSlider('Thời gian t / T', 0, 4.0, 0.2, Number(this.halfLives.toFixed(1)), 'T', (v) => {
          this.autoRun = false;
          this.halfLives = v;
          this.updateLegend();
        }));
        r.appendChild(this.makeButton(this.autoRun ? '⏸ Dừng' : '▶ Chạy mô phỏng', () => {
          this.autoRun = !this.autoRun;
          this.refreshControls();
        }, this.autoRun));
        r.appendChild(this.makeButton('🔄 Reset t = 0', () => {
          this.halfLives = 0; this.autoRun = true; this.refreshControls(); this.updateLegend();
        }));
      } else if (this.currentSceneIdx === 1) {
        r.appendChild(this.makeSlider('¹⁴C còn lại', 6.25, 100, 6.25, this.c14Ratio, '%', (v) => {
          this.c14Ratio = v;
          this.updateLegend();
        }));
      } else {
        r.appendChild(this.makeButton('☢️ Hội tụ chùm tia γ diệt tế bào u', () => {}, true));
      }
      box.appendChild(r);
      this.drawDecayPlot();
    }

    drawDecayPlot() {
      if (this.currentSceneIdx !== 0) {
        this.hidePlot();
        return;
      }
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't/T', 'N/N₀', 'Đồ thị bán rã phóng xạ');
        const mapX = (u) => padL + (u / 4.0) * plotW;
        const mapY = (frac) => padT + plotH - frac * plotH;

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let u = 0; u <= 4.0; u += 0.1) {
          const x = mapX(u), y = mapY(Math.pow(2, -u));
          if (u === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        const fracNow = Math.pow(2, -this.halfLives);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(mapX(this.halfLives), mapY(fracNow), 5, 0, Math.PI * 2); ctx.fill();
      });
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        const remainFrac = Math.pow(2, -this.halfLives);
        const remainCount = Math.round(64 * remainFrac);
        return `<strong style="color:#38bdf8">ĐỊNH LUẬT PHÓNG XẠ: N = N₀·2^(-t/T)</strong>
          <div>• t = <b>${this.halfLives.toFixed(2)} T</b> → Còn lại: <b style="color:#fbbf24">${remainCount}/64 hạt (${(remainFrac * 100).toFixed(1)}%)</b></div>
          <div>• Hạt xanh: mẹ chưa phân rã | Hạt xám: con đã phân rã</div>`;
      }
      if (this.currentSceneIdx === 1) {
        const ageYears = 5730 * Math.log2(100 / this.c14Ratio);
        return `<strong style="color:#fbbf24">ĐỊNH TUỔI CỔ VẬT BẰNG ¹⁴C (T = 5730 năm)</strong>
          <div>• Tỉ lệ ¹⁴C còn lại: <b>${this.c14Ratio}%</b></div>
          <div>• Tuổi cổ vật t = T·log₂(N₀/N) ≈ <b style="color:#34d399">${Math.round(ageYears).toLocaleString('vi-VN')} năm</b></div>`;
      }
      return `<strong style="color:#ef4444">ỨNG DỤNG Y HỌC HẠT NHÂN</strong>
        <div>• Chiếu nhiều chùm tia γ hội tụ đúng khối u giúp phá hủy tế bào bệnh mà ít hại mô lành</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        if (this.autoRun && !this.isPaused) {
          this.halfLives = (this.halfLives + dt * 0.45) % 4.0;
          this.updateLegend();
        }
        const remainCount = Math.round(64 * Math.pow(2, -this.halfLives));
        this.atoms.forEach(a => {
          const alive = a.userData.rank < remainCount;
          a.material.color.setHex(alive ? 0x38bdf8 : 0x475569);
          a.scale.setScalar(alive ? 1.0 : 0.72);
        });
        this.drawDecayPlot();
      }
    }
  }

  return SimB35DoThiPX;
});
