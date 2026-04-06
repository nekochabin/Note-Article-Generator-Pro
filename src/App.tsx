import React, { useState } from 'react';
import { evaluateMarket, generateArticlePlan, generateSectionContent, generateImage, EvaluationResult, ArticlePlan } from './services/geminiService';
import { EvaluationReport } from './components/EvaluationReport';
import { ArticlePreview, ArticlePart } from './components/ArticlePreview';
import { ProgressStepper } from './components/ProgressStepper';
import { PenTool, Loader2, Sparkles, ArrowRight, Check } from 'lucide-react';
import { motion } from 'motion/react';

export type AppStatus = 'idle' | 'evaluating' | 'planning' | 'writing' | 'generating_images' | 'done';

export default function App() {
  const [theme, setTheme] = useState('');
  const [status, setStatus] = useState<AppStatus>('idle');
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [articleParts, setArticleParts] = useState<ArticlePart[]>([]);
  const [progressText, setProgressText] = useState('');

  const handleGenerate = async () => {
    if (!theme.trim()) return;

    try {
      setStatus('evaluating');
      setEvaluation(null);
      setArticleParts([]);
      setProgressText('市場調査と有料化の可能性を評価中...');

      // 1. Evaluate Market
      const evalResult = await evaluateMarket(theme);
      setEvaluation(evalResult);

      setStatus('planning');
      setProgressText('売れる記事の構成案を作成中...');

      // 2. Generate Plan
      const plan = await generateArticlePlan(theme, evalResult);
      
      setStatus('writing');
      setProgressText('記事本文を執筆中...');

      // 3. Generate Content Section by Section
      const parts: ArticlePart[] = [];
      parts.push({ type: 'title', content: plan.title });
      
      // Add thumbnail placeholder
      parts.push({ type: 'image', content: plan.thumbnailPrompt, url: '' });
      setArticleParts([...parts]);

      let previousContext = '';
      let hasAddedPaywall = false;

      for (const section of plan.sections) {
        if (section.isPaid && !hasAddedPaywall) {
          parts.push({ type: 'paywall', content: '' });
          hasAddedPaywall = true;
          setArticleParts([...parts]);
        }

        setProgressText(`「${section.heading}」を執筆中...`);
        const content = await generateSectionContent(theme, section, previousContext);
        
        const formattedContent = `## ${section.heading}\n\n${content}`;
        parts.push({ type: 'text', content: formattedContent });
        previousContext += formattedContent + '\\n\\n';
        setArticleParts([...parts]);

        if (section.imagePrompt) {
          parts.push({ type: 'image', content: section.imagePrompt, url: '' });
          setArticleParts([...parts]);
        }
      }

      setStatus('generating_images');
      setProgressText('挿絵とサムネイルを生成中...');

      // 4. Generate Images
      const updatedParts = [...parts];
      for (let i = 0; i < updatedParts.length; i++) {
        if (updatedParts[i].type === 'image') {
          setProgressText(`画像を生成中... (${i + 1}枚目)`);
          const imageUrl = await generateImage(updatedParts[i].content);
          if (imageUrl) {
            updatedParts[i].url = imageUrl;
          } else {
            updatedParts[i].url = 'error';
          }
          setArticleParts([...updatedParts]);
        }
      }

      setStatus('done');
      setProgressText('完了しました！');

    } catch (error: any) {
      console.error(error);
      setStatus('idle');
      if (error?.message === 'QUOTA_EXCEEDED' || (error?.message && error.message.toLowerCase().includes('quota'))) {
        alert('APIの利用枠（クォータ）の上限に達しました。\n\nGemini APIの無料枠を超過した可能性があります。しばらく時間をおくか、APIキーのプランをご確認ください。');
      } else {
        alert('エラーが発生しました。コンソールを確認してください。');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg">
              <PenTool className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-bold text-xl tracking-tight">Note Article Generator Pro</h1>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Input Section */}
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="max-w-2xl mx-auto text-center space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-gray-800">売れるnote記事を自動生成</h2>
              <p className="text-gray-500">キーワードを入力するだけで、市場調査から構成、執筆、画像生成まで全自動で行います。</p>
            </div>
            
            <div className="flex gap-2">
              <input
                type="text"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="例: 未経験からエンジニアに転職する方法"
                className="flex-1 px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-lg"
                disabled={status !== 'idle' && status !== 'done'}
                onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
              />
              <button
                onClick={handleGenerate}
                disabled={status !== 'idle' && status !== 'done' || !theme.trim()}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                {status !== 'idle' && status !== 'done' ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Sparkles className="w-5 h-5" />
                )}
                生成開始
              </button>
            </div>
          </div>
        </section>

        {/* Progress Indicator */}
        <ProgressStepper status={status} progressText={progressText} />

        {/* Results Area */}
        <div className="grid lg:grid-cols-12 gap-8">
          {/* Left Column: Evaluation */}
          <div className="lg:col-span-4 space-y-6">
            {evaluation && (
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                <EvaluationReport evaluation={evaluation} />
              </motion.div>
            )}
            
            {status === 'done' && (
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 text-center space-y-4">
                <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-gray-800">生成完了</h3>
                <p className="text-sm text-gray-600">右側のプレビューからテキストをコピーして、noteのエディタに貼り付けてください。</p>
              </div>
            )}
          </div>

          {/* Right Column: Article Preview */}
          <div className="lg:col-span-8">
            {articleParts.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }}
                className="h-[800px]"
              >
                <ArticlePreview parts={articleParts} />
              </motion.div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
