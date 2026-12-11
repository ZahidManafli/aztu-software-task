import { useEffect, useMemo, useState } from 'react';
import {
  approveBookRequest,
  BookRequest,
  extractErrorMessage,
  fulfillBookRequest,
  listBookRequests,
  rejectBookRequest,
} from '../../api/client';
import Alert from '../../components/Alert';

const STATUS_LABELS: Record<BookRequest['status'], string> = {
  PENDING: 'Gözləyir',
  APPROVED: 'Təsdiqlənib',
  REJECTED: 'Rədd edilib',
  FULFILLED: 'Götürülüb',
  CANCELLED: 'Ləğv olunub',
};

export default function BookRequestsPage() {
  const [requests, setRequests] = useState<BookRequest[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setRequests(await listBookRequests(showAll ? 'ALL' : undefined));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAll]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return requests;
    return requests.filter((r) => {
      const haystack = `${r.member?.firstName ?? ''} ${r.member?.lastName ?? ''} ${r.book?.title ?? ''} ${r.book?.author ?? ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [requests, query]);

  async function handleApprove(id: number) {
    setError(null);
    setMessage(null);
    try {
      await approveBookRequest(id);
      setMessage(`Sorğu #${id} təsdiqləndi`);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function handleReject(id: number) {
    setError(null);
    setMessage(null);
    try {
      await rejectBookRequest(id);
      setMessage(`Sorğu #${id} rədd edildi`);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function handleFulfill(id: number) {
    setError(null);
    setMessage(null);
    try {
      await fulfillBookRequest(id);
      setMessage(`Sorğu #${id} üzrə kitab verildi`);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <section>
      <h2>Kitab sorğuları</h2>
      <p className="hint">
        Oxucu boş nüsxəsi olan kitaba sorğu göndərir. Əvvəlcə sorğunu təsdiqləyin, sonra oxucu gəlib kitabı
        götürəndə "Götürdü" düyməsini sıxın.
      </p>

      <div className="card">
        <div className="form-row">
          <input
            placeholder="Oxucu və ya kitab adı ilə axtar"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" onClick={load}>
            Yenilə
          </button>
          <button type="button" onClick={() => setShowAll((v) => !v)}>
            {showAll ? 'Yalnız aktiv sorğular' : 'Bütün tarixçəni göstər'}
          </button>
        </div>
        {error && <Alert kind="error" message={error} />}
        {message && <Alert kind="success" message={message} />}
        {!loading && rows.length === 0 && !error && <p className="hint">Heç bir sorğu tapılmadı</p>}
        {rows.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Oxucu</th>
                <th>Kitab</th>
                <th>Tarix</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.member ? `${r.member.firstName} ${r.member.lastName}` : `#${r.memberId}`}
                    {r.member && <div className="hint" style={{ margin: 0 }}>{r.member.email}</div>}
                  </td>
                  <td>
                    {r.book?.title ?? `Kitab #${r.bookId}`}
                    {r.book && <div className="hint" style={{ margin: 0 }}>{r.book.author}</div>}
                  </td>
                  <td>{new Date(r.createdAt).toLocaleDateString('az-AZ')}</td>
                  <td>
                    <span className={`badge badge-request-${r.status.toLowerCase()}`}>{STATUS_LABELS[r.status]}</span>
                  </td>
                  <td>
                    {r.status === 'PENDING' && (
                      <>
                        <button type="button" onClick={() => handleApprove(r.id)}>
                          Qəbul et
                        </button>{' '}
                        <button type="button" onClick={() => handleReject(r.id)}>
                          Rədd et
                        </button>
                      </>
                    )}
                    {r.status === 'APPROVED' && (
                      <button type="button" onClick={() => handleFulfill(r.id)}>
                        Götürdü
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
