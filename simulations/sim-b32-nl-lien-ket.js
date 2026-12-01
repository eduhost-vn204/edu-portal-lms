/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 32: ĐỘ HỤT KHỐI & NĂNG LƯỢNG LIÊN KẾT HẠT NHÂN
 * Mã bài: B600c414815cd
 *   1. Cân độ hụt khối Δm (Đòn cân + kim chỉ lệch rõ rệt về phía 4 nuclon rời 4,0320 u nặng hơn ⁴₂He 4,0015 u)
 *   2. Tỏa năng lượng liên kết W_lk = Δm·c² theo các hạt nhân (²₁H, ⁴₂He, ¹²₆C, ¹⁶₈O)
 *   3. Đường cong độ bền vững 24 hạt nhân thực tế (đạt cực đại tại ⁵⁶₂₆Fe = 8,79 MeV/nuclon)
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

  const FUSION_SAMPLES = [
    { sym: 'H', name: 'Đơteri', Z: 1, N: 1, A: 2, wlkr: 1.11, dm: 0.0024, wlk: 2.22 },
    { sym: 'He', name: 'Heli', Z: 2, N: 2, A: 4, wlkr: 7.07, dm: 0.0304, wlk: 28.3 },
    { sym: 'C', name: 'Cacbon', Z: 6, N: 6, A: 12, wlkr: 7.68, dm: 0.0989, wlk: 92.2 },
    { sym: 'O', name: 'Oxi', Z: 8, N: 8, A: 16, wlkr: 7.98, dm: 0.1370, wlk: 127.6 }
  ];

  // 24 hạt nhân thực tế trên đường cong năng lượng liên kết riêng (chuẩn bảng số liệu hạt nhân)
  const CURVE_DATA = [
    { A: 2, Z: 1, sym: 'H', name: 'Đơteri', wlkr: 1.11, btn: true },
    { A: 4, Z: 2, sym: 'He', name: 'Heli-4', wlkr: 7.07, btn: true },
    { A: 6, Z: 3, sym: 'Li', name: 'Liti-6', wlkr: 5.33, btn: true },
    { A: 9, Z: 4, sym: 'Be', name: 'Beri-9', wlkr: 6.46, btn: false },
    { A: 11, Z: 5, sym: 'B', name: 'Bo-11', wlkr: 6.93, btn: false },
    { A: 12, Z: 6, sym: 'C', name: 'Cacbon-12', wlkr: 7.68, btn: true },
    { A: 14, Z: 7, sym: 'N', name: 'Nitơ-14', wlkr: 7.48, btn: false },
    { A: 16, Z: 8, sym: 'O', name: 'Oxi-16', wlkr: 7.98, btn: true },
    { A: 19, Z: 9, sym: 'F', name: 'Flo-19', wlkr: 7.78, btn: false },
    { A: 20, Z: 10, sym: 'Ne', name: 'Neon-20', wlkr: 8.03, btn: false },
    { A: 35, Z: 17, sym: 'Cl', name: 'Clo-35', wlkr: 8.52, btn: true },
    { A: 56, Z: 26, sym: 'Fe', name: 'Sắt-56 (Bền nhất)', wlkr: 8.79, btn: true },
    { A: 75, Z: 33, sym: 'As', name: 'Asen-75', wlkr: 8.70, btn: false },
    { A: 89, Z: 39, sym: 'Y', name: 'Ytri-89', wlkr: 8.71, btn: false },
    { A: 100, Z: 42, sym: 'Mo', name: 'Molipđen-100', wlkr: 8.60, btn: false },
    { A: 110, Z: 48, sym: 'Cd', name: 'Cađimi-110', wlkr: 8.55, btn: true },
    { A: 126, Z: 52, sym: 'Te', name: 'Telu-126', wlkr: 8.46, btn: false },
    { A: 141, Z: 59, sym: 'Pr', name: 'Prazeođim-141', wlkr: 8.35, btn: false },
    { A: 160, Z: 66, sym: 'Dy', name: 'Điprozi-160', wlkr: 8.18, btn: false },
    { A: 180, Z: 72, sym: 'Hf', name: 'Hafini-180', wlkr: 8.02, btn: false },
    { A: 197, Z: 79, sym: 'Au', name: 'Vàng-197', wlkr: 7.92, btn: true },
    { A: 209, Z: 83, sym: 'Bi', name: 'Bitmut-209', wlkr: 7.85, btn: false },
    { A: 235, Z: 92, sym: 'U', name: 'Urani-235', wlkr: 7.59, btn: false },
    { A: 238, Z: 92, sym: 'U', name: 'Urani-238', wlkr: 7.57, btn: true }
  ];

  class SimB32NlLienKet extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // Cảnh 1: mặc định đã ghép He-4 bên phải để thấy rõ bên trái 4 hạt rời NẶNG HƠN & kim cân lệch
      this.combined = true;
      this.s1Beam = null;
      this.s1NeedlePivot = null;
      this.s1RightCluster = [];
      this.s1GammaRing = null;
      this.s1PulseT = 0;

      // Cảnh 2: Chọn hạt nhân nhẹ ghép hạt
      this.s2Idx = 1; // He-4
      this.s2Group = null;
      this.s2Nucleons = [];
      this.s2Photons = [];

      // Cảnh 3: Đường cong 24 nguyên tố
      this.curveIdx = 11; // Fe-56 mặc định
      this.s3Marker = null;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'mass-defect', label: '1. Cân độ hụt khối Δm', cameraPos: [0.35, 2.0, 6.8], cameraTarget: [0.25, 0, 0] },
        { id: 'binding-energy', label: '2. Tỏa năng lượng liên kết', cameraPos: [0.35, 1.85, 6.4], cameraTarget: [0.25, 0, 0] },
        { id: 'wlkr-curve', label: '3. Đường cong độ bền', cameraPos: [0.35, 1.9, 6.8], cameraTarget: [0.25, 0, 0] }
      ];
    }

    buildScenes() {
      const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32 });
      const nMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35 });

      // ── CẢNH 1: CÂN ĐỘ HỤT KHỐI Δm KÈM KIM CÂN CHỈ ĐỘ LỆCH ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.15 }));

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.98, 0.25, 24),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 })
      );
      base.position.y = -2.0;
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.10, 0.16, 2.38, 16),
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7 })
      );
      pillar.position.y = -0.82;
      g1.add(base, pillar);

      // Bảng chia độ bán nguyệt gắn trên trụ giữa + vạch mốc 0 ở chính giữa
      const dialCvs = document.createElement('canvas');
      dialCvs.width = 256; dialCvs.height = 140;
      const dCtx = dialCvs.getContext('2d');
      dCtx.fillStyle = '#0f172a';
      dCtx.beginPath(); dCtx.arc(128, 130, 118, Math.PI, 0); dCtx.fill();
      dCtx.strokeStyle = '#38bdf8'; dCtx.lineWidth = 4;
      dCtx.beginPath(); dCtx.arc(128, 130, 114, Math.PI * 1.06, Math.PI * 1.94); dCtx.stroke();
      for (let t = -4; t <= 4; t++) {
        const ang = -Math.PI / 2 + t * 0.28;
        dCtx.strokeStyle = t === 0 ? '#facc15' : '#94a3b8';
        dCtx.lineWidth = t === 0 ? 4 : 2;
        dCtx.beginPath();
        dCtx.moveTo(128 + Math.cos(ang) * 84, 130 + Math.sin(ang) * 84);
        dCtx.lineTo(128 + Math.cos(ang) * 108, 130 + Math.sin(ang) * 108);
        dCtx.stroke();
      }
      dCtx.fillStyle = '#38bdf8'; dCtx.font = 'bold 16px system-ui, sans-serif'; dCtx.textAlign = 'center';
      dCtx.fillText('NẶNG', 36, 112);
      dCtx.fillStyle = '#facc15'; dCtx.fillText('0', 128, 36);
      dCtx.fillStyle = '#10b981'; dCtx.fillText('NHẸ', 220, 112);
      const dialTex = new THREE.CanvasTexture(dialCvs);
      const dialPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(1.42, 0.78),
        new THREE.MeshBasicMaterial({ map: dialTex, transparent: true })
      );
      dialPlate.position.set(0, 0.85, 0.08);
      g1.add(dialPlate);

      this.s1NeedlePivot = new THREE.Group();
      this.s1NeedlePivot.position.set(0, 0.44, 0.14);
      const needleBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.76, 0.03),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      needleBar.position.y = 0.36;
      const needleHub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.06, 16),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7 })
      );
      needleHub.rotation.x = Math.PI / 2;
      this.s1NeedlePivot.add(needleBar, needleHub);
      g1.add(this.s1NeedlePivot);

      this.s1Beam = new THREE.Group();
      this.s1Beam.position.y = 0.38;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.11, 0.14), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75 }));
      this.s1Beam.add(bar);

      const panL = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.74, 0.10, 24), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.4 }));
      panL.position.set(-1.95, -0.58, 0);
      const panR = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.74, 0.10, 24), new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.4 }));
      panR.position.set(1.95, -0.58, 0);
      const hangL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.58, 8), new THREE.MeshBasicMaterial({ color: 0x94a3b8 }));
      hangL.position.set(-1.95, -0.29, 0);
      const hangR = hangL.clone(); hangR.position.set(1.95, -0.29, 0);
      this.s1Beam.add(panL, panR, hangL, hangR);

      // Đĩa trái: 2p + 2n tách rời (4,0320 u — nặng hơn)
      const nucGeo = new THREE.SphereGeometry(0.18, 14, 14);
      [[-2.25, -0.35, -0.2], [-1.65, -0.35, -0.2], [-2.25, -0.35, 0.25], [-1.65, -0.35, 0.25]].forEach(([x, y, z], i) => {
        const m = new THREE.Mesh(nucGeo, i < 2 ? pMat : nMat);
        m.position.set(x, y, z);
        this.s1Beam.add(m);
      });

      // Đĩa phải: He-4 (4,0015 u — nhẹ hơn) hoặc 2p+2n tách rời
      const sepCoords = [[1.65, -0.35, -0.2], [2.25, -0.35, -0.2], [1.65, -0.35, 0.25], [2.25, -0.35, 0.25]];
      const boundCoords = [[1.82, -0.28, -0.11], [2.08, -0.28, 0.11], [1.82, -0.28, 0.11], [2.08, -0.28, -0.11]];
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(nucGeo, i < 2 ? pMat : nMat);
        m.userData = { sep: new THREE.Vector3(...sepCoords[i]), bound: new THREE.Vector3(...boundCoords[i]) };
        m.position.copy(this.combined ? m.userData.bound : m.userData.sep);
        this.s1Beam.add(m);
        this.s1RightCluster.push(m);
      }

      this.s1GammaRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.35, 0.03, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0 })
      );
      this.s1GammaRing.position.set(1.95, -0.25, 0);
      this.s1Beam.add(this.s1GammaRing);

      const lblL = this.createLabelSprite('4 hạt rời 4,032u', '#bae6fd', 'rgba(12,74,110,0.9)');
      lblL.position.set(-1.95, -1.14, 0.2); lblL.scale.set(1.26, 0.28, 1);
      const lblR = this.createLabelSprite('He-4 (4,0015u)', '#a7f3d0', 'rgba(6,78,59,0.9)');
      lblR.position.set(1.95, -1.14, 0.2); lblR.scale.set(1.24, 0.28, 1);
      this.s1Beam.add(lblL, lblR);
      g1.add(this.s1Beam);

      // ── CẢNH 2: TỎA NĂNG LƯỢNG LIÊN KẾT ──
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

      // ── CẢNH 3: ĐƯỜNG CONG ĐỘ BỀN VỮNG 24 NGUYÊN TỐ THỰC TẾ ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -2.0 }));

      g3.add(this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-2.6, -1.2, 0), 5.5, 0x94a3b8, 'Số khối A', 0.022));
      g3.add(this.createArrow3D(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-2.6, -1.2, 0), 3.1, 0x94a3b8, 'MeV/nuclon', 0.022));

      const curvePts = CURVE_DATA.map((pt) => new THREE.Vector3(
        -2.5 + (pt.A / 245) * 5.1,
        -1.2 + (pt.wlkr / 9.2) * 2.55,
        0
      ));
      for (let i = 0; i < curvePts.length - 1; i++) {
        const a = curvePts[i], b = curvePts[i + 1];
        const diff = b.clone().sub(a);
        const seg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, diff.length(), 8),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
        );
        seg.position.copy(a).add(b).multiplyScalar(0.5);
        seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
        g3.add(seg);
      }

      const ptGeo = new THREE.SphereGeometry(0.072, 12, 12);
      const ptMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      CURVE_DATA.forEach((pt, idx) => {
        const dot = new THREE.Mesh(ptGeo, ptMat);
        dot.position.copy(curvePts[idx]);
        g3.add(dot);
      });

      this.s3Marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      g3.add(this.s3Marker);

      [
        { text: 'He-4', A: 4, wlkr: 7.07, dx: -0.35, dy: 0.25 },
        { text: 'C-12', A: 12, wlkr: 7.68, dx: 0.15, dy: 0.28 },
        { text: 'Fe-56', A: 56, wlkr: 8.79, dx: 0, dy: 0.35 },
        { text: 'Cd-110', A: 110, wlkr: 8.55, dx: 0, dy: 0.30 },
        { text: 'Au-197', A: 197, wlkr: 7.92, dx: 0, dy: 0.30 },
        { text: 'U-238', A: 238, wlkr: 7.57, dx: 0.12, dy: 0.30 }
      ].forEach((tag) => {
        const lbl = this.createLabelSprite(tag.text, '#fde68a', 'rgba(15,23,42,0.88)');
        lbl.position.set(-2.5 + (tag.A / 245) * 5.1 + tag.dx, -1.2 + (tag.wlkr / 9.2) * 2.55 + tag.dy, 0);
        lbl.scale.set(0.76, 0.22, 1);
        g3.add(lbl);
      });

      this.updateCurveMarker();
    }

    rebuildBindingScene() {
      if (!this.s2Group) return;
      while (this.s2Group.children.length) this.s2Group.remove(this.s2Group.children[0]);
      this.s2Nucleons = [];

      const sp = FUSION_SAMPLES[this.s2Idx];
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
      const sp = CURVE_DATA[this.curveIdx];
      if (this.s3Marker && sp) {
        this.s3Marker.position.set(-2.5 + (sp.A / 245) * 5.1, -1.2 + (sp.wlkr / 9.2) * 2.55, 0);
      }
      this.drawWlkrPlot();
    }

    drawWlkrPlot() {
      if (this.currentSceneIdx !== 2) { this.hidePlot(); return; }
      this.showPlot((ctx, w, h) => {
        const sp = CURVE_DATA[this.curveIdx];
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'A', 'MeV/n', `${sp.sym}-${sp.A}: ${sp.wlkr}`);

        // Vạch chia trục rõ nét & lưới tọa độ độ phân giải cao
        ctx.strokeStyle = 'rgba(148,163,184,0.18)';
        ctx.lineWidth = 1;
        [2, 4, 6, 8].forEach((mv) => {
          const y = padT + plotH - (mv / 9.5) * plotH * 0.92;
          ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
        });
        [60, 120, 180, 240].forEach((aVal) => {
          const x = padL + (aVal / 245) * plotW;
          ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + plotH); ctx.stroke();
        });

        // Đường nối chính xác 24 điểm thực nghiệm
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        CURVE_DATA.forEach((pt, idx) => {
          const x = padL + (pt.A / 245) * plotW;
          const y = padT + plotH - (pt.wlkr / 9.5) * plotH * 0.92;
          if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Chấm đỏ tại tất cả 24 hạt nhân thật
        ctx.fillStyle = '#ef4444';
        CURVE_DATA.forEach((pt) => {
          const x = padL + (pt.A / 245) * plotW;
          const y = padT + plotH - (pt.wlkr / 9.5) * plotH * 0.92;
          ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
        });

        // Hạt nhân đang chọn
        const mx = padL + (sp.A / 245) * plotW;
        const my = padT + plotH - (sp.wlkr / 9.5) * plotH * 0.92;
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(mx, my, 5.2, 0, Math.PI * 2); ctx.fill();
      });
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Thí nghiệm cân độ hụt khối');
        const btnHtml = this.combined
          ? `🔨 Đổi đĩa phải → 2p + 2n rời (Cân bằng 0)`
          : `⚡ Ghép đĩa phải → ${nucHtml(4, 2, 'He')} (Nhẹ hơn!)`;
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
        FUSION_SAMPLES.forEach((sp, idx) => {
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
        CURVE_DATA.forEach((sp, i) => {
          if (!sp.btn) return;
          c1.appendChild(makeNucBtn(this, `${nucHtml(sp.A, sp.Z, sp.sym)} &nbsp;(${sp.wlkr} MeV/n)`, () => {
            this.curveIdx = i;
            this.updateCurveMarker();
            this.refreshControls();
            this.updateLegend();
          }, this.curveIdx === i));
        });
        dock.appendChild(c1);
        this.drawWlkrPlot();
      }
    }

    onResetAll() {
      this.combined = true;
      this.s2Idx = 1;
      this.curveIdx = 11; // Fe-56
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
          <div>• ${this.combined ? `Đĩa trái 4 hạt rời (<b>4,0320 u</b>) NẶNG HƠN ${heHtml} (<b>4,0015 u</b>) → Kim cân lệch trái, hụt Δm = 0,0304 u!` : `Cả hai đĩa đều là 2p + 2n tách rời (<b>4,0320 u</b>) → Đòn cân thăng bằng ở vạch <b>0</b>`}</div>`;
      }
      if (this.currentSceneIdx === 1) {
        const sp = FUSION_SAMPLES[this.s2Idx];
        return `<strong style="color:#fbbf24">NĂNG LƯỢNG LIÊN KẾT: W<sub>lk</sub> = Δm·c²</strong>
          <div>• Hạt nhân <b>${nucHtml(sp.A, sp.Z, sp.sym)} (${sp.name})</b>: Δm = ${sp.dm} u → Tỏa W<sub>lk</sub> = <b style="color:#34d399">${sp.wlk} MeV</b></div>`;
      }
      const sp = CURVE_DATA[this.curveIdx];
      return `<strong style="color:#38bdf8">NĂNG LƯỢNG LIÊN KẾT RIÊNG: W<sub>lkr</sub> = W<sub>lk</sub> / A</strong>
        <div>• <b>${nucHtml(sp.A, sp.Z, sp.sym)} (${sp.name})</b>: W<sub>lkr</sub> = <b style="color:#fbbf24">${sp.wlkr} MeV/nuclon</b></div>
        <div>• Hạt nhẹ (A &lt; 56) dễ <b>nhiệt hạch</b>, hạt nặng (A &gt; 56) dễ <b>phân hạch</b> về đỉnh ${nucHtml(56, 26, 'Fe')}</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0 && this.s1Beam) {
        const targetTilt = this.combined ? 0.18 : 0.0;
        this.s1Beam.rotation.z += (targetTilt - this.s1Beam.rotation.z) * 0.12;
        if (this.s1NeedlePivot) {
          const targetNeedle = this.combined ? 0.44 : 0.0;
          this.s1NeedlePivot.rotation.z += (targetNeedle - this.s1NeedlePivot.rotation.z) * 0.12;
        }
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
