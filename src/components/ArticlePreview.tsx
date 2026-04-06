import React from 'react';
import Markdown from 'react-markdown';
import { Copy, Check } from 'lucide-react';

export interface ArticlePart {
  type: 'text' | 'image' | 'paywall' | 'title';
  content: string;
  url?: string;
}

interface Props {
  parts: ArticlePart[];
}

export function ArticlePreview({ parts }: Props) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    const textToCopy = parts.map(part => {
      if (part.type === 'title') return `# ${part.content}\n\n`;
      if (part.type === 'text') return `${part.content}\n\n`;
      if (part.type === 'paywall') return `\n\n---\n\n【ここから有料エリア】\n\n---\n\n`;
      if (part.type === 'image') return `[画像挿入位置: ${part.content}]\n\n`;
      return '';
    }).join('');

    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (parts.length === 0) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-full">
      <div className="bg-gray-50 border-b border-gray-100 p-4 flex justify-between items-center sticky top-0 z-10">
        <h2 className="font-bold text-gray-800">完成した記事（プレビュー）</h2>
        <button
          onClick={handleCopy}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
          {copied ? 'コピーしました' : 'テキストをコピー'}
        </button>
      </div>

      <div className="p-8 overflow-y-auto max-w-3xl mx-auto w-full space-y-8">
        {parts.map((part, index) => {
          if (part.type === 'title') {
            return (
              <h1 key={index} className="text-3xl font-bold text-gray-900 leading-tight">
                {part.content}
              </h1>
            );
          }

          if (part.type === 'image') {
            return (
              <div key={index} className="my-8">
                {part.url === 'error' ? (
                  <div className="w-full h-64 bg-red-50 rounded-xl flex flex-col items-center justify-center border-2 border-dashed border-red-200 text-red-500">
                    <span className="text-sm font-bold">画像生成に失敗しました</span>
                    <span className="text-xs mt-1 opacity-80">プロンプト: {part.content}</span>
                  </div>
                ) : part.url ? (
                  <img src={part.url} alt="Generated illustration" className="w-full rounded-xl shadow-sm" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-full h-64 bg-gray-100 rounded-xl flex items-center justify-center border-2 border-dashed border-gray-300">
                    <span className="text-gray-400 text-sm">画像生成中... ({part.content})</span>
                  </div>
                )}
              </div>
            );
          }

          if (part.type === 'paywall') {
            return (
              <div key={index} className="my-12 relative">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t-2 border-dashed border-green-300"></div>
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-green-50 px-4 py-1 text-sm font-bold text-green-600 rounded-full border border-green-200">
                    ここから有料エリア
                  </span>
                </div>
              </div>
            );
          }

          if (part.type === 'text') {
            return (
              <div key={index} className="prose prose-gray max-w-none prose-headings:font-bold prose-a:text-blue-600">
                <Markdown>{part.content}</Markdown>
              </div>
            );
          }

          return null;
        })}
      </div>
    </div>
  );
}
