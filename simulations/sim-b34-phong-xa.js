/**
 * MÔ HÌNH 3D BÀI 34: HIỆN TƯỢNG PHÓNG XẠ (α, β⁻, β⁺, γ)
 * Mã bài: Bdc35c4bbe803
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB34PhongXa = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB34PhongXa extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.eFieldOn = true;
      this.decayMode = 'alpha'; // 'alpha' | 'beta-' | 'gamma'
      this.rayGroups = [];
      this.rayDots = [];
      this.penDots = [];
      this.s3Daughter = null;
      this.s3Emit = null;
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'deflection', label: '1. Lệch trong điện trường E', cameraPos: [0, 1.5, 6.8], cameraTarget: [0, 0.2, 0] },
        { id: 'penetration', label: '2. Khả năng đâm xuyên', cameraPos: [0, 2.0, 6.8], cameraTarget: [0, 0, 0] },
        { id: 'nuclear-decay', label: '3. Phương trình phóng xạ', cameraPos: [0, 1.5, 6.0], cameraTarget: [0, 0, 0] }
      ];
    }

    buildScenes() {
      // Scene 1: 3 tia trong điện trường đều (Bản dương trên +E, Bản âm dưới)
      const g1 = this.sceneGroups[0];
      const leadBox = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      leadBox.position.set(0, -1.9, 0);
      g1.add(leadBox);

      const plateNeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 1.4), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
      plateNeg.position.set(-1.6, 0.2, 0);
      const platePos = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 1.4), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      platePos.position.set(1.6, 0.2, 0);
      g1.add(plateNeg, platePos);

      const lblNeg = this.createLabelSprite('Bản Âm (-)', '#bfdbfe'); lblNeg.position.set(-1.6, 1.7, 0);
      const lblPos = this.createLabelSprite('Bản Dương (+)', '#fecaca'); lblPos.position.set(1.6, 1.7, 0);
      g1.add(lblNeg, lblPos);

      // Tia alpha (q>0, khối lượng lớn -> lệch ít về bản âm -x)
      // Tia gamma (q=0 -> đi thẳng)
      // Tia beta- (q<0, khối lượng rất nhỏ -> lệch nhiều về bản dương +x)
      const specs = [
        { name: 'α (+2e)', color: 0xef4444, bend: -0.55 },
        { name: 'γ (0)', color: 0xfbbf24, bend: 0.0 },
        { name: 'β⁻ (-1e)', color: 0x38bdf8, bend: 1.25 }
      ];
      specs.forEach(sp => {
        const pts = [];
        for (let i = 0; i <= 30; i++) {
          const t = i / 30;
          const y = -1.5 + t * 3.3;
          const x = t > 0.2 ? sp.bend * Math.pow((t - 0.2) / 0.8, 1.8) : 0;
          pts.push(new THREE.Vector3(x, y, 0));
        }
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: sp.color }));
        g1.add(line);
        const lbl = this.createLabelSprite(sp.name, '#' + sp.color.toString(16).padStart(6, '0'));
        lbl.position.set(pts[pts.length - 1].x, 2.15, 0);
        lbl.scale.set(0.85, 0.28, 1);
        g1.add(lbl);

        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), new THREE.MeshBasicMaterial({ color: sp.color }));
        g1.add(dot);
        this.rayDots.push({ dot, pts });
      });

      // Scene 2: Đâm xuyên qua Giấy (x=-0.5), Nhôm (x=0.6), Chì (x=1.8)
      const g2 = this.sceneGroups[1];
      const paper = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.6, 1.6), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      paper.position.x = -0.6;
      const alu = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 1.6), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 }));
      alu.position.x = 0.6;
      const lead = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.6, 1.6), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      lead.position.x = 1.9;
      g2.add(paper, alu, lead);

      const lP = this.createLabelSprite('Giấy', '#f8fafc'); lP.position.set(-0.6, 1.6, 0); lP.scale.set(0.7, 0.26, 1);
      const lA = this.createLabelSprite('Nhôm (mm)', '#cbd5e1'); lA.position.set(0.6, 1.6, 0); lA.scale.set(0.95, 0.26, 1);
      const lL = this.createLabelSprite('Chì (cm)', '#94a3b8'); lL.position.set(1.9, 1.6, 0); lL.scale.set(0.85, 0.26, 1);
      g2.add(lP, lA, lL);

      const penSpecs = [
        { y: 0.75, maxX: -0.65, color: 0xef4444, label: 'Tia α' },
        { y: 0.0, maxX: 0.52, color: 0x38bdf8, label: 'Tia β' },
        { y: -0.75, maxX: 2.6, color: 0xfbbf24, label: 'Tia γ' }
      ];
      penSpecs.forEach(sp => {
        const pts = [new THREE.Vector3(-2.6, sp.y, 0), new THREE.Vector3(sp.maxX, sp.y, 0)];
        g2.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: sp.color })));
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), new THREE.MeshBasicMaterial({ color: sp.color }));
        g2.add(dot);
        this.penDots.push({ dot, y: sp.y, maxX: sp.maxX });
      });

      // Scene 3: Phân rã hạt nhân mẹ -> con + tia
      const g3 = this.sceneGroups[2];
      this.s3Daughter = new THREE.Mesh(new THREE.SphereGeometry(0.65, 22, 22), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3 }));
      this.s3Emit = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      g3.add(this.s3Daughter, this.s3Emit);
    }

    renderControls(box) {
      const r = this.makeRow(6);
      if (this.currentSceneIdx === 2) {
        r.appendChild(this.makeButton('Phóng xạ α (⁴₂He)', () => { this.decayMode = 'alpha'; this.refreshControls(); this.updateLegend(); }, this.decayMode === 'alpha'));
        r.appendChild(this.makeButton('Phóng xạ β⁻ (⁰₋₁e)', () => { this.decayMode = 'beta-'; this.refreshControls(); this.updateLegend(); }, this.decayMode === 'beta-'));
        r.appendChild(this.makeButton('Phóng xạ γ (Photon)', () => { this.decayMode = 'gamma'; this.refreshControls(); this.updateLegend(); }, this.decayMode === 'gamma'));
      } else {
        r.appendChild(this.makeButton(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), !this.isPaused));
      }
      box.appendChild(r);
      this.hidePlot();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        return `<strong style="color:#38bdf8">3 CHÙM TIA PHÓNG XẠ TRONG ĐIỆN TRƯỜNG</strong>
          <div>• <b style="color:#ef4444">Tia α (+2e):</b> Lệch nhẹ về bản âm (-)</div>
          <div>• <b style="color:#fbbf24">Tia γ (q=0):</b> Sóng điện từ bước sóng cực ngắn → đi thẳng</div>
          <div>• <b style="color:#38bdf8">Tia β⁻ (-1e):</b> Lệch mạnh về bản dương (+) do m nhỏ</div>`;
      }
      if (this.currentSceneIdx === 1) {
        return `<strong style="color:#fbbf24">KHẢ NĂNG ĐÂM XUYÊN</strong>
          <div>• <b>Tia α:</b> Bị chặn bởi tờ giấy mỏng</div>
          <div>• <b>Tia β:</b> Xuyên giấy, bị chặn bởi lá nhôm dày vài mm</div>
          <div>• <b>Tia γ:</b> Đâm xuyên mạnh nhất, chỉ giảm bởi chì dày</div>`;
      }
      if (this.decayMode === 'alpha') {
        return `<strong style="color:#ef4444">PHÓNG XẠ α: ᴬ_Z X → ᴬ⁻⁴_{Z-2} Y + ⁴₂He</strong>
          <div>• Hạt nhân con lùi 2 ô trong bảng tuần hoàn, số khối giảm 4</div>`;
      }
      if (this.decayMode === 'beta-') {
        return `<strong style="color:#38bdf8">PHÓNG XẠ β⁻: ᴬ_Z X → ᴬ_{Z+1} Y + ⁰₋₁e + ν̄</strong>
          <div>• Hạt nhân con tiến 1 ô, số khối A không đổi</div>`;
      }
      return `<strong style="color:#fbbf24">PHÓNG XẠ γ:</strong>
        <div>• Hạt nhân ở trạng thái kích thích chuyển về mức cơ bản, phát photon γ (A, Z không đổi)</div>`;
    }

    update() {
      const prog = (this.time * 0.55) % 1;
      if (this.currentSceneIdx === 0) {
        this.rayDots.forEach(item => {
          const idx = Math.min(item.pts.length - 1, Math.floor(prog * (item.pts.length - 1)));
          item.dot.position.copy(item.pts[idx]);
        });
      } else if (this.currentSceneIdx === 1) {
        this.penDots.forEach(item => {
          const x = -2.6 + prog * (item.maxX - (-2.6));
          item.dot.position.set(x, item.y, 0);
        });
      } else if (this.currentSceneIdx === 2) {
        const col = this.decayMode === 'alpha' ? 0xef4444 : (this.decayMode === 'beta-' ? 0x38bdf8 : 0xfbbf24);
        const sc = this.decayMode === 'alpha' ? 1.0 : 0.45;
        this.s3Emit.material.color.setHex(col);
        this.s3Emit.scale.set(sc, sc, sc);
        this.s3Daughter.position.set(-prog * 0.6, 0, 0);
        this.s3Emit.position.set(prog * 2.4, prog * 0.4, 0);
      }
    }
  }

  return SimB34PhongXa;
});
