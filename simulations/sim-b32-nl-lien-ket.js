/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 32: ĐỘ HỤT KHỐI & NĂNG LƯỢNG LIÊN KẾT HẠT NHÂN
 * Mã bài: B600c414815cd
 *   1. Cân độ hụt khối Δm (2p + 2n tách rời nặng hơn hạt nhân ⁴He kết hợp)
 *   2. Tỏa năng lượng liên kết W_lk = Δm·c² theo các hạt nhân (²H, ⁴He, ¹²C, ¹⁶O)
 *   3. Đường cong độ bền vững W_lkr(A) đạt cực đại tại ⁵⁶Fe (Nhiệt hạch A<56 vs Phân hạch A>56)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB32NlLienKet = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const nucHtml = (A, Z, sym) =>
    `<span style="display:inline-flex;align-items:center;vertical-align:middle;line-height:1"><span style="display:inline-flex;flex-direction:column;font-size:0.74em;line-height:0.95;text-align:right;margin-right:2px"><span>${A}</span><span>${Z}</span></span><span>${sym}</span></span>`;

  const makeNucBtn = (sim, html, onClick, isActive = false) => {
    const b = sim.makeVLXTActionBtn('', onClick, isActive);
    b.innerHTML = html;
    return b;
  };

  const SAMPLES = [
    { sym: 'H', name: 'Đơteri', Z: 1, N: 1, A: 2, wlkr: 1.11, dm: 0.0024, wlk: 2.22 },
    { sym: 'He', name: 'Heli', Z: 2, N: 2, A: 4, wlkr: 7.07, dm: 0.0304, wlk: 28.3 },
    { sym: 'C', name: 'Cacbon', Z: 6, N: 6, A: 12, wlkr: 7.68, dm: 0.0989, wlk: 92.2 },
    { sym: 'O', name: 'Oxi', Z: 8, N: 8, A: 16, wlkr: 7.98, dm: 0.1370, wlk: 127.6 },
    { sym: 'Fe', name: 'Sắt - Bền nhất', Z: 26, N: 30, A: 56, wlkr: 8.79, dm: 0.5284, wlk: 492.3 },
    { sym: 'U', name: 'Urani', Z: 92, N: 143, A: 235, wlkr: 7.59, dm: 1.915, wlk: 1783.9 }
  ];

  function wlkrCurveMeV(A) {
    if (A <= 1) return 0;
    if (A <= 4) return 1.11 + ((A - 2) / 2) * (7.07 - 1.11);
    if (A <= 8) return 7.07 - Math.sin(((A - 4) / 4) * Math.PI) * 1.4;
    if (A <= 16) return 7.07 + ((A - 8) / 8) * (7.98 - 7.07);
    if (A <= 56) return 7.98 + (8.79 - 7.98) * ((A - 16) / 40) ** 0.55;
    return 8.79 - 1.2 * ((A - 56) / 182) ** 0.85;
  }

  class SimB32NlLienKet extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      this.combined = false;
      this.s1Beam = null;
      this.s1RightCluster = [];
      this.s1GammaRing = null;
      this.s1PulseT = 0;

      // Cảnh 2: Chọn hạt nhân nhẹ ghép hạt
      this.s2Idx = 1; // He-4 mặc định
      this.s2Group = null;
      this.s2Nucleons = [];
      this.s2Photons = [];

      // Cảnh 3: Đường cong W_lkr(A)
      this.sampleIdx = 4; // Fe-56
      this.s3Marker = null;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'mass-defect', label: '1. Cân độ hụt khối Δm', cameraPos: [0.35, 2.0, 6.8], cameraTarget: [0.25, 0, 0] },
        { id: 'binding-energy', label: '2. Tỏa năng lượng W_lk', cameraPos: [0.35, 1.85, 6.4], cameraTarget: [0.25, 0, 0] },
        { id: 'wlkr-curve', label: '3. Đường cong W_lkr(A)', cameraPos: [0.35, 1.9, 6.8], cameraTarget: [0.25, 0, 0] }
      ];
    }

    buildScenes() {
      const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32 });
      const nMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35 });

      // ── CẢNH 1: CÂN ĐỘ HỤT KHỐI Δm ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.15 }));

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.95, 0.25, 24),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 })
      );
      base.position.y = -2.0;
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.10, 0.16, 2.35, 16),
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7 })
      );
      pillar.position.y = -0.82;
      g1.add(base, pillar);

      this.s1Beam = new THREE.Group();
      this.s1Beam.position.y = 0.38;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.10, 0.14), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75 }));
      this.s1Beam.add(bar);

      const panL = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.72, 0.10, 24), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.4 }));
      panL.position.set(-1.95, -0.58, 0);
      const panR = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.72, 0.10, 24), new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.4 }));
      panR.position.set(1.95, -0.58, 0);
      const hangL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.58, 8), new THREE.MeshBasicMaterial({ color: 0x94a3b8 }));
      hangL.position.set(-1.95, -0.29, 0);
      const hangR = hangL.clone(); hangR.position.set(1.95, -0.29, 0);
      this.s1Beam.add(panL, panR, hangL, hangR);

      const nucGeo = new THREE.SphereGeometry(0.18, 14, 14);
      [[-2.25, -0.35, -0.2], [-1.65, -0.35, -0.2], [-2.25, -0.35, 0.25], [-1.65, -0.35, 0.25]].forEach(([x, y, z], i) => {
        const m = new THREE.Mesh(nucGeo, i < 2 ? pMat : nMat);
        m.position.set(x, y, z);
        this.s1Beam.add(m);
      });

      const sepCoords = [[1.65, -0.35, -0.2], [2.25, -0.35, -0.2], [1.65, -0.35, 0.25], [2.25, -0.35, 0.25]];
      const boundCoords = [[1.82, -0.28, -0.11], [2.08, -0.28, 0.11], [1.82, -0.28, 0.11], [2.08, -0.28, -0.11]];
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(nucGeo, i < 2 ? pMat : nMat);
        m.userData = { sep: new THREE.Vector3(...sepCoords[i]), bound: new THREE.Vector3(...boundCoords[i]) };
        m.position.copy(m.userData.sep);
        this.s1Beam.add(m);
        this.s1RightCluster.push(m);
      }

      this.s1GammaRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.35, 0.03, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0 })
      );
      this.s1GammaRing.position.set(1.95, -0.25, 0);
      this.s1Beam.add(this.s1GammaRing);

      const lblL = this.createLabelSprite('2p + 2n rời', '#bae6fd', 'rgba(12,74,110,0.9)');
      lblL.position.set(-1.95, -1.10, 0.2); lblL.scale.set(1.18, 0.28, 1);
      const lblR = this.createLabelSprite('He-4 (4,0015u)', '#a7f3d0', 'rgba(6,78,59,0.9)');
      lblR.position.set(1.95, -1.10, 0.2); lblR.scale.set(1.22, 0.28, 1);
      this.s1Beam.add(lblL, lblR);
      g1.add(this.s1Beam);

      // ── CẢNH 2: TỎA NĂNG LƯỢNG LIÊN KẾT W_lk ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -2.15 }));
      this.s2Group = new THREE.Group();
      g2.add(this.s2Group);

      for (let i = 0; i < 3; i++) {
        const rg = new THREE.Mesh(
          new THREE.TorusGeometry(0.6, 0.025, 8, 36),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.75 })
        );
        rg.userData = { phase: i / 3 };
        g2.add(rg);
        this.s2Photons.push(rg);
      }
      this.rebuildBindingScene();

      // ── CẢNH 3: ĐƯỜNG CONG ĐỘ BỀN VỮNG W_lkr(A) ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -2.0 }));

      g3.add(this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-2.6, -1.2, 0), 5.4, 0x94a3b8, 'Số khối A', 0.022));
      g3.add(this.createArrow3D(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-2.6, -1.2, 0), 3.1, 0x94a3b8, 'W_lkr', 0.022));

      const curvePts = [];
      for (let a = 2; a <= 238; a += 2) {
        const x = -2.5 + (a / 245) * 5.0;
        const y = -1.2 + (wlkrCurveMeV(a) / 9.2) * 2.55;
        curvePts.push(new THREE.Vector3(x, y, 0));
      }
      g3.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 110, 0.045, 8, false),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
      ));

      this.s3Marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      g3.add(this.s3Marker);

      const lblFe = this.createLabelSprite('Đỉnh bền Fe-56', '#fde68a', 'rgba(120,53,15,0.9)');
      lblFe.position.set(-2.5 + (56 / 245) * 5.0, 1.68, 0); lblFe.scale.set(1.22, 0.28, 1);
      g3.add(lblFe);
      this.updateCurveMarker();
    }

    rebuildBindingScene() {
      if (!this.s2Group) return;
      while (this.s2Group.children.length) this.s2Group.remove(this.s2Group.children[0]);
      this.s2Nucleons = [];

      const sp = SAMPLES[this.s2Idx];
      const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32 });
      const nMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35 });
      const nucGeo = new THREE.SphereGeometry(0.20, 14, 14);
      const total = sp.Z + sp.N;
      const golden = Math.PI * (3 - Math.sqrt(5));

      for (let i = 0; i < total; i++) {
        const isP = i < sp.Z;
        const m = new THREE.Mesh(nucGeo, isP ? pMat : nMat);
        const y = total > 1 ? 1 - (i / (total - 1)) * 2 : 0;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const th = golden * i;
        const dir = new THREE.Vector3(Math.cos(th) * rad, y, Math.sin(th) * rad);
        const rIn = 0.20 * Math.cbrt(total) * 0.72;
        m.userData = { target: dir.clone().multiplyScalar(rIn), out: dir.clone().multiplyScalar(1.9) };
        this.s2Group.add(m);
        this.s2Nucleons.push(m);
      }

      const lbl = this.createLabelSprite(`${sp.sym}-${sp.A}: Δm=${sp.dm}u`, '#fde68a', 'rgba(120,53,15,0.9)');
      lbl.position.set(0, -1.62, 0.2); lbl.scale.set(1.32, 0.30, 1);
      this.s2Group.add(lbl);
    }

    updateCurveMarker() {
      const sp = SAMPLES[this.sampleIdx];
      if (this.s3Marker) {
        this.s3Marker.position.set(-2.5 + (sp.A / 245) * 5.0, -1.2 + (sp.wlkr / 9.2) * 2.55, 0);
      }
      this.drawWlkrPlot();
    }

    drawWlkrPlot() {
      if (this.currentSceneIdx !== 2) { this.hidePlot(); return; }
      this.showPlot((ctx, w, h) => {
        const sp = SAMPLES[this.sampleIdx];
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'A', 'MeV/n', `${sp.sym}-${sp.A}: ${sp.wlkr}`);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let a = 2; a <= 238; a += 2) {
          const x = padL + (a / 245) * plotW;
          const y = padT + plotH - (wlkrCurveMeV(a) / 9.2) * plotH * 0.9;
          if (a === 2) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        const mx = padL + (sp.A / 245) * plotW;
        const my = padT + plotH - (sp.wlkr / 9.2) * plotH * 0.9;
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill();
      });
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Thí nghiệm cân độ hụt khối');
        const btnHtml = this.combined
          ? `🔨 Tách ${nucHtml(4, 2, 'He')} → 2p + 2n rời`
          : `⚡ Ghép 2p + 2n → ${nucHtml(4, 2, 'He')}`;
        c1.appendChild(makeNucBtn(this, btnHtml, () => {
          this.combined = !this.combined;
          this.s1PulseT = this.combined ? 1.0 : 0.0;
          this.refreshControls();
          this.updateLegend();
        }, this.combined));
        dock.appendChild(c1);
        this.hidePlot();
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Chọn hạt nhân tổng hợp');
        [0, 1, 2, 3].forEach((idx) => {
          const sp = SAMPLES[idx];
          c1.appendChild(makeNucBtn(this, `${nucHtml(sp.A, sp.Z, sp.sym)} &nbsp;(${sp.name})`, () => {
            this.s2Idx = idx;
            this.rebuildBindingScene();
            this.refreshControls();
            this.updateLegend();
          }, this.s2Idx === idx));
        });
        dock.appendChild(c1);
        this.hidePlot();
      } else {
        const c1 = this.makeVLXTCard('Chọn hạt nhân trên đồ thị');
        SAMPLES.forEach((sp, i) => {
          c1.appendChild(makeNucBtn(this, `${nucHtml(sp.A, sp.Z, sp.sym)} &nbsp;(${sp.wlkr} MeV/n)`, () => {
            this.sampleIdx = i;
            this.updateCurveMarker();
            this.refreshControls();
            this.updateLegend();
          }, this.sampleIdx === i));
        });
        dock.appendChild(c1);
        this.drawWlkrPlot();
      }
    }

    onResetAll() {
      this.combined = false;
      this.s2Idx = 1;
      this.sampleIdx = 4;
      this.s1PulseT = 0;
      this.rebuildBindingScene();
      this.updateCurveMarker();
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      const heHtml = nucHtml(4, 2, 'He');
      if (this.currentSceneIdx === 0) {
        return `<strong style="color:#38bdf8">ĐỘ HỤT KHỐI: Δm = (Z·m<sub>p</sub> + N·m<sub>n</sub>) − m<sub>X</sub></strong>
          <div>• ${this.combined ? `Khi ghép thành <b>${heHtml} (4,0015 u)</b>, khối lượng nhẹ đi Δm = 0,0304 u và tỏa <b>28,3 MeV</b>!` : `4 nuclon tách rời (<b>4,0320 u</b>) nặng hơn hạt nhân <b>${heHtml}</b> liên kết → đòn cân nghiêng trái`}</div>`;
      }
      if (this.currentSceneIdx === 1) {
        const sp = SAMPLES[this.s2Idx];
        return `<strong style="color:#fbbf24">NĂNG LƯỢNG LIÊN KẾT: W<sub>lk</sub> = Δm·c²</strong>
          <div>• Hạt nhân <b>${nucHtml(sp.A, sp.Z, sp.sym)} (${sp.name})</b>: Δm = ${sp.dm} u → Tỏa W<sub>lk</sub> = <b style="color:#34d399">${sp.wlk} MeV</b></div>`;
      }
      const sp = SAMPLES[this.sampleIdx];
      return `<strong style="color:#38bdf8">NĂNG LƯỢNG LIÊN KẾT RIÊNG: W<sub>lkr</sub> = W<sub>lk</sub> / A</strong>
        <div>• <b>${nucHtml(sp.A, sp.Z, sp.sym)} (${sp.name})</b>: W<sub>lkr</sub> = <b style="color:#fbbf24">${sp.wlkr} MeV/nuclon</b></div>
        <div>• Hạt nhẹ (A &lt; 56) dễ <b>nhiệt hạch</b>, hạt nặng (A &gt; 56) dễ <b>phân hạch</b> về đỉnh ${nucHtml(56, 26, 'Fe')}</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0 && this.s1Beam) {
        const targetTilt = this.combined ? 0.14 : 0.0;
        this.s1Beam.rotation.z += (targetTilt - this.s1Beam.rotation.z) * 0.12;
        this.s1RightCluster.forEach((m) => {
          const dst = this.combined ? m.userData.bound : m.userData.sep;
          m.position.lerp(dst, 0.14);
        });
        if (this.s1PulseT > 0.02) {
          this.s1PulseT = Math.max(0, this.s1PulseT - dt * 0.75);
          const sc = 1 + (1 - this.s1PulseT) * 2.2;
          this.s1GammaRing.scale.setScalar(sc);
          this.s1GammaRing.material.opacity = this.s1PulseT;
        } else {
          this.s1GammaRing.material.opacity = 0;
        }
      } else if (this.currentSceneIdx === 1) {
        const prog = (this.time * 0.45) % 1;
        const blend = prog < 0.45 ? prog / 0.45 : 1.0;
        this.s2Nucleons.forEach((m) => {
          m.position.lerpVectors(m.userData.out, m.userData.target, blend);
        });
        this.s2Photons.forEach((rg) => {
          rg.visible = prog >= 0.45;
          if (!rg.visible) return;
          const p = ((prog - 0.45) / 0.55 + rg.userData.phase) % 1;
          rg.scale.setScalar(0.8 + p * 2.8);
          rg.material.opacity = (1 - p) * 0.85;
        });
      }
    }
  }

  return SimB32NlLienKet;
});
