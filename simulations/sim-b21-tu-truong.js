/**
 * MÔ HÌNH PHET-3D BÀI 21: TỪ TRƯỜNG – NAM CHÂM, LA BÀN & NAM CHÂM ĐIỆN
 * Mã bài: Bce1e3725b0e5
 * Chuẩn tương tác PhET Colorado trên không gian 3D:
 *   1. Nam châm & La bàn (kéo thả Nam châm, La bàn, Trường kế B/Bx/By/θ, Xem bên trong, Trái đất)
 *   2. Nam châm điện (Ống dây đồng xoắn + Electron chạy + Pin DC -10V..+10V / Nguồn AC)
 *   3. Dòng điện thẳng & Quy tắc nắm bàn tay phải 3D
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB21TuTruong = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SimB21TuTruong extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // State Màn 1
      this.s1Strength = 75;
      this.s1ShowField = true;
      this.s1Show3DLayers = false;
      this.s1SeeInside = false;
      this.s1ShowEarth = false;
      this.s1Flipped = false;
      this.s1ShowCompass = true;
      this.s1ShowMeter = false;

      // State Màn 2
      this.s2SourceMode = 'DC'; // 'DC' | 'AC'
      this.s2Voltage = 10; // -10 .. +10 V
      this.s2Turns = 4;    // 1 .. 4
      this.s2ShowField = true;
      this.s2ShowCompass = true;
      this.s2ShowMeter = true;

      // State Màn 3
      this.s3CurrentDir = 1;
      this.s3ShowHand = true;
      this.s3ShowCompass = true;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'magnet-compass', label: '🧲 Nam châm & La bàn', cameraPos: [0.85, 0.25, 8.2], cameraTarget: [0.85, 0, 0] },
        { id: 'electromagnet', label: '🔋 Nam châm điện (DC/AC)', cameraPos: [0.85, 0.4, 8.4], cameraTarget: [0.85, 0, 0] },
        { id: 'wire-grip', label: '✋ Dòng điện thẳng & Nắm tay phải', cameraPos: [1.2, 2.2, 6.2], cameraTarget: [0.5, 0, 0] }
      ];
    }

    buildScenes() {
      // ── MÀN 1: NAM CHÂM & LA BÀN ──
      const g1 = this.sceneGroups[0];
      this.s1Grid = this.createBFieldNeedleGrid({ cols: 13, rows: 9, layers: 3, spanX: 8.6, spanY: 5.0, spanZ: 2.2 });
      this.s1Grid.position.x = -0.35;
      g1.add(this.s1Grid);

      // Quả Địa Cầu 3D (ẩn mặc định)
      this.s1Earth = new THREE.Group();
      this.s1Earth.position.set(-0.5, 0, -0.35);
      const ocean = new THREE.Mesh(
        new THREE.SphereGeometry(2.35, 32, 32),
        new THREE.MeshStandardMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.38, roughness: 0.55, depthWrite: false })
      );
      const landMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, transparent: true, opacity: 0.48, roughness: 0.7, depthWrite: false });
      const land1 = new THREE.Mesh(new THREE.SphereGeometry(2.37, 16, 16, 0.2, 0.9, 0.6, 1.0), landMat);
      const land2 = new THREE.Mesh(new THREE.SphereGeometry(2.37, 16, 16, 1.4, 0.8, 1.2, 0.9), landMat);
      const lblGeoN = this.createLabelSprite('Bắc địa lý', '#bae6fd'); lblGeoN.position.set(0, 2.6, 0.35); lblGeoN.scale.set(1.1, 0.34, 1);
      const lblGeoS = this.createLabelSprite('Nam địa lý', '#bae6fd'); lblGeoS.position.set(0, -2.6, 0.35); lblGeoS.scale.set(1.1, 0.34, 1);
      this.s1Earth.add(ocean, land1, land2, lblGeoN, lblGeoS);
      this.s1Earth.visible = false;
      g1.add(this.s1Earth);

      // Thanh nam châm kéo thả
      this.s1Magnet = this.createPhetBarMagnet(2.25, 0.62, 0.54);
      this.s1Magnet.position.set(-0.6, 0, 0);
      g1.add(this.s1Magnet);
      this.registerDraggable(this.s1Magnet, {
        bounds: { minX: -3.6, maxX: 1.8, minY: -2.2, maxY: 2.2, minZ: 0, maxZ: 0 },
        onDrag: () => this.updateScene1Field()
      });

      // La bàn lớn kéo thả
      this.s1Compass = this.createPhetCompass3D(0.56);
      this.s1Compass.position.set(-2.5, -1.35, 0.22);
      g1.add(this.s1Compass);
      this.registerDraggable(this.s1Compass, {
        bounds: { minX: -4.0, maxX: 2.2, minY: -2.3, maxY: 2.3, minZ: 0.22, maxZ: 0.22 },
        onDrag: () => this.updateScene1Field()
      });

      // Trường kế coban kéo thả
      this.s1Meter = this.createPhetFieldMeter3D();
      this.s1Meter.position.set(1.3, 1.15, 0.35);
      this.s1Meter.visible = this.s1ShowMeter;
      g1.add(this.s1Meter);
      this.registerDraggable(this.s1Meter, {
        bounds: { minX: -3.8, maxX: 2.2, minY: -2.3, maxY: 2.1, minZ: 0.35, maxZ: 0.35 },
        onDrag: () => this.updateScene1Field()
      });

      // ── MÀN 2: NAM CHÂM ĐIỆN (DC / AC) ──
      const g2 = this.sceneGroups[1];
      this.s2Grid = this.createBFieldNeedleGrid({ cols: 13, rows: 9, layers: 1, spanX: 8.6, spanY: 5.0 });
      this.s2Grid.position.x = -0.35;
      g2.add(this.s2Grid);

      this.s2CoilRig = new THREE.Group();
      this.s2CoilRig.position.set(-0.7, 0, 0);
      g2.add(this.s2CoilRig);
      this.rebuildElectromagnet();

      this.registerDraggable(this.s2CoilRig, {
        bounds: { minX: -3.2, maxX: 1.8, minY: -1.8, maxY: 1.8, minZ: 0, maxZ: 0 }
      });

      this.s2Compass = this.createPhetCompass3D(0.54);
      this.s2Compass.position.set(-2.6, -1.4, 0.22);
      g2.add(this.s2Compass);
      this.registerDraggable(this.s2Compass, {
        bounds: { minX: -4.0, maxX: 2.2, minY: -2.3, maxY: 2.3, minZ: 0.22, maxZ: 0.22 }
      });

      this.s2Meter = this.createPhetFieldMeter3D();
      this.s2Meter.position.set(1.25, 1.15, 0.35);
      g2.add(this.s2Meter);
      this.registerDraggable(this.s2Meter, {
        bounds: { minX: -3.8, maxX: 2.2, minY: -2.3, maxY: 2.1, minZ: 0.35, maxZ: 0.35 }
      });

      // ── MÀN 3: DÒNG ĐIỆN THẲNG & NẮM BÀN TAY PHẢI ──
      const g3 = this.sceneGroups[2];
      const wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 4.4, 20),
        new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.72, roughness: 0.25 })
      );
      g3.add(wire);

      this.s3ChargeDots = [];
      for (let i = 0; i < 10; i++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        dot.userData.y = -2.0 + i * 0.44;
        g3.add(dot);
        this.s3ChargeDots.push(dot);
      }

      this.s3IArrow = this.createArrow3D(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.9, 0), 1.35, 0xfbbf24, 'I');
      g3.add(this.s3IArrow);

      this.s3Hand = this.create3DHand('right-grip');
      this.s3Hand.position.set(0, -0.3, 0);
      g3.add(this.s3Hand);

      // Các vòng kim từ trường đồng tâm quanh dây dẫn
      this.s3RingNeedles = [];
      [0.9, 1.55, 2.2].forEach((r, rIdx) => {
        const ringLine = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.018, 8, 48),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 - rIdx * 0.1 })
        );
        ringLine.rotation.x = Math.PI / 2;
        ringLine.position.y = -0.3;
        g3.add(ringLine);

        const count = 8 + rIdx * 4;
        for (let k = 0; k < count; k++) {
          const ang = (k / count) * Math.PI * 2;
          const d = this.createSmallDipoleDiamond(0.28, 0.055);
          d.position.set(Math.cos(ang) * r, -0.3, Math.sin(ang) * r);
          const alpha = 1.0 - rIdx * 0.28;
          d._nMat.opacity = alpha;
          d._sMat.opacity = alpha;
          g3.add(d);
          this.s3RingNeedles.push({ mesh: d, ang });
        }
      });

      this.s3Compass = this.createPhetCompass3D(0.5);
      this.s3Compass.rotation.x = -Math.PI / 2;
      this.s3Compass.position.set(1.55, -0.3, 0.8);
      g3.add(this.s3Compass);
      this.syncWireGrip();
    }

    rebuildElectromagnet() {
      if (!this.s2CoilRig) return;
      while (this.s2CoilRig.children.length) this.s2CoilRig.remove(this.s2CoilRig.children[0]);

      this.s2CoilMesh = this.createCopperCoil3D({ radius: 0.72, turns: this.s2Turns, pitch: 0.30, wireRadius: 0.055 });
      this.s2CoilRig.add(this.s2CoilMesh);

      // Nguồn Pin DC 3D (hoặc hộp AC) đặt phía trên cuộn dây
      this.s2BatteryGroup = new THREE.Group();
      this.s2BatteryGroup.position.set(0, 1.25, 0);

      if (this.s2SourceMode === 'DC') {
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 0.95, 20),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
        );
        body.rotation.z = Math.PI / 2;
        const posCap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.225, 0.225, 0.34, 20),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
        );
        posCap.rotation.z = Math.PI / 2;
        posCap.position.x = 0.32;
        const nub = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.10, 14),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7 })
        );
        nub.rotation.z = Math.PI / 2;
        nub.position.x = 0.53;
        this.s2BatteryGroup.add(body, posCap, nub);
        this.s2BatteryGroup.rotation.y = this.s2Voltage < 0 ? Math.PI : 0;
      } else {
        const acBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.48, 0.42),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
        );
        const lbl = this.createLabelSprite('AC ~', '#ffffff', 'rgba(15,23,42,0.85)');
        lbl.position.set(0, 0, 0.24);
        lbl.scale.set(0.75, 0.25, 1);
        this.s2BatteryGroup.add(acBox, lbl);
      }
      this.s2CoilRig.add(this.s2BatteryGroup);
    }

    getS1MomentVec() {
      if (this.s1ShowEarth) {
        // Mặc định: Cực S ở phía Bắc địa lý (trên), Cực N ở phía Nam địa lý (dưới) => moment hướng xuống (0, -1, 0)
        return new THREE.Vector3(0, this.s1Flipped ? 1 : -1, 0);
      }
      return new THREE.Vector3(this.s1Flipped ? -1 : 1, 0, 0);
    }

    evalS1Field(pt) {
      return this.evalDipoleField(pt, this.s1Magnet.position, this.getS1MomentVec(), 1.12, 0.31, 0.27, this.s1Strength / 75);
    }

    updateScene1Field() {
      if (!this.s1Magnet) return;
      this.s1Earth.visible = this.s1ShowEarth;

      if (this.s1ShowEarth) {
        this.s1Magnet.position.set(-0.5, 0, 0);
        // Xoay thanh nam châm thẳng đứng: N mặc định hướng +X, quay -PI/2 quanh Z -> hướng -Y (N dưới, S trên)
        this.s1Magnet.rotation.set(0, 0, this.s1Flipped ? Math.PI / 2 : -Math.PI / 2);
      } else {
        this.s1Magnet.rotation.set(0, this.s1Flipped ? Math.PI : 0, 0);
      }
      this.s1Magnet.setSeeInside(this.s1SeeInside);

      const scale = this.s1ShowField ? this.s1Strength / 100 : 0;
      this.s1Grid.updateField((pt) => this.evalS1Field(pt), scale, this.s1Show3DLayers);

      this.s1Compass.visible = this.s1ShowCompass;
      if (this.s1ShowCompass) {
        this.s1Compass.updateNeedle(this.evalS1Field(this.s1Compass.position));
      }

      this.s1Meter.visible = this.s1ShowMeter;
      if (this.s1ShowMeter) {
        this.s1Meter.updateReading(this.evalS1Field(this.s1Meter.getProbeWorldPos()));
      }
    }

    syncWireGrip() {
      const d = this.s3CurrentDir;
      this.s3IArrow.position.set(0, d > 0 ? 0.9 : -0.9, 0);
      this.s3IArrow._setVector(new THREE.Vector3(0, d, 0), 1.35);
      this.s3Hand.visible = this.s3ShowHand;
      this.s3Hand.rotation.z = d > 0 ? 0 : Math.PI;
      this.s3Hand.position.y = d > 0 ? -0.3 : 0.3;

      const xAxis = new THREE.Vector3(1, 0, 0);
      for (const item of this.s3RingNeedles) {
        // Quy tắc nắm tay phải quanh +Y: tiếp tuyến tại góc ang là (sin(ang), 0, -cos(ang)) * d
        const tang = new THREE.Vector3(Math.sin(item.ang) * d, 0, -Math.cos(item.ang) * d).normalize();
        item.mesh.quaternion.setFromUnitVectors(xAxis, tang);
      }
      this.s3Compass.visible = this.s3ShowCompass;
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makePhetCard('Nam châm thẳng');
        c1.appendChild(this.makePhetStepperSlider('Cường độ', 0, 100, 5, this.s1Strength, '%', (v) => {
          this.s1Strength = v;
          this.updateScene1Field();
          this.updateLegend();
        }));
        c1.appendChild(this.makePhetCheckbox('Từ trường (B)', this.s1ShowField, (chk) => {
          this.s1ShowField = chk; this.updateScene1Field();
        }));
        c1.appendChild(this.makePhetCheckbox('Không gian 3D (3 lớp)', this.s1Show3DLayers, (chk) => {
          this.s1Show3DLayers = chk; this.updateScene1Field();
        }));
        c1.appendChild(this.makePhetCheckbox('Xem bên trong', this.s1SeeInside, (chk) => {
          this.s1SeeInside = chk; this.updateScene1Field();
        }));
        c1.appendChild(this.makePhetCheckbox('Trái đất', this.s1ShowEarth, (chk) => {
          this.s1ShowEarth = chk;
          this.updateScene1Field();
          this.refreshControls();
          this.updateLegend();
        }));
        c1.appendChild(this.makePhetActionBtn(this.s1ShowEarth ? '🔁 Đảo địa cực' : '🔁 Đảo cực', () => {
          this.s1Flipped = !this.s1Flipped;
          this.updateScene1Field();
          this.updateLegend();
        }));
        dock.appendChild(c1);

        const c2 = this.makePhetCard('Dụng cụ đo');
        c2.appendChild(this.makePhetCheckbox('La bàn (S – N)', this.s1ShowCompass, (chk) => {
          this.s1ShowCompass = chk; this.updateScene1Field();
        }));
        c2.appendChild(this.makePhetCheckbox('Trường kế (B, Bx, By, θ)', this.s1ShowMeter, (chk) => {
          this.s1ShowMeter = chk; this.updateScene1Field();
        }));
        dock.appendChild(c2);
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makePhetCard('Nguồn điện & Cuộn dây');
        c1.appendChild(this.makePhetActionBtn(
          this.s2SourceMode === 'DC' ? '🔋 Đang dùng Pin DC (Đổi sang AC)' : '〰️ Đang dùng AC (Đổi sang Pin DC)',
          () => {
            this.s2SourceMode = this.s2SourceMode === 'DC' ? 'AC' : 'DC';
            this.rebuildElectromagnet();
            this.refreshControls();
            this.updateLegend();
          }
        ));
        if (this.s2SourceMode === 'DC') {
          c1.appendChild(this.makePhetStepperSlider('Hiệu điện thế', -10, 10, 2, this.s2Voltage, ' V', (v) => {
            this.s2Voltage = v;
            if (this.s2BatteryGroup) this.s2BatteryGroup.rotation.y = v < 0 ? Math.PI : 0;
            this.updateLegend();
          }));
        }
        c1.appendChild(this.makePhetStepperSlider('Số vòng dây', 1, 4, 1, this.s2Turns, ' vòng', (v) => {
          this.s2Turns = v;
          this.rebuildElectromagnet();
          this.updateLegend();
        }));
        dock.appendChild(c1);

        const c2 = this.makePhetCard('Quan sát trường');
        c2.appendChild(this.makePhetCheckbox('Từ trường (B)', this.s2ShowField, (chk) => { this.s2ShowField = chk; }));
        c2.appendChild(this.makePhetCheckbox('La bàn', this.s2ShowCompass, (chk) => { this.s2ShowCompass = chk; }));
        c2.appendChild(this.makePhetCheckbox('Trường kế', this.s2ShowMeter, (chk) => { this.s2ShowMeter = chk; }));
        dock.appendChild(c2);
      } else {
        const c1 = this.makePhetCard('Dòng điện thẳng dài');
        c1.appendChild(this.makePhetActionBtn(
          this.s3CurrentDir > 0 ? '⬆ Dòng điện đi LÊN (Bấm đảo)' : '⬇ Dòng điện đi XUỐNG (Bấm đảo)',
          () => {
            this.s3CurrentDir *= -1;
            this.syncWireGrip();
            this.refreshControls();
            this.updateLegend();
          }
        ));
        c1.appendChild(this.makePhetCheckbox('Hiện bàn tay phải 3D', this.s3ShowHand, (chk) => {
          this.s3ShowHand = chk; this.syncWireGrip();
        }));
        c1.appendChild(this.makePhetCheckbox('Hiện la bàn kiểm tra', this.s3ShowCompass, (chk) => {
          this.s3ShowCompass = chk; this.syncWireGrip();
        }));
        dock.appendChild(c1);
      }
      this.hidePlot();
    }

    onResetAll() {
      if (this.currentSceneIdx === 0) {
        this.s1Strength = 75; this.s1ShowField = true; this.s1Show3DLayers = false;
        this.s1SeeInside = false; this.s1ShowEarth = false; this.s1Flipped = false;
        this.s1ShowCompass = true; this.s1ShowMeter = false;
        this.s1Magnet.position.set(-0.6, 0, 0);
        this.s1Compass.position.set(-2.5, -1.35, 0.22);
        this.s1Meter.position.set(1.3, 1.15, 0.35);
        this.updateScene1Field();
      } else if (this.currentSceneIdx === 1) {
        this.s2SourceMode = 'DC'; this.s2Voltage = 10; this.s2Turns = 4;
        this.s2CoilRig.position.set(-0.7, 0, 0);
        this.s2Compass.position.set(-2.6, -1.4, 0.22);
        this.s2Meter.position.set(1.25, 1.15, 0.35);
        this.rebuildElectromagnet();
      } else {
        this.s3CurrentDir = 1; this.s3ShowHand = true; this.s3ShowCompass = true;
        this.syncWireGrip();
      }
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        return `<strong style="color:#38bdf8">NAM CHÂM & LA BÀN (Kéo thả trực tiếp)</strong>
          <div>• Cầm kéo trực tiếp <b>Nam châm</b>, <b>La bàn</b> hoặc <b>Trường kế</b></div>
          <div>• Kéo nền đen để xoay 360° · Độ sáng kim tỉ lệ với <b>|B⃗|</b></div>`;
      }
      if (this.currentSceneIdx === 1) {
        const vTxt = this.s2SourceMode === 'DC' ? `${this.s2Voltage} V (DC)` : 'Xoay chiều AC';
        return `<strong style="color:#fbbf24">NAM CHÂM ĐIỆN · ${this.s2Turns} VÒNG DÂY</strong>
          <div>• Nguồn: <b>${vTxt}</b> · Electron xanh chạy tạo từ trường đều trong lòng ống dây</div>`;
      }
      return `<strong style="color:#fbbf24">QUY TẮC NẮM BÀN TAY PHẢI</strong>
        <div>• <b>Ngón cái:</b> chiều dòng điện I (${this.s3CurrentDir > 0 ? 'đi lên' : 'đi xuống'})</div>
        <div>• <b>4 ngón khum:</b> chiều đường sức từ tròn đồng tâm</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        this.updateScene1Field();
      } else if (this.currentSceneIdx === 1) {
        const instV = this.s2SourceMode === 'DC' ? this.s2Voltage : Math.cos(this.time * 2.6) * 10;
        const currentA = instV * 0.5;
        this.s2CoilMesh.stepElectrons(dt, currentA * 0.12);

        const evalS2 = (pt) => this.evalSolenoidField(pt, this.s2CoilRig.position, this.s2Turns, currentA, 0.72);
        const scale = this.s2ShowField ? Math.min(1.0, Math.abs(instV) / 8 + 0.05) : 0;
        this.s2Grid.updateField(evalS2, Math.abs(instV) < 0.2 ? 0 : scale, false);

        this.s2Compass.visible = this.s2ShowCompass;
        if (this.s2ShowCompass) this.s2Compass.updateNeedle(evalS2(this.s2Compass.position));

        this.s2Meter.visible = this.s2ShowMeter;
        if (this.s2ShowMeter) this.s2Meter.updateReading(evalS2(this.s2Meter.getProbeWorldPos()));
      } else {
        for (const dot of this.s3ChargeDots) {
          dot.userData.y += dt * 1.3 * this.s3CurrentDir;
          if (dot.userData.y > 2.1) dot.userData.y = -2.1;
          if (dot.userData.y < -2.1) dot.userData.y = 2.1;
          dot.position.y = dot.userData.y;
        }
        if (this.s3Compass && this.s3ShowCompass) {
          // Tại (1.55, -0.3, 0.8), hướng tiếp tuyến quanh Y: (sin, 0, -cos)*d
          const p = this.s3Compass.position;
          const tang = new THREE.Vector3(p.z * this.s3CurrentDir, 0, -p.x * this.s3CurrentDir).normalize();
          // La bàn đang quay nằm ngang nên truyền (tang.x, -tang.z)
          this.s3Compass.updateNeedle(new THREE.Vector3(tang.x, -tang.z, 0));
        }
      }
    }
  }

  return SimB21TuTruong;
});
