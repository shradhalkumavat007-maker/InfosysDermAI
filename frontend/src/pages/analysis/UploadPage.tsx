import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ScanLine,
  UploadCloud,
  AlertTriangle,
  Activity,
  Info,
  RefreshCw,
  Server,
  Calendar,
  FileText,
  Camera,
  Flame,
  ArrowLeft,
  X,
  Check,
  RotateCcw,
  SwitchCamera,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MedicalDisclaimer } from '@/components/ui/MedicalDisclaimer';
import { GradCamViewer } from '@/components/analysis/GradCamViewer';
import { useAuth } from '@/context/AuthContext';
import type { HeatmapData, SkinAnalysisRecord } from '@/types';
import {
  checkBackendHealth,
  predictSkinCondition,
  fetchAnalysisById,
  generateAnalysisHeatmap,
  getAuthToken,
  type DiseasePredictionResponse,
  type HealthCheckResponse,
} from '@/services/api';

type ResultTab = 'overview' | 'heatmap';

export function UploadPage() {
  const { user } = useAuth();

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [bodyLocation, setBodyLocation] = useState('Left forearm');
  const [loading, setLoading] = useState(false);
  const [progressStep, setProgressStep] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [predictionResponse, setPredictionResponse] = useState<DiseasePredictionResponse | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>('overview');
  const [heatmapOverride, setHeatmapOverride] = useState<HeatmapData | null>(null);
  const [heatmapLoading, setHeatmapLoading] = useState(false);
  const [heatmapError, setHeatmapError] = useState<string | null>(null);
  const [backendHealth, setBackendHealth] = useState<HealthCheckResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Live device camera modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [capturedPhoto, setCapturedPhoto] = useState<{ dataUrl: string; blob: Blob } | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const attachStreamToVideo = useCallback(() => {
    const videoEl = videoRef.current;
    const activeStream = streamRef.current;
    if (videoEl && activeStream) {
      if (videoEl.srcObject !== activeStream) {
        videoEl.srcObject = activeStream;
      }
      videoEl.play().catch(() => {
        // Autoplay promise handled gracefully; muted + playsInline allows live preview
      });
    }
  }, []);

  const startCamera = useCallback(
    async (targetFacing: 'environment' | 'user') => {
      stopCameraStream();
      setCapturedPhoto(null);
      setCameraError(null);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Live camera API (getUserMedia) is unavailable in this browser or context (requires HTTPS or localhost). You can still capture via the device file/camera picker below.'
        );
        return;
      }

      setCameraStarting(true);
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: targetFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch {
          // Fallback cleanly for desktop webcams that reject facingMode constraints
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }
        streamRef.current = stream;
        attachStreamToVideo();
      } catch (err: unknown) {
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Camera permission was denied. Please allow camera access in your browser settings and try again.'
            : err instanceof Error && err.name === 'NotFoundError'
              ? 'No camera device was detected on this device.'
              : err instanceof Error
                ? `Unable to access camera: ${err.message}`
                : 'Unable to open device camera.';
        setCameraError(msg);
      } finally {
        setCameraStarting(false);
      }
    },
    [attachStreamToVideo, stopCameraStream]
  );

  useEffect(() => {
    if (cameraOpen && !capturedPhoto) {
      attachStreamToVideo();
    }
  }, [cameraOpen, capturedPhoto, attachStreamToVideo]);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const handleOpenCamera = () => {
    setCameraOpen(true);
    startCamera(facingMode);
  };

  const handleCloseCamera = () => {
    stopCameraStream();
    setCameraOpen(false);
    setCapturedPhoto(null);
    setCameraError(null);
  };

  const handleSwitchCamera = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    startCamera(nextMode);
  };

  const handleCapturePhoto = () => {
    const videoEl = videoRef.current;
    if (!videoEl || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
      setCameraError('Camera preview is still warming up. Please wait a moment before capturing.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = videoEl.videoWidth;
    canvas.height = videoEl.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCameraError('Failed to initialize capture canvas.');
      return;
    }
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError('Failed to encode captured frame. Please try again.');
          return;
        }
        stopCameraStream();
        setCapturedPhoto({ dataUrl, blob });
      },
      'image/jpeg',
      0.92
    );
  };

  const handleRetakePhoto = () => {
    setCapturedPhoto(null);
    startCamera(facingMode);
  };

  const handleUseCapturedPhoto = () => {
    if (!capturedPhoto) return;
    const capturedFile = new File(
      [capturedPhoto.blob],
      `skin-camera-${Date.now()}.jpg`,
      { type: 'image/jpeg' }
    );
    handleFileSelect(capturedFile);
    handleCloseCamera();
  };

  const checkHealth = async () => {
    setHealthLoading(true);
    try {
      const res = await checkBackendHealth();
      setBackendHealth(res);
    } catch {
      setBackendHealth(null);
    } finally {
      setHealthLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const handleFileSelect = (selectedFile: File) => {
    setError(null);
    setPredictionResponse(null);

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/bmp'];
    if (!allowedTypes.includes(selectedFile.type)) {
      setError(`Unsupported file type: ${selectedFile.type}. Please upload JPG, PNG, WEBP, or BMP.`);
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File is too large (maximum size is 10 MB).');
      return;
    }

    setFile(selectedFile);
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    if (!getAuthToken()) {
      setError('Authentication required. Please sign in again to submit an AI skin analysis.');
      return;
    }
    setLoading(true);
    setError(null);
    setHeatmapOverride(null);
    setHeatmapError(null);
    setActiveTab('overview');
    setProgressStep('Uploading skin lesion image to FastAPI backend (Port 8000)...');

    try {
      setTimeout(() => setProgressStep('Running OpenCV Laplacian blur and contrast checks...'), 400);
      setTimeout(() => setProgressStep('Computing ABCD morphological lesion parameters & explainability hooks...'), 900);
      setTimeout(() => setProgressStep('Evaluating confidence score and generating report...'), 1400);

      const result = await predictSkinCondition(
        file,
        user?.id,
        user?.name,
        bodyLocation
      );
      setPredictionResponse(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Analysis failed. Please verify the FastAPI backend is running.');
    } finally {
      setLoading(false);
      setProgressStep('');
    }
  };

  const handleGenerateHeatmap = async () => {
    const analysisId = predictionResponse?.analysis_id;
    if (!analysisId) return;
    setHeatmapLoading(true);
    setHeatmapError(null);
    try {
      const hm = await generateAnalysisHeatmap(analysisId);
      setHeatmapOverride(hm);
    } catch (err: unknown) {
      setHeatmapError(err instanceof Error ? err.message : 'Failed to evaluate Grad-CAM heatmap.');
    } finally {
      setHeatmapLoading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPreviewUrl(null);
    setPredictionResponse(null);
    setHeatmapOverride(null);
    setHeatmapError(null);
    setActiveTab('overview');
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const activeHeatmap =
    heatmapOverride ??
    predictionResponse?.heatmap ??
    predictionResponse?.prediction?.heatmap ??
    null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Skin Disease Prediction & Lesion Analysis"
        description="Upload a dermoscopy or high-resolution close-up skin photo for OpenCV quality verification and ABCD morphological analysis."
      />

      {/* Backend Health Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cool-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <Server className="h-4 w-4 text-cool-500" />
          <span className="text-xs font-medium text-navy-800">Backend API (FastAPI @ Port 8000):</span>
          {backendHealth ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Connected & Healthy
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 border border-red-200">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
              Offline / Reconnecting
            </span>
          )}
        </div>
        <button
          onClick={checkHealth}
          disabled={healthLoading}
          className="text-xs font-medium text-primary-700 hover:text-primary-800 inline-flex items-center gap-1"
        >
          <RefreshCw className={`h-3 w-3 ${healthLoading ? 'animate-spin' : ''}`} />
          Check Health
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upload & Setup Card */}
        <Card>
          <CardHeader
            title="Image Acquisition"
            subtitle="JPG, PNG, WEBP up to 10 MB"
          />

          <div className="space-y-4">
            {/* Body Location Selection */}
            <div>
              <label className="label text-xs">Body Location of Lesion</label>
              <select
                value={bodyLocation}
                onChange={(e) => setBodyLocation(e.target.value)}
                className="input text-xs"
              >
                <option value="Left forearm">Left forearm</option>
                <option value="Right forearm">Right forearm</option>
                <option value="Back — upper">Back — upper</option>
                <option value="Back — lower">Back — lower</option>
                <option value="Right cheek / Face">Right cheek / Face</option>
                <option value="Left cheek / Face">Left cheek / Face</option>
                <option value="Chest / Torso">Chest / Torso</option>
                <option value="Right shoulder">Right shoulder</option>
                <option value="Left shoulder">Left shoulder</option>
                <option value="Leg / Thigh">Leg / Thigh</option>
                <option value="Neck / Scalp">Neck / Scalp</option>
              </select>
            </div>

            {/* Dropzone */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-all ${previewUrl
                  ? 'border-primary-400 bg-primary-50/20'
                  : 'border-cool-300 hover:border-primary-400 hover:bg-cool-50'
                }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/bmp"
                onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                className="hidden"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                className="hidden"
              />

              {previewUrl ? (
                <div className="space-y-3">
                  <img
                    src={previewUrl}
                    alt="Skin preview"
                    className="mx-auto max-h-48 rounded-lg object-contain shadow-sm border border-cool-200"
                  />
                  <p className="text-xs font-semibold text-navy-800">{file?.name}</p>
                  <p className="text-[11px] text-cool-500">
                    Click or drag a new image to replace
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                    <UploadCloud className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-semibold text-navy-900">
                    Drag and drop skin lesion photo here
                  </p>
                  <p className="text-xs text-cool-500">
                    or click to browse from your device
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cool-200 bg-cool-50 px-3 py-1.5 font-medium text-navy-800 hover:bg-cool-100"
              >
                <UploadCloud className="h-3.5 w-3.5 text-primary-700" />
                Browse Desktop / Gallery
              </button>
              <button
                type="button"
                onClick={handleOpenCamera}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary-200 bg-primary-50 px-3 py-1.5 font-medium text-primary-800 hover:bg-primary-100"
              >
                <Camera className="h-3.5 w-3.5" />
                Capture via Mobile Camera
              </button>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleAnalyze}
                disabled={!file || loading}
                className="btn-primary flex-1 justify-center py-2.5 text-sm"
              >
                <ScanLine className="h-4 w-4" />
                {loading ? 'Analyzing Skin Lesion...' : 'Execute AI Analysis'}
              </button>

              {file && (
                <button
                  onClick={handleReset}
                  disabled={loading}
                  className="btn-secondary px-4 py-2.5 text-sm"
                >
                  Clear
                </button>
              )}
            </div>

            {loading && (
              <div className="rounded-lg bg-cool-50 p-3 text-xs text-cool-700 border border-cool-200">
                <div className="flex items-center gap-2">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-primary-600" />
                  <span className="font-semibold">{progressStep}</span>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Results Card */}
        <Card>
          <CardHeader
            title="Analysis & Prediction Output"
            subtitle="Dermatological computer vision & Grad-CAM explainability"
            action={
              predictionResponse && (
                <button
                  type="button"
                  onClick={() => setActiveTab('heatmap')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border transition-colors ${
                    activeTab === 'heatmap'
                      ? 'bg-primary-700 text-white border-primary-700'
                      : 'bg-primary-50 text-primary-800 border-primary-200 hover:bg-primary-100'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  Heatmap
                </button>
              )
            }
          />

          {!predictionResponse ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center p-8 text-center text-cool-400">
              <Activity className="h-12 w-12 text-cool-300 stroke-1 mb-2" />
              <p className="text-sm font-medium text-navy-800">Awaiting Lesion Upload</p>
              <p className="mt-1 text-xs text-cool-400 max-w-xs">
                Upload a photo on the left and click "Execute AI Analysis" to compute quality scores, ABCD metrics, and explainability.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              {/* Result View Tabs */}
              <div className="flex items-center gap-2 border-b border-cool-200 pb-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === 'overview'
                      ? 'bg-navy-900 text-white'
                      : 'text-cool-600 hover:bg-cool-100'
                  }`}
                >
                  Prediction & ABCD Overview
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('heatmap')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === 'heatmap'
                      ? 'bg-navy-900 text-white'
                      : 'text-cool-600 hover:bg-cool-100'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  Grad-CAM Heatmap
                  <span className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] ${
                    activeHeatmap?.available ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {activeHeatmap?.available ? 'Ready' : 'Info'}
                  </span>
                </button>
              </div>

              {activeTab === 'heatmap' ? (
                <GradCamViewer
                  heatmap={activeHeatmap}
                  originalFallbackBase64={predictionResponse.preview_base64}
                  originalObjectUrl={previewUrl}
                  predictedClass={predictionResponse.prediction.predicted_class}
                  analysisId={predictionResponse.analysis_id}
                  loading={heatmapLoading}
                  error={heatmapError}
                  onGenerateHeatmap={handleGenerateHeatmap}
                />
              ) : (
                <div className="space-y-5">
                  {/* Primary Diagnosis & Confidence */}
                  <div className="rounded-xl border border-primary-200 bg-gradient-to-r from-primary-50 to-white p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-primary-800">
                          Evaluated Classification
                        </span>
                        <h3 className="text-base font-bold text-navy-900 mt-0.5">
                          {predictionResponse.prediction.predicted_class}
                        </h3>
                      </div>
                      <Badge tone={predictionResponse.prediction.risk_level === 'low' ? 'success' : predictionResponse.prediction.risk_level === 'moderate' ? 'warning' : 'danger'}>
                        {predictionResponse.prediction.risk_level.toUpperCase()} RISK
                      </Badge>
                    </div>

                    {/* Confidence Bar */}
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs font-semibold text-navy-900">
                        <span>Confidence Score</span>
                        <span>{predictionResponse.prediction.confidence_percentage}</span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-cool-200">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            predictionResponse.prediction.risk_level === 'low'
                              ? 'bg-emerald-500'
                              : predictionResponse.prediction.risk_level === 'high'
                                ? 'bg-red-500'
                                : 'bg-amber-500'
                          }`}
                          style={{ width: `${predictionResponse.prediction.confidence * 100}%` }}
                        />
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-cool-700 leading-relaxed">
                      {predictionResponse.prediction.recommendation}
                    </p>
                  </div>

                  {/* Model Transparency & Demonstration Tag */}
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
                    <div className="flex items-start gap-2">
                      <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <strong className="block font-semibold">Model Transparency & Research Disclosure:</strong>
                        <span>{predictionResponse.prediction.execution_mode}.</span>
                      </div>
                    </div>
                  </div>

                  {/* ABCD Dermoscopy Breakdown */}
                  {predictionResponse.prediction.abcd_breakdown && (
                    <div>
                      <h4 className="font-bold text-navy-900 mb-2">ABCD Dermoscopy Assessment</h4>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-lg border border-cool-200 bg-white p-2.5">
                          <p className="font-semibold text-navy-900">A — Asymmetry</p>
                          <p className="text-primary-700 font-bold">{predictionResponse.prediction.abcd_breakdown.asymmetry.status}</p>
                          <p className="text-[10px] text-cool-400 mt-0.5">{predictionResponse.prediction.abcd_breakdown.asymmetry.description}</p>
                        </div>

                        <div className="rounded-lg border border-cool-200 bg-white p-2.5">
                          <p className="font-semibold text-navy-900">B — Border</p>
                          <p className="text-primary-700 font-bold">{predictionResponse.prediction.abcd_breakdown.border.status}</p>
                          <p className="text-[10px] text-cool-400 mt-0.5">{predictionResponse.prediction.abcd_breakdown.border.description}</p>
                        </div>

                        <div className="rounded-lg border border-cool-200 bg-white p-2.5">
                          <p className="font-semibold text-navy-900">C — Color</p>
                          <p className="text-primary-700 font-bold">{predictionResponse.prediction.abcd_breakdown.color.status}</p>
                          <p className="text-[10px] text-cool-400 mt-0.5">{predictionResponse.prediction.abcd_breakdown.color.description}</p>
                        </div>

                        <div className="rounded-lg border border-cool-200 bg-white p-2.5">
                          <p className="font-semibold text-navy-900">D — Diameter</p>
                          <p className="text-primary-700 font-bold">~{predictionResponse.prediction.abcd_breakdown.diameter.estimated_mm} mm</p>
                          <p className="text-[10px] text-cool-400 mt-0.5">{predictionResponse.prediction.abcd_breakdown.diameter.status}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Image Quality Checks */}
                  <div className="rounded-lg border border-cool-200 bg-cool-50 p-3">
                    <div className="flex items-center justify-between font-semibold text-navy-900">
                      <span>OpenCV Image Quality Assessment</span>
                      <Badge tone={predictionResponse.quality.overall_quality === 'pass' ? 'success' : 'warning'}>
                        {predictionResponse.quality.overall_quality.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px]">
                      <div className="bg-white p-1.5 rounded border border-cool-200">
                        <span className="text-cool-400 block">Clarity</span>
                        <strong className="text-navy-900">{predictionResponse.quality.clarity_status}</strong>
                      </div>
                      <div className="bg-white p-1.5 rounded border border-cool-200">
                        <span className="text-cool-400 block">Lighting</span>
                        <strong className="text-navy-900">{predictionResponse.quality.brightness_status}</strong>
                      </div>
                      <div className="bg-white p-1.5 rounded border border-cool-200">
                        <span className="text-cool-400 block">Resolution</span>
                        <strong className="text-navy-900">{predictionResponse.metadata.width}×{predictionResponse.metadata.height}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Next Steps: Saved View / Book Appointment / Reports */}
              <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-cool-200">
                {predictionResponse.analysis_id && (
                  <Link
                    to={`/analysis/${predictionResponse.analysis_id}`}
                    className="btn-secondary justify-center text-xs py-2 px-3"
                  >
                    <Flame className="h-3.5 w-3.5 text-primary-700" /> Full Saved View
                  </Link>
                )}
                <Link
                  to="/appointments"
                  className="btn-primary flex-1 justify-center text-xs py-2"
                >
                  <Calendar className="h-3.5 w-3.5" /> Book Consultation
                </Link>
                <Link
                  to="/reports"
                  className="btn-secondary flex-1 justify-center text-xs py-2"
                >
                  <FileText className="h-3.5 w-3.5" /> Clinical Reports
                </Link>
              </div>
            </div>
          )}
        </Card>
      </div>

      <MedicalDisclaimer />

      {/* Live Device Camera Modal (getUserMedia) */}
      {cameraOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Live Device Camera Capture"
        >
          <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-cool-200 bg-white shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between border-b border-cool-200 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-primary-700" />
                <h3 className="text-sm font-bold text-navy-900">
                  Live Skin Lesion Camera Capture
                </h3>
                <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-semibold text-primary-700 border border-primary-200">
                  {facingMode === 'environment' ? 'Rear Camera' : 'Front Camera'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCloseCamera}
                className="rounded-lg p-1 text-cool-400 hover:bg-cool-100 hover:text-navy-900"
                aria-label="Close camera"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {cameraError ? (
                <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                    <p className="leading-relaxed">{cameraError}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startCamera(facingMode)}
                      className="btn-primary py-1.5 px-3 text-xs"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Retry Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleCloseCamera();
                        cameraInputRef.current?.click();
                      }}
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      <Camera className="h-3.5 w-3.5" /> Native Device Capture Fallback
                    </button>
                  </div>
                </div>
              ) : capturedPhoto ? (
                <div className="space-y-3">
                  <div className="overflow-hidden rounded-xl border border-cool-200 bg-black flex items-center justify-center max-h-[380px]">
                    <img
                      src={capturedPhoto.dataUrl}
                      alt="Captured lesion preview"
                      className="max-h-[380px] w-full object-contain"
                    />
                  </div>
                  <p className="text-center text-xs text-cool-600">
                    Review focus and lighting before loading this capture into AI Skin Analysis.
                  </p>
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-xl border border-cool-200 bg-navy-950 aspect-video flex items-center justify-center">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full object-cover"
                  />
                  {cameraStarting && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-navy-950/80 text-xs text-white">
                      <RefreshCw className="h-6 w-6 animate-spin text-primary-400" />
                      <span>Starting device camera stream...</span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cool-200 pt-3">
                <button
                  type="button"
                  onClick={handleCloseCamera}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  Cancel
                </button>

                {!cameraError && !capturedPhoto && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSwitchCamera}
                      disabled={cameraStarting}
                      className="btn-secondary py-2 px-3 text-xs"
                      title="Switch between rear and front cameras"
                    >
                      <SwitchCamera className="h-4 w-4 text-primary-700" />
                      Flip Camera
                    </button>
                    <button
                      type="button"
                      onClick={handleCapturePhoto}
                      disabled={cameraStarting}
                      className="btn-primary py-2 px-4 text-xs font-semibold"
                    >
                      <Camera className="h-4 w-4" />
                      Capture Photo
                    </button>
                  </div>
                )}

                {capturedPhoto && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRetakePhoto}
                      className="btn-secondary py-2 px-3.5 text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Retake
                    </button>
                    <button
                      type="button"
                      onClick={handleUseCapturedPhoto}
                      className="btn-primary py-2 px-4 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 border-emerald-600"
                    >
                      <Check className="h-4 w-4" />
                      Use Photo
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AnalysisPage() {
  const { analysisId } = useParams<{ analysisId: string }>();
  const [record, setRecord] = useState<SkinAnalysisRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>('heatmap');
  const [heatmapLoading, setHeatmapLoading] = useState(false);
  const [heatmapError, setHeatmapError] = useState<string | null>(null);

  useEffect(() => {
    if (!analysisId) {
      setLoading(false);
      return;
    }
    let mounted = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchAnalysisById(analysisId);
        if (mounted) setRecord(data);
      } catch (err: unknown) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Unable to load analysis record.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [analysisId]);

  const handleGenerateHeatmap = async () => {
    if (!analysisId) return;
    setHeatmapLoading(true);
    setHeatmapError(null);
    try {
      const hm = await generateAnalysisHeatmap(analysisId);
      setRecord((prev) => (prev ? { ...prev, heatmap: hm } : prev));
    } catch (err: unknown) {
      setHeatmapError(err instanceof Error ? err.message : 'Heatmap generation failed.');
    } finally {
      setHeatmapLoading(false);
    }
  };

  if (!analysisId) {
    return <UploadPage />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title={`Skin Analysis Case ${analysisId}`}
          description="Saved lesion classification, ABCD evaluation, and Grad-CAM explainability visualization."
        />
        <Link to="/history" className="btn-secondary text-xs">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to History
        </Link>
      </div>

      {loading ? (
        <Card>
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-cool-500">
            <RefreshCw className="h-4 w-4 animate-spin text-primary-600" />
            Loading saved analysis record...
          </div>
        </Card>
      ) : error || !record ? (
        <Card>
          <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-700">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
            <span>{error || 'Analysis record not found or access denied.'}</span>
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader
            title={`${record.prediction.predicted_class} — ${record.body_location || 'Skin Lesion'}`}
            subtitle={`Patient: ${record.patient_name} · Recorded ${record.created_at}`}
            action={
              <Badge tone={record.prediction.risk_level === 'low' ? 'success' : record.prediction.risk_level === 'moderate' ? 'warning' : 'danger'}>
                {record.prediction.risk_level.toUpperCase()} RISK ({record.prediction.confidence_percentage})
              </Badge>
            }
          />

          <div className="space-y-5 text-xs">
            <div className="flex items-center gap-2 border-b border-cool-200 pb-2">
              <button
                type="button"
                onClick={() => setActiveTab('heatmap')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  activeTab === 'heatmap' ? 'bg-navy-900 text-white' : 'text-cool-600 hover:bg-cool-100'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                Grad-CAM Heatmap
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  activeTab === 'overview' ? 'bg-navy-900 text-white' : 'text-cool-600 hover:bg-cool-100'
                }`}
              >
                Overview & ABCD Metrics
              </button>
            </div>

            {activeTab === 'heatmap' ? (
              <GradCamViewer
                heatmap={record.heatmap ?? record.prediction.heatmap ?? null}
                originalFallbackBase64={record.image_preview_base64}
                predictedClass={record.prediction.predicted_class}
                analysisId={record.id}
                loading={heatmapLoading}
                error={heatmapError}
                onGenerateHeatmap={handleGenerateHeatmap}
              />
            ) : (
              <div className="space-y-4">
                <p className="rounded-lg border border-cool-200 bg-cool-50 p-3 text-cool-700 leading-relaxed">
                  {record.prediction.recommendation}
                </p>
                {record.prediction.abcd_breakdown && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-cool-200 p-3">
                      <span className="font-semibold text-navy-900 block">A — Asymmetry</span>
                      <span className="font-bold text-primary-700">{record.prediction.abcd_breakdown.asymmetry.status}</span>
                    </div>
                    <div className="rounded-lg border border-cool-200 p-3">
                      <span className="font-semibold text-navy-900 block">B — Border</span>
                      <span className="font-bold text-primary-700">{record.prediction.abcd_breakdown.border.status}</span>
                    </div>
                    <div className="rounded-lg border border-cool-200 p-3">
                      <span className="font-semibold text-navy-900 block">C — Color</span>
                      <span className="font-bold text-primary-700">{record.prediction.abcd_breakdown.color.status}</span>
                    </div>
                    <div className="rounded-lg border border-cool-200 p-3">
                      <span className="font-semibold text-navy-900 block">D — Diameter</span>
                      <span className="font-bold text-primary-700">~{record.prediction.abcd_breakdown.diameter.estimated_mm} mm</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>
      )}

      <MedicalDisclaimer />
    </div>
  );
}
