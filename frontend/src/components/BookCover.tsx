import { useState } from 'react';
import { BookIcon } from './icons';

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

// Palet kitabxananın brend rənglərinə uyğun seçilib (naviqasiya qranatı + çelik mavi ailəsi).
const PALETTE: [string, string][] = [
  ['#1f3b57', '#2b5f8a'],
  ['#2b5f8a', '#4a8fc2'],
  ['#173449', '#3d6f94'],
  ['#5a3b86', '#8577b5'],
  ['#8a4a2b', '#c27c4a'],
  ['#2b7a5a', '#4aa37e'],
  ['#8a2b4a', '#c24a78'],
  ['#4a4a8a', '#7878c2'],
];

interface BookCoverProps {
  title: string;
  author: string;
  size?: 'sm' | 'lg';
  coverUrl?: string | null;
}

export default function BookCover({ title, author, size = 'sm', coverUrl }: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (coverUrl && !imgFailed) {
    return (
      <div className={`book-cover book-cover-${size} book-cover-image`}>
        <img
          src={coverUrl}
          alt={title}
          className="book-cover-img"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  const [from, to] = PALETTE[hashString(title + author) % PALETTE.length];
  return (
    <div
      className={`book-cover book-cover-${size}`}
      style={{ background: `linear-gradient(145deg, ${from}, ${to})` }}
    >
      <BookIcon size={size === 'lg' ? 34 : 22} className="book-cover-watermark" />
      <span className="book-cover-title">{title}</span>
      <span className="book-cover-author">{author}</span>
    </div>
  );
}
