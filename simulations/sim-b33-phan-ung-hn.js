/**
 * MÔ HÌNH 3D BÀI 33: PHẢN ỨNG HẠT NHÂN (PHÂN HẠCH & NHIỆT HẠCH)
 * Mã bài: B762a4f776cf9
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB33PhanUngHN = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB33PhanUngHN extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.kFactor = 1.0; // Hệ số nhân neutron: <1 tắt dần, =1 kiểm soát, >1 dây chuyền bùng nổ
      this.phase = 0; // 0..1 loop animation
      this.s1Neutron = null;
      this.s1U = null;
      this.s1FragA = null; this.s1FragB = null;
      this.s1SecNeutrons = [];
      this.controlRods = null;
      this.s2D = null; this.s2T = null; this.s2He = null; this.s2n = null;
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'fission', label: '1. Phân hạch dây chuyền ²³⁵U', cameraPos: [0, 2.0, 7.2], cameraTarget: [0, 0, 0] },
        { id: 'fusion', label: '2. Nhiệt hạch D + T → He + n', cameraPos: [0, 1.8, 6.4], cameraTarget: [0, 0, 0] },
        { id: 'conservation', label: '3. 4 Định luật bảo toàn', cameraPos: [0, 1.8, 6.6], cameraTarget: [0, 0, 0] }
      ];
    }

    buildScenes() {
      // Scene 1: Phân hạch U-235 + Thanh điều khiển Bo/Cađimi
      const g1 = this.sceneGroups[0];
      this.s1Neutron = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
      this.s1U = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 24), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 }));
      this.s1FragA = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 20), new THREE.MeshStandardMaterial({ color: 0x10b981 }));
      this.s1FragB = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 20), new THREE.MeshStandardMaterial({ color: 0xa78bfa }));
      g1.add(this.s1Neutron, this.s1U, this.s1FragA, this.s1FragB);

      for (let i = 0; i < 3; i++) {
        const sn = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
        g1.add(sn);
        this.s1SecNeutrons.push(sn);
      }

      // Thanh điều khiển hấp thụ neutron
      this.controlRods = new THREE.Group();
      [-0.8, 0.8].forEach(x => {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 12), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7 }));
        rod.position.set(x, 1.6, 0);
        this.controlRods.add(rod);
      });
      g1.add(this.controlRods);

      // Scene 2: Nhiệt hạch D + T -> He + n + 17.6 MeV
      const g2 = this.sceneGroups[1];
      this.s2D = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 18), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
      this.s2T = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 18), new THREE.MeshStandardMaterial({ color: 0x34d399 }));
      this.s2He = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 20), new THREE.MeshStandardMaterial({ color: 0xfbbf24 }));
      this.s2n = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), new THREE.MeshStandardMaterial({ color: 0xf87171 }));
      g2.add(this.s2D, this.s2T, this.s2He, this.s2n);

      // Scene 3: Trực quan 4 định luật bảo toàn
      const g3 = this.sceneGroups[2];
      const lbl = this.createLabelSprite('∑A_trước = ∑A_sau | ∑Z_trước = ∑Z_sau', '#38bdf8');
      lbl.scale.set(3.4, 0.72, 1);
      lbl.position.set(0, 1.1, 0);
      const lbl2 = this.createLabelSprite('Bảo toàn động lượng p⃗ & Năng lượng toàn phần', '#34d399');
      lbl2.scale.set(3.8, 0.72, 1);
      lbl2.position.set(0, -0.3, 0);
      g3.add(lbl, lbl2);
    }

    renderControls(box) {
      const r = this.makeRow(6);
      if (this.currentSceneIdx === 0) {
        r.appendChild(this.makeButton('k < 1 (Hạ thanh hấp thụ - Tắt dần)', () => { this.kFactor = 0.7; this.refreshControls(); this.updateLegend(); }, this.kFactor < 1));
        r.appendChild(this.makeButton('k = 1 (Lò phản ứng ổn định)', () => { this.kFactor = 1.0; this.refreshControls(); this.updateLegend(); }, this.kFactor === 1, '#059669'));
        r.appendChild(this.makeButton('k > 1 (Rút thanh - Bùng nổ)', () => { this.kFactor = 1.5; this.refreshControls(); this.updateLegend(); }, this.kFactor > 1, '#dc2626'));
      } else {
        r.appendChild(this.makeButton(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), !this.isPaused));
      }
      box.appendChild(r);
      this.hidePlot();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        const st = this.kFactor < 1 ? 'Tắt dần (hấp thụ bớt neutron)' : (this.kFactor === 1 ? 'Tự duy trì ổn định trong lò phản ứng' : 'Dây chuyền tăng nhanh (bom nguyên tử)');
        return `<strong style="color:#f59e0b">PHÂN HẠCH: ¹₀n + ²³⁵₉₂U → Ba + Kr + 3¹₀n</strong>
          <div>• Hệ số nhân neutron: <b style="color:#fbbf24">k = ${this.kFactor}</b> (${st})</div>
          <div>• Mỗi phân hạch tỏa ≈ <b>200 MeV</b></div>`;
      }
      if (this.currentSceneIdx === 1) {
        return `<strong style="color:#38bdf8">NHIỆT HẠCH: ²₁D + ³₁T → ⁴₂He + ¹₀n + 17,6 MeV</strong>
          <div>• Chỉ xảy ra ở nhiệt độ cực cao (hàng chục triệu độ K)</div>
          <div>• Năng lượng tỏa ra trên 1 gam nhiên liệu lớn hơn phân hạch</div>`;
      }
      return `<strong style="color:#34d399">4 ĐỊNH LUẬT BẢO TOÀN PHẢN ỨNG HẠT NHÂN</strong>
        <div>• Bảo toàn số khối A, Bảo toàn điện tích Z</div>
        <div>• Bảo toàn động lượng, Bảo toàn năng lượng toàn phần</div>
        <div>• <b>KHÔNG</b> bảo toàn khối lượng nghỉ & số proton/neutron riêng lẻ</div>`;
    }

    update(dt) {
      this.phase = (this.phase + dt * 0.42) % 1;
      if (this.currentSceneIdx === 0) {
        const rodsY = this.kFactor < 1 ? 0.65 : (this.kFactor === 1 ? 1.3 : 2.1);
        this.controlRods.position.y += (rodsY - this.controlRods.position.y) * 0.1;

        if (this.phase < 0.35) {
          const t = this.phase / 0.35;
          this.s1Neutron.visible = true;
          this.s1Neutron.position.set(-2.6 + t * 2.1, 0, 0);
          this.s1U.visible = true;
          this.s1FragA.visible = this.s1FragB.visible = false;
          this.s1SecNeutrons.forEach(n => { n.visible = false; });
        } else {
          const t = (this.phase - 0.35) / 0.65;
          this.s1Neutron.visible = false;
          this.s1U.visible = false;
          this.s1FragA.visible = this.s1FragB.visible = true;
          this.s1FragA.position.set(t * 1.4, t * 1.1, 0);
          this.s1FragB.position.set(t * 1.3, -t * 1.1, 0);
          const activeCount = this.kFactor < 1 ? 1 : (this.kFactor === 1 ? 2 : 3);
          const dirs = [[1, 0.35], [1, -0.4], [0.85, 0.85]];
          this.s1SecNeutrons.forEach((n, i) => {
            n.visible = i < activeCount;
            n.position.set(t * 2.8 * dirs[i][0], t * 2.2 * dirs[i][1], 0);
          });
        }
      } else if (this.currentSceneIdx === 1) {
        if (this.phase < 0.4) {
          const t = this.phase / 0.4;
          this.s2D.visible = this.s2T.visible = true;
          this.s2He.visible = this.s2n.visible = false;
          this.s2D.position.set(-2.2 + t * 2.0, 0, 0);
          this.s2T.position.set(2.2 - t * 2.0, 0, 0);
        } else {
          const t = (this.phase - 0.4) / 0.6;
          this.s2D.visible = this.s2T.visible = false;
          this.s2He.visible = this.s2n.visible = true;
          this.s2He.position.set(-t * 1.1, t * 0.6, 0);
          this.s2n.position.set(t * 2.3, -t * 0.8, 0);
        }
      }
    }
  }

  return SimB33PhanUngHN;
});
