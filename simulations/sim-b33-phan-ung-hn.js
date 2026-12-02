/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 33: PHẢN ỨNG HẠT NHÂN (PHÂN HẠCH & NHIỆT HẠCH)
 * Mã bài: B762a4f776cf9
 *   1. Phân hạch U-235 (1 hạt nhân U-236* tách mảnh & Lò phản ứng dây chuyền với chất làm chậm + thanh điều khiển Bo/Cd)
 *   2. Phản ứng nhiệt hạch ²₁D + ³₁T → ⁴₂He + ¹₀n + 17,6 MeV (Gắn nhãn ký hiệu trực tiếp theo từng hạt nhân)
 *   3. Kiểm chứng trực quan 4 Định luật bảo toàn (Z, A, Động lượng p⃗, Năng lượng toàn phần E)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB33PhanUngHN = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const nucHtml = (A, Z, sym) =>
    `<span style="display:inline-flex;align-items:center;vertical-align:middle;line-height:1"><span style="display:inline-flex;flex-direction:column;font-size:0.74em;line-height:0.95;text-align:right;margin-right:2px"><span>${A}</span><span>${Z}</span></span><span>${sym}</span></span>`;

  /** Tạo Sprite nhãn hạt nhân có số khối A (trên), điện tích Z (dưới) và tên mô tả cỡ chữ to sắc nét */
  function createNuclideSprite(A, Z, sym, subText = '', color = '#f8fafc', bgColor = 'rgba(15,23,42,0.92)') {
    const mCvs = document.createElement('canvas');
    const mCtx = mCvs.getContext('2d');
    mCtx.font = 'bold 27px system-ui, -apple-system, sans-serif';
    const wA = mCtx.measureText(String(A)).width;
    const wZ = mCtx.measureText(String(Z)).width;
    const stackW = Math.max(wA, wZ);
    mCtx.font = 'bold 46px system-ui, -apple-system, sans-serif';
    const wSym = mCtx.measureText(sym).width;
    mCtx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    const wSub = subText ? mCtx.measureText(' ' + subText).width : 0;

    const totalW = stackW + 6 + wSym + wSub;
    const widthPx = Math.max(260, Math.ceil(totalW + 58));
    const heightPx = 112;
    const canvas = document.createElement('canvas');
    canvas.width = widthPx;
    canvas.height = heightPx;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bgColor;
    ctx.strokeStyle = color;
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

    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    const cx = widthPx / 2 - totalW / 2;

    ctx.textAlign = 'right';
    ctx.font = 'bold 27px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(A), cx + stackW, 40);
    ctx.fillText(String(Z), cx + stackW, 74);

    ctx.textAlign = 'left';
    ctx.font = 'bold 46px system-ui, -apple-system, sans-serif';
    ctx.fillText(sym, cx + stackW + 6, 56);

    if (subText) {
      ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(' ' + subText, cx + stackW + 6 + wSym, 57);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    const h = 0.50;
    sp.scale.set(h * (widthPx / heightPx), h, 1);
    return sp;
  }

  /** Tạo Sprite văn bản sắc nét nhiều dòng cỡ chữ to */
  function createWideBannerSprite(lines, color = '#f8fafc', bgColor = 'rgba(15,23,42,0.92)', widthPx = 680) {
    const lineH = 42;
    const hPx = 30 + lines.length * lineH;
    const canvas = document.createElement('canvas');
    canvas.width = widthPx;
    canvas.height = hPx;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bgColor;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    const r = 18, x = 6, y = 6, bw = widthPx - 12, bh = hPx - 12;
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + bw - r, y);
    ctx.quadraticCurveTo(x + bw, y, x + bw, y + r); ctx.lineTo(x + bw, y + bh - r);
    ctx.quadraticCurveTo(x + bw, y + bh, x + bw - r, y + bh); ctx.lineTo(x + r, y + bh);
    ctx.quadraticCurveTo(x, y + bh, x, y + bh - r); ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((ln, idx) => {
      const text = typeof ln === 'string' ? ln : ln.text;
      const col = (typeof ln === 'object' && ln.color) ? ln.color : color;
      const font = (typeof ln === 'object' && ln.font) ? ln.font : 'bold 30px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = col;
      ctx.font = font;
      ctx.fillText(text, widthPx / 2, 20 + idx * lineH + lineH / 2);
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(widthPx / 185, hPx / 185, 1);
    return sp;
  }

  /** Tạo cụm hạt nhân gồm proton (đỏ) và neutron (xanh dương) bên trong nhóm 3D */
  function createNucleonCluster(protons, neutrons, nucleonR = 0.14) {
    const grp = new THREE.Group();
    const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.30, metalness: 0.1 });
    const nMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.32, metalness: 0.1 });
    const offsets = [
      [0, 0, 0],
      [-0.95, 0.25, 0.2], [0.95, -0.25, -0.2],
      [0.15, 0.95, -0.2], [-0.2, -0.95, 0.25],
      [0.65, 0.65, 0.55], [-0.65, -0.65, -0.55]
    ];
    let idx = 0;
    const total = protons + neutrons;
    const scaleSpread = total <= 2 ? 0.85 : (total <= 4 ? 0.92 : 1.0);
    for (let i = 0; i < protons; i++) {
      const o = offsets[idx % offsets.length];
      const s = new THREE.Mesh(new THREE.SphereGeometry(nucleonR, 14, 14), pMat);
      if (total === 1) s.position.set(0, 0, 0);
      else if (total === 2) s.position.set((i === 0 ? -0.75 : 0.75) * nucleonR, 0, 0);
      else s.position.set(o[0] * nucleonR * scaleSpread, o[1] * nucleonR * scaleSpread, o[2] * nucleonR * scaleSpread);
      grp.add(s);
      idx++;
    }
    for (let j = 0; j < neutrons; j++) {
      const o = offsets[idx % offsets.length];
      const s = new THREE.Mesh(new THREE.SphereGeometry(nucleonR, 14, 14), nMat);
      if (total === 1) s.position.set(0, 0, 0);
      else if (total === 2) s.position.set((idx === 0 ? -0.75 : 0.75) * nucleonR, 0, 0);
      else s.position.set(o[0] * nucleonR * scaleSpread, o[1] * nucleonR * scaleSpread, o[2] * nucleonR * scaleSpread);
      grp.add(s);
      idx++;
    }
    return grp;
  }

  const CONSERVATION_LAWS = [
    {
      id: 'charge',
      btnLabel: '1. Bảo toàn Điện tích (Z)',
      shortTitle: 'ĐỊNH LUẬT 1: BẢO TOÀN ĐIỆN TÍCH (∑Z trước = ∑Z sau)',
      bannerLines: [
        { text: '1. BẢO TOÀN ĐIỆN TÍCH (Z)', color: '#f87171', font: 'bold 31px system-ui, sans-serif' },
        { text: 'Trước: Z(D) + Z(T) = 1 + 1 = 2e', color: '#bae6fd', font: 'bold 27px system-ui, sans-serif' },
        { text: 'Sau:   Z(He) + Z(n) = 2 + 0 = 2e  ✓', color: '#34d399', font: 'bold 27px system-ui, sans-serif' }
      ],
      hudDesc: '• Tổng số proton (điện tích) trước phản ứng <b>1 + 1 = 2</b> luôn bằng sau phản ứng <b>2 + 0 = 2</b>.'
    },
    {
      id: 'massnum',
      btnLabel: '2. Bảo toàn Số khối (A)',
      shortTitle: 'ĐỊNH LUẬT 2: BẢO TOÀN SỐ NUCLÔN A (∑A trước = ∑A sau)',
      bannerLines: [
        { text: '2. BẢO TOÀN SỐ KHỐI / NUCLÔN (A)', color: '#fbbf24', font: 'bold 31px system-ui, sans-serif' },
        { text: 'Trước: A(D) + A(T) = 2 + 3 = 5 nuclôn', color: '#bae6fd', font: 'bold 27px system-ui, sans-serif' },
        { text: 'Sau:   A(He) + A(n) = 4 + 1 = 5 nuclôn  ✓', color: '#34d399', font: 'bold 27px system-ui, sans-serif' }
      ],
      hudDesc: '• Tổng số nuclôn trước <b>2 + 3 = 5</b> bằng tổng số nuclôn sau <b>4 + 1 = 5</b> (không mất hay sinh thêm nuclôn).'
    },
    {
      id: 'momentum',
      btnLabel: '3. Bảo toàn Động lượng (p)',
      shortTitle: 'ĐỊNH LUẬT 3: BẢO TOÀN VECTƠ ĐỘNG LƯỢNG (p trước = p sau)',
      bannerLines: [
        { text: '3. BẢO TOÀN VECTƠ ĐỘNG LƯỢNG (vectơ p)', color: '#38bdf8', font: 'bold 30px system-ui, sans-serif' },
        { text: 'p(D) + p(T) = p(He) + p(n)', color: '#bae6fd', font: 'bold 27px system-ui, sans-serif' },
        { text: 'Hạt He nặng bay chậm, n nhẹ bay nhanh để tổng p bảo toàn  ✓', color: '#34d399', font: 'bold 25px system-ui, sans-serif' }
      ],
      hudDesc: '• Theo quy tắc hình bình hành: <b>p<sub>trước</sub> = p<sub>He</sub> + p<sub>n</sub></b> (hạt nhẹ ¹₀n mang phần lớn động năng bay ra).'
    },
    {
      id: 'energy',
      btnLabel: '4. Bảo toàn Năng lượng toàn phần',
      shortTitle: 'ĐỊNH LUẬT 4: BẢO TOÀN NĂNG LƯỢNG TOÀN PHẦN (E trước = E sau)',
      bannerLines: [
        { text: '4. BẢO TOÀN NĂNG LƯỢNG TOÀN PHẦN', color: '#34d399', font: 'bold 30px system-ui, sans-serif' },
        { text: 'm_trước = 5,03015 u  >  m_sau = 5,01127 u (KHÔNG bảo toàn m!)', color: '#f87171', font: 'bold 24px system-ui, sans-serif' },
        { text: 'Δm·c² = +17,6 MeV chuyển thành Động năng K_sau  ✓', color: '#fde047', font: 'bold 26px system-ui, sans-serif' }
      ],
      hudDesc: '• <b>Không có bảo toàn khối lượng!</b> Khối lượng giảm Δm = 0,01888 u chuyển hóa thành <b>+17,6 MeV</b> động năng.'
    }
  ];

  class SimB33PhanUngHN extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // Cảnh 1: Phân hạch
      this.s1Mode = 'reactor'; // 'reactor' | 'single'
      this.rodDepth = 35; // 0..100 %
      this.singlePhase = 0;
      this.reactorNuclei = [];
      this.reactorNeutrons = [];
      this.reactorRods = [];
      this.fissionCount = 0;
      this.powerHistory = [];

      // Cảnh 2: Nhiệt hạch D + T
      this.plasmaTempMK = 110; // 20..150 triệu K
      this.s2Phase = 0;

      // Cảnh 3: 4 định luật bảo toàn
      this.lawIdx = 0; // 0..3
      this.s3Phase = 0;
      this.s3LawBanner = null;
      this.s3VectorGroup = null;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'fission', label: '1. Phân hạch & Lò U-235', cameraPos: [0.35, 1.9, 7.6], cameraTarget: [0.25, 0, 0] },
        { id: 'fusion', label: '2. Nhiệt hạch D + T', cameraPos: [0.35, 1.85, 6.8], cameraTarget: [0.25, 0, 0] },
        { id: 'conservation', label: '3. 4 Định luật bảo toàn', cameraPos: [0.25, 1.95, 8.6], cameraTarget: [0.15, 0.0, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1: PHÂN HẠCH 1 HẠT NHÂN & LÒ PHẢN ỨNG DÂY CHUYỀN ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.25 }));

      this.s1SingleGrp = new THREE.Group();
      this.s1Neutron = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      this.s1U = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 24), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 }));
      this.s1FragA = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 20), new THREE.MeshStandardMaterial({ color: 0x10b981 }));
      this.s1FragB = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 20), new THREE.MeshStandardMaterial({ color: 0xa78bfa }));
      this.s1SingleGrp.add(this.s1Neutron, this.s1U, this.s1FragA, this.s1FragB);
      this.s1SecNeutrons = [];
      for (let i = 0; i < 3; i++) {
        const sn = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        this.s1SingleGrp.add(sn);
        this.s1SecNeutrons.push(sn);
      }
      g1.add(this.s1SingleGrp);

      // Lò phản ứng dây chuyền 16 hạt nhân U-235 + chất làm chậm (nước/graphit) + 3 thanh điều khiển Bo/Cd
      this.s1ReactorGrp = new THREE.Group();
      const vessel = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(4.8, 3.5, 1.2)),
        new THREE.LineBasicMaterial({ color: 0x475569 })
      );
      vessel.position.set(-0.2, 0.05, 0);

      const moderator = new THREE.Mesh(
        new THREE.BoxGeometry(4.72, 3.42, 1.12),
        new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.09, roughness: 0.25, depthWrite: false })
      );
      moderator.position.set(-0.2, 0.05, 0);

      const lblMod = this.createLabelSprite('Chất làm chậm', '#bae6fd', 'rgba(12,74,110,0.9)');
      lblMod.position.set(1.45, -1.92, 0.25); lblMod.scale.set(1.22, 0.28, 1);
      this.s1ReactorGrp.add(vessel, moderator, lblMod);

      [-1.15, -0.20, 0.75].forEach((rx) => {
        const rod = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 3.1, 0.9),
          new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.3 })
        );
        rod.userData = { x: rx };
        this.s1ReactorGrp.add(rod);
        this.reactorRods.push(rod);
      });

      const uGeo = new THREE.SphereGeometry(0.24, 16, 16);
      const cols = [-1.85, -0.70, 0.25, 1.35];
      const rows = [-1.10, -0.35, 0.40, 1.15];
      rows.forEach((ry) => {
        cols.forEach((cx) => {
          const mat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.32 });
          const u = new THREE.Mesh(uGeo, mat);
          u.position.set(cx, ry, 0);
          u.userData = { intact: true, basePos: new THREE.Vector3(cx, ry, 0) };
          this.s1ReactorGrp.add(u);
          this.reactorNuclei.push(u);
        });
      });

      g1.add(this.s1ReactorGrp);
      this.updateReactorRods();
      this.triggerChainStart();
      this.syncS1Visibility();

      // ── CẢNH 2: NHIỆT HẠCH ²₁D + ³₁T → ⁴₂He + ¹₀n + 17,6 MeV (Gắn ký hiệu trực tiếp trên hạt) ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -2.15 }));

      const tokamakRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.35, 0.045, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 })
      );
      tokamakRing.rotation.x = Math.PI / 2;
      tokamakRing.position.y = -0.55;
      g2.add(tokamakRing);

      // Mỗi hạt nhân là 1 Group chứa cụm proton+neutron + nhãn Sprite đi kèm ngay phía trên quả cầu
      this.s2D = new THREE.Group();
      this.s2D.add(createNucleonCluster(1, 1, 0.19));
      const lblD = createNuclideSprite(2, 1, 'D', '(Đơteri)', '#7dd3fc', 'rgba(12,74,110,0.92)');
      lblD.position.set(0, 0.56, 0);
      this.s2D.add(lblD);

      this.s2T = new THREE.Group();
      this.s2T.add(createNucleonCluster(1, 2, 0.19));
      const lblT = createNuclideSprite(3, 1, 'T', '(Triti)', '#6ee7b7', 'rgba(6,78,59,0.92)');
      lblT.position.set(0, 0.60, 0);
      this.s2T.add(lblT);

      this.s2He = new THREE.Group();
      this.s2He.add(createNucleonCluster(2, 2, 0.21));
      const lblHe = createNuclideSprite(4, 2, 'He', '(Heli)', '#fca5a5', 'rgba(127,29,29,0.92)');
      lblHe.position.set(0, 0.68, 0);
      this.s2He.add(lblHe);

      this.s2n = new THREE.Group();
      this.s2n.add(createNucleonCluster(0, 1, 0.16));
      const lblN = createNuclideSprite(1, 0, 'n', '(Nơtron)', '#fde047', 'rgba(113,63,18,0.92)');
      lblN.position.set(0, -0.52, 0);
      this.s2n.add(lblN);

      this.s2Flash = new THREE.Mesh(
        new THREE.TorusGeometry(0.48, 0.045, 8, 32),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0 })
      );
      this.s2EnergyLbl = createWideBannerSprite(
        [{ text: '⚡ TỎA NĂNG LƯỢNG + 17,6 MeV', color: '#fde047', font: 'bold 30px system-ui, sans-serif' }],
        '#facc15',
        'rgba(113,63,18,0.92)',
        540
      );
      this.s2EnergyLbl.position.set(0, 1.45, 0);
      this.s2EnergyLbl.visible = false;

      // Chú thích màu nuclon ở dưới mặt bàn
      const legendNuc = createWideBannerSprite(
        [{ text: '● Đỏ: Proton (p)   ● Xanh: Nơtron (n)', color: '#e2e8f0', font: 'bold 28px system-ui, sans-serif' }],
        '#475569',
        'rgba(15,23,42,0.92)',
        560
      );
      legendNuc.position.set(0, -1.72, 0.2);

      g2.add(this.s2D, this.s2T, this.s2He, this.s2n, this.s2Flash, this.s2EnergyLbl, legendNuc);

      // ── CẢNH 3: 4 ĐỊNH LUẬT BẢO TOÀN TRONG PHẢN ỨNG HẠT NHÂN ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -2.15 }));

      // Phản ứng mẫu cố định: ²₁D + ³₁T → ⁴₂He + ¹₀n (+17,6 MeV) chia 2 vế TRƯỚC | SAU
      const lblBefore = createWideBannerSprite(
        [{ text: 'TRƯỚC (ΣZ = 2, ΣA = 5)', color: '#bae6fd', font: 'bold 26px system-ui, sans-serif' }],
        '#0284c7',
        'rgba(12,74,110,0.9)',
        390
      );
      lblBefore.position.set(-1.35, 1.38, 0);

      const lblAfter = createWideBannerSprite(
        [{ text: 'SAU (ΣZ = 2, ΣA = 5)', color: '#6ee7b7', font: 'bold 26px system-ui, sans-serif' }],
        '#059669',
        'rgba(6,78,59,0.9)',
        390
      );
      lblAfter.position.set(1.25, 1.38, 0);

      // Hạt bên TRÁI (Trước phản ứng): ²₁D và ³₁T
      this.s3D = new THREE.Group();
      this.s3D.add(createNucleonCluster(1, 1, 0.16));
      const s3LblD = createNuclideSprite(2, 1, 'D', '(Z=1, A=2)', '#7dd3fc', 'rgba(12,74,110,0.92)');
      s3LblD.position.set(0, 0.56, 0);
      this.s3D.add(s3LblD);
      this.s3D.position.set(-2.35, 0.35, 0);

      this.s3T = new THREE.Group();
      this.s3T.add(createNucleonCluster(1, 2, 0.16));
      const s3LblT = createNuclideSprite(3, 1, 'T', '(Z=1, A=3)', '#6ee7b7', 'rgba(6,78,59,0.92)');
      s3LblT.position.set(0, -0.58, 0);
      this.s3T.add(s3LblT);
      this.s3T.position.set(-1.35, -0.55, 0);

      // Mũi tên chuyển tiếp trung tâm →
      this.s3MidArrow = this.createArrow3D(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-0.48, -0.05, 0), 0.96, 0x38bdf8, null, 0.045);

      // Hạt bên PHẢI (Sau phản ứng): ⁴₂He và ¹₀n
      this.s3He = new THREE.Group();
      this.s3He.add(createNucleonCluster(2, 2, 0.17));
      const s3LblHe = createNuclideSprite(4, 2, 'He', '(Z=2, A=4)', '#fca5a5', 'rgba(127,29,29,0.92)');
      s3LblHe.position.set(0, 0.58, 0);
      this.s3He.add(s3LblHe);
      this.s3He.position.set(1.45, 0.38, 0);

      this.s3n = new THREE.Group();
      this.s3n.add(createNucleonCluster(0, 1, 0.15));
      const s3LblN = createNuclideSprite(1, 0, 'n', '(Z=0, A=1)', '#fde047', 'rgba(113,63,18,0.92)');
      s3LblN.position.set(0, 0.52, 0);
      this.s3n.add(s3LblN);
      this.s3n.position.set(2.35, -0.55, 0);

      // Nhóm vectơ động lượng p (hiện nổi bật nhất khi chọn Định luật 3: Bảo toàn Động lượng)
      this.s3VectorGroup = new THREE.Group();
      const vD = this.createArrow3D(new THREE.Vector3(1, -0.15, 0), new THREE.Vector3(-2.35, 0.35, 0), 0.78, 0x38bdf8, 'p(D)', 0.028);
      const vT = this.createArrow3D(new THREE.Vector3(0.8, 0.45, 0), new THREE.Vector3(-1.35, -0.55, 0), 0.58, 0x10b981, 'p(T)', 0.028);
      const vHe = this.createArrow3D(new THREE.Vector3(0.85, 0.48, 0), new THREE.Vector3(1.45, 0.38, 0), 0.85, 0xef4444, 'p(He)', 0.032);
      const vN = this.createArrow3D(new THREE.Vector3(0.95, -0.45, 0), new THREE.Vector3(2.35, -0.55, 0), 1.05, 0xfacc15, 'p(n)', 0.032);
      this.s3VectorGroup.add(vD, vT, vHe, vN);

      g3.add(lblBefore, lblAfter, this.s3D, this.s3T, this.s3MidArrow, this.s3He, this.s3n, this.s3VectorGroup);
      this.syncConservationScene();
    }

    syncConservationScene() {
      const g3 = this.sceneGroups[2];
      if (!g3) return;
      if (this.s3LawBanner) {
        g3.remove(this.s3LawBanner);
        this.s3LawBanner.material.map.dispose();
        this.s3LawBanner.material.dispose();
      }
      const law = CONSERVATION_LAWS[this.lawIdx] || CONSERVATION_LAWS[0];
      const borderCol = law.id === 'charge' ? '#f87171' : (law.id === 'massnum' ? '#fbbf24' : (law.id === 'momentum' ? '#38bdf8' : '#34d399'));
      this.s3LawBanner = createWideBannerSprite(law.bannerLines, borderCol, 'rgba(15,23,42,0.95)', 780);
      this.s3LawBanner.position.set(0.15, -1.78, 0.25);
      g3.add(this.s3LawBanner);

      if (this.s3VectorGroup) {
        this.s3VectorGroup.visible = (law.id === 'momentum' || law.id === 'energy');
      }
      this.drawConservationPlot();
    }

    drawConservationPlot() {
      if (this.currentSceneIdx !== 2) return;
      const law = CONSERVATION_LAWS[this.lawIdx] || CONSERVATION_LAWS[0];
      this.showPlot((ctx, w, h) => {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        if (law.id === 'charge' || law.id === 'massnum') {
          const isZ = law.id === 'charge';
          const title = isZ ? 'ΣZ: 2 = 2' : 'ΣA: 5 = 5';
          const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'Vế', isZ ? 'Z' : 'A', title);
          const colA = isZ ? '#ef4444' : '#38bdf8';
          const colB = isZ ? '#f59e0b' : '#10b981';
          const v1 = isZ ? 1 : 2, v2 = isZ ? 1 : 3;
          const v3 = isZ ? 2 : 4, v4 = isZ ? 0 : 1;
          const maxV = isZ ? 2.4 : 6.0;
          const barW = plotW * 0.22;

          // Cột Trước phản ứng (xếp chồng 2 phần)
          const h1 = (v1 / maxV) * plotH * 0.85;
          const h2 = (v2 / maxV) * plotH * 0.85;
          const xBefore = padL + plotW * 0.20;
          ctx.fillStyle = colA;
          ctx.fillRect(xBefore, padT + plotH - h1, barW, h1);
          ctx.fillStyle = colB;
          ctx.fillRect(xBefore, padT + plotH - h1 - h2, barW, h2);

          // Cột Sau phản ứng (xếp chồng 2 phần)
          const h3 = (v3 / maxV) * plotH * 0.85;
          const h4 = (v4 / maxV) * plotH * 0.85;
          const xAfter = padL + plotW * 0.60;
          ctx.fillStyle = colA;
          ctx.fillRect(xAfter, padT + plotH - h3, barW, h3);
          ctx.fillStyle = colB;
          ctx.fillRect(xAfter, padT + plotH - h3 - h4, barW, h4);

          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 13px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`Trước=${v1 + v2}`, xBefore + barW / 2, padT + plotH - h1 - h2 - 6);
          ctx.fillText(`Sau=${v3 + v4}`, xAfter + barW / 2, padT + plotH - h3 - h4 - 6);
        } else if (law.id === 'momentum') {
          const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, '', 'p', 'p_trước = p(He)+p(n)');
          const ox = padL + 14, oy = padT + plotH * 0.60;
          const drawVec = (x0, y0, dx, dy, col, lbl, lx, ly) => {
            ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + dx, y0 + dy); ctx.stroke();
            ctx.font = 'bold 13px system-ui, sans-serif';
            ctx.fillText(lbl, x0 + lx, y0 + ly);
          };
          drawVec(ox, oy, plotW * 0.72, 0, '#38bdf8', 'p_trước', plotW * 0.28, 18);
          drawVec(ox, oy, plotW * 0.28, -plotH * 0.30, '#ef4444', 'p(He)', plotW * 0.02, -plotH * 0.30);
          drawVec(ox + plotW * 0.28, oy - plotH * 0.30, plotW * 0.44, plotH * 0.30, '#facc15', 'p(n)', plotW * 0.48, -plotH * 0.16);
        } else {
          const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'Vế', 'E', 'ΔE = +17,6 MeV');
          const barW = plotW * 0.24;
          const xB = padL + plotW * 0.18, xA = padL + plotW * 0.58;
          const totalH = plotH * 0.84;
          const kBefore = totalH * 0.06;
          const kAfter = totalH * 0.26;
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(xB, padT + plotH - (totalH - kBefore), barW, totalH - kBefore);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(xB, padT + plotH - totalH, barW, kBefore);

          ctx.fillStyle = '#10b981';
          ctx.fillRect(xA, padT + plotH - (totalH - kAfter), barW, totalH - kAfter);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(xA, padT + plotH - totalH, barW, kAfter);

          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 12.5px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('m_tr·c²+K', xB + barW / 2, padT + plotH - totalH - 6);
          ctx.fillText('m_s·c²+K+ΔE', xA + barW / 2, padT + plotH - totalH - 6);
        }
      });
    }

    syncS1Visibility() {
      if (this.s1SingleGrp) this.s1SingleGrp.visible = (this.s1Mode === 'single');
      if (this.s1ReactorGrp) this.s1ReactorGrp.visible = (this.s1Mode === 'reactor');
    }

    updateReactorRods() {
      const yRod = 3.25 - (this.rodDepth / 100) * 3.1;
      this.reactorRods.forEach((rod) => {
        rod.position.set(rod.userData.x, yRod, 0);
      });
    }

    _spawnNeutron(pos, dir) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      m.position.copy(pos);
      this.s1ReactorGrp.add(m);
      this.reactorNeutrons.push({ mesh: m, pos: pos.clone(), vel: dir.clone().normalize().multiplyScalar(2.4), life: 4.5 });
    }

    triggerChainStart() {
      this.reactorNeutrons.forEach((n) => this.s1ReactorGrp.remove(n.mesh));
      this.reactorNeutrons = [];
      this.fissionCount = 0;
      this.powerHistory = [];
      this.reactorNuclei.forEach((u) => {
        u.visible = true;
        u.userData.intact = true;
        u.material.color.setHex(0xf59e0b);
        u.scale.setScalar(1);
      });
      this._spawnNeutron(new THREE.Vector3(-2.5, 0.40, 0), new THREE.Vector3(1, 0, 0));
      this._spawnNeutron(new THREE.Vector3(-2.5, -0.35, 0), new THREE.Vector3(1, 0.08, 0));
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Phân hạch hạt nhân');
        c1.appendChild(this.makeVLXTActionBtn(
          this.s1Mode === 'reactor' ? '🏭 Lò phản ứng (Đổi 1 hạt nhân)' : '⚛️ 1 hạt nhân (Đổi Lò dây chuyền)',
          () => {
            this.s1Mode = this.s1Mode === 'reactor' ? 'single' : 'reactor';
            this.syncS1Visibility();
            this.refreshControls();
            this.updateLegend();
          }
        ));
        if (this.s1Mode === 'reactor') {
          c1.appendChild(this.makeVLXTStepperSlider('Thanh điều khiển Bo/Cd', 0, 100, 10, this.rodDepth, ' %', (v) => {
            this.rodDepth = v;
            this.updateReactorRods();
            this.updateLegend();
          }));
          c1.appendChild(this.makeVLXTActionBtn('⚡ Nạp mới & Bắn nơtron', () => {
            this.triggerChainStart();
            this.updateLegend();
          }));
          this.drawFissionPlot();
        } else {
          this.hidePlot();
        }
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Điều kiện nhiệt hạch D + T');
        c1.appendChild(this.makeVLXTStepperSlider('Nhiệt độ Plasma', 20, 150, 10, this.plasmaTempMK, ' tr.K', (v) => {
          this.plasmaTempMK = v;
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.hidePlot();
      } else {
        const c1 = this.makeVLXTCard('Kiểm chứng 4 Định luật');
        CONSERVATION_LAWS.forEach((law, idx) => {
          c1.appendChild(this.makeVLXTActionBtn(law.btnLabel, () => {
            this.lawIdx = idx;
            this.syncConservationScene();
            this.refreshControls();
            this.updateLegend();
          }, this.lawIdx === idx));
        });
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Chạy tiếp' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.drawConservationPlot();
      }
    }

    drawFissionPlot() {
      if (this.currentSceneIdx !== 0 || this.s1Mode !== 'reactor') return;
      this.showPlot((ctx, w, h) => {
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 't', 'Phân hạch', `Đã tách ${this.fissionCount}/16`);
        const arr = this.powerHistory;
        if (arr.length < 2) return;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < arr.length; i++) {
          const x = padL + (i / (arr.length - 1)) * plotW;
          const y = padT + plotH - (arr[i] / 16) * plotH * 0.9;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }

    onResetAll() {
      this.s1Mode = 'reactor';
      this.rodDepth = 35;
      this.plasmaTempMK = 110;
      this.lawIdx = 0;
      this.isPaused = false;
      this.updateReactorRods();
      this.triggerChainStart();
      this.syncS1Visibility();
      this.syncConservationScene();
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      const u235 = nucHtml(235, 92, 'U');
      if (this.currentSceneIdx === 0) {
        if (this.s1Mode === 'reactor') {
          const regime = this.rodDepth >= 60 ? 'k &lt; 1 (Tắt dần)' : (this.rodDepth <= 20 ? 'k &gt; 1 (Vượt hạn)' : 'k ≈ 1 (Ổn định)');
          return `<strong style="color:#f59e0b">LÒ PHẢN ỨNG ${u235} + CHẤT LÀM CHẬM + THANH Bo/Cd</strong>
            <div>• Độ cắm thanh Bo/Cd: <b>${this.rodDepth}%</b> (<b>${regime}</b>) | Phân hạch: <b style="color:#34d399">${this.fissionCount}/16</b></div>`;
        }
        return `<strong style="color:#f59e0b">PHÂN HẠCH: ${nucHtml(1, 0, 'n')} + ${u235} → ${nucHtml(141, 56, 'Ba')} + ${nucHtml(92, 36, 'Kr')} + 3${nucHtml(1, 0, 'n')}</strong>
          <div>• Hấp thụ nơtron chậm tạo ${nucHtml(236, 92, 'U')}* không bền rồi tách 2 mảnh + tỏa ~200 MeV</div>`;
      }
      if (this.currentSceneIdx === 1) {
        const fused = this.plasmaTempMK >= 80;
        return `<strong style="color:#34d399">NHIỆT HẠCH: ${nucHtml(2, 1, 'D')} + ${nucHtml(3, 1, 'T')} → ${nucHtml(4, 2, 'He')} + ${nucHtml(1, 0, 'n')} + 17,6 MeV</strong>
          <div>• Nhiệt độ T = <b>${this.plasmaTempMK} triệu K</b> → <b style="color:${fused ? '#34d399' : '#f87171'}">${fused ? 'ĐỦ vượt rào Coulomb → Tổng hợp thành ' + nucHtml(4, 2, 'He') + ' + ' + nucHtml(1, 0, 'n') + '!' : 'Chưa đủ nhiệt độ (&lt; 80 triệu K) → Đẩy nhau!'}</b></div>`;
      }
      const law = CONSERVATION_LAWS[this.lawIdx] || CONSERVATION_LAWS[0];
      return `<strong style="color:#38bdf8">${law.shortTitle}</strong>
        <div>• Phản ứng: ${nucHtml(2, 1, 'D')} + ${nucHtml(3, 1, 'T')} → ${nucHtml(4, 2, 'He')} + ${nucHtml(1, 0, 'n')} + 17,6 MeV</div>
        <div>${law.hudDesc}</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        if (this.s1Mode === 'single') {
          this.singlePhase = (this.singlePhase + dt * 0.35) % 1;
          const p = this.singlePhase;
          if (p < 0.30) {
            const u = p / 0.30;
            this.s1Neutron.visible = true; this.s1Neutron.position.set(-2.6 + u * 2.3, 0, 0);
            this.s1U.visible = true; this.s1U.scale.setScalar(1);
            this.s1FragA.visible = this.s1FragB.visible = false;
            this.s1SecNeutrons.forEach(sn => { sn.visible = false; });
          } else if (p < 0.46) {
            this.s1Neutron.visible = false;
            this.s1U.visible = true;
            this.s1U.scale.set(1.22, 0.85, 0.85);
            this.s1FragA.visible = this.s1FragB.visible = false;
          } else {
            const u = (p - 0.46) / 0.54;
            this.s1U.visible = false;
            this.s1FragA.visible = this.s1FragB.visible = true;
            this.s1FragA.position.set(u * 1.4, u * 1.1, 0);
            this.s1FragB.position.set(u * 1.2, -u * 1.2, 0);
            [[-0.3, 1.3], [1.4, 0.1], [0.5, -1.3]].forEach(([vx, vy], i) => {
              const sn = this.s1SecNeutrons[i];
              sn.visible = true;
              sn.position.set(u * vx * 2.0, u * vy * 1.5, 0);
            });
          }
        } else {
          for (let i = this.reactorNeutrons.length - 1; i >= 0; i--) {
            const n = this.reactorNeutrons[i];
            n.life -= dt;
            n.pos.addScaledVector(n.vel, dt);
            n.mesh.position.copy(n.pos);

            let absorbed = false;
            for (const rod of this.reactorRods) {
              if (Math.abs(n.pos.x - rod.position.x) < 0.14 && n.pos.y >= rod.position.y - 1.55 && n.pos.y <= rod.position.y + 1.55) {
                absorbed = true;
                break;
              }
            }
            if (!absorbed) {
              for (const u of this.reactorNuclei) {
                if (u.userData.intact && n.pos.distanceTo(u.position) < 0.34) {
                  u.userData.intact = false;
                  u.material.color.setHex(0x10b981);
                  u.scale.setScalar(0.62);
                  this.fissionCount++;
                  this.updateLegend();
                  [-0.45, 0.35].forEach((angOff) => {
                    const baseAng = Math.atan2(n.vel.y, n.vel.x) + angOff + (Math.random() - 0.5) * 0.5;
                    this._spawnNeutron(u.position, new THREE.Vector3(Math.cos(baseAng), Math.sin(baseAng), 0));
                  });
                  absorbed = true;
                  break;
                }
              }
            }
            if (absorbed || n.life <= 0 || Math.abs(n.pos.x) > 2.8 || Math.abs(n.pos.y) > 2.0) {
              this.s1ReactorGrp.remove(n.mesh);
              this.reactorNeutrons.splice(i, 1);
            }
          }
          if (this.powerHistory.length === 0 || Math.floor(this.time * 4) > Math.floor((this.time - dt) * 4)) {
            this.powerHistory.push(this.fissionCount);
            if (this.powerHistory.length > 60) this.powerHistory.shift();
          }
          this.drawFissionPlot();
        }
      } else if (this.currentSceneIdx === 1) {
        this.s2Phase = (this.s2Phase + dt * 0.36) % 1;
        const p = this.s2Phase;
        const canFuse = this.plasmaTempMK >= 80;
        if (p < 0.42) {
          const u = p / 0.42;
          const stopDist = canFuse ? 0.18 : 0.72;
          this.s2D.visible = this.s2T.visible = true;
          this.s2He.visible = this.s2n.visible = false;
          this.s2EnergyLbl.visible = false;
          this.s2Flash.material.opacity = 0;
          this.s2D.position.set(-2.05 + u * (2.05 - stopDist), 0, 0);
          this.s2T.position.set(2.05 - u * (2.05 - stopDist), 0, 0);
        } else if (canFuse) {
          const u = (p - 0.42) / 0.58;
          this.s2D.visible = this.s2T.visible = false;
          this.s2He.visible = this.s2n.visible = true;
          this.s2EnergyLbl.visible = (u < 0.85);
          this.s2He.position.set(-0.48 - u * 1.15, u * 0.25, 0);
          this.s2n.position.set(0.48 + u * 1.75, -u * 0.28, 0);
          this.s2Flash.scale.setScalar(1 + u * 2.8);
          this.s2Flash.material.opacity = Math.max(0, (1 - u) * 0.85);
        } else {
          const u = (p - 0.42) / 0.58;
          this.s2D.visible = this.s2T.visible = true;
          this.s2He.visible = this.s2n.visible = false;
          this.s2EnergyLbl.visible = false;
          this.s2Flash.material.opacity = 0;
          this.s2D.position.set(-0.72 - u * 1.35, u * 0.45, 0);
          this.s2T.position.set(0.72 + u * 1.35, -u * 0.45, 0);
        }
      } else {
        this.s3Phase += dt * 1.8;
        const bob = Math.sin(this.s3Phase) * 0.08;
        this.s3D.position.y = 0.35 + bob;
        this.s3T.position.y = -0.55 - bob;
        this.s3He.position.y = 0.38 - bob;
        this.s3n.position.y = -0.55 + bob;
      }
    }
  }

  return SimB33PhanUngHN;
});
