import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { pickImages } from '@/lib/image';

interface ImagePickerProps {
  images: string[];
  onChange: (images: string[]) => void;
  disabled?: boolean;
}

export default function ImagePicker({ images, onChange, disabled }: ImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    setError('');
    const result = await pickImages(files, images.length);
    if (result.error) setError(result.error);
    if (result.urls.length > 0) onChange([...images, ...result.urls]);
    event.target.value = '';
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {images.map((url, index) => (
          <div key={`${url.slice(0, 24)}-${index}`} className="relative">
            <img
              src={url}
              alt={`已选图片 ${index + 1}`}
              className="h-16 w-16 rounded-lg border border-border object-cover"
            />
            <button
              type="button"
              aria-label={`移除图片 ${index + 1}`}
              className="absolute -right-1.5 -top-1.5 rounded-full bg-foreground p-0.5 text-background"
              onClick={() => onChange(images.filter((_, i) => i !== index))}
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        ))}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled || images.length >= 3}
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlus className="mr-1 h-4 w-4" aria-hidden="true" />
          图片
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          aria-label="选择图片"
          onChange={handleFiles}
        />
      </div>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
