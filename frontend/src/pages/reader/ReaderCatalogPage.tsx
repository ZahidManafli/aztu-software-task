import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Book, createBookRequest, createReservation, extractErrorMessage, searchBooks } from '../../api/client';
import Alert from '../../components/Alert';
import BookCover from '../../components/BookCover';
import { SearchIcon } from '../../components/icons';

export default function ReaderCatalogPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function runSearch(q: string) {
    setError(null);
    try {
      setBooks(await searchBooks(q));
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  useEffect(() => {
    runSearch('');
  }, []);

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    await runSearch(query);
  }

  async function handleReserve(bookId: number) {
    setMessage(null);
    setError(null);
    try {
      const reservation = await createReservation(bookId);
      setMessage(`Rezerv yaradıldı. Növbədə yeriniz: ${reservation.queuePosition}`);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function handleRequest(bookId: number) {
    setMessage(null);
    setError(null);
    try {
      await createBookRequest(bookId);
      setMessage('Sorğu göndərildi. Kitabxanaçı təsdiqlədikdən sonra kitabı götürə bilərsiniz (bax: Sorğularım).');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h2>Kataloq</h2>
          <p className="hint">Kitabın üzərinə klikləyərək detallı məlumata baxa bilərsiniz (US-2).</p>
        </div>
      </div>

      <form className="card search-card" onSubmit={handleSearch}>
        <div className="form-row">
          <SearchIcon size={18} className="search-icon" />
          <input placeholder="Başlıq və ya müəllif üzrə axtar" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button type="submit">Axtar</button>
        </div>
      </form>

      {error && <Alert kind="error" message={error} />}
      {message && <Alert kind="success" message={message} />}

      {books.length === 0 && <p className="hint">Heç nə tapılmadı</p>}

      <div className="book-grid">
        {books.map((book) => (
          <div key={book.id} className="book-card">
            <Link to={`/reader/catalog/${book.id}`} className="book-card-link">
              <BookCover title={book.title} author={book.author} coverUrl={book.coverUrl} />
              <div className="book-card-body">
                <span className="availability-pill">
                  {book.availableCopies} / {book.totalCopies} nüsxə boşdur
                </span>
              </div>
            </Link>
            {(book.availableCopies ?? 0) > 0 ? (
              <button type="button" className="book-card-action" onClick={() => handleRequest(book.id)}>
                Sorğu göndər
              </button>
            ) : (
              <button type="button" className="book-card-action" onClick={() => handleReserve(book.id)}>
                Rezerv et (US-7)
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
