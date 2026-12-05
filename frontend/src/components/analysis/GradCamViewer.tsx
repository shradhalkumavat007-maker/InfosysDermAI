import React from 'react';
import {
  Flame,
  Download,
  RefreshCw,
  AlertTriangle,
  Info,
  Layers,
  Image as ImageIcon,
  ShieldAlert,
} from 'lucide-react';
import type { HeatmapData } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { formatImageSrc } from '@/utils/image';

interface GradCamViewerProps {
  heatmap?: HeatmapData | null;
  originalFallbackBase64?: string | null;
  originalObjectUrl?: string | null;
  predictedClass?: string;
  analysisId?: string;
  loading?: boolean;
  error?: string | null;
  onGenerateHeatmap?: () => void;
}

function downloadBase64Png(b64Data: string, filename: string) {
  const link = document.createElement('a');
  link.href = formatImageSrc(b64Data);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function GradCamViewer({
  heatmap,
  originalFallbackBase64,
  originalObjectUrl,
  predictedClass,
  analysisId,
  loading = false,
  error = null,
  onGenerateHeatmap,
}: GradCamViewerProps) {
  const originalSrc = heatmap?.original_base64
    ? formatImageSrc(heatmap.original_base64)
    : originalObjectUrl
      ? originalObjectUrl
      : originalFallbackBase64
        ? formatImageSrc(originalFallbackBase64)
        : null;

  return (
    <div className="space-y-4">
      {/* Header Metadata Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-cool-200 bg-cool-50 px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-navy-900">
            <Flame className="h-4 w-4 text-primary-700" />
            Explainability Visualization
          </span>
          {heatmap?.available ? (
            <Badge tone="success">
              {heatmap.method || 'Grad-CAM'} Ready
            </Badge>
          ) : (
            <Badge tone="warning">
              Heatmap Unavailable
            </Badge>
          )}
          {heatmap?.target_layer && (
            <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[11px] font-mono text-cool-700 border border-cool-200">
              <Layers className="h-3 w-3 text-primary-600" />
              Layer: {heatmap.target_layer}
            </span>
          )}
          {heatmap?.model_type && (
            <span className="rounded bg-white px-2 py-0.5 text-[11px] text-cool-600 border border-cool-200">
              Architecture: {heatmap.model_type}
            </span>
          )}
        </div>

        {onGenerateHeatmap && (
          <button
            type="button"
            onClick={onGenerateHeatmap}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cool-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-navy-800 hover:bg-cool-100 disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Generating...' : heatmap?.available ? 'Refresh Grad-CAM' : 'Check / Generate Heatmap'}
          </button>
        )}
      </div>

      {/* Loading Indicator */}
      {loading && (
        <div className="flex items-center gap-2.5 rounded-lg border border-primary-200 bg-primary-50/70 p-3 text-xs text-primary-900">
          <RefreshCw className="h-4 w-4 animate-spin text-primary-700 shrink-0" />
          <span>
            Computing explainability saliency map from convolutional feature gradients...
          </span>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Side-by-Side Authentic Grad-CAM Panels */}
      {heatmap?.available && heatmap.heatmap_base64 && heatmap.overlay_base64 ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="overflow-hidden rounded-xl border border-cool-200 bg-white">
              <div className="border-b border-cool-200 bg-cool-50 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-navy-800">
                1. Original Image
              </div>
              <div className="flex aspect-square items-center justify-center bg-cool-100/50 p-2">
                {originalSrc ? (
                  <img
                    src={originalSrc}
                    alt="Original skin lesion"
                    className="max-h-full max-w-full rounded-lg object-contain"
                  />
                ) : (
                  <span className="text-xs text-cool-400">Preview unavailable</span>
                )}
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-cool-200 bg-white">
              <div className="flex items-center justify-between border-b border-cool-200 bg-cool-50 px-3 py-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-navy-800">
                  2. Grad-CAM Heatmap
                </span>
                <button
                  type="button"
                  onClick={() =>
                    downloadBase64Png(
                      heatmap.heatmap_base64!,
                      `DermAI_Heatmap_${analysisId || 'scan'}.png`
                    )
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-700 hover:text-primary-800"
                >
                  <Download className="h-3 w-3" /> PNG
                </button>
              </div>
              <div className="flex aspect-square items-center justify-center bg-cool-100/50 p-2">
                <img
                  src={formatImageSrc(heatmap.heatmap_base64)}
                  alt={`Grad-CAM heatmap for ${predictedClass || 'predicted lesion'}`}
                  className="max-h-full max-w-full rounded-lg object-contain"
                />
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-cool-200 bg-white">
              <div className="flex items-center justify-between border-b border-cool-200 bg-cool-50 px-3 py-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-navy-800">
                  3. Clinical Overlay
                </span>
                <button
                  type="button"
                  onClick={() =>
                    downloadBase64Png(
                      heatmap.overlay_base64!,
                      `DermAI_Overlay_${analysisId || 'scan'}.png`
                    )
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-700 hover:text-primary-800"
                >
                  <Download className="h-3 w-3" /> PNG
                </button>
              </div>
              <div className="flex aspect-square items-center justify-center bg-cool-100/50 p-2">
                <img
                  src={formatImageSrc(heatmap.overlay_base64)}
                  alt={`Grad-CAM overlay for ${predictedClass || 'predicted lesion'}`}
                  className="max-h-full max-w-full rounded-lg object-contain"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-[11px] text-emerald-900">
            <span>
              <strong>Target Class:</strong> {heatmap.target_class_name || predictedClass || 'Predicted Class'} — Regions in warm red/yellow indicate higher gradient sensitivity in <code className="font-mono">{heatmap.target_layer}</code>.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadBase64Png(
                    heatmap.heatmap_base64!,
                    `DermAI_Heatmap_${analysisId || 'scan'}.png`
                  )
                }
                className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-white px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <Download className="h-3 w-3" /> Download Heatmap
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadBase64Png(
                    heatmap.overlay_base64!,
                    `DermAI_Overlay_${analysisId || 'scan'}.png`
                  )
                }
                className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 font-semibold text-white hover:bg-emerald-800"
              >
                <Download className="h-3 w-3" /> Download Overlay
              </button>
            </div>
          </div>
        </>
      ) : (
        /* Truthful Unavailable State — Never render fake/simulated heatmaps */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="overflow-hidden rounded-xl border border-cool-200 bg-white">
            <div className="border-b border-cool-200 bg-cool-50 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-navy-800">
              Uploaded / Saved Image
            </div>
            <div className="flex aspect-square items-center justify-center bg-cool-100/50 p-2">
              {originalSrc ? (
                <img
                  src={originalSrc}
                  alt="Uploaded skin lesion"
                  className="max-h-full max-w-full rounded-lg object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-1 text-xs text-cool-400">
                  <ImageIcon className="h-6 w-6" />
                  <span>No image preview</span>
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-2 flex flex-col justify-between rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950">
            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-amber-950">
                    Grad-CAM Heatmap Not Available for Current Engine Mode
                  </h4>
                  <p className="mt-1 leading-relaxed text-amber-900">
                    {heatmap?.reason ||
                      'No trained CNN weight checkpoint is currently loaded in the backend, so authentic gradient-based class activation mapping cannot be computed.'}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-amber-200 bg-white/80 p-3 text-[11px] text-cool-700 space-y-1">
                <p className="flex items-center gap-1.5 font-semibold text-navy-900">
                  <Info className="h-3.5 w-3.5 text-primary-700" />
                  Why a synthetic overlay is intentionally withheld:
                </p>
                <p>
                  To preserve clinical explainability integrity, DermAI never displays random, blurred, or heuristic masks disguised as Grad-CAM. Morphological scoring is currently computed via OpenCV ABCD contour and color-variance analysis. Once a trained PyTorch CNN checkpoint (<code className="font-mono text-[10px]">backend/models/weights.pth</code>) is installed, Grad-CAM targeting the final convolutional layer activates automatically.
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/80 pt-2.5 text-[11px] text-amber-800">
              <span>Status: <strong>{heatmap?.status || 'unavailable'}</strong></span>
              <span>Predicted Class: <strong>{predictedClass || heatmap?.target_class_name || 'N/A'}</strong></span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
