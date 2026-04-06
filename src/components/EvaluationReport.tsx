import React from 'react';
import { EvaluationResult } from '../services/geminiService';
import { CheckCircle, AlertTriangle, TrendingUp, Search, Lightbulb } from 'lucide-react';

interface Props {
  evaluation: EvaluationResult;
}

export function EvaluationReport({ evaluation }: Props) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 50) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-gray-100 pb-4">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Search className="w-5 h-5 text-blue-500" />
          市場調査・評価レポート
        </h2>
        <div className={`px-4 py-2 rounded-full border font-bold text-lg flex items-center gap-2 ${getScoreColor(evaluation.score)}`}>
          <span>スコア: {evaluation.score}/100</span>
          {evaluation.score >= 80 ? <CheckCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
        </div>
      </div>

      <div className="space-y-4">
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-yellow-500" />
            総合評価
          </h3>
          <p className="text-gray-600 text-sm leading-relaxed">{evaluation.summary}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="border border-gray-100 p-4 rounded-lg">
            <h3 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
              <Search className="w-4 h-4 text-blue-500" />
              note内の競合状況
            </h3>
            <p className="text-gray-600 text-sm leading-relaxed">{evaluation.competitorAnalysis}</p>
          </div>
          <div className="border border-gray-100 p-4 rounded-lg">
            <h3 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-500" />
              SNS等での需要
            </h3>
            <p className="text-gray-600 text-sm leading-relaxed">{evaluation.snsDemand}</p>
          </div>
        </div>

        <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
          <h3 className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-blue-600" />
            有料化戦略
          </h3>
          <p className="text-blue-900 text-sm leading-relaxed">{evaluation.monetizationStrategy}</p>
        </div>
      </div>
    </div>
  );
}
