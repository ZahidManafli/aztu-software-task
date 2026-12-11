import { useEffect, useState } from 'react';
import { BookRequest, cancelBookRequest, extractErrorMessage, listMyBookRequests } from '../../api/client';
import Alert from '../../components/Alert';

const STATUS_LABELS: Record<BookRequest['status'], string> = {
  PENDING: 'Gözləyir',
  APPROVED: 'Təsdiqləndi — gedib götürə bilərsiniz',
  REJECTED: 'Rədd edildi',
  FULFILLED: 'Götürüldü',
  CANCELLED: 'Ləğv olundu',
};

export default function ReaderRequestsPage() {
  const [requests, setRequests] = useState<BookRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function refresh() {
    setError(null);
    try {
      setRequests(await listMyBookRequests());
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleCancel(id: number) {
    setMessage(null);
    setError(null);
    try {
      await cancelBookRequest(id);
      setMessage(`Sorğu #${id} ləğv olundu`);
      await refresh();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <section>
      <h2>Sorğularım</h2>
      <p className="hint">
        Kataloqda boş nüsxəsi olan kitaba "Sorğu göndər" ilə müraciət edə bilərsiniz. Kitabxanaçı təsdiqlədikdən
        sonra kitabxanaya gedib kitabı götürə bilərsiniz.
      </p>

      {error && <Alert kind="error" message={error} />}
      {message && <Alert kind="success" message={message} />}

      <table>
        <thead>
          <tr>
            <th>Kitab</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {requests.length === 0 && (
            <tr>
              <td colSpan={3}>Sorğunuz yoxdur</td>
            </tr>
          )}
          {requests.map((r) => (
            <tr key={r.id}>
              <td>{r.book?.title ?? `Kitab #${r.bookId}`}</td>
              <td>
                <span className={`badge badge-request-${r.status.toLowerCase()}`}>{STATUS_LABELS[r.status]}</span>
              </td>
              <td>
                {(r.status === 'PENDING' || r.status === 'APPROVED') && (
                  <button type="button" onClick={() => handleCancel(r.id)}>
                    Ləğv et
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
