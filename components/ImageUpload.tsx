import React from 'react';
import { Plus, Upload, X } from 'lucide-react';

interface ImageUploadProps {
  title: string;
  imageState: any;
  setImageState: (val: any) => void;
  icon: React.ReactNode;
  browseLabel?: string;
  uploadedLabel?: string;
  onUpload?: (val: any) => void;
  maxImages?: number;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({ title, imageState, setImageState, icon, browseLabel, uploadedLabel, onUpload, maxImages = 5 }) => {
  const isMulti = Array.isArray(imageState);

  const removeImage = (index: number | null = null) => {
      if (isMulti) {
          const newImages = [...imageState];
          if (index !== null) newImages.splice(index, 1);
          setImageState(newImages);
          if (onUpload) onUpload(newImages);
      } else {
          setImageState(null);
          if (onUpload) onUpload(null);
      }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => { 
    if (!e.target.files) return;
    const files = Array.from(e.target.files) as File[]; 
    if (files.length > 0) { 
        if (isMulti) {
            if (imageState.length + files.length > maxImages) {
                alert(`Maksimal ${maxImages} gambar ya!`);
                return;
            }
        }
        files.forEach(file => {
            const reader = new FileReader(); 
            reader.onloadend = () => { 
                if (isMulti) setImageState((prev: any[]) => [...prev, reader.result]);
                else setImageState(reader.result);
                if (onUpload) {
                    if (!isMulti) onUpload(reader.result);
                }
            }; 
            reader.readAsDataURL(file); 
        });
    } 
  };

  return (
    <div className="bg-white border-4 border-black border-dashed p-6 text-center hover:bg-[#FFF9C4] transition-colors relative group">
      <div className="w-12 h-12 bg-[#FFD600] text-black border-2 border-black flex items-center justify-center mx-auto mb-3 shadow-[2px_2px_0px_0px_#000]">
        {icon}
      </div>
      <h3 className="font-black uppercase text-black mb-1">{title}</h3>
      <p className="text-xs text-gray-500 mb-4 font-bold font-mono">JPG/PNG {isMulti && `(MAX ${maxImages})`}</p>
      
      {isMulti && imageState.length > 0 ? (
          <div className="grid grid-cols-2 gap-2 mt-4">
              {imageState.map((img: string, idx: number) => (
                <div key={idx} className="relative w-full aspect-square border-4 border-black overflow-hidden group shadow-[4px_4px_0px_0px_#000]">
                    <img src={img} alt={`Uploaded ${idx}`} className="w-full h-full object-cover" />
                    <button 
                        onClick={() => removeImage(idx)}
                        className="absolute top-1 right-1 bg-[#FF3D00] border-2 border-black text-white p-0.5 hover:bg-black transition-all z-10"
                    >
                        <X className="w-3 h-3" />
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 bg-black text-white text-[9px] py-0.5 font-mono font-bold">#{idx + 1}</div>
                </div>
              ))}
              {imageState.length < maxImages && (
                 <label className="cursor-pointer flex flex-col items-center justify-center bg-gray-100 hover:bg-white border-4 border-black aspect-square shadow-[4px_4px_0px_0px_#000]">
                    <Plus className="w-6 h-6 text-black" />
                    <span className="text-[10px] font-black mt-1 text-black">ADD</span>
                    <input type="file" className="hidden" accept="image/*" multiple onChange={handleImageUpload} />
                 </label>
              )}
          </div>
      ) : (
          !isMulti && imageState ? (
            <div className="relative w-full max-w-[200px] mx-auto aspect-video border-4 border-black overflow-hidden group shadow-[4px_4px_0px_0px_#000]">
                <img src={imageState} alt="Uploaded" className="w-full h-full object-cover" />
                <button onClick={() => removeImage()} className="absolute top-1 right-1 bg-[#FF3D00] border-2 border-black text-white p-1 hover:bg-black transition-all"><X className="w-3 h-3" /></button>
                <div className="absolute bottom-0 left-0 right-0 bg-black text-white text-[10px] py-1 font-mono font-bold">{uploadedLabel || "UPLOADED"}</div>
            </div>
          ) : (
            (isMulti || !imageState) && (
                <label className="cursor-pointer inline-flex items-center gap-2 bg-[#2979FF] hover:bg-[#1565C0] text-white px-4 py-2 border-4 border-black shadow-[4px_4px_0px_0px_#000] font-black text-sm active:translate-y-1 active:shadow-none transition-all uppercase">
                <Upload className="w-4 h-4" />
                <span>{browseLabel || "BROWSE"}</span>
                <input type="file" className="hidden" accept="image/*" multiple={isMulti} onChange={handleImageUpload} />
                </label>
            )
          )
      )}
    </div>
  );
};