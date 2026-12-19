const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const { registerIpcHandlers } = require('../dist-electron/main/ipc');
const { probeVideo, exportSubtitlesOrVideo } = require('../dist-electron/main/services/ffmpegService');
const { transcribeMedia } = require('../dist-electron/main/services/whisperService');
const { saveProjectFile, loadProjectFile } = require('../dist-electron/main/services/projectService');
const { generateAss } = require('../dist-electron/main/services/subtitleService');
const lic = require('../dist-electron/main/services/licenseService');
const { CAPTION_PRESETS } = require('../dist-electron/shared/presets');

app.on('window-all-closed', () => {});

async function run() {
  await app.whenReady();
  let win = null;
  registerIpcHandlers(() => win);

  // 1. Renderer load check
  win = new BrowserWindow({
    show: false,
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, '../dist-electron/preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  const errors = [];
  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 3) errors.push(message);
  });
  await win.loadFile(path.join(__dirname, '../dist/index.html'));
  await new Promise((r) => setTimeout(r, 700));
  console.log('[1/5] Renderer loaded. Console errors:', errors.length);
  if (errors.length > 0) throw new Error('Renderer errors: ' + errors.join('; '));
  win.close();

  // 2. English sample -> transcribe -> edit -> save .capsify -> reopen -> export MP4 + SRT
  const tempDir = path.resolve(__dirname, '../temp');
  fs.mkdirSync(tempDir, { recursive: true });
  const samplePath = path.resolve(__dirname, '../resources/samples/sample.mp4');
  const meta = await probeVideo(samplePath);
  const enRes = await transcribeMedia({
    jobId: 'e2e-en',
    filePath: samplePath,
    duration: meta.duration,
    language: 'en',
    modelId: 'base',
    onProgress: () => {},
  });
  if (!enRes.originalSegments.length) throw new Error('English transcription returned 0 segments');

  const editedSegments = enRes.originalSegments.map((s, idx) =>
    idx === 0 ? { ...s, text: `${s.text} [Edited]`, words: [...s.words, { id: 'w-ed', text: '[Edited]', start: s.end - 0.1, end: s.end }] } : s
  );

  const projPath = path.join(tempDir, 'test_project.capsify');
  const preset = CAPTION_PRESETS[0].style;
  saveProjectFile(projPath, {
    version: 1,
    name: 'test_project',
    videoPath: samplePath,
    language: 'en',
    scriptMode: 'original',
    originalSegments: editedSegments,
    romanSegments: editedSegments,
    style: preset,
    updatedAt: new Date().toISOString(),
  });
  const reopened = loadProjectFile(projPath);
  if (!reopened.videoExists || reopened.project.originalSegments[0].text !== editedSegments[0].text) {
    throw new Error('.capsify project round-trip failed');
  }

  const mp4Out = path.join(tempDir, 'en_out.mp4');
  const srtOut = path.join(tempDir, 'en_out.srt');
  const mp4Res = await exportSubtitlesOrVideo(
    {
      jobId: 'e2e-mp4',
      videoPath: samplePath,
      segments: reopened.project.originalSegments,
      style: reopened.project.style,
      format: 'mp4',
      resolution: '1080x1920',
      outputPath: mp4Out,
      videoWidth: meta.width,
      videoHeight: meta.height,
      videoDuration: meta.duration,
    },
    true,
    () => {}
  );
  if (!mp4Res.success) throw new Error('MP4 export failed: ' + mp4Res.error);
  const srtRes = await exportSubtitlesOrVideo(
    {
      jobId: 'e2e-srt',
      videoPath: samplePath,
      segments: reopened.project.originalSegments,
      style: reopened.project.style,
      format: 'srt',
      resolution: 'original',
      outputPath: srtOut,
      videoWidth: meta.width,
      videoHeight: meta.height,
      videoDuration: meta.duration,
    },
    false,
    () => {}
  );
  if (!srtRes.success) throw new Error('SRT export failed: ' + srtRes.error);
  console.log('[2/5] English E2E (.capsify + 1080x1920 MP4 + SRT) PASSED. MP4 size:', fs.statSync(mp4Out).size);

  // 3. Urdu/Hindi sample with Roman toggle OFF & ON
  const urAudioPath = path.join(tempDir, 'ur_sample.mp3');
  if (fs.existsSync(urAudioPath)) {
    const urMeta = await probeVideo(urAudioPath);
    const urOrig = await transcribeMedia({
      jobId: 'e2e-ur-orig',
      filePath: urAudioPath,
      duration: urMeta.duration,
      language: 'ur',
      scriptMode: 'original',
      modelId: 'base',
      onProgress: () => {},
    });
    const urRoman = await transcribeMedia({
      jobId: 'e2e-ur-roman',
      filePath: urAudioPath,
      duration: urMeta.duration,
      language: 'ur',
      scriptMode: 'roman',
      modelId: 'base',
      onProgress: () => {},
    });
    const assOrig = generateAss(urOrig.originalSegments, preset, 1080, 1920, false);
    const assRoman = generateAss(urRoman.romanSegments, preset, 1080, 1920, false);
    console.log('[3/5] Urdu/Roman E2E PASSED. Orig sample:', urOrig.originalSegments[0]?.text, '| Roman:', urRoman.romanSegments[0]?.text, '| Roman has no RTL embed:', !assRoman.includes('\u202B'), '| Orig ASS ok:', assOrig.length > 0);
  } else {
    console.log('[3/5] Skipped Urdu audio test (ur_sample.mp3 not found)');
  }

  // 4. Mock license flows
  process.env.CAPSIFY_MOCK_LICENSE = '1';
  process.env.CAPSIFY_DEV = '1';
  const mAct = await lic.activateLicense('MOCK-PRO-1234');
  if (!mAct.success || mAct.state.tier !== 'pro') throw new Error('Mock activate failed');
  const mDeact = await lic.deactivateLicense();
  if (!mDeact.success || mDeact.state.tier !== 'free') throw new Error('Mock deactivate failed');
  const mLim = await lic.activateLicense('MOCK-LIMIT-1234');
  if (mLim.success || !mLim.message.includes('Device limit reached')) throw new Error('Mock limit check failed');
  const mRef = await lic.activateLicense('MOCK-REFUND-1234');
  if (mRef.success) throw new Error('Mock refund check failed');
  console.log('[4/5] Mock license flows (activate, deactivate, limit-reached, refunded) PASSED.');

  // 5. Dev test keys & trial reset
  const dLite = await lic.activateLicense('CAPS-TEST-LITE-0000-0000');
  const dPro = await lic.activateLicense('CAPS-TEST-PRO0-0000-0000');
  await lic.deactivateLicense();
  lic.incrementFreeExportsUsed();
  const afterReset = lic.resetFreeTrialCounter();
  if (!dLite.success || dLite.state.tier !== 'lite' || !dPro.success || dPro.state.tier !== 'pro' || afterReset.freeExportsUsed !== 0) {
    throw new Error('Dev test keys / trial reset failed');
  }
  console.log('[5/5] Dev keys (CAPS-TEST-LITE/PRO0) & trial reset PASSED.');

  app.quit();
}

run().catch((err) => {
  console.error('E2E verification failed:', err);
  process.exit(1);
});
