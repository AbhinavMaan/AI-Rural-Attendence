import React, { useState, useEffect, useRef } from 'react';
import {
  Camera,
  Image as ImageIcon,
  Sparkles,
  Sliders,
  SunMedium,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Maximize2,
  Eye,
  UserCheck,
  HelpCircle,
  FlipHorizontal
} from 'lucide-react';
import { aiFaceService } from '../services/aiFaceService';
import { translations } from '../locales/i18n';

export function AttendanceCapture({
  enrolledStudents,
  onDetectionsApplied,
  lang
}) {
  const t = translations[lang];

  // Capture mode: 'scenarios' | 'camera' | 'upload'
  const [mode, setMode] = useState('scenarios');
  const [selectedScenario, setSelectedScenario] = useState('classroom-5a-morning.svg');
  const [customImageSrc, setCustomImageSrc] = useState(null);

  // Camera state
  const videoRef = useRef(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState('environment'); // 'user' | 'environment'
  const [cameraError, setCameraError] = useState(null);

  // AI state
  const [isScanning, setIsScanning] = useState(false);
  const [scanResults, setScanResults] = useState(null);
  const [selectedFaceBox, setSelectedFaceBox] = useState(null);
  const [lowLightEnhance, setLowLightEnhance] = useState(true);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.75);
  const [showTuning, setShowTuning] = useState(false);

  // References
  const containerRef = useRef(null);
  const imageRef = useRef(null);

  // Available scenarios
  const scenarios = [
    {
      id: 'classroom-5a-morning.svg',
      title: 'Class 5-A: Clear Morning Assembly',
      desc: '16 Present, 2 Absent (Roll 5 Vikram & Roll 13 Suresh)',
      icon: '☀️'
    },
    {
      id: 'classroom-5a-rainy.svg',
      title: 'Class 5-A: Monsoon Storm Lighting',
      desc: '14 Present, 4 Absent (Challenging low-light test)',
      icon: '🌧️'
    }
  ];

  // Auto-run AI scan on scenario change or student load
  useEffect(() => {
    if (mode === 'scenarios' && enrolledStudents.length > 0) {
      runAIScan();
    }
  }, [selectedScenario, enrolledStudents, confidenceThreshold]);

  // Clean camera on unmount or mode switch
  useEffect(() => {
    if (mode !== 'camera' && isCameraActive) {
      stopCamera();
    }
  }, [mode]);

  // Run AI Face Recognition
  const runAIScan = async () => {
    setIsScanning(true);
    setSelectedFaceBox(null);

    try {
      let results = null;

      if (mode === 'scenarios') {
        results = await aiFaceService.scanClassroomImage(null, enrolledStudents, {
          scenarioKey: selectedScenario,
          enableEnhance: lowLightEnhance,
          threshold: confidenceThreshold
        });
      } else if (customImageSrc && imageRef.current) {
        results = await aiFaceService.scanClassroomImage(imageRef.current, enrolledStudents, {
          enableEnhance: lowLightEnhance,
          threshold: confidenceThreshold
        });
      }

      if (results) {
        setScanResults(results);
        // Automatically notify parent of present student IDs
        const presentIds = results.detections
          .filter(d => d.studentId && (d.status === 'verified' || d.status === 'review'))
          .map(d => d.studentId);

        onDetectionsApplied(presentIds, results);
      }
    } catch (err) {
      console.error('AI scanning failed:', err);
    } finally {
      setIsScanning(false);
    }
  };

  // Camera Management
  const startCamera = async (facing = cameraFacing) => {
    setCameraError(null);
    try {
      const constraints = {
        video: {
          facingMode: facing,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsCameraActive(true);
      }
    } catch (err) {
      console.warn('Camera access issue:', err);
      setCameraError('Camera access not granted or unavailable on this device. You can test with preset scenarios or photo upload.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const flipCamera = () => {
    const newFacing = cameraFacing === 'environment' ? 'user' : 'environment';
    setCameraFacing(newFacing);
    stopCamera();
    startCamera(newFacing);
  };

  const captureCameraFrame = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 800;
    canvas.height = videoRef.current.videoHeight || 600;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setCustomImageSrc(dataUrl);
    stopCamera();
    setMode('upload');
  };

  // Handle image upload from disk/gallery
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCustomImageSrc(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle teacher manually confirming an ambiguous or reassigning a face
  const handleConfirmFaceCandidate = (faceDetection, newCandidateStudent) => {
    if (!scanResults) return;
    const updated = scanResults.detections.map(d => {
      if (d.id === faceDetection.id) {
        return {
          ...d,
          studentId: newCandidateStudent.id,
          studentName: `${newCandidateStudent.first_name} ${newCandidateStudent.last_name}`,
          rollNo: newCandidateStudent.roll_no,
          status: 'verified',
          confidence: 99
        };
      }
      return d;
    });

    const newScan = {
      ...scanResults,
      detections: updated,
      verifiedCount: updated.filter(d => d.status === 'verified').length,
      needsReviewCount: updated.filter(d => d.status === 'review').length
    };

    setScanResults(newScan);
    setSelectedFaceBox(null);

    const presentIds = updated
      .filter(d => d.studentId && (d.status === 'verified' || d.status === 'review'))
      .map(d => d.studentId);
    onDetectionsApplied(presentIds, newScan);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 overflow-hidden mb-6">

      {/* Top Header & Mode Tabs */}
      <div className="border-b border-stone-200 bg-stone-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
            <Sparkles className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h2 className="font-bold text-slate-800 text-base">
              {t.aiAssisting}
            </h2>
            <p className="text-xs text-slate-500">
              Edge Face Detection • 100% Offline Capable
            </p>
          </div>
        </div>

        {/* Capture Source Tabs */}
        <div className="flex items-center space-x-1 bg-stone-200/60 p-1 rounded-xl text-xs font-semibold">
          <button
            onClick={() => { setMode('scenarios'); stopCamera(); }}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 ${
              mode === 'scenarios' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{t.modeScenarios}</span>
          </button>

          <button
            onClick={() => { setMode('camera'); startCamera(); }}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 ${
              mode === 'camera' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{t.modeCamera}</span>
          </button>

          <button
            onClick={() => { setMode('upload'); stopCamera(); }}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 ${
              mode === 'upload' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{t.modeUpload}</span>
          </button>
        </div>

        {/* AI Sensitivity & Filter Toggle Button */}
        <button
          onClick={() => setShowTuning(!showTuning)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center space-x-1 transition-colors ${
            showTuning ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-white text-slate-600 border-stone-200 hover:bg-stone-50'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>AI Settings</span>
        </button>
      </div>

      {/* AI Fine-Tuning Bar (Collapsible) */}
      {showTuning && (
        <div className="bg-emerald-50/50 border-b border-emerald-100 p-4 transition-all flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={lowLightEnhance}
                onChange={(e) => setLowLightEnhance(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <span className="flex items-center gap-1">
                <SunMedium className="w-3.5 h-3.5 text-amber-600" />
                {t.lowLightEnhance} (Rural Classroom Gamma Normalization)
              </span>
            </label>
          </div>

          <div className="flex items-center space-x-3">
            <span className="font-medium text-slate-600">Threshold:</span>
            <input
              type="range"
              min="0.60"
              max="0.90"
              step="0.05"
              value={confidenceThreshold}
              onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
              className="accent-emerald-600 cursor-pointer w-28"
            />
            <span className="font-bold text-emerald-800">{Math.round(confidenceThreshold * 100)}%</span>
          </div>

          <button
            onClick={runAIScan}
            className="px-3 py-1 bg-emerald-700 text-white font-semibold rounded-lg hover:bg-emerald-800 flex items-center space-x-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Re-Scan Photo</span>
          </button>
        </div>
      )}

      {/* Preset Scenario Selector Buttons */}
      {mode === 'scenarios' && (
        <div className="bg-stone-100/60 p-3 border-b border-stone-200 flex flex-wrap gap-2 items-center">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mr-1">
            Test Scenarios:
          </span>
          {scenarios.map((sc) => (
            <button
              key={sc.id}
              onClick={() => setSelectedScenario(sc.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center space-x-2 transition-all ${
                selectedScenario === sc.id
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                  : 'bg-white text-slate-700 border-stone-300 hover:bg-stone-50'
              }`}
            >
              <span>{sc.icon}</span>
              <span className="font-semibold">{sc.title}</span>
            </button>
          ))}
        </div>
      )}

      {/* Main Interactive Canvas / Viewport */}
      <div
        ref={containerRef}
        className="relative bg-slate-950 min-h-[380px] sm:min-h-[460px] flex items-center justify-center overflow-hidden"
      >
        {/* 1. SCENARIO MODE */}
        {mode === 'scenarios' && (
          <div className="relative w-full max-w-4xl mx-auto">
            <img
              ref={imageRef}
              src={`/sample_classroom/${selectedScenario}`}
              alt="Classroom View"
              className="w-full h-auto block select-none pointer-events-none"
            />

            {/* Bounding Box SVG Overlay */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-auto"
              viewBox="0 0 1000 650"
              preserveAspectRatio="xMidYMid meet"
            >
              {scanResults?.detections.map((face) => {
                const isSelected = selectedFaceBox?.id === face.id;
                const isVerified = face.status === 'verified';
                const isReview = face.status === 'review';

                const strokeColor = isVerified ? '#22C55E' : isReview ? '#F59E0B' : '#EF4444';
                const fillColor = isVerified ? 'rgba(34, 197, 94, 0.15)' : isReview ? 'rgba(245, 158, 11, 0.2)' : 'rgba(239, 68, 68, 0.2)';

                return (
                  <g
                    key={face.id}
                    onClick={() => setSelectedFaceBox(face)}
                    className="cursor-pointer transition-transform hover:opacity-100"
                  >
                    {/* Bounding Box */}
                    <rect
                      x={face.box.x}
                      y={face.box.y}
                      width={face.box.w}
                      height={face.box.h}
                      rx="6"
                      fill={fillColor}
                      stroke={strokeColor}
                      strokeWidth={isSelected ? '4' : '2.5'}
                      strokeDasharray={isReview ? '6,3' : undefined}
                    />

                    {/* Corner Reticles */}
                    <path
                      d={`M ${face.box.x} ${face.box.y + 10} L ${face.box.x} ${face.box.y} L ${face.box.x + 10} ${face.box.y}`}
                      stroke={strokeColor}
                      strokeWidth="3.5"
                      fill="none"
                    />
                    <path
                      d={`M ${face.box.x + face.box.w - 10} ${face.box.y} L ${face.box.x + face.box.w} ${face.box.y} L ${face.box.x + face.box.w} ${face.box.y + 10}`}
                      stroke={strokeColor}
                      strokeWidth="3.5"
                      fill="none"
                    />

                    {/* Badge Pill with Roll & Name */}
                    <rect
                      x={face.box.x - 4}
                      y={face.box.y - 24}
                      width={Math.max(face.box.w + 8, 90)}
                      height="20"
                      rx="4"
                      fill={strokeColor}
                    />
                    <text
                      x={face.box.x + 2}
                      y={face.box.y - 10}
                      fontFamily="system-ui, sans-serif"
                      fontSize="11"
                      fontWeight="bold"
                      fill="#FFFFFF"
                    >
                      {face.rollNo !== '?' ? `R${face.rollNo}: ` : ''}{face.studentName.split(' ')[0]} ({face.confidence}%)
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {/* 2. CAMERA MODE */}
        {mode === 'camera' && (
          <div className="relative w-full h-full flex flex-col items-center justify-center p-4">
            {cameraError ? (
              <div className="bg-rose-900/80 border border-rose-600 text-rose-100 p-6 rounded-2xl max-w-md text-center">
                <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto mb-3" />
                <p className="text-sm font-medium">{cameraError}</p>
                <button
                  onClick={() => setMode('scenarios')}
                  className="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold"
                >
                  Switch to Preset Classroom Scenarios
                </button>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full max-w-2xl max-h-[450px] object-cover rounded-2xl border-2 border-emerald-500/50 shadow-2xl"
                />

                {/* Camera Floating Controls */}
                <div className="absolute bottom-6 flex items-center space-x-4">
                  <button
                    onClick={flipCamera}
                    className="p-3 rounded-full bg-slate-800/80 text-white hover:bg-slate-700 backdrop-blur-md border border-white/20 shadow-lg"
                    title="Switch Camera (Front / Rear)"
                  >
                    <FlipHorizontal className="w-5 h-5" />
                  </button>

                  <button
                    onClick={captureCameraFrame}
                    className="px-6 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center space-x-2 shadow-xl border-2 border-white/40 transform active:scale-95 transition-transform"
                  >
                    <Camera className="w-5 h-5" />
                    <span>Capture Classroom</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* 3. UPLOAD MODE */}
        {mode === 'upload' && (
          <div className="relative w-full max-w-4xl mx-auto p-4 flex flex-col items-center justify-center">
            {customImageSrc ? (
              <div className="relative">
                <img
                  ref={imageRef}
                  src={customImageSrc}
                  alt="Uploaded Classroom"
                  onLoad={runAIScan}
                  className="max-h-[480px] w-auto rounded-xl object-contain shadow-lg"
                />
                <button
                  onClick={() => setCustomImageSrc(null)}
                  className="absolute top-3 right-3 px-3 py-1.5 bg-slate-900/80 text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
                >
                  Choose Different Photo
                </button>
              </div>
            ) : (
              <label className="border-2 border-dashed border-stone-600 hover:border-emerald-500 rounded-3xl p-12 text-center cursor-pointer w-full max-w-md transition-colors bg-slate-900/50">
                <ImageIcon className="w-12 h-12 text-stone-400 mx-auto mb-3" />
                <span className="block text-sm font-bold text-white mb-1">
                  Upload Classroom Photo
                </span>
                <span className="block text-xs text-stone-400">
                  Select group photo taken from mobile gallery
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
        )}

        {/* Scanning Animation Overlay */}
        {isScanning && (
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex flex-col items-center justify-center text-white z-20">
            <div className="relative w-16 h-16 mb-3">
              <div className="w-16 h-16 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
              <Sparkles className="w-6 h-6 text-emerald-400 absolute inset-0 m-auto" />
            </div>
            <p className="font-bold text-sm tracking-wide">
              Analyzing Classroom Faces...
            </p>
            <p className="text-xs text-emerald-300/80 mt-1">
              Matching against enrolled students offline
            </p>
          </div>
        )}
      </div>

      {/* Face Candidate Confirmation Modal / Popover */}
      {selectedFaceBox && (
        <div className="p-4 bg-emerald-950 text-white border-t border-emerald-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-800 border border-emerald-600 flex items-center justify-center font-bold text-lg text-emerald-100">
              R{selectedFaceBox.rollNo}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base text-white">
                  {selectedFaceBox.studentName}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  selectedFaceBox.status === 'verified'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500'
                }`}>
                  {selectedFaceBox.confidence}% Confidence
                </span>
              </div>
              <p className="text-xs text-emerald-300 mt-0.5">
                {t.tapToConfirm}
              </p>
            </div>
          </div>

          {/* Candidate Alternatives */}
          <div className="flex items-center space-x-2">
            <span className="text-xs text-emerald-300 hidden md:inline">Other matches:</span>
            {selectedFaceBox.candidates?.map(({ student, score }) => (
              <button
                key={student.id}
                onClick={() => handleConfirmFaceCandidate(selectedFaceBox, student)}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-900/80 hover:bg-emerald-800 text-xs text-white border border-emerald-700 transition-colors flex items-center space-x-1"
              >
                <span>Roll {student.roll_no}: {student.first_name} ({score}%)</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              </button>
            ))}
            <button
              onClick={() => setSelectedFaceBox(null)}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white ml-2"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Bottom Summary Bar */}
      <div className="p-3.5 bg-stone-50 border-t border-stone-200 flex flex-wrap items-center justify-between text-xs gap-3">
        <div className="flex items-center space-x-4">
          <span className="flex items-center space-x-1.5 font-bold text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span>{t.facesDetected}: {scanResults?.facesDetected || 0}</span>
          </span>
          <span className="flex items-center space-x-1.5 font-semibold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>{t.verifiedCount}: {scanResults?.verifiedCount || 0}</span>
          </span>
          {scanResults?.needsReviewCount > 0 && (
            <span className="flex items-center space-x-1.5 font-semibold text-amber-700">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              <span>{t.needsReview}: {scanResults.needsReviewCount}</span>
            </span>
          )}
        </div>

        <div className="text-slate-500 font-medium">
          💡 Teachers can review and adjust student presence below
        </div>
      </div>

    </div>
  );
}
