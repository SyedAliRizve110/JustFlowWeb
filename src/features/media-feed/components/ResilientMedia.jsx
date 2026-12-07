import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { MediaType } from '@/shared/lib/enums';

function optimizeCloudinaryUrl(url) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }
  return url.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_900,c_limit/');
}

export function ResilientMedia({
  item,
  className = 'max-h-[340px] w-full',
  fit = 'cover',
  onClick = null,
}) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !item?.url) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-lg border border-hairline bg-slate-50 px-4 py-8 text-center ${className}`}
      >
        <ImageOff className="mb-1.5 h-5 w-5 text-slate-400" aria-hidden="true" />
        <p className="text-xs font-medium text-slate-600">Media preview unavailable</p>
      </div>
    );
  }

  if (item.mediaType === MediaType.Video) {
    return (
      <video
        src={item.url}
        controls
        preload="metadata"
        onError={() => setHasError(true)}
        className={`rounded-lg border border-hairline bg-slate-900 object-contain ${className}`}
      />
    );
  }

  const fitClass = fit === 'contain' ? 'object-contain bg-slate-100/80' : 'object-cover bg-slate-50';
  const interactiveClass = onClick ? 'cursor-zoom-in transition-opacity hover:opacity-95' : '';

  return (
    <img
      src={optimizeCloudinaryUrl(item.url)}
      alt="Post attachment"
      loading="lazy"
      onClick={onClick}
      onError={() => setHasError(true)}
      className={`rounded-lg border border-hairline ${fitClass} ${interactiveClass} ${className}`}
    />
  );
}
