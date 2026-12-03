(() => {
    'use strict';

    /* =====================================================================
       CẤU HÌNH GIAO DIỆN TIMEMARK
       Toàn bộ số đo lấy từ ảnh mẫu rộng 375px (khung 9:16), tính theo đơn vị
       "ref" rồi nhân hệ số s = chiều rộng khung / 375. Mọi vị trí neo từ ĐÁY
       khung nên khung 3:4 hay 9:16 đều giữ đúng bố cục.
       ===================================================================== */
    const REF_W = 375;

    const COLOR_YELLOW = '#F2A516';
    const COLOR_WHITE = '#FFFFFF';

    // Font chữ giờ: chọn trong ô "Font chữ giờ" trên giao diện (thêm font mới ở TIME_FONTS + link Google Fonts)
    const TIME_FONTS = {
        'League Gothic':            { css: '"League Gothic"',            weight: 400 },
        'Antonio':                  { css: '"Antonio"',                  weight: 700 },
        'Bebas Neue':               { css: '"Bebas Neue"',               weight: 400 },
        'Oswald':                   { css: '"Oswald"',                   weight: 500 },
        'Roboto Condensed':         { css: '"Roboto Condensed"',         weight: 700 },
        'Anton':                    { css: '"Anton"',                    weight: 400 },
        'Fjalla One':               { css: '"Fjalla One"',               weight: 400 },
        'Pathway Gothic One':       { css: '"Pathway Gothic One"',       weight: 400 },
        'Barlow Condensed':         { css: '"Barlow Condensed"',         weight: 600 },
        'Saira Extra Condensed':    { css: '"Saira Extra Condensed"',    weight: 600 },
        'Teko':                     { css: '"Teko"',                     weight: 500 },
        'Sofia Sans Extra Cond.':   { css: '"Sofia Sans Extra Condensed"', weight: 700 },
        'Big Shoulders Display':    { css: '"Big Shoulders Display"',    weight: 700 },
        'Archivo Narrow':           { css: '"Archivo Narrow"',           weight: 700 },
        'Staatliches':              { css: '"Staatliches"',              weight: 400 }
    };
    const DEFAULT_TIME_FONT = 'League Gothic';

    // Ngày + địa chỉ trong Timemark là Roboto Condensed
    const FONT_TEXT = '"Roboto Condensed", "Arial Narrow", "Roboto", sans-serif';
    // Logo Timemark: chữ đậm bình thường
    const FONT_LOGO = '"Roboto", "Segoe UI", Arial, sans-serif';

    // Chuỗi chuẩn để tự canh cỡ chữ cho khớp ảnh mẫu (đo trên ảnh mẫu)
    const REF_DATE_TEXT = '04 Tháng 2, 2026';
    const REF_DATE_W = 81;
    const REF_ADDR_TEXT = 'Hoà Hưng, 47a Đường Hòa Hưng, P.Hòa Hưng, TP.Hồ';
    const REF_ADDR_W = 250;

    const L = {
        left: 14,            // lề trái
        rightMargin: 6,      // lề phải của logo

        // Giờ. Khối giờ có CHIỀU RỘNG CỐ ĐỊNH để thanh vàng không xê dịch
        timeCap: 32,         // chiều cao chữ số
        timeW: 64,           // chiều rộng khối giờ
        timeBase: 52,        // đường chân chữ, tính từ đáy

        // Thanh vàng ngăn cách
        barX: 89,
        barW: 2.2,
        barTop: 85,          // tính từ đáy
        barBottom: 51,

        // Ngày + thứ
        dateX: 98,
        dateBase1: 75,
        dateBase2: 53,

        // Địa chỉ (tối đa 2 dòng, vị trí dòng cố định)
        addrMinScale: 0.72,  // thu nhỏ tối đa còn 72% cỡ chuẩn
        addrMax: 260,        // bề rộng tối đa của dòng
        addrBase1: 32,
        addrBase2: 18,

        // Logo góc phải dưới
        logoW: 51,
        logoBase: 21,
        sloganW: 50,
        sloganBase: 11
    };

    const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const VN_SAMPLE = 'Hoà Hưng Đường Thứ Tư Tháng Chân thực 0123456789:,.%' +
        'ĂăÂâĐđÊêÔôƠơƯưẠạẢảẤấẦầẨẩẪẫẬậẮắẰằẲẳẴẵẶặẸẹẺẻẼẽẾếỀềỂểỄễỆệỈỉỊịỌọỎỏỐốỒồỔổỖỗỘộỚớỜờỞởỠỡỢợỤụỦủỨứỪừỬửỮữỰựỲỳỴỵỶỷỸỹ';

    /* ---------------------------------------------------------------------
       Tiện ích vẽ chữ
       --------------------------------------------------------------------- */
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const pad2 = n => String(n).padStart(2, '0');

    function formatDate(dt) {
        return {
            time: `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`,
            date: `${pad2(dt.getDate())} Tháng ${dt.getMonth() + 1}, ${dt.getFullYear()}`,
            weekday: WEEKDAYS[dt.getDay()]
        };
    }

    // Co/giãn cỡ chữ để chữ rộng đúng targetW
    function fitFontSize(c, text, weight, family, targetW, startPx) {
        c.font = `${weight} ${startPx}px ${family}`;
        const w = c.measureText(text).width || 1;
        return startPx * targetW / w;
    }

    function wrapText(c, text, maxW) {
        const words = text.split(/\s+/).filter(Boolean);
        const lines = [];
        let cur = '';
        for (const raw of words) {
            let word = raw;
            // Từ quá dài: cắt theo ký tự
            while (c.measureText(word).width > maxW) {
                let i = word.length;
                while (i > 1 && c.measureText(word.slice(0, i)).width > maxW) i--;
                if (cur) { lines.push(cur); cur = ''; }
                lines.push(word.slice(0, i));
                word = word.slice(i);
            }
            if (!word) continue;
            const test = cur ? cur + ' ' + word : word;
            if (c.measureText(test).width <= maxW) cur = test;
            else { if (cur) lines.push(cur); cur = word; }
        }
        if (cur) lines.push(cur);
        return lines;
    }

    function ellipsize(c, text, maxW) {
        if (c.measureText(text).width <= maxW) return text;
        let t = text;
        while (t.length > 1 && c.measureText(t + '…').width > maxW) t = t.slice(0, -1);
        return t.trimEnd() + '…';
    }

    // Trả về tối đa 2 dòng; tự thu nhỏ chữ nếu địa chỉ dài, cắt "…" nếu vẫn dài
    function layoutAddress(c, text, s, basePx) {
        const maxW = L.addrMax * s;
        const minPx = basePx * L.addrMinScale;
        for (let px = basePx; px >= minPx; px -= 0.25 * s) {
            c.font = `400 ${px}px ${FONT_TEXT}`;
            const lines = wrapText(c, text, maxW);
            if (lines.length <= 2) return { lines, px };
        }
        c.font = `400 ${minPx}px ${FONT_TEXT}`;
        const lines = wrapText(c, text, maxW);
        const second = ellipsize(c, lines.slice(1).join(' '), maxW);
        return { lines: [lines[0], second], px: minPx };
    }

    /* ---------------------------------------------------------------------
       Vẽ overlay lên canvas có kích thước W x H (nền trong suốt)
       --------------------------------------------------------------------- */
    function drawOverlay(canvas, W, H, data) {
        canvas.width = W;
        canvas.height = H;
        const c = canvas.getContext('2d');
        c.clearRect(0, 0, W, H);

        const s = W / REF_W;
        const y = fromBottom => H - fromBottom * s;

        c.textBaseline = 'alphabetic';
        c.textAlign = 'left';
        c.shadowColor = 'rgba(0,0,0,0.55)';
        c.shadowBlur = 3 * s;
        c.shadowOffsetX = 0;
        c.shadowOffsetY = 1 * s;

        /* --- Giờ --- */
        const tf = data.timeFont;
        const timeFam = `${tf.css}, "Arial Narrow", sans-serif`;
        c.font = `${tf.weight} 100px ${timeFam}`;
        const cap100 = c.measureText('0').actualBoundingBoxAscent || 70;
        const timePx = (L.timeCap * s) / cap100 * 100;      // chiều cao chữ số đúng 32 ref
        c.font = `${tf.weight} ${timePx}px ${timeFam}`;
        const refW = c.measureText('00:00').width || 1;
        const hx = clamp((data.timeW * s) / refW, 0.4, 1.6);   // ép ngang để khối giờ luôn rộng bằng nhau
        c.save();
        c.translate(L.left * s, y(L.timeBase));
        c.scale(hx, 1);
        c.fillStyle = COLOR_WHITE;
        c.fillText(data.time, 0, 0);
        c.restore();

        /* --- Thanh vàng --- */
        c.fillStyle = COLOR_YELLOW;
        c.fillRect((L.barX + data.groupDx) * s, y(L.barTop), L.barW * s, (L.barTop - L.barBottom) * s);

        /* --- Ngày + thứ (cỡ chữ tự khớp bề rộng mẫu) --- */
        const datePx = fitFontSize(c, REF_DATE_TEXT, '400', FONT_TEXT, REF_DATE_W * s, 12 * s);
        c.fillStyle = COLOR_WHITE;
        c.font = `400 ${datePx}px ${FONT_TEXT}`;
        c.fillText(data.date, (L.dateX + data.groupDx) * s, y(L.dateBase1));
        c.fillText(data.weekday, (L.dateX + data.groupDx) * s, y(L.dateBase2));

        /* --- Địa chỉ --- */
        const addrBasePx = fitFontSize(c, REF_ADDR_TEXT, '400', FONT_TEXT, REF_ADDR_W * s, 12 * s);
        const addr = layoutAddress(c, data.address, s, addrBasePx);
        c.font = `400 ${addr.px}px ${FONT_TEXT}`;
        c.fillStyle = COLOR_WHITE;
        if (addr.lines[0]) c.fillText(addr.lines[0], L.left * s, y(L.addrBase1));
        if (addr.lines[1]) c.fillText(addr.lines[1], L.left * s, y(L.addrBase2));

        /* --- Logo Timemark (góc phải dưới) --- */
        const right = W - L.rightMargin * s;
        const logoPx = fitFontSize(c, 'Timemark', '700', FONT_LOGO, L.logoW * s, 12 * s);
        c.font = `700 ${logoPx}px ${FONT_LOGO}`;
        const wTime = c.measureText('Time').width;
        const wMark = c.measureText('mark').width;
        const x0 = right - (wTime + wMark);
        c.fillStyle = COLOR_YELLOW;
        c.fillText('Time', x0, y(L.logoBase));
        c.fillStyle = COLOR_WHITE;
        c.fillText('mark', x0 + wTime, y(L.logoBase));

        const slPx = fitFontSize(c, '100% Chân thực', '500', FONT_LOGO, L.sloganW * s, 7 * s);
        c.font = `500 ${slPx}px ${FONT_LOGO}`;
        c.fillStyle = 'rgba(255,255,255,0.92)';
        c.textAlign = 'right';
        c.fillText('100% Chân thực', right, y(L.sloganBase));
        c.textAlign = 'left';
    }

    /* =====================================================================
       Giao diện
       ===================================================================== */
    const $ = id => document.getElementById(id);
    const el = {
        file: $('file'), drop: $('drop'), dropText: $('dropText'),
        addr: $('addr'), dt: $('dt'), now: $('now'), timeFont: $('timeFont'), timeW: $('timeW'), groupDx: $('groupDx'), timeWVal: $('timeWVal'), groupDxVal: $('groupDxVal'), resetAdj: $('resetAdj'), recBtn: $('recBtn'),
        stage: $('stage'), vid: $('vid'), cv: $('cv'), empty: $('empty'),
        play: $('play'), seek: $('seek'), tm: $('tm'), mute: $('mute'),
        exportBtn: $('exportBtn'), clipExportBtn: $('clipExportBtn'), navClip: $('navClip'), navTimemark: $('navTimemark'), clipControls: $('clipControls'), timemarkControls: $('timemarkControls'), workspaceTitle: $('workspaceTitle'), previewMode: $('previewMode'), previewHint: $('previewHint'), sourcePill: $('sourcePill'), videoMeta: $('videoMeta'), cropLayer: $('cropLayer'), cropRect: $('cropRect'), cropReadout: $('cropReadout'), resetCrop: $('resetCrop'), trimStart: $('trimStart'), trimEnd: $('trimEnd'), trimHint: $('trimHint'), clipMute: $('clipMute'), prog: $('prog'), progBar: $('progBar'), status: $('status'),
        result: $('result'), outVid: $('outVid'), dl: $('dl'), ffwarn: $('ffwarn'), ffmsg: $('ffmsg'), ffinstall: $('ffinstall')
    };

    let file = null;
    let videoUrl = null;
    let resultUrl = null;
    let busy = false;
    let activeMode = 'clip';
    let cropRect = { x: 0, y: 0, w: 1, h: 1 };
    let cropRatio = 'free';
    let cropDrag = null;

    const radio = name => document.querySelector(`input[name="${name}"]:checked`).value;

    function dims() {
        const ratio = radio('ratio');
        const W = parseInt(radio('width'), 10);
        const H = ratio === '3:4' ? W * 4 / 3 : W * 16 / 9;
        return { ratio, W, H: Math.round(H), fit: radio('fit') };
    }

    function toLocalInputValue(d) {
        return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    }

    function currentData() {
        const d = el.dt.value ? new Date(el.dt.value) : new Date();
        const f = formatDate(isNaN(d) ? new Date() : d);
        return { ...f, address: el.addr.value.replace(/\s+/g, ' ').trim(), timeFont: TIME_FONTS[el.timeFont.value] || TIME_FONTS[DEFAULT_TIME_FONT], timeW: +el.timeW.value, groupDx: +el.groupDx.value };
    }

    function render() {
        const { ratio, W, H, fit } = dims();
        if (activeMode === 'timemark') {
            el.stage.style.aspectRatio = ratio === '3:4' ? '3 / 4' : '9 / 16';
            el.vid.style.objectFit = fit === 'cover' ? 'cover' : 'contain';
            drawOverlay(el.cv, W, H, currentData());
        } else {
            const vw = el.vid.videoWidth || 9, vh = el.vid.videoHeight || 16;
            el.stage.style.aspectRatio = `${vw} / ${vh}`;
            el.vid.style.objectFit = 'contain';
            el.cv.width = 1; el.cv.height = 1;
            el.cropLayer.hidden = !file;
            updateCropUI();
        }
    }

    function updateCropUI() {
        if (!el.cropRect) return;
        el.cropRect.style.left = (cropRect.x * 100) + '%';
        el.cropRect.style.top = (cropRect.y * 100) + '%';
        el.cropRect.style.width = (cropRect.w * 100) + '%';
        el.cropRect.style.height = (cropRect.h * 100) + '%';
        const pct = n => Math.round(n * 100);
        el.cropReadout.textContent = cropRect.w >= .999 && cropRect.h >= .999
            ? 'Toàn bộ khung hình'
            : `Vùng chọn: ${pct(cropRect.w)}% × ${pct(cropRect.h)}% · vị trí ${pct(cropRect.x)}%, ${pct(cropRect.y)}%`;
    }

    function setMode(mode) {
        activeMode = mode;
        const isClip = mode === 'clip';
        el.clipControls.hidden = !isClip;
        el.timemarkControls.hidden = isClip;
        el.navClip.classList.toggle('active', isClip);
        el.navTimemark.classList.toggle('active', !isClip);
        el.workspaceTitle.textContent = isClip ? 'Chỉnh clip' : 'Timemark';
        el.previewMode.textContent = isClip ? 'Crop preview · Kéo để chọn vùng' : 'Timemark preview';
        el.previewHint.textContent = isClip
            ? 'Kéo trên video để chọn vùng crop. Thay đổi chỉ áp dụng khi xuất clip.'
            : 'Bản xem trước Timemark theo đúng bố cục sẽ được xuất.';
        el.cropLayer.hidden = !isClip || !file;
        render();
    }

    function applyCropPreset(preset) {
        cropRatio = preset;
        document.querySelectorAll('[data-crop-ratio]').forEach(b =>
            b.classList.toggle('active', b.dataset.cropRatio === preset));
        if (preset === 'free') return;
        const [rw, rh] = preset.split(':').map(Number);
        const sourceAspect = (el.vid.videoWidth || 1) / (el.vid.videoHeight || 1);
        const target = rw / rh;
        let w = 1, h = 1;
        if (target > sourceAspect) h = sourceAspect / target;
        else w = target / sourceAspect;
        cropRect = { x: (1-w)/2, y: (1-h)/2, w, h };
        updateCropUI();
    }

    async function loadTimeFont() {
        const tf = TIME_FONTS[el.timeFont.value] || TIME_FONTS[DEFAULT_TIME_FONT];
        try { await document.fonts.load(`${tf.weight} 40px ${tf.css}`, '0123456789:'); } catch { /* bỏ qua */ }
        render();
    }

    async function loadFonts() {
        const tf = TIME_FONTS[el.timeFont.value] || TIME_FONTS[DEFAULT_TIME_FONT];
        const jobs = [
            document.fonts.load(`${tf.weight} 40px ${tf.css}`, '0123456789:'),
            document.fonts.load('400 20px "Roboto Condensed"', VN_SAMPLE),
            document.fonts.load('500 20px Roboto', VN_SAMPLE),
            document.fonts.load('700 20px Roboto', VN_SAMPLE)
        ].map(p => p.catch(() => null));
        await Promise.all(jobs);
        try { await document.fonts.ready; } catch { /* bỏ qua */ }
        render();
    }

    function fmtTime(t) {
        if (!isFinite(t)) t = 0;
        const m = Math.floor(t / 60);
        const s = Math.floor(t % 60);
        return `${m}:${pad2(s)}`;
    }

    function setStatus(text, isErr = false) {
        el.status.textContent = text;
        el.status.classList.toggle('err', isErr);
    }

    let ffOk = false;

    function refreshButtons() {
        el.exportBtn.disabled = busy || !file || !ffOk;
        if (el.clipExportBtn) el.clipExportBtn.disabled = busy || !file || !ffOk;
        el.recBtn.disabled = busy || !file;
        if (!busy) {
            el.exportBtn.textContent = 'Xuất video (FFmpeg)';
            el.recBtn.textContent = 'Xuất bằng trình duyệt';
            if (el.clipExportBtn) el.clipExportBtn.textContent = 'Xuất clip đã chỉnh';
        }
    }

    function setBusy(b) {
        busy = b;
        if (b) {
            el.exportBtn.textContent = 'Đang xuất...';
            el.recBtn.textContent = 'Đang xuất...';
            if (el.clipExportBtn) el.clipExportBtn.textContent = 'Đang xuất clip...';
        }
        refreshButtons();
    }

    function showResult(blob, ext) {
        if (resultUrl) URL.revokeObjectURL(resultUrl);
        resultUrl = URL.createObjectURL(blob);
        const name = 'video_' + toLocalInputValue(new Date()).replace(/[-:T]/g, '') + '.' + ext;
        el.outVid.src = resultUrl;
        el.dl.href = resultUrl;
        el.dl.download = name;
        el.result.hidden = false;
        el.result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        setStatus('Xuất xong. Xem lại bên dưới rồi bấm "Tải về".');
    }

    /* ---------- Chọn video ---------- */
    function pickFile(f) {
        if (!f || !f.type.startsWith('video/')) {
            setStatus('Vui lòng chọn một file video.', true);
            return;
        }
        file = f;
        if (videoUrl) URL.revokeObjectURL(videoUrl);
        videoUrl = URL.createObjectURL(f);
        el.vid.src = videoUrl;
        el.vid.load();
        el.empty.hidden = true;
        cropRect = { x: 0, y: 0, w: 1, h: 1 };
        el.vid.onloadedmetadata = () => {
            const duration = el.vid.duration || 0;
            el.trimStart.max = String(duration);
            el.trimEnd.max = String(duration);
            el.trimStart.value = '0';
            el.trimEnd.value = String(duration.toFixed(1));
            el.trimHint.textContent = `Thời lượng video: ${fmtTime(duration)} (${duration.toFixed(1)} giây)`;
            el.videoMeta.textContent = `${f.name} · ${el.vid.videoWidth} × ${el.vid.videoHeight} · ${fmtTime(duration)}`;
            el.sourcePill.textContent = f.name;
            render();
        };
        el.dropText.textContent = f.name;
        el.drop.classList.add('has');
        // Gợi ý ngày giờ theo thời điểm file được ghi
        if (f.lastModified) el.dt.value = toLocalInputValue(new Date(f.lastModified));
        [el.play, el.seek, el.mute].forEach(x => x.disabled = false);
        refreshButtons();
        setStatus('Kiểm tra xem trước rồi bấm một nút xuất video.');
        el.result.hidden = true;
        render();
        el.vid.play().catch(() => { });
    }

    el.file.addEventListener('change', () => pickFile(el.file.files[0]));
    ['dragenter', 'dragover'].forEach(ev => el.drop.addEventListener(ev, e => { e.preventDefault(); el.drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => el.drop.addEventListener(ev, e => { e.preventDefault(); el.drop.classList.remove('over'); }));
    el.drop.addEventListener('drop', e => pickFile(e.dataTransfer.files[0]));

    // Chọn vùng crop trực tiếp trên preview (tọa độ chuẩn hóa theo video gốc).
    el.cropLayer.addEventListener('pointerdown', e => {
        if (!file || activeMode !== 'clip') return;
        const r = el.stage.getBoundingClientRect();
        const x = clamp((e.clientX - r.left) / r.width, 0, 1);
        const y = clamp((e.clientY - r.top) / r.height, 0, 1);
        cropDrag = { x, y, currentX: x, currentY: y };
        el.cropLayer.setPointerCapture(e.pointerId);
        cropRect = { x, y, w: 0.01, h: 0.01 };
        updateCropUI();
    });
    el.cropLayer.addEventListener('pointermove', e => {
        if (!cropDrag) return;
        const r = el.stage.getBoundingClientRect();
        let x = clamp((e.clientX - r.left) / r.width, 0, 1);
        let y = clamp((e.clientY - r.top) / r.height, 0, 1);
        const sx = cropDrag.x, sy = cropDrag.y;
        if (cropRatio !== 'free') {
            const [rw, rh] = cropRatio.split(':').map(Number);
            const sourceAspect = (el.vid.videoWidth || 1) / (el.vid.videoHeight || 1);
            const displayRatio = (rw / rh) / sourceAspect;
            const dx = x - sx, dy = y - sy;
            const signX = dx < 0 ? -1 : 1, signY = dy < 0 ? -1 : 1;
            let w = Math.abs(dx), h = Math.abs(dy);
            if (w / Math.max(h, .0001) > displayRatio) h = w / displayRatio;
            else w = h * displayRatio;
            w = Math.min(w, signX > 0 ? 1-sx : sx);
            h = Math.min(h, signY > 0 ? 1-sy : sy);
            x = sx + signX * w; y = sy + signY * h;
        }
        cropRect = {
            x: Math.min(sx, x), y: Math.min(sy, y),
            w: Math.abs(x-sx), h: Math.abs(y-sy)
        };
        updateCropUI();
    });
    const finishCrop = () => {
        if (!cropDrag) return;
        if (cropRect.w < .015 || cropRect.h < .015) cropRect = { x:0, y:0, w:1, h:1 };
        cropDrag = null;
        updateCropUI();
    };
    el.cropLayer.addEventListener('pointerup', finishCrop);
    el.cropLayer.addEventListener('pointercancel', finishCrop);
    el.resetCrop.addEventListener('click', () => {
        cropRect = { x:0, y:0, w:1, h:1 };
        applyCropPreset('free');
        updateCropUI();
    });
    document.querySelectorAll('[data-crop-ratio]').forEach(b =>
        b.addEventListener('click', () => applyCropPreset(b.dataset.cropRatio)));
    el.navClip.addEventListener('click', () => setMode('clip'));
    el.navTimemark.addEventListener('click', () => setMode('timemark'));
    [el.trimStart, el.trimEnd].forEach(input => input.addEventListener('change', () => {
        const duration = el.vid.duration || 0;
        let start = clamp(Number(el.trimStart.value) || 0, 0, duration);
        let end = clamp(Number(el.trimEnd.value) || duration, 0, duration);
        if (end <= start) end = Math.min(duration, start + .1);
        el.trimStart.value = String(start);
        el.trimEnd.value = String(end);
    }));

    /* ---------- Phát / tua ---------- */
    function togglePlay() {
        if (!file) return;
        if (el.vid.paused) el.vid.play().catch(() => { }); else el.vid.pause();
    }
    el.play.addEventListener('click', togglePlay);
    el.stage.addEventListener('click', togglePlay);
    el.vid.addEventListener('play', () => el.play.textContent = 'Tạm dừng');
    el.vid.addEventListener('pause', () => el.play.textContent = 'Phát');
    el.vid.addEventListener('timeupdate', () => {
        const d = el.vid.duration || 0;
        if (d) el.seek.value = String(Math.round(el.vid.currentTime / d * 1000));
        el.tm.textContent = `${fmtTime(el.vid.currentTime)} / ${fmtTime(d)}`;
    });
    el.seek.addEventListener('input', () => {
        const d = el.vid.duration || 0;
        if (d) el.vid.currentTime = parseInt(el.seek.value, 10) / 1000 * d;
    });
    el.mute.addEventListener('click', () => {
        el.vid.muted = !el.vid.muted;
        el.mute.textContent = el.vid.muted ? 'Bật tiếng' : 'Tắt tiếng';
    });

    /* ---------- Nhập liệu -> vẽ lại ---------- */
    el.addr.addEventListener('input', render);
    el.dt.addEventListener('input', render);
    el.timeFont.addEventListener('change', loadTimeFont);
    el.now.addEventListener('click', () => { el.dt.value = toLocalInputValue(new Date()); render(); });
    document.querySelectorAll('input[name="ratio"], input[name="fit"], input[name="width"]')
        .forEach(r => r.addEventListener('change', render));
    if (document.fonts && document.fonts.addEventListener) {
        document.fonts.addEventListener('loadingdone', render);
    }

    /* ---------- Xuất video ---------- */
    el.exportBtn.addEventListener('click', async () => {
        if (!file || busy) return;
        setBusy(true);
        el.result.hidden = true;
        setStatus('Đang chuẩn bị ảnh chữ...');
        el.prog.hidden = false;
        el.prog.classList.remove('busy');
        el.progBar.style.width = '0%';

        render();
        const { ratio, W, fit } = dims();
        const blob = await new Promise(res => el.cv.toBlob(res, 'image/png'));

        const fd = new FormData();
        fd.append('video', file, file.name);
        fd.append('overlay', blob, 'overlay.png');
        fd.append('ratio', ratio);
        fd.append('fit', fit);
        fd.append('width', String(W));

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/export');
        xhr.responseType = 'blob';

        xhr.upload.onprogress = e => {
            if (e.lengthComputable) {
                const p = Math.round(e.loaded / e.total * 100);
                el.progBar.style.width = p + '%';
                setStatus(`Đang tải video lên... ${p}%`);
            }
        };
        xhr.upload.onload = () => {
            el.progBar.style.width = '';
            el.prog.classList.add('busy');
            setStatus('Đang ghép chữ vào video, vui lòng chờ...');
        };
        xhr.onerror = () => {
            el.prog.hidden = true;
            setBusy(false);
            setStatus('Không kết nối được máy chủ.', true);
        };
        xhr.onload = async () => {
            el.prog.hidden = true;
            el.prog.classList.remove('busy');
            setBusy(false);
            if (xhr.status === 200) {
                showResult(xhr.response, 'mp4');
            } else {
                let msg = 'Xuất video thất bại.';
                try {
                    const txt = await xhr.response.text();
                    try { const j = JSON.parse(txt); msg = (j.detail || j.title || txt); }
                    catch { msg = txt; }
                } catch { /* bỏ qua */ }
                setStatus(msg, true);
            }
        };
        xhr.send(fd);
    });

    /* ---------- Xuất clip: Crop + Trim + Mute bằng FFmpeg ---------- */
    el.clipExportBtn.addEventListener('click', () => {
        if (!file || busy) return;
        const duration = el.vid.duration || 0;
        const start = Math.max(0, Number(el.trimStart.value) || 0);
        const end = Math.min(duration, Number(el.trimEnd.value) || duration);
        if (end <= start) {
            setStatus('Thời điểm kết thúc phải lớn hơn thời điểm bắt đầu.', true);
            return;
        }
        setBusy(true);
        el.result.hidden = true;
        el.prog.hidden = false;
        el.prog.classList.remove('busy');
        el.progBar.style.width = '0%';
        setStatus('Đang tải video lên để xử lý Crop / Trim / Mute...');
        const fd = new FormData();
        fd.append('video', file, file.name);
        fd.append('start', String(start));
        fd.append('end', String(end));
        fd.append('cropX', String(cropRect.x));
        fd.append('cropY', String(cropRect.y));
        fd.append('cropW', String(cropRect.w));
        fd.append('cropH', String(cropRect.h));
        fd.append('mute', String(el.clipMute.checked));

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/clip/export');
        xhr.responseType = 'blob';
        xhr.upload.onprogress = e => {
            if (e.lengthComputable) {
                const p = Math.round(e.loaded / e.total * 100);
                el.progBar.style.width = p + '%';
                setStatus(`Đang tải video lên... ${p}%`);
            }
        };
        xhr.upload.onload = () => {
            el.progBar.style.width = '';
            el.prog.classList.add('busy');
            setStatus('FFmpeg đang xử lý clip, vui lòng chờ...');
        };
        xhr.onerror = () => {
            el.prog.hidden = true; setBusy(false);
            setStatus('Không kết nối được máy chủ.', true);
        };
        xhr.onload = async () => {
            el.prog.hidden = true; el.prog.classList.remove('busy'); setBusy(false);
            if (xhr.status === 200) showResult(xhr.response, 'mp4');
            else {
                let msg = 'Không thể xuất clip.';
                try {
                    const txt = await xhr.response.text();
                    try { const j = JSON.parse(txt); msg = j.detail || j.title || txt; } catch { msg = txt; }
                } catch { }
                setStatus(msg, true);
            }
        };
        xhr.send(fd);
    });

    /* ---------- Xuất không cần FFmpeg: ghi trực tiếp trên trình duyệt ---------- */
    function pickMime() {
        const list = [
            'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4',
            'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'
        ];
        return list.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
    }

    el.recBtn.addEventListener('click', async () => {
        if (!file || busy) return;
        if (!window.MediaRecorder) {
            setStatus('Trình duyệt không hỗ trợ ghi video. Hãy dùng Chrome hoặc Edge.', true);
            return;
        }
        setBusy(true);
        el.result.hidden = true;
        el.vid.pause();
        render();
        const { W, H, fit } = dims();

        const out = document.createElement('canvas');
        out.width = W; out.height = H;
        const g = out.getContext('2d');

        const v = document.createElement('video');
        v.playsInline = true;
        v.preload = 'auto';
        v.src = videoUrl;

        let actx = null, stream = null, raf = 0;
        el.prog.hidden = false;
        el.prog.classList.remove('busy');
        el.progBar.style.width = '0%';
        try {
            await new Promise((res, rej) => {
                v.onloadedmetadata = res;
                v.onerror = () => rej(new Error('Không đọc được video này.'));
            });

            stream = out.captureStream(30);
            try {   // lấy âm thanh của video (không phát ra loa)
                actx = new (window.AudioContext || window.webkitAudioContext)();
                const srcNode = actx.createMediaElementSource(v);
                const dest = actx.createMediaStreamDestination();
                srcNode.connect(dest);
                dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
            } catch { /* không có âm thanh vẫn ghi hình bình thường */ }

            const mime = pickMime();
            const rec = new MediaRecorder(stream, {
                ...(mime ? { mimeType: mime } : {}),
                videoBitsPerSecond: W >= 1080 ? 10000000 : 6000000
            });
            const chunks = [];
            rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
            const stopped = new Promise(res => { rec.onstop = res; });
            const ended = new Promise(res => { v.onended = res; });

            const drawFrame = () => {
                g.fillStyle = '#000';
                g.fillRect(0, 0, W, H);
                const vw = v.videoWidth, vh = v.videoHeight;
                if (vw && vh) {
                    const sc = fit === 'cover' ? Math.max(W / vw, H / vh) : Math.min(W / vw, H / vh);
                    const dw = vw * sc, dh = vh * sc;
                    g.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh);
                }
                g.drawImage(el.cv, 0, 0);
                const d = v.duration || 1;
                const p = Math.min(100, Math.round(v.currentTime / d * 100));
                el.progBar.style.width = p + '%';
                setStatus(`Đang ghi video... ${p}%. Giữ tab này mở và đừng chuyển sang tab khác.`);
                raf = requestAnimationFrame(drawFrame);
            };

            v.currentTime = 0;
            rec.start(500);
            await v.play();
            drawFrame();
            await ended;
            cancelAnimationFrame(raf);
            drawFrame(); cancelAnimationFrame(raf);
            await new Promise(r => setTimeout(r, 300));
            rec.stop();
            await stopped;

            const type = rec.mimeType || mime || 'video/webm';
            const blob = new Blob(chunks, { type });
            showResult(blob, type.includes('mp4') ? 'mp4' : 'webm');
        } catch (e) {
            cancelAnimationFrame(raf);
            setStatus('Ghi video thất bại: ' + (e && e.message ? e.message : e), true);
        } finally {
            if (stream) stream.getTracks().forEach(t => t.stop());
            if (actx) { try { actx.close(); } catch { } }
            v.removeAttribute('src');
            el.prog.hidden = true;
            setBusy(false);
        }
    });

    /* ---------- Kiểm tra / tự cài FFmpeg ---------- */
    function checkFfmpeg() {
        return fetch('/api/health').then(r => r.json()).then(j => {
            ffOk = !!j.ok;
            if (j.ok) {
                el.ffwarn.hidden = true;
            } else {
                el.ffwarn.hidden = false;
                el.ffmsg.textContent = 'Chưa có FFmpeg. Chế độ Chỉnh clip cần FFmpeg; Timemark vẫn có thể xuất bằng trình duyệt.';
                el.ffinstall.hidden = false;
                el.ffinstall.disabled = false;
            }
            refreshButtons();
        }).catch(() => { });
    }

    el.ffinstall.addEventListener('click', async () => {
        el.ffinstall.disabled = true;
        el.ffmsg.textContent = 'Đang tải FFmpeg (khoảng 30–80 MB), vui lòng chờ...';
        try {
            const r = await fetch('/api/ffmpeg/install', { method: 'POST' });
            const j = await r.json();
            if (j.ok) {
                await checkFfmpeg();
                setStatus('Đã cài xong FFmpeg. Bạn có thể xuất video.');
            } else {
                el.ffmsg.textContent = 'Không tự cài được: ' + j.info;
                el.ffinstall.disabled = false;
            }
        } catch (e) {
            el.ffmsg.textContent = 'Không tự cài được: ' + e;
            el.ffinstall.disabled = false;
        }
    });

    /* ---------- Khởi tạo ---------- */
    el.dt.value = toLocalInputValue(new Date());
    Object.keys(TIME_FONTS).forEach(name => {
        const o = document.createElement('option');
        o.value = o.textContent = name;
        el.timeFont.appendChild(o);
    });
    el.timeFont.value = DEFAULT_TIME_FONT;

    const DEFAULT_TIMEW = 64, DEFAULT_GROUPDX = 0;
    function syncAdj() {
        el.timeWVal.textContent = el.timeW.value;
        el.groupDxVal.textContent = el.groupDx.value;
        render();
    }
    el.timeW.addEventListener('input', syncAdj);
    el.groupDx.addEventListener('input', syncAdj);
    el.resetAdj.addEventListener('click', () => {
        el.timeW.value = DEFAULT_TIMEW;
        el.groupDx.value = DEFAULT_GROUPDX;
        syncAdj();
    });
    refreshButtons();
    setMode('clip');
    render();
    loadFonts();
    checkFfmpeg();
})();
