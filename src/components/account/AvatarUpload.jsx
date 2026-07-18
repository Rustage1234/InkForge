import React, { useRef, useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';

export default function AvatarUpload({ currentUrl, onUpload }) {
  const inputRef = useRef();
  const [uploading, setUploading] = useState(false);
  const [localPreview, setLocalPreview] = useState(null);

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      setLocalPreview(dataUrl);
      onUpload(dataUrl);
      setUploading(false);
      setLocalPreview(null);
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  };

  const displayUrl = localPreview || currentUrl;

  return (
    <div className="relative w-24 h-24 group cursor-pointer" onClick={() => inputRef.current?.click()}>
      <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-border bg-muted flex items-center justify-center">
        {displayUrl ? (
          <img src={displayUrl} alt="avatar" className="w-full h-full object-cover" />
        ) : (
          <span className="text-3xl text-muted-foreground select-none">✍</span>
        )}
      </div>

      {/* Overlay: always visible when uploading, hover-only otherwise */}
      <div className={`absolute inset-0 rounded-full bg-black/50 flex items-center justify-center transition-opacity ${uploading ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
        {uploading ? (
          <Loader2 className="w-5 h-5 text-white animate-spin" />
        ) : (
          <Camera className="w-5 h-5 text-white" />
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
    </div>
  );
}