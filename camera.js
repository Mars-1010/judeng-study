/* Optional, on-device video cues. No microphone, recording, storage or frame transfer.
   MediaPipe and EfficientDet license information is in vision/NOTICE.txt and vision/LANDMARK-NOTICE.txt. */
(() => {
  'use strict';
  const base = new URL('./vision/', document.currentScript?.src || document.baseURI);
  const asset = name => new URL(name, base).href;
  const noop = () => {};
  const aborted = () => new DOMException('摄像头已关闭', 'AbortError');
  const report = (fn, value) => { try { fn(value); } catch (_) {} };
  const release = stream => stream?.getTracks().forEach(track => track.stop());
  const closeModel = model => { try { model?.close(); } catch (_) {} };
  let current = null;
  let loading = Promise.resolve();

  function stop() {
    const session = current;
    if (!session) return;
    current = null;
    clearTimeout(session.timer);
    clearTimeout(session.timeout);
    session.abort.abort();
    release(session.stream);
    if (session.stream && session.video.srcObject === session.stream) {
      session.video.pause();
      session.video.srcObject = null;
    }
    for (const key of ['model', 'face', 'pose']) {
      closeModel(session[key]);
      session[key] = null;
    }
    session.tracks = session.stream = null;
  }

  // Guard against browsers delivering camera permission or model initialization
  // after the user has already closed the panel or started a different session.
  function check(session) {
    if (current !== session) throw aborted();
  }

  // Initialize each task in turn. MediaPipe's JS loader temporarily uses a
  // shared global factory, so concurrent createFromOptions calls can collide.
  async function loadModel(session) {
    check(session);
    const { ObjectDetector, FilesetResolver, FaceLandmarker, PoseLandmarker } =
      await import(asset('vision_bundle.mjs'));
    check(session);
    if (!(await FilesetResolver.isSimdSupported())) {
      throw new Error('浏览器不支持本地识别，请更新浏览器');
    }
    const files = await FilesetResolver.forVisionTasks(base.href.slice(0, -1));
    async function attach(name, task, baseOptions, options) {
      check(session);
      const model = await task.createFromOptions(files, {
        baseOptions: { ...baseOptions, delegate: 'CPU' }, runningMode: 'VIDEO', ...options
      });
      if (current !== session) {
        closeModel(model);
        throw aborted();
      }
      session[name] = model;
    }
    await attach('model', ObjectDetector, { modelAssetPath: asset('efficientdet_lite0_int8.tflite') },
      { scoreThreshold: 0.35, maxResults: 6, categoryAllowlist: ['person', 'cell phone'] });
    check(session);
    report(session.onStatus, '正在加载视线与坐姿模型');
    // Fetch both optional assets together. On slow or restricted networks,
    // preserve the basic phone/absence features and finish in a bounded time.
    async function weights(name) {
      const link = new AbortController();
      const cancel = () => link.abort();
      const timer = setTimeout(cancel, 60000);
      session.abort.signal.addEventListener('abort', cancel, { once: true });
      try {
        const res = await fetch(asset(name), { signal: link.signal, mode: 'same-origin' });
        if (!res.ok) return null;
        const bytes = new Uint8Array(await res.arrayBuffer());
        return bytes.length > 1000000 && bytes[0] === 0 && bytes[2] === 80 && bytes[3] === 75 ? bytes : null;
      } catch (_) { return null; }
      finally {
        clearTimeout(timer);
        session.abort.signal.removeEventListener('abort', cancel);
      }
    }
    const [face, pose] = await Promise.all([
      weights('face_landmarker.task'), weights('pose_landmarker_lite.task')
    ]);
    check(session);
    if (face) {
      try {
        await attach('face', FaceLandmarker, { modelAssetBuffer: face }, {
          numFaces: 2, minFaceDetectionConfidence: 0.6, minFacePresenceConfidence: 0.65,
          minTrackingConfidence: 0.6, outputFaceBlendshapes: false,
        });
      } catch (_) { check(session); }
    }
    if (pose) {
      try {
        await attach('pose', PoseLandmarker, { modelAssetBuffer: pose }, {
          numPoses: 2, minPoseDetectionConfidence: 0.55, minPosePresenceConfidence: 0.6,
          minTrackingConfidence: 0.6, outputSegmentationMasks: false,
        });
      } catch (_) { check(session); }
    }
  }

  // Keep only a few scalar measurements and per-session medians in memory.
  // No image, landmark array, identity, face template or gaze point is saved.
  const kinds = ['head', 'gaze', 'posture'];
  const hold = { head: 15000, gaze: 12000, posture: 30000 };
  const sampleCount = 5;
  const missing = () => ({ head: 'missing', gaze: 'missing', posture: 'missing' });
  const angle = (a, b) => Math.atan2(a, b) * 180 / Math.PI;
  const valid = p => p && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;
  const median = xs => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  const distance = (a, b, w, h) => Math.hypot((b.x - a.x) * w, (b.y - a.y) * h);
  const channel = () => ({ samples: [], baseline: null, since: null, fired: false });
  function projected(a, b, p, w, h) {
    const dx = (b.x - a.x) * w, dy = (b.y - a.y) * h;
    return ((p.x - a.x) * w * dx + (p.y - a.y) * h * dy) / (dx * dx + dy * dy);
  }

  function eye(f, w, h, a, b, iris, upper, lower) {
    const points = [f[a], f[b], f[iris], f[upper], f[lower]];
    if (!points.every(valid)) return null;
    const span = distance(f[a], f[b], w, h);
    // Reject blinks, occlusion and faces too far from the lens.
    if (span < 14 || distance(f[upper], f[lower], w, h) / span < 0.14) return null;
    const x = projected(f[a], f[b], f[iris], w, h);
    return x >= 0.1 && x <= 0.9 ? x : null;
  }

  function faceValues(f, w, h) {
    const values = {};
    if (!f || ![f[33], f[263], f[1]].every(valid)) return values;
    const a = f[33], b = f[263];
    const width = distance(a, b, w, h);
    if (width < 45 || !Number.isFinite(a.z) || !Number.isFinite(b.z)) return values;
    // Relative depth of the two outer eye corners about the vertical axis.
    // The nose projection provides an independent left/right check. Neither
    // downward pitch nor a lowered chin alone is evidence of a side turn.
    const yaw = angle((b.z - a.z) * w, width);
    const nose = projected(a, b, f[1], w, h);
    values.head = [yaw, nose];
    if (Math.abs(yaw) > 27) return values;
    const right = eye(f, w, h, 33, 133, 468, 159, 145);
    const left = eye(f, w, h, 362, 263, 473, 386, 374);
    if (right !== null && left !== null && Math.abs(right - left) < 0.24) {
      values.gaze = [right, left];
    }
    return values;
  }

  function poseValues(p, w, h) {
    if (!p) return null;
    const points = [p[11], p[12]];
    if (!points.every(pt => valid(pt) && pt.visibility >= 0.65)) return null;
    const [a, b] = points.sort((l, r) => l.x - r.x);
    if (b.x - a.x < 0.14) return null;
    // No vertical displacement: leaning down to write is expected.
    return [angle((b.y - a.y) * h, (b.x - a.x) * w), (a.x + b.x) / 2, b.x - a.x];
  }

  function moved(key, value, baseline) {
    const a = value[0] - baseline[0], b = value[1] - baseline[1];
    if (key === 'head') return Math.abs(a) >= 20 && Math.abs(b) >= 0.095;
    if (key === 'gaze') return a * b > 0 && Math.min(Math.abs(a), Math.abs(b)) >= 0.10 &&
      Math.abs((a + b) / 2) >= 0.14;
    return Math.abs(a) >= 14 || Math.abs(b) >= 0.38 * baseline[2];
  }

  function resetRun(track) {
    track.since = null;
    track.fired = false;
    track.samples.length = 0;
  }

  function calibrate() {
    const s = current;
    if (!s?.running || (!s.face && !s.pose)) return false;
    s.tracks = { head: channel(), gaze: channel(), posture: channel() };
    s.progress = 0;
    s.lastCue = performance.now() - 90000;
    report(s.onSignal, { calibration: 0, ...missing() });
    status(s, '请保持自然坐姿，平视前方约 7 秒');
    return true;
  }

  function status(s, message) {
    const unavailable = !s.face && !s.pose ? '仅支持离座和手机提醒'
      : !s.face ? '视线与转头检测不可用' : !s.pose ? '坐姿检测不可用' : '';
    const text = unavailable ? message + ' · ' + unavailable : message;
    if (s.status !== text) {
      s.status = text;
      report(s.onStatus, text);
    }
  }

  function updateSignals(s, raw, single, phone, now, scene) {
    const signal = missing();
    let progress = 0;
    for (const key of kinds) {
      const track = s.tracks[key];
      const value = single ? raw[key] : null;
      if (!value || (key === 'gaze' && signal.head === 'changed')) {
        resetRun(track);
      } else {
        if (!track.baseline) {
          const neutral = key === 'posture' || (raw.head && Math.abs(raw.head[0]) < 25);
          if (!neutral || (track.samples.length && moved(key, value, track.samples[0]))) {
            track.samples.length = 0;
          }
          if (neutral) track.samples.push(value);
          if (track.samples.length >= sampleCount) {
            track.baseline = value.map((_, j) => median(track.samples.map(v => v[j])));
            track.samples.length = 0;
          }
        }
        if (track.baseline) {
          signal[key] = moved(key, value, track.baseline) ? 'changed' : 'normal';
        }
      }
      if ((key === 'posture' ? s.pose : s.face)) {
        progress = Math.max(progress, track.baseline ? 1 : track.samples.length / sampleCount);
      }
      if (signal[key] !== 'changed' || phone || s.away) {
        track.since = null;
        track.fired = false;
      } else track.since ??= now;
    }
    s.progress = progress;
    report(s.onSignal, { calibration: progress, ...signal, scene, phone: single && phone });
    if (current !== s) return;
    if (single && (s.face || s.pose)) {
      if (progress < 1) status(s, '请保持自然坐姿，平视前方约 7 秒');
      else if (kinds.every(key => signal[key] === 'missing')) status(s, '暂未看清，请调整光线或角度');
      else status(s, '本机识别中');
    } else if (single) status(s, '本机识别中');
    if (phone || s.away || !single || now - s.lastCue < 90000) return;
    for (const key of kinds) {
      const track = s.tracks[key];
      if (!track.fired && track.since !== null && now - track.since >= hold[key]) {
        for (const other of kinds) if (s.tracks[other].since !== null) s.tracks[other].fired = true;
        s.lastCue = now;
        report(s.onEvent, key);
        break;
      }
    }
  }

  function interrupt() {
    if (current?.running) resetSignals(current);
  }

  function resetSignals(s) {
    s.lastTime = -1;
    s.lastFrameAt = performance.now();
    s.seated = false;
    s.away = false;
    s.presentCount = 0;
    s.phoneSince = s.absentSince = null;
    s.phoneAlerted = false;
    if (!s.tracks) s.tracks = { head: channel(), gaze: channel(), posture: channel() };
    for (const key of kinds) resetRun(s.tracks[key]);
    report(s.onSignal, { calibration: s.progress === 1 ? 1 : 0, ...missing() });
  }

  function scan(s, name, now) {
    if (!s[name]) return [];
    let result;
    try {
      result = s[name].detectForVideo(s.video, now);
      return name === 'pose' ? result.landmarks : result.faceLandmarks;
    } catch (_) {
      closeModel(s[name]);
      s[name] = null;
      status(s, '本机识别中');
      return [];
    } finally {
      if (name === 'pose') result?.close?.();
    }
  }

  // When an already-seated person disappears, reject covered or unlit
  // cameras. Only transient local brightness statistics are used here.
  function visibleBackground(s) {
    try {
      if (!s.exposure) {
        const canvas = document.createElement('canvas');
        canvas.width = 12; canvas.height = 9;
        s.exposure = canvas.getContext('2d', {willReadFrequently: true});
      }
      const ctx = s.exposure;
      ctx.drawImage(s.video, 0, 0, 12, 9);
      const bytes = ctx.getImageData(0, 0, 12, 9).data;
      ctx.clearRect(0, 0, 12, 9);
      let total = 0, sum2 = 0;
      for (let i = 0; i < bytes.length; i += 4) {
        const y = (bytes[i] + 2 * bytes[i + 1] + bytes[i + 2]) / 4;
        total += y; sum2 += y * y;
      }
      const avg = total / 108;
      return avg > 16 && avg < 246 && sum2 / 108 - avg * avg > 60;
    } catch (_) { return false; }
  }

  function observe(s, detections, now) {
    let people = 0, phone = false;
    for (const detection of detections) {
      for (const label of detection.categories) {
        if (label.categoryName === 'person' && label.score >= 0.4) people++;
        if (label.categoryName === 'cell phone' && label.score >= 0.48) phone = true;
      }
    }
    const faces = scan(s, 'face', now);
    const poses = scan(s, 'pose', now);
    const count = Math.max(people, faces.length, poses.length);
    const person = count > 0, single = count === 1;
    const scene = single ? 'single' : person ? 'multiple'
      : s.seated && visibleBackground(s) ? 'absent' : 'unknown';
    if (person) {
      s.absentSince = null;
      if (!single) {
        s.presentCount = 0;
        status(s, '检测到多人，请单独入镜');
      } else if (++s.presentCount >= 2) {
        s.seated = true;
        if (s.away) {
          s.away = false;
          s.lastCue = now;
          report(s.onEvent, 'back');
        }
      }
    } else {
      s.presentCount = 0;
      if (scene === 'absent') s.absentSince ??= now;
      else s.absentSince = null;
      status(s, '请让上半身入镜');
      if (scene === 'absent' && !s.away && now - s.absentSince >= 20000) {
        s.away = true;
        s.lastCue = now;
        report(s.onEvent, 'away');
      }
    }
    if (current !== s) return;
    if (!phone || !single || !s.seated) {
      s.phoneSince = null;
      s.phoneAlerted = false;
    } else {
      s.phoneSince ??= now;
      if (!s.phoneAlerted && now - s.phoneSince >= 15000 && now - s.lastCue > 20000) {
        s.phoneAlerted = true;
        if (now - s.lastPhone >= 180000) {
          s.lastPhone = s.lastCue = now;
          report(s.onEvent, 'phone');
        }
      }
    }
    if (current !== s) return;
    const w = s.video.videoWidth, h = s.video.videoHeight;
    if (s.dimensions && s.dimensions !== w + ':' + h) calibrate();
    s.dimensions = w + ':' + h;
    const raw = single ? faceValues(faces[0], w, h) : {};
    raw.posture = single ? poseValues(poses[0], w, h) : null;
    updateSignals(s, raw, single, phone, now, scene);
  }

  function fail(s, message) {
    if (current !== s) return;
    stop();
    report(s.onStatus, message);
    if (s.running) report(s.onEnd, message);
  }

  function sample(s) {
    if (current !== s) return;
    const video = s.video;
    const now = performance.now();
    if (!document.hidden) {
      if (video.readyState >= 2 && video.videoWidth && video.currentTime !== s.lastTime) {
        // Don't mistake throttling, sleep or a frozen feed for absence.
        if (now - s.lastFrameAt > 7000) resetSignals(s);
        s.lastTime = video.currentTime;
        s.lastFrameAt = now;
        try {
          const result = s.model.detectForVideo(video, now);
          observe(s, result.detections, now);
        } catch (_) {
          fail(s, '本机识别中断，摄像头已关闭');
          return;
        }
      } else if (now - s.lastFrameAt > 15000) {
        fail(s, '画面中断，摄像头已关闭');
        return;
      }
    }
    if (current === s) s.timer = setTimeout(() => sample(s), 1600);
  }

  async function init(s) {
    if (!s.video || !window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('请在支持摄像头的安全浏览器中打开');
    }
    report(s.onStatus, '等待摄像头授权');
    check(s);
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 12 } }
    });
    if (current !== s) {
      release(stream);
      throw aborted();
    }
    s.stream = stream;
    const track = stream.getVideoTracks()[0];
    if (!track || track.readyState === 'ended') throw new Error('暂时无法读取摄像头');
    track.addEventListener('ended', () => fail(s, '摄像头连接已断开'), { signal: s.abort.signal });
    s.video.muted = true;
    s.video.playsInline = true;
    s.video.srcObject = stream;
    report(s.onStatus, '正在加载本机模型 · 首次约 24 MB');
    await s.video.play();
    check(s);
    // MediaPipe installs a temporary global factory. Serialize initializations
    // if someone toggles the camera off and back on while the runtime loads.
    const job = loading.then(() => loadModel(s));
    loading = job.catch(noop);
    await job;
    check(s);
    resetSignals(s);
    document.addEventListener('visibilitychange', () => {
      resetSignals(s);
      status(s, document.hidden ? '后台已暂停识别' : '请让上半身入镜');
      if (!document.hidden && s.video.paused) s.video.play().catch(() => fail(s, '画面中断，摄像头已关闭'));
    }, { signal: s.abort.signal });
    status(s, '请让上半身入镜');
    check(s);
    s.running = true;
    s.timer = setTimeout(() => sample(s), 150);
  }

  async function start({ video, onEvent = noop, onStatus = noop, onEnd = noop, onSignal = noop } = {}) {
    stop();
    const s = current = {
      video, onEvent, onStatus, onEnd, onSignal, lastCue: -Infinity, abort: new AbortController(), lastPhone: -Infinity
    };
    const cancelled = new Promise((_, reject) => {
      s.abort.signal.addEventListener('abort', () => reject(aborted()), { once: true });
      s.timeout = setTimeout(() => reject(new Error('加载超时，建议切换稳定的网络后重试')), 140000);
    });
    try {
      await Promise.race([init(s), cancelled]);
      check(s);
    } catch (error) {
      if (current !== s) throw aborted();
      const messages = {
        NotAllowedError: '未获摄像头权限，可继续自习',
        SecurityError: '浏览器已限制摄像头访问',
        NotFoundError: '没有找到摄像头',
        NotReadableError: '摄像头可能正被其他应用占用'
      };
      const message = messages[error.name] ||
        (/^[\u4e00-\u9fff]/.test(error.message) ? error.message : '本机识别未能启动，可继续自习');
      fail(s, message);
      throw new Error(message);
    } finally {
      clearTimeout(s.timeout);
    }
  }

  window.addEventListener('pagehide', () => {
    if (current) fail(current, '摄像头已关闭');
  });
  window.DeskCamera = Object.freeze({ start, stop, calibrate, interrupt });
})();
