import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { StaffRole } from '../types.ts';

interface BiAiResponse {
  headline: string;
  confidenceRange: string;
  assumptions: string[];
  insights: Array<{
    title: string;
    detail: string;
    recommendedAction: string;
  }>;
}

interface ManagementAiAnalystProps {
  mode: 'forecast' | 'hr' | 'marketing' | 'feedback';
  role: StaffRole;
  title: string;
  description: string;
  buttonLabel: string;
}

export function ManagementAiAnalyst({
  mode,
  role,
  title,
  description,
  buttonLabel,
}: ManagementAiAnalystProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<BiAiResponse | null>(null);

  const runAnalysis = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/bi-assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-staff-role': role,
        },
        body: JSON.stringify({
          mode,
          customQuestion: question.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI analysis failed.');
      }
      setResult(data);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate analysis.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-[#E7C2D4] rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#2A1824] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#E11D74]" />
            <span>{title}</span>
          </h3>
          <p className="text-xs text-[#6B4A5D] mt-0.5">{description}</p>
        </div>
        <button
          type="button"
          onClick={runAnalysis}
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-[#E11D74] hover:bg-[#BE185D] disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
        >
          {loading ? 'Analyzing Live Data...' : buttonLabel}
        </button>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Optional: Ask a specific management question..."
          className="flex-1 px-3 py-2 rounded-lg border border-[#F3D1E2] bg-[#FFF9FC] text-xs text-[#2A1824]"
        />
      </div>

      {errorMsg && (
        <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
          {errorMsg}
        </div>
      )}

      {result && (
        <div className="pt-3 border-t border-[#F3D1E2] space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-semibold text-[#2A1824]">{result.headline}</p>
            <span className="font-mono text-[11px] text-[#5C3A4E]">
              Confidence / Scope: {result.confidenceRange}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {result.insights.map((ins, i) => (
              <div key={i} className="p-3 rounded-lg bg-[#FFF9FC] border border-[#F3D1E2] space-y-1.5">
                <div className="text-xs font-semibold text-[#2A1824]">{ins.title}</div>
                <p className="text-xs text-[#5C3A4E] leading-relaxed">{ins.detail}</p>
                <p className="text-[11px] font-medium text-[#E11D74]">
                  Action: {ins.recommendedAction}
                </p>
              </div>
            ))}
          </div>

          {result.assumptions && result.assumptions.length > 0 && (
            <div className="text-[11px] text-[#6B4A5D]">
              <span className="font-semibold">Assumptions &amp; Human Review Notes: </span>
              {result.assumptions.join(' · ')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
