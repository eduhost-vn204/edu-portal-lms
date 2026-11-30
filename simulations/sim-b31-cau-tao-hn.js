/**
 * MÔ HÌNH 3D BÀI 31: CẤU TẠO HẠT NHÂN NGUYÊN TỬ
 * Mã bài: B394ede55a127
 * 3 Cảnh:
 *   1. Cấu tạo Proton (Z) & Neutron (N) + Đồng vị H, D, T, He, C, O
 *   2. Thí nghiệm tán xạ hạt α của Rutherford lên lá vàng mỏng
 *   3. Bán kính hạt nhân R = 1,2×10⁻¹⁵·A^(1/3) m
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB31CauTaoHN = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const NUCLIDES = [
    { key: 'H1', label: '¹₁H (Proti)', Z: 1, A: 1 },
    { key: 'H2', label: '²₁D (Đơteri)', Z: 1, A: 2 },
    { key: 'H3', label: '³₁T (Triti)', Z: 1, A: 3 },
    { key: 'He4', label: '⁴₂He (Heli)', Z: 2, A: 4 },
    { key: 'C12', label: '¹²₆C (Cacbon)', Z: 6, A: 12 },
    { key: 'O16', label: '¹⁶₈O (Oxi)', Z: 8, A: 16 }
  ];

  class SimB31CauTaoHN extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.nuclideIdx = 3; // He4 mặc định
      this.massA = 16;
      this.nucCluster = null;
      this.alphaRays = [];
      this.radiusSphere = null;
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'nucleons', label: '1. Proton, Neutron & Đồng vị', cameraPos: [0, 1.8, 5.8], cameraTarget: [0, 0, 0] },
        { id: 'rutherford', label: '2. Tán xạ hạt α (Rutherford)', cameraPos: [0, 2.2, 7.0], cameraTarget: [0, 0, 0] },
        { id: 'radius', label: '3. Bán kính R = r₀·A^(1/3)', cameraPos: [0, 1.8, 6.2], cameraTarget: [0, 0, 0] }
      ];
    }

    buildScenes() {
      // Scene 1: Cụm nucleon + quỹ đạo electron mờ bao quanh
      const g1 = this.sceneGroups[0];
      this.nucCluster = new THREE.Group();
      g1.add(this.nucCluster);

      for (let i = 0; i < 2; i++) {
        const orbit = new THREE.Mesh(
          new THREE.TorusGeometry(2.1, 0.015, 8, 48),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 })
        );
        orbit.rotation.set(i === 0 ? 0.5 : -0.5, i === 0 ? 0.4 : -0.4, 0);
        g1.add(orbit);
      }
      this.rebuildNuclide();

      // Scene 2: Tán xạ hạt alpha qua hạt nhân vàng mang điện dương
      const g2 = this.sceneGroups[1];
      const goldNuc = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 24, 24),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.4, roughness: 0.3 })
      );
      g2.add(goldNuc);
      const lblAu = this.createLabelSprite('Hạt nhân Vàng (+79e)', '#fde68a');
      lblAu.position.set(0, 0.9, 0);
      g2.add(lblAu);

      const impactYs = [-1.5, -1.05, -0.6, -0.22, 0.0, 0.22, 0.6, 1.05, 1.5];
      impactYs.forEach((b) => {
        const pts = [];
        for (let i = 0; i <= 40; i++) {
          const t = i / 40;
          if (Math.abs(b) < 0.05) {
            // Bay thẳng trực diện rồi bật ngược lại!
            const x = t < 0.5 ? -3.0 + (t * 2) * 2.2 : -0.8 - ((t - 0.5) * 2) * 2.2;
            pts.push(new THREE.Vector3(x, 0.04 * (t > 0.5 ? 1 : -1), 0));
          } else {
            const x = -3.0 + t * 6.0;
            const deflect = Math.abs(b) < 0.7 ? Math.sign(b) * (0.45 / Math.abs(b)) * Math.max(0, (x + 0.5) * 0.4) : 0;
            pts.push(new THREE.Vector3(x, b + deflect, 0));
          }
        }
        const col = Math.abs(b) < 0.3 ? 0xf87171 : (Math.abs(b) < 0.7 ? 0xfbbf24 : 0x34d399);
        g2.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: col })));

        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), new THREE.MeshBasicMaterial({ color: col }));
        g2.add(dot);
        this.alphaRays.push({ dot, pts, offset: Math.random() });
      });

      // Scene 3: Bán kính hạt nhân R ~ A^(1/3)
      const g3 = this.sceneGroups[2];
      this.radiusSphere = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 28, 28),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, wireframe: false, transparent: true, opacity: 0.85 })
      );
      const wire = new THREE.Mesh(
        new THREE.SphereGeometry(1.01, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: true, transparent: true, opacity: 0.35 })
      );
      this.radiusSphere.add(wire);
      g3.add(this.radiusSphere);
    }

    rebuildNuclide() {
      if (!this.nucCluster) return;
      while (this.nucCluster.children.length) this.nucCluster.remove(this.nucCluster.children[0]);
      const nuc = NUCLIDES[this.nuclideIdx];
      const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
      const nMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.3 });
      const geo = new THREE.SphereGeometry(0.24, 16, 16);

      const total = nuc.A;
      for (let i = 0; i < total; i++) {
        const isProton = i < nuc.Z;
        const m = new THREE.Mesh(geo, isProton ? pMat : nMat);
        if (total === 1) {
          m.position.set(0, 0, 0);
        } else {
          // Fibonacci sphere packing
          const phi = Math.acos(1 - (2 * (i + 0.5)) / total);
          const theta = Math.PI * (1 + Math.sqrt(5)) * i;
          const r = total <= 4 ? 0.22 : 0.42;
          m.position.set(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi));
        }
        this.nucCluster.add(m);
      }
    }

    renderControls(box) {
      const r = this.makeRow(5);
      if (this.currentSceneIdx === 0) {
        NUCLIDES.forEach((n, idx) => {
          r.appendChild(this.makeButton(n.label, () => {
            this.nuclideIdx = idx;
            this.rebuildNuclide();
            this.refreshControls();
            this.updateLegend();
          }, this.nuclideIdx === idx));
        });
      } else if (this.currentSceneIdx === 1) {
        r.appendChild(this.makeButton(this.isPaused ? '▶ Bắn chùm tia α' : '⏸ Tạm dừng', () => this.togglePause(), !this.isPaused));
      } else {
        r.appendChild(this.makeSlider('Số khối A', 4, 238, 4, this.massA, '', (v) => {
          this.massA = v;
          this.updateLegend();
        }));
      }
      box.appendChild(r);
      this.hidePlot();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        const nuc = NUCLIDES[this.nuclideIdx];
        return `<strong style="color:#f87171">CẤU TẠO HẠT NHÂN: ${nuc.label}</strong>
          <div>• Số Proton (đỏ): <b>Z = ${nuc.Z}</b> | Số khối: <b>A = ${nuc.A}</b></div>
          <div>• Số Neutron (xanh): <b>N = A - Z = ${nuc.A - nuc.Z}</b></div>`;
      }
      if (this.currentSceneIdx === 1) {
        return `<strong style="color:#fbbf24">THÍ NGHIỆM RUTHERFORD</strong>
          <div>• Đa số hạt α đi thẳng → nguyên tử có cấu tạo rỗng</div>
          <div>• Số ít lệch góc lớn hoặc bật ngược (đỏ) → hạt nhân rất nhỏ, mang điện dương</div>`;
      }
      const rFm = 1.2 * Math.cbrt(this.massA);
      return `<strong style="color:#f97316">BÁN KÍNH HẠT NHÂN: R = 1,2·A^(1/3) fm</strong>
        <div>• Số khối A = <b>${this.massA}</b> → R ≈ <b style="color:#fbbf24">${rFm.toFixed(2)} fm</b></div>
        <div>• Thể tích V ~ A → mật độ vật chất hạt nhân như nhau</div>`;
    }

    update() {
      if (this.currentSceneIdx === 0 && this.nucCluster) {
        this.nucCluster.rotation.y = this.time * 0.6;
        this.nucCluster.rotation.x = this.time * 0.25;
      } else if (this.currentSceneIdx === 1) {
        this.alphaRays.forEach(item => {
          const prog = (this.time * 0.55 + item.offset) % 1;
          const idx = Math.min(item.pts.length - 1, Math.floor(prog * (item.pts.length - 1)));
          item.dot.position.copy(item.pts[idx]);
        });
      } else if (this.currentSceneIdx === 2 && this.radiusSphere) {
        const s = 0.42 * Math.cbrt(this.massA);
        this.radiusSphere.scale.set(s, s, s);
        this.radiusSphere.rotation.y = this.time * 0.45;
      }
    }
  }

  return SimB31CauTaoHN;
});
