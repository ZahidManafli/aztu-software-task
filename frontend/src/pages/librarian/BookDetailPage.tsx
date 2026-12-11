import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Book, extractErrorMessage, getBook } from '../../api/client';
import BookCover from '../../components/BookCover';
import { ChevronLeftIcon } from '../../components/icons';
import Alert from '../../components/Alert';

const STATUS_LABELS: Record<string, string> = {
  AVAILABLE: 'Boşdur',
  LOANED: 'Verilib',
  HELD: 'Saxlanılıb',
};

export default function BookDetailPage() {
  const { id } = useParams();
  const [book, setBook] = useState<Book | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getBook(Number(id))
      .then(setBook)
      .catch((err) => setError(extractErrorMessage(err)));
  }, [id]);

  return (
    <section>
      <Link to="/librarian/catalog" className="back-link">
        <ChevronLeftIcon size={16} />
        Kataloqa qayıt
      </Link>

      {error && <Alert kind="error" message={error} />}

      {book && (
        <div className="book-detail">
          <BookCover title={book.title} author={book.author} size="lg" coverUrl={book.coverUrl} />
          <div className="book-detail-info">
            <h2>{book.title}</h2>
            <p className="book-detail-author">{book.author}</p>
            <p className="book-detail-isbn">ISBN: {book.isbn}</p>
            <p className="book-detail-description">{book.description || 'Bu kitab üçün təsvir əlavə olunmayıb.'}</p>
            <span className="availability-pill">
              {book.availableCopies} / {book.totalCopies} nüsxə boşdur
            </span>

            {book.copies && book.copies.length > 0 && (
              <table className="copies-table">
                <thead>
                  <tr>
                    <th>İnventar nömrəsi</th>
                    <th>Vəziyyət</th>
                  </tr>
                </thead>
                <tbody>
                  {book.copies.map((c) => (
                    <tr key={c.id}>
                      <td>{c.inventoryNumber}</td>
                      <td>
                        <span className={`badge badge-copy-${c.status.toLowerCase()}`}>
                          {STATUS_LABELS[c.status] ?? c.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
