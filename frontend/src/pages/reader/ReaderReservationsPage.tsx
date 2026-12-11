import { useEffect, useState } from 'react';
import { cancelReservation, extractErrorMessage, getMemberReservations, Reservation } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import Alert from '../../components/Alert';

const STATUS_LABELS: Record<Reservation['status'], string> = {
  WAITING: 'Növbədə',
  HELD: 'Sizin üçün saxlanılıb',
  FULFILLED: 'Götürülüb',
  CANCELLED: 'Ləğv olunub',
  EXPIRED: 'Müddəti bitib',
};

export default function ReaderReservationsPage() {
  const { user } = useAuth();
  const memberId = user!.sub;

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function refresh() {
    setError(null);
    try {
      setReservations(await getMemberReservations(memberId));
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCancel(id: number) {
    setMessage(null);
    setError(null);
    try {
      await cancelReservation(id);
      setMessage(`Rezerv #${id} ləğv olundu`);
      await refresh();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <section>
      <h2>Rezervlərim (US-8)</h2>
      <p className="hint">Kataloq səhifəsindən kitab rezerv edə bilərsiniz. Burada rezervlərinizi izləyib ləğv edə bilərsiniz.</p>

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
          {reservations.length === 0 && (
            <tr>
              <td colSpan={3}>Rezerviniz yoxdur</td>
            </tr>
          )}
          {reservations.map((r) => (
            <tr key={r.id}>
              <td>{r.book?.title ?? `Kitab #${r.bookId}`}</td>
              <td>{STATUS_LABELS[r.status]}</td>
              <td>
                {(r.status === 'WAITING' || r.status === 'HELD') && (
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
