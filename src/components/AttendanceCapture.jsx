'use client';
import React, { useState, useEffect, useRef } from 'react';
import {
  Camera,
  Upload,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  FlipHorizontal
} from 'lucide-react';
import { aiFaceService } from '../services/aiFaceService';

export function AttendanceCapture({
  enrolledStudents,
  onDetectionsApplied
}) {
  const [mode, setMode] = useState('upload');
  const [customImageSrc, setCustomImageSrc] = useState(null);

  const videoRef = useRef(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState('environment');
  const [cameraError, setCameraError] = useState(null);

  const [isScanning, setIsScanning] = useState(false);
  const [scanResults, setScanResults] = useState(null);
  const [lowLightEnhance, setLowLightEnhance] = useState(true);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.75);
  const [showSettings, setShowSettings] = useState(false);

  const imageRef = useRef(null);

  useEffect(() => {
    if (mode !== 'camera' && isCameraActive) {
      stopCamera();
    }
  }, [mode]);

  const runScan = async () => {
    if (!customImageSrc || !imageRef.current) return;
    setIsScanning(true);

    try {
      const results = await aiFaceService.scanClassroomImage(imageRef.current, enrolledStudents, {
        enableEnhance: lowLightEnhance,
        threshold: confidenceThreshold
      });

      if (results) {
        setScanResults(results);
        const presentIds = results.detections
          .filter(d => d.studentId)
          .map(d => d.studentId);

        onDetectionsApplied(presentIds, results);
      }
    } catch (err) {
      console.error('Face scan failed:', err);
    } finally {
      setIsScanning(false);
    }
  };

  const startCamera = async (facing = cameraFacing) => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facing,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsCameraActive(true);
      }
    } catch (err) {
      console.warn('Camera error:', err);
      setCameraError('Could not access camera. Please allow camera permission or upload a photo instead.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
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
    setScanResults(null);
    stopCamera();
    setMode('upload');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setScanResults(null);
        setCustomImageSrc(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden mb-5">

      {/* Header & Mode Switch */}
      <div className="border-b border-gray-200 bg-gray-50 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-gray-800 text-base">
            Classroom Photo Capture
          </h2>
          <p className="text-xs text-gray-500">
            Upload or take a classroom photo to automatically mark Present / Absent below
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1 bg-gray-200 p-1 rounded-md text-xs font-medium">
            <button
              onClick={() => { setMode('upload'); stopCamera(); }}
              className={`px-3 py-1.5 rounded flex items-center space-x-1.5 ${
                mode === 'upload' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Photo</span>
            </button>

            <button
              onClick={() => { setMode('camera'); startCamera(); }}
              className={`px-3 py-1.5 rounded flex items-center space-x-1.5 ${
                mode === 'camera' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Use Camera</span>
            </button>
          </div>

          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium border flex items-center space-x-1 ${
              showSettings ? 'bg-blue-50 text-blue-700 border-blue-300' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Options</span>
          </button>
        </div>
      </div>

      {/* Detection Options */}
      {showSettings && (
        <div className="bg-blue-50 border-b border-blue-100 p-3 flex flex-wrap items-center justify-between gap-4 text-xs">
          <label className="flex items-center space-x-2 cursor-pointer font-medium text-gray-700">
            <input
              type="checkbox"
              checked={lowLightEnhance}
              onChange={(e) => setLowLightEnhance(e.target.checked)}
              className="rounded text-blue-600 w-4 h-4"
            />
            <span>Auto Brightness / Low-Light Fix</span>
          </label>

          <div className="flex items-center space-x-2">
            <span className="font-medium text-gray-600">Match Threshold:</span>
            <input
              type="range"
              min="0.60"
              max="0.90"
              step="0.05"
              value={confidenceThreshold}
              onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
              className="w-28"
            />
            <span className="font-bold text-blue-800">{Math.round(confidenceThreshold * 100)}%</span>
          </div>

          {customImageSrc && (
            <button
              onClick={runScan}
              className="px-3 py-1 bg-blue-600 text-white font-medium rounded hover:bg-blue-700 flex items-center space-x-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Re-scan Photo</span>
            </button>
          )}
        </div>
      )}

      {/* Viewport */}
      <div className="relative bg-gray-900 min-h-[300px] flex items-center justify-center overflow-hidden">

        {mode === 'camera' && (
          <div className="relative w-full h-full flex flex-col items-center justify-center p-4">
            {cameraError ? (
              <div className="bg-red-900/80 border border-red-600 text-red-100 p-5 rounded-lg max-w-md text-center">
                <AlertTriangle className="w-8 h-8 text-red-300 mx-auto mb-2" />
                <p className="text-sm">{cameraError}</p>
                <button
                  onClick={() => { setMode('upload'); stopCamera(); }}
                  className="mt-3 px-4 py-2 bg-blue-600 text-white rounded text-xs font-medium"
                >
                  Switch to Upload Photo
                </button>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full max-w-2xl max-h-[420px] object-cover rounded-lg border border-gray-600"
                />

                <div className="mt-3 flex items-center space-x-3">
                  <button
                    onClick={flipCamera}
                    className="p-2.5 rounded-full bg-gray-700 text-white hover:bg-gray-600"
                    title="Switch Camera"
                  >
                    <FlipHorizontal className="w-5 h-5" />
                  </button>

                  <button
                    onClick={captureCameraFrame}
                    className="px-5 py-2.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm flex items-center space-x-2"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Take Photo</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {mode === 'upload' && (
          <div className="relative w-full max-w-4xl mx-auto p-4 flex flex-col items-center justify-center">
            {customImageSrc ? (
              <div className="relative inline-block">
                <img
                  ref={imageRef}
                  src={customImageSrc}
                  alt="Classroom"
                  onLoad={runScan}
                  className="max-h-[420px] w-auto rounded block"
                />

                <button
                  onClick={() => { setCustomImageSrc(null); setScanResults(null); }}
                  className="absolute top-2 right-2 px-3 py-1 bg-gray-900/80 text-white text-xs rounded hover:bg-gray-800"
                >
                  Change Photo
                </button>
              </div>
            ) : (
              <label className="border-2 border-dashed border-gray-500 hover:border-blue-400 rounded-lg p-10 text-center cursor-pointer w-full max-w-md bg-gray-800">
                <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                <span className="block text-sm font-semibold text-white mb-1">
                  Upload Classroom Photo
                </span>
                <span className="block text-xs text-gray-400">
                  Choose a group photo to detect students automatically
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

        {isScanning && (
          <div className="absolute inset-0 bg-gray-900/70 flex flex-col items-center justify-center text-white z-20">
            <div className="w-10 h-10 border-4 border-blue-400 border-t-transparent rounded-full animate-spin mb-2" />
            <p className="text-sm font-medium">Scanning photo and marking attendance...</p>
          </div>
        )}
      </div>

      {/* Summary Bar */}
      <div className="p-3 bg-gray-50 border-t border-gray-200 flex flex-wrap items-center justify-between text-xs gap-3">
        <div className="flex items-center space-x-4">
          <span className="font-semibold text-gray-700">
            Faces Detected: {scanResults?.facesDetected || 0}
          </span>
          <span className="flex items-center space-x-1 font-semibold text-green-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Auto-Marked Present: {scanResults?.facesDetected || 0}</span>
          </span>
        </div>

        <div className="text-gray-500">
          Review Present / Absent below and click Save Attendance to submit
        </div>
      </div>

    </div>
  );
}
