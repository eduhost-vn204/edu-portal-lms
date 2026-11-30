/**
 * MÔ HÌNH 3D BÀI 21: TỪ TRƯỜNG & ĐƯỜNG SỨC TỪ
 * Mã bài: Bce1e3725b0e5
 * 3 Cảnh:
 *   1. Nam châm thẳng + Đường sức từ 3D + 10 kim la bàn định hướng
 *   2. Quy tắc nắm bàn tay phải (Dòng điện thẳng dài)
 *   3. Dòng điện tròn & Ống dây Solenoid (Bắc - Nam)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB21TuTruong = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB21TuTruong extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false }, options));
      this.currentDir = 1; // +1 (lên) | -1 (xuống)
      this.solenoidDir = 1;
      this.showCompass = true;
      this.compassNeedles = [];
      this.gripHand = null;
      this.wireArrow = null;
      this.bRingArrows = [];
      this.solenoidArrows = [];
      this.solenoidLabelN = null;
      this.solenoidLabelS = null;
      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'bar-magnet', label: '1. Nam châm & La bàn', cameraPos: [0, 3.0, 6.8], cameraTarget: [0, 0, 0] },
        { id: 'right-grip', label: '2. Quy tắc nắm tay phải', cameraPos: [2.8, 2.4, 5.4], cameraTarget: [0, 0, 0] },
        { id: 'solenoid', label: '3. Ống dây Solenoid', cameraPos: [0, 2.4, 6.8], cameraTarget: [0, 0, 0] }
      ];
    }

    buildScenes() {
      // ── Scene 1: Nam châm thẳng + Đường sức từ + Kim la bàn ──
      const g1 = this.sceneGroups[0];
      const magnet = this.createBarMagnet(2.6, 0.65, 0.65);
      g1.add(magnet);

      // Các đường sức từ cong khép kín ra Bắc (x > 0) vào Nam (x < 0)
      const curveMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 });
      const loopHeights = [0.75, 1.35, 2.0];
      const angles = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
      loopHeights.forEach(h => {
        angles.forEach(phi => {
          const pts = [];
          for (let t = 0; t <= 32; t++) {
            const a = (t / 32) * Math.PI;
            const x = 1.3 * Math.cos(a) * (1 + h * 0.25);
            const r = Math.sin(a) * h + 0.22;
            pts.push(new THREE.Vector3(x, Math.cos(phi) * r, Math.sin(phi) * r));
          }
          const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), curveMat);
          g1.add(line);
        });
      });

      // Mũi tên chỉ chiều ra Bắc vào Nam
      g1.add(this.createArrow3D(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0.4, 1.38, 0), 0.75, 0x38bdf8, null, 0.03));
      g1.add(this.createArrow3D(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0.4, -1.38, 0), 0.75, 0x38bdf8, null, 0.03));
      g1.add(this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(1.55, 0, 0), 0.8, 0xfbbf24, 'B', 0.035));

      // Kim la bàn định hướng tiếp tuyến đường sức
      this.compassGroup = new THREE.Group();
      const compassCoords = [
        [-2.3, 0, 0], [2.3, 0, 0], [-1.3, 1.25, 0], [0, 1.45, 0], [1.3, 1.25, 0],
        [-1.3, -1.25, 0], [0, -1.45, 0], [1.3, -1.25, 0]
      ];
      compassCoords.forEach(([cx, cy, cz]) => {
        const c = new THREE.Group();
        c.position.set(cx, cy, cz);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.24, 0.025, 8, 24),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5 })
        );
        const nTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        nTip.rotation.z = -Math.PI / 2;
        nTip.position.x = 0.09;
        const sTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 10), new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
        sTip.rotation.z = Math.PI / 2;
        sTip.position.x = -0.09;
        c.add(ring, nTip, sTip);

        // Xấp xỉ hướng từ trường lưỡng cực tại (cx, cy)
        const dir = new THREE.Vector3();
        if (Math.abs(cy) < 0.2) dir.set(1, 0, 0);
        else if (cx > 0.5) dir.set(-0.6, Math.sign(cy) * 0.7, 0);
        else if (cx < -0.5) dir.set(-0.6, -Math.sign(cy) * 0.7, 0);
        else dir.set(-1, 0, 0);
        c.rotation.z = Math.atan2(dir.y, dir.x);
        this.compassGroup.add(c);
      });
      g1.add(this.compassGroup);

      // ── Scene 2: Quy tắc nắm bàn tay phải (Dòng điện thẳng dài) ──
      const g2 = this.sceneGroups[1];
      const wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 4.4, 20),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65, roughness: 0.3 })
      );
      g2.add(wire);

      this.wireArrow = this.createArrow3D(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.9, 0), 1.35, 0xfbbf24, 'I');
      g2.add(this.wireArrow);

      // Bàn tay phải 3D nắm quanh dây dẫn
      this.gripHand = this.create3DHand('right-grip');
      this.gripHand.position.set(0, -0.35, 0);
      g2.add(this.gripHand);

      // Các vòng đường sức từ đồng tâm quanh dây dẫn
      [0.85, 1.45, 2.05].forEach((r, idx) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.025, 10, 48),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 - idx * 0.12 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.35;
        g2.add(ring);
      });

      this.bRingArrows = [
        this.createArrow3D(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1.45, -0.35, 0), 0.7, 0x38bdf8, 'B', 0.032),
        this.createArrow3D(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1.45, -0.35, 0), 0.7, 0x38bdf8, null, 0.032)
      ];
      this.bRingArrows.forEach(a => g2.add(a));

      // ── Scene 3: Ống dây Solenoid ──
      const g3 = this.sceneGroups[2];
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 3.2, 24),
        new THREE.MeshPhysicalMaterial({ color: 0x1e293b, transparent: true, opacity: 0.45, depthWrite: false })
      );
      core.rotation.z = Math.PI / 2;
      g3.add(core);

      for (let i = -5; i <= 5; i++) {
        const coil = new THREE.Mesh(
          new THREE.TorusGeometry(0.82, 0.045, 12, 32),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65, roughness: 0.25 })
        );
        coil.rotation.y = Math.PI / 2;
        coil.position.x = i * 0.28;
        g3.add(coil);
      }

      // Đường sức xuyên dọc lòng ống dây
      [-0.35, 0, 0.35].forEach(y => {
        const linePts = [new THREE.Vector3(-2.6, y, 0), new THREE.Vector3(2.6, y, 0)];
        g3.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), new THREE.LineBasicMaterial({ color: 0x38bdf8 })));
      });
      this.solenoidArrows = [
        this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(1.4, 0, 0), 1.1, 0x38bdf8, 'B', 0.04),
        this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-2.2, 0, 0), 1.0, 0x38bdf8, null, 0.04)
      ];
      this.solenoidArrows.forEach(a => g3.add(a));

      this.solenoidLabelN = this.createLabelSprite('Cực Bắc (N)', '#fecaca', 'rgba(127,29,29,0.92)');
      this.solenoidLabelN.position.set(1.85, 1.25, 0);
      this.solenoidLabelS = this.createLabelSprite('Cực Nam (S)', '#bfdbfe', 'rgba(30,58,138,0.92)');
      this.solenoidLabelS.position.set(-1.85, 1.25, 0);
      g3.add(this.solenoidLabelN, this.solenoidLabelS);
    }

    renderControls(box) {
      const r = this.makeRow(8);
      if (this.currentSceneIdx === 0) {
        r.appendChild(this.makeButton(this.showCompass ? '🧭 Ẩn kim la bàn' : '🧭 Hiện kim la bàn', () => {
          this.showCompass = !this.showCompass;
          this.compassGroup.visible = this.showCompass;
          this.refreshControls();
        }, this.showCompass));
      } else if (this.currentSceneIdx === 1) {
        r.appendChild(this.makeButton('⬆ Dòng điện I đi lên', () => this.setWireDir(1), this.currentDir === 1));
        r.appendChild(this.makeButton('⬇ Dòng điện I đi xuống', () => this.setWireDir(-1), this.currentDir === -1));
      } else {
        r.appendChild(this.makeButton('🔁 Đổi chiều dòng điện I trong ống dây', () => this.flipSolenoid(), true, '#0284c7'));
      }
      box.appendChild(r);
      this.hidePlot();
    }

    setWireDir(dir) {
      this.currentDir = dir;
      this.wireArrow.position.set(0, dir > 0 ? 0.9 : -0.9, 0);
      this.wireArrow._setVector(new THREE.Vector3(0, dir, 0), 1.35);
      this.gripHand.rotation.z = dir > 0 ? 0 : Math.PI;
      this.gripHand.position.y = dir > 0 ? -0.35 : 0.35;
      this.bRingArrows[0]._setVector(new THREE.Vector3(0, 0, -dir), 0.7);
      this.bRingArrows[1]._setVector(new THREE.Vector3(0, 0, dir), 0.7);
      this.refreshControls();
      this.updateLegend();
    }

    flipSolenoid() {
      this.solenoidDir *= -1;
      const d = this.solenoidDir;
      this.solenoidArrows[0]._setVector(new THREE.Vector3(d, 0, 0), 1.1);
      this.solenoidArrows[1]._setVector(new THREE.Vector3(d, 0, 0), 1.0);
      this.solenoidLabelN.position.x = d > 0 ? 1.85 : -1.85;
      this.solenoidLabelS.position.x = d > 0 ? -1.85 : 1.85;
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        return `<strong style="color:#38bdf8">ĐƯỜNG SỨC TỪ NAM CHÂM</strong>
          <div>• Quy ước: <b>Ra Bắc (N) – Vào Nam (S)</b> bên ngoài nam châm</div>
          <div>• Cực Bắc kim la bàn luôn chỉ hướng đường sức từ</div>`;
      }
      if (this.currentSceneIdx === 1) {
        return `<strong style="color:#fbbf24">QUY TẮC NẮM BÀN TAY PHẢI</strong>
          <div>• <b>Ngón cái:</b> chỉ chiều dòng điện I (${this.currentDir > 0 ? 'đi lên' : 'đi xuống'})</div>
          <div>• <b>4 ngón khum:</b> chỉ chiều đường sức từ tròn đồng tâm B</div>`;
      }
      return `<strong style="color:#38bdf8">TỪ TRƯỜNG ỐNG DÂY SOLENOID</strong>
        <div>• Đường sức trong lòng ống dây là <b>từ trường đều</b></div>
        <div>• Mặt Bắc (N) ở phía <b>${this.solenoidDir > 0 ? 'bên phải' : 'bên trái'}</b> theo quy tắc nắm tay phải</div>`;
    }

    update() {
      if (this.currentSceneIdx === 1 && !this.isPaused) {
        this.bRingArrows.forEach((a, i) => {
          const ang = this.time * 1.4 * this.currentDir + i * Math.PI;
          const r = 1.45;
          a.position.set(Math.cos(ang) * r, -0.35, Math.sin(ang) * r);
          // Tangent direction for right-hand rule around +Y: (-sin(ang), 0, cos(ang))? Wait:
          // At ang=0 (+X), right-hand thumb +Y gives tangent toward -Z! (-sin(0), 0, -cos(0)) = (0,0,-1)
          const tx = Math.sin(ang) * this.currentDir;
          const tz = -Math.cos(ang) * this.currentDir;
          a._setVector(new THREE.Vector3(tx, 0, tz), 0.7);
        });
      }
    }
  }

  return SimB21TuTruong;
});
