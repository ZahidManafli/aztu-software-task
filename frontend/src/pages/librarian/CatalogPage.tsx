import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { addBook, Book, extractErrorMessage, searchBooks } from '../../api/client';
import Alert from '../../components/Alert';
import BookCover from '../../components/BookCover';
import { PlusIcon, SearchIcon } from '../../components/icons';

export default function CatalogPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [inventoryNumbers, setInventoryNumbers] = useState('');

  async function runSearch(q: string) {
    setError(null);
    try {
      const result = await searchBooks(q);
      setBooks(result);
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

  async function handleAddBook(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      const numbers = inventoryNumbers
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean);
      const book = await addBook({
        title,
        author,
        isbn,
        inventoryNumbers: numbers,
        description: description || undefined,
        coverUrl: coverUrl || undefined,
      });
      setSuccess(`"${book.title}" kataloqa əlavə olundu (${book.copies?.length ?? 0} nüsxə)`);
      setTitle('');
      setAuthor('');
      setIsbn('');
      setDescription('');
      setCoverUrl('');
      setInventoryNumbers('');
      setShowAddForm(false);
      await runSearch(query);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h2>Kataloq</h2>
          <p className="hint">Kitabı seçib detallı məlumata baxa bilərsiniz.</p>
        </div>
        <button type="button" onClick={() => setShowAddForm((v) => !v)}>
          <PlusIcon size={16} /> Kitab əlavə et
        </button>
      </div>

      {showAddForm && (
        <form className="card" onSubmit={handleAddBook}>
          <h3>Kitab əlavə etmək (US-1)</h3>
          <div className="form-row">
            <input placeholder="Başlıq" value={title} onChange={(e) => setTitle(e.target.value)} required />
            <input placeholder="Müəllif" value={author} onChange={(e) => setAuthor(e.target.value)} required />
            <input placeholder="ISBN" value={isbn} onChange={(e) => setIsbn(e.target.value)} required />
          </div>
          <div className="form-row">
            <input
              placeholder="İnventar nömrələri (vergüllə ayrılmış)"
              value={inventoryNumbers}
              onChange={(e) => setInventoryNumbers(e.target.value)}
              required
            />
          </div>
          <div className="form-row">
            <textarea
              placeholder="Təsvir (kitab nədən bəhs edir)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
          <div className="form-row">
            <input
              type="url"
              placeholder="Üzqabığı şəklinin linki (URL, istəyə bağlı)"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
            />
          </div>
          <div className="form-row">
            <button type="submit">Əlavə et</button>
          </div>
          <p className="hint">Eyni ISBN ikinci dəfə göndərilərsə, yeni kitab yaranmır, yalnız nüsxə sayı artır.</p>
        </form>
      )}

      <form className="card search-card" onSubmit={handleSearch}>
        <div className="form-row">
          <SearchIcon size={18} className="search-icon" />
          <input placeholder="Başlıq və ya müəllif üzrə axtar" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button type="submit">Axtar</button>
        </div>
      </form>

      {error && <Alert kind="error" message={error} />}
      {success && <Alert kind="success" message={success} />}

      {books.length === 0 && <p className="hint">Heç nə tapılmadı</p>}

      <div className="book-grid">
        {books.map((book) => (
          <Link key={book.id} to={`/librarian/catalog/${book.id}`} className="book-card">
            <BookCover title={book.title} author={book.author} coverUrl={book.coverUrl} />
            <div className="book-card-body">
              <span className="availability-pill">
                {book.availableCopies} / {book.totalCopies} nüsxə boşdur
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
