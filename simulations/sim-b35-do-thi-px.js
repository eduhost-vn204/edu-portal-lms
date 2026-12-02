/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 35: ĐỊNH LUẬT & ĐỒ THỊ BÁN RÃ · Y HỌC HẠT NHÂN
 * Mã bài: Bf0c2006a6c22
 *   1. Quy luật phân rã ¹⁴₆C (xanh) → ¹⁴₇N (vàng cam): N(t) = N₀·2^(-t/T) & ΔN(t) = N₀(1 - 2^(-t/T))
 *   2. Ứng dụng Y học hạt nhân chuẩn thực tế:
 *      - Xạ trị quay LINAC (tia γ/X hội tụ tại khối u, bảo vệ mô lành)
 *      - Dao Gamma Knife (nhiều chùm tia γ từ nguồn ⁶⁰Co hội tụ u não)
 *      - Chụp chẩn đoán PET (¹⁸F phát β⁺ hủy cặp với e⁻ tạo 2 tia γ ngược chiều 180°)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB35DoThiPX = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const nucHtml = (A, Z, sym) =>
    `<span style="display:inline-flex;align-items:center;vertical-align:middle;line-height:1"><span style="display:inline-flex;flex-direction:column;font-size:0.74em;line-height:0.95;text-align:right;margin-right:2px"><span>${A}</span><span>${Z}</span></span><span>${sym}</span></span>`;

  /** Tạo Sprite thẻ nguyên tố có chấm màu tròn + số khối A / điện tích Z + tên cỡ chữ to sắc nét */
  function createColorNuclideBadge(dotColorHex, A, Z, sym, labelText, borderCol, bgCol) {
    const mCvs = document.createElement('canvas');
    const mCtx = mCvs.getContext('2d');
    mCtx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    const wLabel = mCtx.measureText(labelText).width;
    const widthPx = Math.max(480, Math.ceil(142 + wLabel + 36));
    const heightPx = 104;
    const canvas = document.createElement('canvas');
    canvas.width = widthPx;
    canvas.height = heightPx;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bgCol;
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 4;
    const r = 18, x = 6, y = 8, bw = widthPx - 12, bh = heightPx - 16;
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + bw - r, y);
    ctx.quadraticCurveTo(x + bw, y, x + bw, y + r); ctx.lineTo(x + bw, y + bh - r);
    ctx.quadraticCurveTo(x + bw, y + bh, x + bw - r, y + bh); ctx.lineTo(x + r, y + bh);
    ctx.quadraticCurveTo(x, y + bh, x, y + bh - r); ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Chấm tròn thể hiện đúng màu khối 3D
    ctx.fillStyle = dotColorHex;
    ctx.beginPath();
    ctx.arc(38, 52, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Ký hiệu A/Z + sym
    ctx.fillStyle = borderCol;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(A), 92, 37);
    ctx.fillText(String(Z), 92, 68);

    ctx.textAlign = 'left';
    ctx.font = 'bold 38px system-ui, -apple-system, sans-serif';
    ctx.fillText(sym, 98, 52);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(labelText, 142, 53);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    const h = 0.46;
    sp.scale.set(h * (widthPx / heightPx), h, 1);
    return sp;
  }

  /** Tạo Sprite văn bản nhãn thiết bị y khoa đo tự động cỡ chữ to sắc nét */
  function createMedTagSprite(text, color = '#f8fafc', bgCol = 'rgba(15,23,42,0.92)') {
    const mCvs = document.createElement('canvas');
    const mCtx = mCvs.getContext('2d');
    mCtx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    const tw = mCtx.measureText(String(text)).width;

    const widthPx = Math.max(240, Math.ceil(tw + 52));
    const heightPx = 92;
    const canvas = document.createElement('canvas');
    canvas.width = widthPx;
    canvas.height = heightPx;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bgCol;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    const r = 16, x = 6, y = 8, bw = widthPx - 12, bh = heightPx - 16;
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + bw - r, y);
    ctx.quadraticCurveTo(x + bw, y, x + bw, y + r); ctx.lineTo(x + bw, y + bh - r);
    ctx.quadraticCurveTo(x + bw, y + bh, x + bw - r, y + bh); ctx.lineTo(x + r, y + bh);
    ctx.quadraticCurveTo(x, y + bh, x, y + bh - r); ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(text), widthPx / 2, 46);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    const h = 0.44;
    sp.scale.set(h * (widthPx / heightPx), h, 1);
    return sp;
  }

  const MED_MODES = [
    { id: 'linac', label: '1. Xạ trị quay LINAC (γ / X)' },
    { id: 'gammaknife', label: '2. Dao Gamma Knife (⁶⁰Co)' },
    { id: 'pet', label: '3. Chụp PET (¹⁸F hủy cặp)' }
  ];

  class SimB35DoThiPX extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // Cảnh 1: Phân rã 64 hạt ¹⁴₆C (xanh) → ¹⁴₇N (vàng cam)
      this.halfLives = 0; // t / T in [0..4]
      this.autoRun = true;
      this.atoms = [];
      this._lastLegendKey = -1;

      // Cảnh 2: Y học hạt nhân (LINAC / Gamma Knife / PET)
      this.medMode = 'linac'; // 'linac' | 'gammaknife' | 'pet'
      this.gantrySpeed = 1.4;
      this.beamPower = 80;
      this.linacPivot = null;
      this.linacBeam = null;
      this.linacBeamCore = null;
      this.gkGroup = null;
      this.gkBeams = [];
      this.petGroup = null;
      this.petDetectors = [];
      this.petPhotonA = null;
      this.petPhotonB = null;
      this.petLorLine = null;
      this.petPhase = 0;
      this.petAngle = 0.45;
      this.petHistoryAngles = [];
      this.tumorMesh = null;
      this.lblScanner = null;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'half-life', label: '1. Phân rã N(t) & ΔN(t)', cameraPos: [0.0, 1.95, 8.2], cameraTarget: [0.25, -0.05, 0] },
        { id: 'nuclear-med', label: '2. Y học hạt nhân (Xạ trị & PET)', cameraPos: [3.2, 2.35, 5.4], cameraTarget: [0, 0.1, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1: KHỐI 64 HẠT NHÂN ¹⁴₆C (XANH) → ¹⁴₇N (VÀNG CAM) ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.35 }));

      const geo = new THREE.SphereGeometry(0.18, 12, 12);
      const order = Array.from({ length: 64 }, (_, i) => i);
      for (let i = 63; i > 0; i--) {
        const j = (i * 37 + 13) % (i + 1);
        [order[i], order[j]] = [order[j], order[i]];
      }
      let idx = 0;
      for (let x = 0; x < 4; x++) {
        for (let y = 0; y < 4; y++) {
          for (let z = 0; z < 4; z++) {
            const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }));
            m.position.set(0.55 + (x - 1.5) * 0.54, -0.45 + (y - 1.5) * 0.54, (z - 1.5) * 0.54);
            m.userData.rank = order[idx++];
            g1.add(m);
            this.atoms.push(m);
          }
        }
      }

      // Xếp 2 thẻ màu thành 2 hàng gọn ở chính giữa phía trên khối hạt (thoáng hẳn HUD trái & card phải)
      const badgeParent = createColorNuclideBadge(
        '#38bdf8', 14, 6, 'C',
        'Cacbon-14 (Mẹ: Còn lại N)',
        '#38bdf8', 'rgba(12,74,110,0.92)'
      );
      badgeParent.position.set(0.55, 1.65, 0);

      const badgeDaughter = createColorNuclideBadge(
        '#f59e0b', 14, 7, 'N',
        'Nitơ-14 (Con: Đã rã ΔN)',
        '#f59e0b', 'rgba(120,53,15,0.92)'
      );
      badgeDaughter.position.set(0.55, 1.08, 0);

      g1.add(badgeParent, badgeDaughter);

      // ── CẢNH 2: Y HỌC HẠT NHÂN HIỆN ĐẠI (BÀN TRƯỢT BỆNH NHÂN + GANTRY + LINAC / GAMMA KNIFE / PET) ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -1.85 }));

      // Bệ & Bàn trượt bệnh nhân nằm ngang dọc trục Z
      const tableBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.65, 1.55),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.4 })
      );
      tableBase.position.set(0, -1.52, 1.45);
      const couch = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.14, 4.35),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35 })
      );
      couch.position.set(0, -0.45, 0.35);
      g2.add(tableBase, couch);

      // Mô hình cơ thể bệnh nhân bán trong suốt nằm trên bàn (đầu hướng về tâm máy Gantry z ≈ -0.45, thân kéo về z > 0)
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: 0x94a3b8, transparent: true, opacity: 0.28, roughness: 0.25, depthWrite: false
      });
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 1.85, 20), bodyMat);
      torso.rotation.x = Math.PI / 2;
      torso.scale.set(1.18, 1.0, 0.72);
      torso.position.set(0, -0.08, 0.85);

      const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 22), bodyMat);
      headSphere.position.set(0, 0.02, -0.35);

      // Khối u mục tiêu tại tâm đồng quy (Isocenter) bên trong vùng chiếu
      this.tumorMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 18, 18),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28 })
      );
      this.tumorMesh.position.set(0, 0.04, -0.25);

      // Vùng đánh dấu mô lành xung quanh khối u
      const healthyRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.015, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.55 })
      );
      healthyRing.position.copy(this.tumorMesh.position);
      g2.add(torso, headSphere, this.tumorMesh, healthyRing);

      // Khung vòng Gantry O-Ring y khoa trắng-xám (đặt tại mặt phẳng chứa khối u z = -0.25)
      const gantryFrame = new THREE.Mesh(
        new THREE.TorusGeometry(1.75, 0.16, 16, 48),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.25 })
      );
      gantryFrame.position.set(0, 0.04, -0.25);
      const gantryAccent = new THREE.Mesh(
        new THREE.TorusGeometry(1.60, 0.035, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
      );
      gantryAccent.position.set(0, 0.04, -0.25);
      const gantryPedestal = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.35, 0.65),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45 })
      );
      gantryPedestal.position.set(0, -1.68, -0.25);
      g2.add(gantryFrame, gantryAccent, gantryPedestal);

      // ── NHÓM CHẾ ĐỘ 1: XẠ TRỊ QUAY LINAC ──
      this.linacPivot = new THREE.Group();
      this.linacPivot.position.set(0, 0.04, -0.25);
      const linacHead = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.46, 0.48),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.5, roughness: 0.3 })
      );
      linacHead.position.set(0, 1.48, 0);
      const collimator = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.15, 0.22, 16),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 })
      );
      collimator.position.set(0, 1.18, 0);
      this.linacBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.18, 2.25, 16),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.42, depthWrite: false })
      );
      this.linacBeam.position.set(0, 0.05, 0);
      this.linacBeamCore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 1.18, 12),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 })
      );
      this.linacBeamCore.position.set(0, 0.58, 0);
      this.linacPivot.add(linacHead, collimator, this.linacBeam, this.linacBeamCore);
      g2.add(this.linacPivot);

      // ── NHÓM CHẾ ĐỘ 2: DAO GAMMA KNIFE (10 CHÙM TIA γ TỪ NGUỒN ⁶⁰Co HỘI TỤ TÂM KHỐI U) ──
      this.gkGroup = new THREE.Group();
      this.gkGroup.position.set(0, 0.04, -0.25);
      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(1.12, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
        new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.18, roughness: 0.3, depthWrite: false })
      );
      helmet.rotation.x = -Math.PI * 0.15;
      this.gkGroup.add(helmet);

      const gkAngles = [
        [-0.95, 0.58, 0.22], [-0.55, 0.92, 0.18], [0, 1.08, 0.12],
        [0.55, 0.92, 0.18], [0.95, 0.58, 0.22],
        [-0.82, 0.45, -0.45], [-0.35, 0.85, -0.45], [0.35, 0.85, -0.45], [0.82, 0.45, -0.45]
      ];
      gkAngles.forEach(([px, py, pz]) => {
        const pos = new THREE.Vector3(px, py, pz);
        const srcMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, 0.14, 10),
          new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.65 })
        );
        srcMesh.position.copy(pos);
        srcMesh.lookAt(0, 0, 0);
        srcMesh.rotateX(Math.PI / 2);

        const len = pos.length();
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.016, 0.032, len, 8),
          new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.62 })
        );
        beam.position.copy(pos.clone().multiplyScalar(0.5));
        beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize());
        this.gkGroup.add(srcMesh, beam);
        this.gkBeams.push(beam);
      });
      g2.add(this.gkGroup);

      // ── NHÓM CHẾ ĐỘ 3: CHỤP PET (VÒNG 16 ĐẦU DÒ + HỦY CẶP β⁺ + e⁻ → 2 TIA γ 180°) ──
      this.petGroup = new THREE.Group();
      this.petGroup.position.set(0, 0.04, -0.25);
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const det = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.14, 0.42),
          new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.45, roughness: 0.35 })
        );
        det.position.set(Math.cos(ang) * 1.48, Math.sin(ang) * 1.48, 0);
        det.rotation.z = ang + Math.PI / 2;
        this.petGroup.add(det);
        this.petDetectors.push(det);
      }
      this.petPhotonA = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
      this.petPhotonB = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
      this.petLorLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1.45, 0, 0), new THREE.Vector3(1.45, 0, 0)]),
        new THREE.LineBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.72 })
      );
      this.petGroup.add(this.petPhotonA, this.petPhotonB, this.petLorLine);
      g2.add(this.petGroup);

      // Các nhãn thiết bị trong phòng xạ trị / chẩn đoán
      const lblTumor = createMedTagSprite('Khối u mục tiêu', '#fecaca', 'rgba(127,29,29,0.92)');
      lblTumor.position.set(0.92, 0.58, -0.25);

      const lblCouch = createMedTagSprite('Bàn bệnh nhân', '#e2e8f0', 'rgba(30,41,59,0.92)');
      lblCouch.position.set(0, -1.02, 1.45);

      this.lblScanner = createMedTagSprite('Đầu phát LINAC quay', '#bae6fd', 'rgba(12,74,110,0.92)');
      this.lblScanner.position.set(0, 2.15, -0.25);

      g2.add(lblTumor, lblCouch, this.lblScanner);
      this.syncMedMode();
    }

    syncMedMode() {
      if (!this.linacPivot || !this.gkGroup || !this.petGroup) return;
      this.linacPivot.visible = (this.medMode === 'linac');
      this.gkGroup.visible = (this.medMode === 'gammaknife');
      this.petGroup.visible = (this.medMode === 'pet');

      const g2 = this.sceneGroups[1];
      if (this.lblScanner) {
        g2.remove(this.lblScanner);
        this.lblScanner.material.map.dispose();
        this.lblScanner.material.dispose();
      }
      const labelText = this.medMode === 'linac'
        ? 'Máy xạ trị quay LINAC'
        : (this.medMode === 'gammaknife' ? 'Mũ nguồn ⁶⁰Co Dao Gamma' : 'Vòng đầu dò PET (180°)');
      this.lblScanner = createMedTagSprite(labelText, '#bae6fd', 'rgba(12,74,110,0.92)');
      this.lblScanner.position.set(0, 2.15, -0.25);
      g2.add(this.lblScanner);
      this.drawMedPlot();
    }

    drawMedPlot() {
      if (this.currentSceneIdx !== 1) return;
      this.showPlot((ctx, w, h) => {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        if (this.medMode === 'pet') {
          const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'X', 'Y', 'Lát cắt PET');
          const cx = padL + plotW * 0.5, cy = padT + plotH * 0.48;
          const R = Math.min(plotW, plotH) * 0.42;
          ctx.strokeStyle = 'rgba(56,189,248,0.45)';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

          // Các đường trùng phùng 180° giao nhau tại khối u
          ctx.strokeStyle = 'rgba(52,211,153,0.45)';
          ctx.lineWidth = 1.2;
          const angles = this.petHistoryAngles.length ? this.petHistoryAngles : [0.2, 0.9, 1.6, 2.3, 2.9];
          angles.forEach((a) => {
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * R, cy - Math.sin(a) * R);
            ctx.lineTo(cx - Math.cos(a) * R, cy + Math.sin(a) * R);
            ctx.stroke();
          });

          // Điểm nóng FDG tại tâm khối u
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
        } else {
          const tumorDose = Math.min(100, Math.round(this.beamPower * 0.95));
          const healthyDose = this.medMode === 'gammaknife'
            ? Math.max(4, Math.round(this.beamPower * 0.08))
            : Math.max(8, Math.round(this.beamPower * 0.16));
          const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'Mô', 'Liều', 'Tập trung tại u');
          const barW = plotW * 0.25;
          const hTumor = (tumorDose / 100) * plotH * 0.85;
          const hHealthy = (healthyDose / 100) * plotH * 0.85;

          const xT = padL + plotW * 0.18, xH = padL + plotW * 0.58;
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(xT, padT + plotH - hTumor, barW, hTumor);
          ctx.fillStyle = '#34d399';
          ctx.fillRect(xH, padT + plotH - hHealthy, barW, hHealthy);

          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 13px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`Khối u ${tumorDose}%`, xT + barW / 2, Math.max(padT + 14, padT + plotH - hTumor - 6));
          ctx.fillText(`Mô lành ${healthyDose}%`, xH + barW / 2, padT + plotH - hHealthy - 6);
        }
      });
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Quy luật phân rã ¹⁴₆C → ¹⁴₇N');
        c1.appendChild(this.makeVLXTStepperSlider('Thời gian t/T', 0, 4.0, 0.25, this.halfLives, ' T', (v) => {
          this.halfLives = v;
          this.autoRun = false;
          this.updateLegend();
          this.drawDecayPlot();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.autoRun ? '⏸ Dừng thời gian' : '▶ Chạy phân rã', () => {
          this.autoRun = !this.autoRun;
          this.refreshControls();
        }, this.autoRun));
        c1.appendChild(this.makeVLXTActionBtn('🔄 Khôi phục 100% ¹⁴₆C', () => {
          this.halfLives = 0;
          this.autoRun = true;
          this.refreshControls();
          this.updateLegend();
        }));
        dock.appendChild(c1);
        this.drawDecayPlot();
      } else {
        const c1 = this.makeVLXTCard('Kỹ thuật Y học hạt nhân');
        MED_MODES.forEach((m) => {
          c1.appendChild(this.makeVLXTActionBtn(m.label, () => {
            this.medMode = m.id;
            this.syncMedMode();
            this.refreshControls();
            this.updateLegend();
          }, this.medMode === m.id));
        });
        c1.appendChild(this.makeVLXTStepperSlider(
          this.medMode === 'pet' ? 'Tần suất hủy cặp' : 'Tốc độ quay / chu kỳ',
          0.5, 3.0, 0.5, this.gantrySpeed, 'x', (v) => {
            this.gantrySpeed = v;
            this.updateLegend();
          }
        ));
        c1.appendChild(this.makeVLXTStepperSlider(
          this.medMode === 'pet' ? 'Hoạt độ dược chất ¹⁸F' : 'Cường độ chùm tia γ',
          20, 100, 20, this.beamPower, ' %', (v) => {
            this.beamPower = v;
            this.drawMedPlot();
            this.updateLegend();
          }
        ));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.drawMedPlot();
      }
    }

    drawDecayPlot() {
      if (this.currentSceneIdx !== 0) return;
      this.showPlot((ctx, w, h) => {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        const remainPct = 100 * Math.pow(0.5, this.halfLives);
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't/T', 'N,ΔN', `¹⁴C=${remainPct.toFixed(0)}%`);

        const xHalf = padL + (1.0 / 4.0) * plotW;
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(148,163,184,0.45)';
        ctx.beginPath(); ctx.moveTo(xHalf, padT); ctx.lineTo(xHalf, padT + plotH); ctx.stroke();
        ctx.restore();

        // Đường N(t) — ¹⁴₆C (xanh)
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const tT = (i / 40) * 4.0;
          const x = padL + (tT / 4.0) * plotW;
          const y = padT + plotH - Math.pow(0.5, tT) * plotH * 0.9;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Đường ΔN(t) — ¹⁴₇N (vàng cam)
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const tT = (i / 40) * 4.0;
          const x = padL + (tT / 4.0) * plotW;
          const y = padT + plotH - (1 - Math.pow(0.5, tT)) * plotH * 0.9;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Chú thích tên nguyên tố trên đồ thị
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText('¹⁴C: N(t)', padL + plotW - 4, padT + plotH - 8);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText('¹⁴N: ΔN(t)', padL + plotW - 4, padT + 18);

        const mx = padL + (this.halfLives / 4.0) * plotW;
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath(); ctx.arc(mx, padT + plotH - Math.pow(0.5, this.halfLives) * plotH * 0.9, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(mx, padT + plotH - (1 - Math.pow(0.5, this.halfLives)) * plotH * 0.9, 4.5, 0, Math.PI * 2); ctx.fill();
      });
    }

    onResetAll() {
      this.halfLives = 0; this.autoRun = true;
      this.medMode = 'linac';
      this.gantrySpeed = 1.4; this.beamPower = 80; this.isPaused = false;
      this.petHistoryAngles = [];
      this.syncMedMode();
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      const c14 = nucHtml(14, 6, 'C');
      const n14 = nucHtml(14, 7, 'N');
      if (this.currentSceneIdx === 0) {
        const remain = Math.round(64 * Math.pow(0.5, this.halfLives));
        return `<strong style="color:#38bdf8">PHÂN RÃ ${c14} → ${n14} + ${nucHtml(0, -1, 'e')} + ν̃ (t = ${this.halfLives.toFixed(2)} T)</strong>
          <div><span style="color:#38bdf8">● <b>Màu xanh — Hạt nhân mẹ ${c14} (Cacbon-14)</b></span>: Còn lại N(t) = <b>${remain}/64</b></div>
          <div><span style="color:#f59e0b">● <b>Màu vàng cam — Hạt nhân con ${n14} (Nitơ-14)</b></span>: Đã tạo thành ΔN(t) = <b>${64 - remain}/64</b></div>`;
      }
      if (this.medMode === 'linac') {
        return `<strong style="color:#38bdf8">XẠ TRỊ NGOÀI — MÁY GIA TỐC QUAY LINAC (TIA γ / X)</strong>
          <div>• Đầu phát tia quay 360° quanh bệnh nhân, hội tụ liều <b>~${Math.round(this.beamPower * 0.95)}%</b> tại khối u</div>
          <div>• Mỗi tia đi qua mô lành chỉ lướt qua nhanh (liều <b>~${Math.round(this.beamPower * 0.16)}%</b>) giúp bảo vệ mô lành</div>`;
      }
      if (this.medMode === 'gammaknife') {
        return `<strong style="color:#fbbf24">DAO GAMMA (GAMMA KNIFE) — ĐA NGUỒN ${nucHtml(60, 27, 'Co')}</strong>
          <div>• Nhiều chùm tia γ hội tụ đồng thời từ các góc vào chính xác tâm khối u não</div>
          <div>• Phẫu xạ không cần dao kéo, bảo toàn tối đa các vùng mô não lành xung quanh</div>`;
      }
      return `<strong style="color:#34d399">CHẨN ĐOÁN HÌNH ẢNH PET — ĐỒNG VỊ ${nucHtml(18, 9, 'F')} (HỦY CẶP)</strong>
        <div>• Dược chất ${nucHtml(18, 9, 'F')}-FDG tập trung ở khối u phát positron β⁺ kết hợp e⁻ → <b>2 tia γ (511 keV)</b></div>
        <div>• Hai tia γ bay ngược chiều <b>180°</b> chạm cặp đầu dò đối diện giúp dựng ảnh 3D khối u</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        if (this.autoRun) {
          this.halfLives = (this.halfLives + dt * 0.36) % 4.25;
          if (this.halfLives > 4.0) this.halfLives = 0;
        }
        const remainCount = Math.round(64 * Math.pow(0.5, this.halfLives));
        const decayed = 64 - remainCount;
        this.atoms.forEach((a) => {
          const isDecayed = a.userData.rank < decayed;
          a.material.color.setHex(isDecayed ? 0xf59e0b : 0x38bdf8);
          a.scale.setScalar(isDecayed ? 0.78 : 1.0);
        });
        this.drawDecayPlot();
        const key = Math.round(this.halfLives * 10);
        if (key !== this._lastLegendKey) {
          this._lastLegendKey = key;
          this.updateLegend();
        }
      } else if (this.currentSceneIdx === 1) {
        const pulse = 1 + Math.sin(this.time * 4.5) * 0.08;
        if (this.tumorMesh) this.tumorMesh.scale.setScalar(pulse);

        if (this.medMode === 'linac' && this.linacPivot) {
          this.linacPivot.rotation.z += dt * this.gantrySpeed;
          const op = 0.14 + (this.beamPower / 100) * 0.45;
          this.linacBeam.material.opacity = op;
          this.linacBeamCore.material.opacity = Math.min(0.95, op + 0.35);
        } else if (this.medMode === 'gammaknife') {
          const op = 0.20 + (this.beamPower / 100) * 0.65;
          this.gkBeams.forEach((b, i) => {
            b.material.opacity = op * (0.85 + 0.15 * Math.sin(this.time * 5 + i));
          });
        } else if (this.medMode === 'pet') {
          this.petPhase += dt * this.gantrySpeed * 0.85;
          if (this.petPhase >= 1) {
            this.petPhase = 0;
            this.petAngle = (this.petAngle + 0.68) % Math.PI;
            this.petHistoryAngles.push(this.petAngle);
            if (this.petHistoryAngles.length > 10) this.petHistoryAngles.shift();
            this.drawMedPlot();
          }
          const r = this.petPhase * 1.46;
          const dx = Math.cos(this.petAngle) * r;
          const dy = Math.sin(this.petAngle) * r;
          this.petPhotonA.position.set(dx, dy, 0);
          this.petPhotonB.position.set(-dx, -dy, 0);
          const lx = Math.cos(this.petAngle) * 1.46;
          const ly = Math.sin(this.petAngle) * 1.46;
          this.petLorLine.geometry.setFromPoints([
            new THREE.Vector3(-lx, -ly, 0),
            new THREE.Vector3(lx, ly, 0)
          ]);
          const detIdxA = Math.round(((this.petAngle / (Math.PI * 2)) * 16 + 16)) % 16;
          const detIdxB = (detIdxA + 8) % 16;
          this.petDetectors.forEach((d, idx) => {
            d.material.color.setHex((idx === detIdxA || idx === detIdxB) ? 0x34d399 : 0x0f766e);
          });
        }
      }
    }
  }

  return SimB35DoThiPX;
});
