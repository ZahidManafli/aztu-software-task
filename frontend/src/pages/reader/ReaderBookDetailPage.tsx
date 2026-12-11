import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Book, createBookRequest, createReservation, extractErrorMessage, getBook } from '../../api/client';
import BookCover from '../../components/BookCover';
import { ChevronLeftIcon } from '../../components/icons';
import Alert from '../../components/Alert';

export default function ReaderBookDetailPage() {
  const { id } = useParams();
  const [book, setBook] = useState<Book | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getBook(Number(id))
      .then(setBook)
      .catch((err) => setError(extractErrorMessage(err)));
  }, [id]);

  async function handleReserve() {
    if (!book) return;
    setError(null);
    setMessage(null);
    try {
      const reservation = await createReservation(book.id);
      setMessage(`Rezerv yaradıldı. Növbədə yeriniz: ${reservation.queuePosition}`);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function handleRequest() {
    if (!book) return;
    setError(null);
    setMessage(null);
    try {
      await createBookRequest(book.id);
      setMessage('Sorğu göndərildi. Kitabxanaçı təsdiqlədikdən sonra kitabı götürə bilərsiniz (bax: Sorğularım).');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <section>
      <Link to="/reader/catalog" className="back-link">
        <ChevronLeftIcon size={16} />
        Kataloqa qayıt
      </Link>

      {error && <Alert kind="error" message={error} />}
      {message && <Alert kind="success" message={message} />}

      {book && (
        <div className="book-detail">
          <BookCover title={book.title} author={book.author} size="lg" coverUrl={book.coverUrl} />
          <div className="book-detail-info">
            <h2>{book.title}</h2>
            <p className="book-detail-author">{book.author}</p>
            <p className="book-detail-description">{book.description || 'Bu kitab üçün təsvir əlavə olunmayıb.'}</p>
            <span className="availability-pill">
              {book.availableCopies} / {book.totalCopies} nüsxə boşdur
            </span>
            <div>
              {(book.availableCopies ?? 0) > 0 ? (
                <button type="button" onClick={handleRequest}>
                  Sorğu göndər
                </button>
              ) : (
                <button type="button" onClick={handleReserve}>
                  Rezerv et (US-7)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
