import React from 'react';

interface RetroCardProps {
    children: React.ReactNode;
    className?: string;
    noHover?: boolean;
}

export const RetroCard: React.FC<RetroCardProps> = ({ children, className = "", noHover = false }) => (
  <div className={`bg-white border-4 border-black shadow-[6px_6px_0px_0px_#000] p-6 ${!noHover ? 'hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0px_0px_#000] transition-all' : ''} ${className}`}>
    {children}
  </div>
);

interface RetroButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: "primary" | "secondary" | "accent" | "blue" | "yellow";
}

export const RetroButton: React.FC<RetroButtonProps> = ({ children, onClick, disabled, variant = "primary", className = "", ...props }) => {
  const baseStyle = "px-6 py-3 font-black uppercase tracking-wider border-4 border-black active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-[#FF3D00] text-white shadow-[4px_4px_0px_0px_#000] hover:bg-[#D50000]",
    secondary: "bg-[#00E676] text-black shadow-[4px_4px_0px_0px_#000] hover:bg-[#00C853]",
    accent: "bg-[#651FFF] text-white shadow-[4px_4px_0px_0px_#000] hover:bg-[#6200EA]",
    blue: "bg-[#2979FF] text-white shadow-[4px_4px_0px_0px_#000] hover:bg-[#2962FF]",
    yellow: "bg-[#FFD600] text-black shadow-[4px_4px_0px_0px_#000] hover:bg-[#FFAB00]"
  };
  return (
    <button onClick={onClick} disabled={disabled} className={`${baseStyle} ${variants[variant] || variants.primary} ${className}`} {...props}>
      {children}
    </button>
  );
};

export const RetroInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
  <input {...props} className={`w-full bg-white border-4 border-black p-3 text-black font-bold placeholder-gray-400 focus:outline-none focus:bg-[#FFF9C4] focus:ring-0 shadow-[4px_4px_0px_0px_#000] transition-all ${props.className || ''}`} />
);

export const RetroSelect: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = (props) => (
  <div className="relative">
      <select {...props} className={`w-full appearance-none bg-white border-4 border-black p-3 font-bold text-black focus:outline-none focus:bg-[#FFF9C4] shadow-[4px_4px_0px_0px_#000] ${props.className || ''}`}>
          {props.children}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-black">
          <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
      </div>
  </div>
);