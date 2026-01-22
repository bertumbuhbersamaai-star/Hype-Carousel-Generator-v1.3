import React from 'react';

export const FormattedText: React.FC<{ text: string; isUser: boolean }> = ({ text, isUser }) => {
  if (!text) return null;
  return (
    <div className="space-y-1 w-full">
      {text.split('\n').map((line, i) => {
        // Handle Headers (###)
        if (line.trim().startsWith('###')) {
            return <div key={i} className="font-black text-base underline decoration-4 decoration-[#FFD600] mb-1 mt-3 uppercase tracking-wider">{line.replace(/^###\s/, '')}</div>;
        }

        // Handle Lists (* atau -)
        const isList = line.trim().match(/^[-*]\s/);
        const displayLine = isList ? line.trim().replace(/^[-*]\s/, '') : line;
        
        // Split by bold syntax **...**
        const parts = displayLine.split(/(\*\*.*?\*\*)/g).map((part, j) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                // Style highlight kuning untuk AI, underline putih untuk User
                return <span key={j} className={`font-black ${!isUser ? 'bg-[#FFD600] px-1 mx-0.5 text-black shadow-[1px_1px_0px_0px_#000]' : 'underline decoration-white decoration-2'}`}>{part.slice(2, -2)}</span>;
            }
            return part;
        });

        if (!line.trim()) return <div key={i} className="h-2"></div>; // Spacer for empty lines

        return (
            <div key={i} className={`flex ${isList ? 'pl-4' : ''}`}>
                {isList && <span className="mr-2 font-black text-[#FFD600] drop-shadow-[1px_1px_0px_rgba(0,0,0,1)]">•</span>}
                <span className="break-words min-w-0 flex-1 leading-relaxed">{parts}</span>
            </div>
        );
      })}
    </div>
  );
};