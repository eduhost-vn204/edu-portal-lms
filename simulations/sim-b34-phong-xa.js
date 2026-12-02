/**
 * MÔ HÌNH 3D VLXT LAB STUDIO — BÀI 34: HIỆN TƯỢNG PHÓNG XẠ (α, β⁻, β⁺, γ)
 * Mã bài: Bdc35c4bbe803
 *   1. Lệch tia α, β⁺ (electron dương), β⁻ (electron âm), γ nằm ngang trong Điện trường E và Từ trường B
 *   2. Khả năng đâm xuyên qua Giấy, Nhôm (Al), Chì (Pb) + Đầu dò Geiger + ký hiệu từng tia rõ ràng
 *   3. Cơ chế phân rã α, β⁻, β⁺, γ kèm nhãn nguyên tố xếp tầng trên từng hạt nhân mẹ/con/tia
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SimB34PhongXa = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const nucHtml = (A, Z, sym) =>
    `<span style="display:inline-flex;align-items:center;vertical-align:middle;line-height:1"><span style="display:inline-flex;flex-direction:column;font-size:0.74em;line-height:0.95;text-align:right;margin-right:2px"><span>${A}</span><span>${Z}</span></span><span>${sym}</span></span>`;

  /** Tạo Sprite nhãn hạt nhân có A trên, Z dưới + mô tả cỡ chữ to sắc nét */
  function createNuclideSprite(A, Z, sym, subText = '', color = '#f8fafc', bgColor = 'rgba(15,23,42,0.92)') {
    const mCvs = document.createElement('canvas');
    const mCtx = mCvs.getContext('2d');
    mCtx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    const wA = A !== '' ? mCtx.measureText(String(A)).width : 0;
    const wZ = Z !== '' ? mCtx.measureText(String(Z)).width : 0;
    const stackW = Math.max(wA, wZ);
    mCtx.font = 'bold 44px system-ui, -apple-system, sans-serif';
    const wSym = mCtx.measureText(sym).width;
    mCtx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    const wSub = subText ? mCtx.measureText(' ' + subText).width : 0;

    const totalW = (stackW > 0 ? stackW + 6 : 0) + wSym + wSub;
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

    if (stackW > 0) {
      ctx.textAlign = 'right';
      ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(A), cx + stackW, 40);
      ctx.fillText(String(Z), cx + stackW, 74);
    }

    const symX = cx + (stackW > 0 ? stackW + 6 : 0);
    ctx.textAlign = 'left';
    ctx.font = 'bold 44px system-ui, -apple-system, sans-serif';
    ctx.fillText(sym, symX, 56);

    if (subText) {
      ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(' ' + subText, symX + wSym, 57);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    const h = 0.50;
    sp.scale.set(h * (widthPx / heightPx), h, 1);
    return sp;
  }

  /** Tạo Sprite văn bản ngang đo tự động cỡ chữ to sắc nét */
  function createRaySprite(text, color = '#f8fafc', bgColor = 'rgba(15,23,42,0.92)') {
    const mCvs = document.createElement('canvas');
    const mCtx = mCvs.getContext('2d');
    mCtx.font = 'bold 38px system-ui, -apple-system, sans-serif';
    const tw = mCtx.measureText(String(text)).width;

    const widthPx = Math.max(240, Math.ceil(tw + 56));
    const heightPx = 96;
    const canvas = document.createElement('canvas');
    canvas.width = widthPx;
    canvas.height = heightPx;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bgColor;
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
    ctx.font = 'bold 38px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(text), widthPx / 2, 48);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    const h = 0.46;
    sp.scale.set(h * (widthPx / heightPx), h, 1);
    return sp;
  }

  /** Cụm hạt nhân nhiều nuclon (proton đỏ, neutron xanh) */
  function createNucleusShell(protons, neutrons, rCore = 0.56) {
    const grp = new THREE.Group();
    const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32 });
    const nMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.34 });
    const total = 14;
    const nRed = Math.max(4, Math.round((protons / Math.max(1, protons + neutrons)) * total));
    for (let i = 0; i < total; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / total);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const rad = rCore * 0.52;
      const s = new THREE.Mesh(new THREE.SphereGeometry(rCore * 0.34, 12, 12), i < nRed ? pMat : nMat);
      s.position.set(
        rad * Math.sin(phi) * Math.cos(theta),
        rad * Math.cos(phi),
        rad * Math.sin(phi) * Math.sin(theta)
      );
      grp.add(s);
    }
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(rCore, 24, 24),
      new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.16, roughness: 0.25, depthWrite: false })
    );
    grp.add(halo);
    return grp;
  }

  const DECAY_MODES = [
    {
      id: 'alpha',
      label: 'Phóng xạ α (⁴₂He)',
      pColor: 0xef4444,
      parent: { A: 238, Z: 92, sym: 'U', tag: '(Mẹ)', p: 92, n: 146 },
      daughter: { A: 234, Z: 90, sym: 'Th', tag: '(Con)', p: 90, n: 144 },
      emit: { A: 4, Z: 2, sym: 'He', tag: '(Tia α)', col: '#fca5a5', bg: 'rgba(127,29,29,0.92)' },
      eqHtml: () => `${nucHtml(238, 92, 'U')} → ${nucHtml(234, 90, 'Th')} + ${nucHtml(4, 2, 'He')}`,
      desc: 'Phát hạt α (⁴₂He gồm 2p + 2n): Z giảm 2, A giảm 4'
    },
    {
      id: 'beta-',
      label: 'Phóng xạ β⁻ (Electron âm)',
      pColor: 0x38bdf8,
      parent: { A: 14, Z: 6, sym: 'C', tag: '(Mẹ)', p: 6, n: 8 },
      daughter: { A: 14, Z: 7, sym: 'N', tag: '(Con)', p: 7, n: 7 },
      emit: { A: 0, Z: -1, sym: 'e', tag: '(Tia β⁻)', col: '#7dd3fc', bg: 'rgba(12,74,110,0.92)' },
      eqHtml: () => `${nucHtml(14, 6, 'C')} → ${nucHtml(14, 7, 'N')} + ${nucHtml(0, -1, 'e')} + ν̃`,
      desc: 'Biến 1 n → 1 p + e⁻ + ν̃ (Electron âm β⁻): Z tăng 1, A không đổi'
    },
    {
      id: 'beta+',
      label: 'Phóng xạ β⁺ (Electron dương)',
      pColor: 0xf472b6,
      parent: { A: 11, Z: 6, sym: 'C', tag: '(Mẹ)', p: 6, n: 5 },
      daughter: { A: 11, Z: 5, sym: 'B', tag: '(Con)', p: 5, n: 6 },
      emit: { A: 0, Z: '+1', sym: 'e', tag: '(Tia β⁺)', col: '#f9a8d4', bg: 'rgba(131,24,67,0.92)' },
      eqHtml: () => `${nucHtml(11, 6, 'C')} → ${nucHtml(11, 5, 'B')} + ${nucHtml(0, '+1', 'e')} + ν`,
      desc: 'Biến 1 p → 1 n + e⁺ + ν (Electron dương β⁺ / Pozitron): Z giảm 1, A không đổi'
    },
    {
      id: 'gamma',
      label: 'Phóng xạ γ (Photon)',
      pColor: 0xfbbf24,
      parent: { A: 60, Z: 28, sym: 'Ni*', tag: '(Kích thích)', p: 28, n: 32 },
      daughter: { A: 60, Z: 28, sym: 'Ni', tag: '(Bền hơn)', p: 28, n: 32 },
      emit: { A: '', Z: '', sym: 'γ', tag: '(Photon)', col: '#fde047', bg: 'rgba(113,63,18,0.92)' },
      eqHtml: () => `${nucHtml(60, 28, 'Ni')}* → ${nucHtml(60, 28, 'Ni')} + γ`,
      desc: 'Phát sóng điện từ năng lượng cao (Photon γ): Z và A giữ nguyên'
    }
  ];

  class SimB34PhongXa extends window.VLXTSimBase3D {
    constructor(container, options = {}) {
      super(container, Object.assign({ autoInit: false, usePhetUI: true }, options));
      // Cảnh 1: NẰM NGANG (Nguồn Px trái → Màn huỳnh quang phải)
      this.fieldMode = 'electric'; // 'electric' | 'magnetic'
      this.fieldPct = 80; // 0..100%
      this.polarityFlipped = false;
      this.s1RayLines = [];
      this.s1RayLabels = [];
      this.s1Dots = [];
      this.s1EGroup = null;
      this.s1BGroup = null;
      this.s1PlateTop = null;
      this.s1PlateBot = null;
      this.s1LblTopNeg = null;
      this.s1LblTopPos = null;
      this.s1LblBotPos = null;
      this.s1LblBotNeg = null;
      this.s1BInSprites = [];
      this.s1BOutSprites = [];

      // Cảnh 2: Đâm xuyên (Giấy / Nhôm / Chì)
      this.usePaper = true;
      this.useAl = true;
      this.useLead = true;
      this.s2Barriers = {};
      this.s2Dots = [];
      this.s2Beams = [];

      // Cảnh 3: Cơ chế phân rã kèm nhãn nguyên tố
      this.decayIdx = 0;
      this.s3Parent = null;
      this.s3Daughter = null;
      this.s3Emit = null;
      this.s3Wave = null;
      this.s3LabelsGrp = null;

      this.init();
    }

    getSceneConfigs() {
      return [
        { id: 'deflection', label: '1. Lệch trong Điện/Từ trường', cameraPos: [0.2, 1.45, 7.8], cameraTarget: [0.15, 0, 0] },
        { id: 'penetration', label: '2. Đâm xuyên (Giấy/Nhôm/Chì)', cameraPos: [0.25, 1.9, 8.9], cameraTarget: [0.15, -0.15, 0] },
        { id: 'nuclear-decay', label: '3. Cơ chế α, β⁻, β⁺, γ', cameraPos: [0.35, 1.75, 6.6], cameraTarget: [0.2, 0.1, 0] }
      ];
    }

    buildScenes() {
      // ── CẢNH 1: BỐ TRÍ NẰM NGANG (NGUỒN BÊN TRÁI → TỤ ĐIỆN / TỪ TRƯỜNG → MÀN BÊN PHẢI) ──
      const g1 = this.sceneGroups[0];
      g1.add(this.createLabBenchGrid3D({ y: -2.25 }));

      // Khối chì chuẩn trực Nguồn phóng xạ bên trái (x = -2.75)
      const leadBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.92, 0.86),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 })
      );
      leadBox.position.set(-2.75, 0, 0);
      const lblSrc = createRaySprite('Nguồn Px', '#fde68a', 'rgba(120,53,15,0.92)');
      lblSrc.position.set(-2.75, -0.82, 0.25);
      g1.add(leadBox, lblSrc);

      // Màn huỳnh quang thẳng đứng bên phải (x = +1.95 để thoáng hẳn so với bảng điều khiển bên phải)
      const screenMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 3.25, 1.35),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45, metalness: 0.25 })
      );
      screenMesh.position.set(1.95, 0, 0);
      const lblScreen = createRaySprite('Màn huỳnh quang', '#a7f3d0', 'rgba(6,78,59,0.92)');
      lblScreen.position.set(1.75, 1.95, 0);
      g1.add(screenMesh, lblScreen);

      // Nhóm Điện trường E: Hai bản tụ NẰM NGANG trên/dưới
      this.s1EGroup = new THREE.Group();
      this.s1PlateTop = new THREE.Mesh(
        new THREE.BoxGeometry(2.75, 0.14, 1.28),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 })
      );
      this.s1PlateTop.position.set(-0.25, 1.62, 0);
      this.s1PlateBot = new THREE.Mesh(
        new THREE.BoxGeometry(2.75, 0.14, 1.28),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
      );
      this.s1PlateBot.position.set(-0.25, -1.62, 0);

      this.s1LblTopNeg = createRaySprite('Bản Âm (−)', '#bfdbfe', 'rgba(30,58,138,0.92)');
      this.s1LblTopNeg.position.set(-0.25, 2.05, 0);
      this.s1LblTopPos = createRaySprite('Bản Dương (+)', '#fecaca', 'rgba(127,29,29,0.92)');
      this.s1LblTopPos.position.set(-0.25, 2.05, 0);

      this.s1LblBotPos = createRaySprite('Bản Dương (+)', '#fecaca', 'rgba(127,29,29,0.92)');
      this.s1LblBotPos.position.set(-0.25, -2.05, 0);
      this.s1LblBotNeg = createRaySprite('Bản Âm (−)', '#bfdbfe', 'rgba(30,58,138,0.92)');
      this.s1LblBotNeg.position.set(-0.25, -2.05, 0);

      this.s1EGroup.add(
        this.s1PlateTop, this.s1PlateBot,
        this.s1LblTopNeg, this.s1LblTopPos,
        this.s1LblBotPos, this.s1LblBotNeg
      );
      g1.add(this.s1EGroup);

      // Nhóm Từ trường B (vùng chữ nhật nằm ngang giữa hai bản, vuông góc mặt phẳng màn hình)
      this.s1BGroup = new THREE.Group();
      const bZone = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 3.1, 0.65),
        new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.11, roughness: 0.3, depthWrite: false })
      );
      bZone.position.set(-0.25, 0, -0.2);
      this.s1BGroup.add(bZone);
      for (let bx = -1.15; bx <= 0.65; bx += 0.9) {
        for (let by = -0.95; by <= 0.95; by += 0.95) {
          const spIn = this.createLabelSprite('⊗ B', '#7dd3fc', 'rgba(12,74,110,0.85)');
          spIn.position.set(bx, by, -0.25);
          const spOut = this.createLabelSprite('⊙ B', '#7dd3fc', 'rgba(12,74,110,0.85)');
          spOut.position.set(bx, by, -0.25);
          this.s1BGroup.add(spIn, spOut);
          this.s1BInSprites.push(spIn);
          this.s1BOutSprites.push(spOut);
        }
      }
      g1.add(this.s1BGroup);

      // 4 Chùm tia phân biệt rõ: β⁺ (e dương), α (+2e), γ (0), β⁻ (e âm)
      const specs = [
        { id: 'beta+', label: 'β⁺ (e⁺ dương)', color: 0xf472b6, textCol: '#f9a8d4', bgCol: 'rgba(131,24,67,0.92)', eBend: 1.26, bBend: 1.28 },
        { id: 'alpha', label: 'α (⁴₂He)', color: 0xef4444, textCol: '#fca5a5', bgCol: 'rgba(127,29,29,0.92)', eBend: 0.54, bBend: 0.56 },
        { id: 'gamma', label: 'γ (Photon)', color: 0xfbbf24, textCol: '#fde047', bgCol: 'rgba(113,63,18,0.92)', eBend: 0.00, bBend: 0.00 },
        { id: 'beta-', label: 'β⁻ (e⁻ âm)', color: 0x38bdf8, textCol: '#7dd3fc', bgCol: 'rgba(12,74,110,0.92)', eBend: -1.20, bBend: -1.22 }
      ];
      specs.forEach((sp) => {
        const line = new THREE.Line(
          new THREE.BufferGeometry(),
          new THREE.LineBasicMaterial({ color: sp.color })
        );
        const rayLbl = createRaySprite(sp.label, sp.textCol, sp.bgCol);
        g1.add(line, rayLbl);
        this.s1RayLines.push({ line, spec: sp, rayLbl });

        for (let d = 0; d < 8; d++) {
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.062, 8, 8),
            new THREE.MeshBasicMaterial({ color: sp.color })
          );
          dot.userData = { spec: sp, phase: d / 8 };
          g1.add(dot);
          this.s1Dots.push(dot);
        }
      });
      this.syncFieldVisual();

      // ── CẢNH 2: ĐÂM XUYÊN (GIẤY / NHÔM / CHÌ) + GEIGER ──
      const g2 = this.sceneGroups[1];
      g2.add(this.createLabBenchGrid3D({ y: -2.45 }));

      const gun = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 2.35, 0.85),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65 })
      );
      gun.position.set(-2.95, -0.45, 0);
      const lblGun2 = createRaySprite('Nguồn Px', '#fde68a', 'rgba(120,53,15,0.92)');
      lblGun2.position.set(-2.95, -0.45, 0.55);
      g2.add(gun, lblGun2);

      const bDefs = [
        { key: 'paper', x: -0.82, ly: 1.04, w: 0.04, col: 0xf8fafc, lbl: 'Tờ giấy', lCol: '#f8fafc' },
        { key: 'al', x: 0.25, ly: 1.48, w: 0.14, col: 0x94a3b8, lbl: 'Nhôm (Al)', lCol: '#cbd5e1' },
        { key: 'lead', x: 1.32, ly: 1.04, w: 0.34, col: 0x475569, lbl: 'Chì (Pb)', lCol: '#fde68a' }
      ];
      bDefs.forEach((b) => {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(b.w, 2.45, 1.55),
          new THREE.MeshPhysicalMaterial({ color: b.col, transparent: true, opacity: b.key === 'paper' ? 0.90 : 0.72, roughness: 0.4 })
        );
        mesh.position.set(b.x, -0.45, 0);
        const lbl = createRaySprite(b.lbl, b.lCol, 'rgba(15,23,42,0.9)');
        lbl.position.set(b.x, b.ly, 0);
        g2.add(mesh, lbl);
        this.s2Barriers[b.key] = { mesh, lbl };
      });

      const geiger = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.26, 2.35, 16),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.5 })
      );
      geiger.position.set(2.35, -0.45, 0);
      const lblGeiger = createRaySprite('Đầu dò Geiger', '#a7f3d0', 'rgba(6,78,59,0.92)');
      lblGeiger.position.set(2.25, 1.48, 0);
      g2.add(geiger, lblGeiger);

      const beamRows = [
        { key: 'alpha', y: 0.42, color: 0xef4444, label: 'Tia α (⁴₂He)', tCol: '#fca5a5', bg: 'rgba(127,29,29,0.92)' },
        { key: 'beta', y: -0.45, color: 0x38bdf8, label: 'Tia β⁻/β⁺ (e⁻/e⁺)', tCol: '#7dd3fc', bg: 'rgba(12,74,110,0.92)' },
        { key: 'gamma', y: -1.32, color: 0xfbbf24, label: 'Tia γ (Photon)', tCol: '#fde047', bg: 'rgba(113,63,18,0.92)' }
      ];
      beamRows.forEach((br) => {
        const line = new THREE.Line(
          new THREE.BufferGeometry(),
          new THREE.LineBasicMaterial({ color: br.color })
        );
        const lbl = createRaySprite(br.label, br.tCol, br.bg);
        lbl.position.set(-1.80, br.y + 0.34, 0.2);
        g2.add(line, lbl);
        this.s2Beams.push({ key: br.key, y: br.y, line });

        for (let i = 0; i < 8; i++) {
          const d = new THREE.Mesh(
            new THREE.SphereGeometry(0.068, 8, 8),
            new THREE.MeshBasicMaterial({ color: br.color })
          );
          d.userData = { key: br.key, y: br.y, phase: i / 8 };
          g2.add(d);
          this.s2Dots.push(d);
        }
      });
      this.syncBarrierVisibility();

      // ── CẢNH 3: CƠ CHẾ PHÓNG XẠ α, β⁻, β⁺, γ (GẮN NHÃN NGUYÊN TỐ TRÊN TỪNG HẠT) ──
      const g3 = this.sceneGroups[2];
      g3.add(this.createLabBenchGrid3D({ y: -2.15 }));

      this.s3LabelsGrp = new THREE.Group();
      this.s3Wave = new THREE.Mesh(
        new THREE.TorusGeometry(0.6, 0.04, 8, 32),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0 })
      );
      g3.add(this.s3LabelsGrp, this.s3Wave);
      this.rebuildDecayActors();
    }

    rebuildDecayActors() {
      if (!this.s3LabelsGrp) return;
      while (this.s3LabelsGrp.children.length > 0) {
        this.s3LabelsGrp.remove(this.s3LabelsGrp.children[0]);
      }
      const m = DECAY_MODES[this.decayIdx] || DECAY_MODES[0];

      // Hạt nhân mẹ (trước khi phân rã)
      this.s3Parent = new THREE.Group();
      this.s3Parent.add(createNucleusShell(m.parent.p, m.parent.n, 0.62));
      const pLbl = createNuclideSprite(m.parent.A, m.parent.Z, m.parent.sym, m.parent.tag, '#fde68a', 'rgba(120,53,15,0.92)');
      pLbl.position.set(0, 0.98, 0);
      this.s3Parent.add(pLbl);

      // Hạt nhân con (sau khi phân rã)
      this.s3Daughter = new THREE.Group();
      this.s3Daughter.add(createNucleusShell(m.daughter.p, m.daughter.n, 0.58));
      const dLbl = createNuclideSprite(m.daughter.A, m.daughter.Z, m.daughter.sym, m.daughter.tag, '#6ee7b7', 'rgba(6,78,59,0.92)');
      dLbl.position.set(0, 0.94, 0);
      this.s3Daughter.add(dLbl);

      // Hạt phát ra (α / β⁻ / β⁺ / γ)
      this.s3Emit = new THREE.Group();
      if (m.id === 'alpha') {
        this.s3Emit.add(createNucleusShell(2, 2, 0.30));
      } else {
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(m.id === 'gamma' ? 0.16 : 0.20, 18, 18),
          new THREE.MeshStandardMaterial({ color: m.pColor, roughness: 0.25 })
        );
        this.s3Emit.add(dot);
      }
      const eLbl = createNuclideSprite(m.emit.A, m.emit.Z, m.emit.sym, m.emit.tag, m.emit.col, m.emit.bg);
      eLbl.position.set(0, 0.62, 0);
      this.s3Emit.add(eLbl);

      this.s3LabelsGrp.add(this.s3Parent, this.s3Daughter, this.s3Emit);
    }

    _evalRayPoint(spec, u) {
      const sign = this.polarityFlipped ? -1 : 1;
      const scale = this.fieldPct / 100;
      const x = -2.35 + u * 4.25; // nằm ngang từ Nguồn (-2.35) -> Màn (+1.90)
      const inField = Math.max(0, (u - 0.14) / 0.86);
      if (this.fieldMode === 'electric') {
        return new THREE.Vector3(x, (inField * inField) * spec.eBend * scale * sign, 0);
      }
      return new THREE.Vector3(x, Math.pow(inField, 1.8) * spec.bBend * scale * sign, 0);
    }

    syncFieldVisual() {
      const isE = this.fieldMode === 'electric';
      if (this.s1EGroup) this.s1EGroup.visible = isE;
      if (this.s1BGroup) this.s1BGroup.visible = !isE;

      if (this.s1PlateTop && this.s1PlateBot) {
        this.s1PlateTop.material.color.setHex(this.polarityFlipped ? 0xef4444 : 0x2563eb);
        this.s1PlateBot.material.color.setHex(this.polarityFlipped ? 0x2563eb : 0xef4444);
        this.s1LblTopNeg.visible = !this.polarityFlipped;
        this.s1LblTopPos.visible = this.polarityFlipped;
        this.s1LblBotPos.visible = !this.polarityFlipped;
        this.s1LblBotNeg.visible = this.polarityFlipped;
      }
      this.s1BInSprites.forEach((sp) => { sp.visible = !this.polarityFlipped; });
      this.s1BOutSprites.forEach((sp) => { sp.visible = this.polarityFlipped; });

      for (const r of this.s1RayLines) {
        const pts = [];
        for (let i = 0; i <= 32; i++) pts.push(this._evalRayPoint(r.spec, i / 32));
        r.line.geometry.setFromPoints(pts);
        const endPt = pts[pts.length - 1];
        if (r.rayLbl) {
          const yOff = r.spec.id === 'beta+' ? 0.22 : (r.spec.id === 'beta-' ? -0.22 : (r.spec.id === 'alpha' ? 0.14 : -0.14));
          r.rayLbl.position.set(endPt.x - 0.56, endPt.y + yOff, 0.25);
        }
      }
    }

    syncBarrierVisibility() {
      if (!this.s2Barriers.paper) return;
      this.s2Barriers.paper.mesh.visible = this.usePaper;
      this.s2Barriers.paper.lbl.visible = this.usePaper;
      this.s2Barriers.al.mesh.visible = this.useAl;
      this.s2Barriers.al.lbl.visible = this.useAl;
      this.s2Barriers.lead.mesh.visible = this.useLead;
      this.s2Barriers.lead.lbl.visible = this.useLead;

      const xStopAlpha = this.usePaper ? -0.84 : (this.useAl ? 0.18 : (this.useLead ? 1.15 : 2.25));
      const xStopBeta = this.useAl ? 0.18 : (this.useLead ? 1.15 : 2.25);
      const xStopGamma = 2.25;

      this.s2Beams.forEach((b) => {
        const xEnd = b.key === 'alpha' ? xStopAlpha : (b.key === 'beta' ? xStopBeta : xStopGamma);
        b.xEnd = xEnd;
        b.line.geometry.setFromPoints([
          new THREE.Vector3(-2.58, b.y, 0),
          new THREE.Vector3(xEnd, b.y, 0)
        ]);
        b.line.material.opacity = (b.key === 'gamma' && this.useLead) ? 0.35 : 0.95;
      });
      this.drawPenPlot();
    }

    drawPenPlot() {
      if (this.currentSceneIdx !== 1) return;
      this.showPlot((ctx, w, h) => {
        const iAlpha = (this.usePaper || this.useAl || this.useLead) ? 0 : 100;
        const iBeta = (this.useAl || this.useLead) ? 0 : 100;
        const iGamma = this.useLead ? 22 : 100;
        const { padL, padT, plotW, plotH } = this.drawAxes2D(ctx, w, h, 'Tia', 'I(%)', 'Tới Geiger');
        const vals = [
          { lbl: 'α', pct: iAlpha, col: '#ef4444' },
          { lbl: 'β', pct: iBeta, col: '#38bdf8' },
          { lbl: 'γ', pct: iGamma, col: '#fbbf24' }
        ];
        const barW = plotW / 5;
        vals.forEach((v, idx) => {
          const x = padL + (idx + 0.6) * (plotW / 3.2);
          const bh = (v.pct / 100) * plotH * 0.85;
          ctx.fillStyle = v.col;
          ctx.fillRect(x, padT + plotH - bh, barW, bh);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 13px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${v.lbl} ${v.pct}%`, x + barW / 2, Math.max(padT + 14, padT + plotH - bh - 6));
        });
      });
    }

    renderControls(dock) {
      if (this.currentSceneIdx === 0) {
        const c1 = this.makeVLXTCard('Tách tia trong Điện / Từ trường');
        c1.appendChild(this.makeVLXTActionBtn(
          this.fieldMode === 'electric' ? '⚡ Điện trường E (Đổi Từ trường B)' : '🧲 Từ trường B (Đổi Điện trường E)',
          () => {
            this.fieldMode = this.fieldMode === 'electric' ? 'magnetic' : 'electric';
            this.syncFieldVisual();
            this.refreshControls();
            this.updateLegend();
          }
        ));
        c1.appendChild(this.makeVLXTStepperSlider(this.fieldMode === 'electric' ? 'Cường độ E' : 'Cảm ứng từ B', 0, 100, 20, this.fieldPct, ' %', (v) => {
          this.fieldPct = v;
          this.syncFieldVisual();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTActionBtn(
          this.fieldMode === 'electric' ? '🔁 Đảo cực bản tụ (+ ↔ −)' : '🔁 Đảo chiều vectơ B (⊗ ↔ ⊙)',
          () => {
            this.polarityFlipped = !this.polarityFlipped;
            this.syncFieldVisual();
            this.updateLegend();
          },
          this.polarityFlipped
        ));
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.hidePlot();
      } else if (this.currentSceneIdx === 1) {
        const c1 = this.makeVLXTCard('Tấm chắn hấp thụ tia');
        c1.appendChild(this.makeVLXTCheckbox('Tờ giấy (Cản tia α)', this.usePaper, (chk) => {
          this.usePaper = chk;
          this.syncBarrierVisibility();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTCheckbox('Tấm nhôm Al (Cản β)', this.useAl, (chk) => {
          this.useAl = chk;
          this.syncBarrierVisibility();
          this.updateLegend();
        }));
        c1.appendChild(this.makeVLXTCheckbox('Tấm chì Pb (Giảm γ)', this.useLead, (chk) => {
          this.useLead = chk;
          this.syncBarrierVisibility();
          this.updateLegend();
        }));
        dock.appendChild(c1);
        this.drawPenPlot();
      } else {
        const c1 = this.makeVLXTCard('Chọn cơ chế phóng xạ');
        DECAY_MODES.forEach((m, i) => {
          c1.appendChild(this.makeVLXTActionBtn(m.label, () => {
            this.decayIdx = i;
            this.rebuildDecayActors();
            this.refreshControls();
            this.updateLegend();
          }, this.decayIdx === i));
        });
        c1.appendChild(this.makeVLXTActionBtn(this.isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng', () => this.togglePause(), this.isPaused));
        dock.appendChild(c1);
        this.hidePlot();
      }
    }

    onResetAll() {
      this.fieldMode = 'electric';
      this.fieldPct = 80;
      this.polarityFlipped = false;
      this.usePaper = true; this.useAl = true; this.useLead = true;
      this.decayIdx = 0; this.isPaused = false;
      this.syncFieldVisual();
      this.syncBarrierVisibility();
      this.rebuildDecayActors();
      this.resetCamera();
      this.refreshControls();
      this.updateLegend();
    }

    getLegendHtml() {
      if (this.currentSceneIdx === 0) {
        const dirWord = this.polarityFlipped ? 'bản dưới (−)' : 'bản trên (−)';
        const oppWord = this.polarityFlipped ? 'bản trên (+)' : 'bản dưới (+)';
        const title = this.fieldMode === 'magnetic'
          ? `LỆCH TIA TRONG TỪ TRƯỜNG B (${this.fieldPct}%) — BỐ TRÍ NẰM NGANG`
          : `LỆCH TIA TRONG ĐIỆN TRƯỜNG E (${this.fieldPct}%) — BỐ TRÍ NẰM NGANG`;
        return `<strong style="color:#38bdf8">${title}</strong>
          <div><span style="color:#f472b6">● <b>Tia β⁺ (${nucHtml(0, '+1', 'e')} — Electron dương)</b></span>: lệch mạnh về ${this.fieldMode === 'electric' ? dirWord : 'trên/dưới theo lực Lorenxơ'}</div>
          <div><span style="color:#ef4444">● <b>Tia α (${nucHtml(4, 2, 'He')}, +2e)</b></span>: lệch nhẹ về ${this.fieldMode === 'electric' ? dirWord : 'cùng chiều β⁺ nhưng bán kính lớn hơn'}</div>
          <div><span style="color:#fbbf24">● <b>Tia γ (Photon, q = 0)</b></span>: không mang điện → truyền thẳng</div>
          <div><span style="color:#38bdf8">● <b>Tia β⁻ (${nucHtml(0, -1, 'e')} — Electron âm)</b></span>: lệch mạnh về ${this.fieldMode === 'electric' ? oppWord : 'ngược chiều hạt mang điện dương'}</div>`;
      }
      if (this.currentSceneIdx === 1) {
        return `<strong style="color:#fbbf24">KHẢ NĂNG ĐÂM XUYÊN &amp; CHE CHẮN</strong>
          <div><span style="color:#ef4444">● <b>Tia α (${nucHtml(4, 2, 'He')})</b></span>: Tờ giấy chặn hoàn toàn (đâm xuyên yếu nhất)</div>
          <div><span style="color:#38bdf8">● <b>Tia β⁻ / β⁺ (e⁻, e⁺)</b></span>: Xuyên qua giấy, bị tấm nhôm (Al) chặn lại</div>
          <div><span style="color:#fbbf24">● <b>Tia γ (Photon)</b></span>: Đâm xuyên mạnh nhất, cần tấm chì (Pb) dày để suy giảm cường độ</div>`;
      }
      const m = DECAY_MODES[this.decayIdx];
      return `<strong style="color:#10b981">${m.label.toUpperCase()}: ${m.eqHtml()}</strong>
        <div>• ${m.desc}</div>`;
    }

    update(dt) {
      if (this.currentSceneIdx === 0) {
        this.s1Dots.forEach((d) => {
          d.userData.phase = (d.userData.phase + dt * 0.58) % 1;
          d.position.copy(this._evalRayPoint(d.userData.spec, d.userData.phase));
        });
      } else if (this.currentSceneIdx === 1) {
        const mapEnd = {};
        this.s2Beams.forEach((b) => { mapEnd[b.key] = b.xEnd || 2.25; });
        this.s2Dots.forEach((d) => {
          d.userData.phase = (d.userData.phase + dt * 0.68) % 1;
          const xEnd = mapEnd[d.userData.key];
          const x = -2.58 + d.userData.phase * (xEnd + 2.58);
          d.position.set(x, d.userData.y, 0);
          d.visible = !(d.userData.key === 'gamma' && this.useLead && x > 1.25 && (Math.round(d.userData.phase * 10) % 2 === 0));
        });
      } else if (this.s3Parent && this.s3Daughter && this.s3Emit) {
        const p = (this.time * 0.36) % 1;
        const m = DECAY_MODES[this.decayIdx] || DECAY_MODES[0];
        if (p < 0.28) {
          this.s3Parent.visible = true;
          this.s3Daughter.visible = false;
          this.s3Emit.visible = false;
          this.s3Wave.visible = false;
          const vib = Math.sin(this.time * 28) * 0.03;
          this.s3Parent.position.set(vib, 0, 0);
        } else {
          const u = (p - 0.28) / 0.72;
          this.s3Parent.visible = false;
          this.s3Daughter.visible = true;
          this.s3Emit.visible = true;
          this.s3Daughter.position.set(-0.2 - u * 0.85, 0, 0);
          this.s3Emit.position.set(0.2 + u * 2.15, u * 0.22, 0);
          if (m.id === 'gamma') {
            this.s3Wave.visible = true;
            this.s3Wave.scale.setScalar(1 + u * 3.0);
            this.s3Wave.material.opacity = (1 - u) * 0.85;
          } else {
            this.s3Wave.visible = false;
          }
        }
      }
    }
  }

  return SimB34PhongXa;
});
