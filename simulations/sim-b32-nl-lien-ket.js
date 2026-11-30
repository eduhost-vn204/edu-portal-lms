/**
 * MÔ HÌNH 3D BÀI 32: ĐỘ HỤT KHỐI & NĂNG LƯỢNG LIÊN KẾT HẠT NHÂN
 * Mã bài: B600c414815cd
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB32NlLienKet = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SAMPLES = [
    { name: '²₁H (Đơteri)', A: 2, Wlkr: 1.11, dm: 0.0024 },
    { name: '⁴₂He (Heli)', A: 4, Wlkr: 7.07, dm: 0.0304 },
    { name: '⁵⁶₂₆Fe (Sắt - Bền nhất)', A: 56, Wlkr: 8.79, dm: 0.528 },
    { name: '²³⁵₉₂U (Urani)', A: 235, Wlkr: 7.59, dm: 1.915 }
  ];

  class SimB32NlLienKet extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.combined = false;
      this.sampleIdx = 2; // Fe-56
      this.beamGroup = null;
      this.s2Nucleons = [];
      this.s2Photon = null;
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'mass-defect', label: '1. Cân độ hụt khối Δm', cameraPos: [0, 2.0, 6.8], cameraTarget: [0, 0, 0] },
        { id: 'binding-energy', label: '2. Tỏa năng lượng W_lk', cameraPos: [0, 1.8, 6.2], cameraTarget: [0, 0, 0] },
        { id: 'wlkr-curve', label: '3. Đồ thị độ bền vững W_lkr(A)', cameraPos: [0, 2.0, 6.8], cameraTarget: [0, 0, 0] }
      ];
    }

    buildScenes() {
      // Scene 1: Cân đĩa cho thấy 2p + 2n tách rời nặng hơn ⁴He kết hợp
      const g1 = this.sceneGroups[0];
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.25, 2.2, 16), new THREE.MeshStandardMaterial({ color: 0x64748b }));
      stand.position.y = -0.6;
      g1.add(stand);

      this.beamGroup = new THREE.Group();
      this.beamGroup.position.y = 0.5;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 0.14), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
      this.beamGroup.add(beam);

      const panL = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.75, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
      panL.position.set(-1.9, -0.5, 0);
      const panR = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.75, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0x10b981 }));
      panR.position.set(1.9, -0.5, 0);
      this.beamGroup.add(panL, panR);

      // Bên trái: 4 nucleon tách rời
      const coordsL = [[-2.2, -0.25, 0], [-1.6, -0.25, 0], [-2.2, -0.25, 0.35], [-1.6, -0.25, 0.35]];
      coordsL.forEach((c, i) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), new THREE.MeshStandardMaterial({ color: i < 2 ? 0xef4444 : 0x3b82f6 }));
        m.position.set(c[0], c[1], c[2]);
        this.beamGroup.add(m);
      });

      // Bên phải: Hạt nhân He-4 kết hợp chặt (nhẹ hơn 1 lượng Δm)
      const coordsR = [[1.75, -0.25, 0], [2.05, -0.25, 0], [1.9, -0.05, 0.15], [1.9, -0.05, -0.15]];
      coordsR.forEach((c, i) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), new THREE.MeshStandardMaterial({ color: i < 2 ? 0xef4444 : 0x3b82f6 }));
        m.position.set(c[0], c[1], c[2]);
        this.beamGroup.add(m);
      });

      this.beamGroup.rotation.z = 0.16; // Nghiêng hẳn về bên trái (nặng hơn)
      g1.add(this.beamGroup);

      const lblL = this.createLabelSprite('2m_p + 2m_n (Nặng hơn)', '#bae6fd'); lblL.position.set(-1.9, 1.35, 0);
      const lblR = this.createLabelSprite('m_He (Nhẹ hơn Δm)', '#a7f3d0'); lblR.position.set(1.9, 1.35, 0);
      g1.add(lblL, lblR);

      // Scene 2: Kết hợp nucleon giải phóng năng lượng liên kết Wlk
      const g2 = this.sceneGroups[1];
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), new THREE.MeshStandardMaterial({ color: i < 2 ? 0xef4444 : 0x3b82f6 }));
        g2.add(m);
        this.s2Nucleons.push(m);
      }
      this.s2Photon = this.createArrow3D(new THREE.Vector3(1, 0.5, 0), new THREE.Vector3(0.4, 0.2, 0), 1.6, 0xfbbf24, 'W_lk = Δm·c²');
      this.s2Photon.visible = false;
      g2.add(this.s2Photon);

      // Scene 3: Trung tâm hiển thị mẫu hạt nhân
      const g3 = this.sceneGroups[2];
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 24), new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.35 }));
      core.position.x = -1.2;
      g3.add(core);
    }

    renderControls(box) {
      const r = this.makeRow(6);
      if (this.currentSceneIdx === 0) {
        r.appendChild(this.makeButton('⚖️ Quan sát cán cân Δm > 0', () => {}, true));
      } else if (this.currentSceneIdx === 1) {
        r.appendChild(this.makeButton(this.combined ? '🔓 Tách rời (Cần cấp W_lk)' : '⚡ Kết hợp tạo hạt nhân (Tỏa W_lk)', () => {
          this.combined = !this.combined;
          this.refreshControls();
          this.updateLegend();
        }, true, this.combined ? '#0284c7' : '#059669'));
      } else {
        SAMPLES.forEach((s, idx) => {
          r.appendChild(this.makeButton(s.name, () => {
            this.sampleIdx = idx;
            this.refreshControls();
            this.updateLegend();
          }, this.sampleIdx === idx));
        });
      }
      box.appendChild(r);
      this.drawWlkrPlot();
    }

    drawWlkrPlot() {
      if (this.currentSceneIdx !== 2) {
        this.hidePlot();
        return;
      }
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'A', 'W_lkr', 'Năng lượng liên kết riêng (MeV)');
        const pts = [[2, 1.1], [4, 7.07], [12, 7.68], [56, 8.79], [120, 8.4], [235, 7.59]];
        const mapX = (A) => padL + (A / 250) * plotW;
        const mapY = (W) => padT + plotH - (W / 10) * plotH;

        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        pts.forEach((pt, i) => {
          const x = mapX(pt[0]), y = mapY(pt[1]);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();

        const cur = SAMPLES[this.sampleIdx];
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(mapX(cur.A), mapY(cur.Wlkr), 5, 0, Math.PI * 2); ctx.fill();
      });
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        return `<strong style="color:#38bdf8">ĐỘ HỤT KHỐI: Δm = Z·m_p + (A-Z)·m_n - m_X</strong>
          <div>• Tổng khối lượng các nucleon riêng lẻ luôn <b>LỚN HƠN</b> hạt nhân</div>
          <div>• Phần khối lượng hụt đi Δm đã chuyển hóa thành năng lượng liên kết</div>`;
      }
      if (this.currentSceneIdx === 1) {
        return `<strong style="color:#fbbf24">NĂNG LƯỢNG LIÊN KẾT: W_lk = Δm·c²</strong>
          <div>• ${this.combined ? 'Các nucleon kết hợp → <b>tỏa năng lượng W_lk ≈ 28,3 MeV</b> (He-4)' : 'Đang tách rời: cần cung cấp công W_lk để thắng lực hạt nhân'}</div>`;
      }
      const s = SAMPLES[this.sampleIdx];
      return `<strong style="color:#34d399">ĐỘ BỀN VỮNG HẠT NHÂN: W_lkr = W_lk / A</strong>
        <div>• Hạt nhân: <b>${s.name}</b> | Độ hụt khối Δm ≈ <b>${s.dm} u</b></div>
        <div>• Năng lượng liên kết riêng: <b style="color:#fbbf24">${s.Wlkr} MeV/nucleon</b></div>`;
    }

    update() {
      if (this.currentSceneIdx === 1) {
        const targets = this.combined
          ? [[-0.18, 0.14, 0], [0.18, 0.14, 0], [0, -0.16, 0.18], [0, -0.16, -0.18]]
          : [[-1.6, 0.8, 0], [1.6, 0.8, 0], [-1.5, -0.8, 0], [1.5, -0.8, 0]];
        this.s2Nucleons.forEach((m, i) => {
          m.position.x += (targets[i][0] - m.position.x) * 0.1;
          m.position.y += (targets[i][1] - m.position.y) * 0.1;
          m.position.z += (targets[i][2] - m.position.z) * 0.1;
        });
        this.s2Photon.visible = this.combined;
      }
    }
  }

  return SimB32NlLienKet;
});
