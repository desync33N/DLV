import { Star } from 'lucide-react';

export default function StarRating({ rating, setRating, interactive = true }: { rating: number; setRating?: (rating: number) => void; interactive?: boolean }) {
  return (
    <div className="flex items-center">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-5 w-5 ${rating >= star ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'} ${interactive ? 'cursor-pointer' : ''}`}
          onClick={() => interactive && setRating?.(star)}
        />
      ))}
    </div>
  );
}
