import { FormEvent, useState } from 'react';
import { cancelReservation, createReservation, extractErrorMessage, Reservation, sweepHolds } from '../../api/client';
import Alert from '../../components/Alert';

export default function ReservationsPage() {
  const [memberId, setMemberId] = useState('');
  const [bookId, setBookId] = useState('');
  const [reserveResult, setReserveResult] = useState<Reservation | null>(null);
  const [reserveError, setReserveError] = useState<string | null>(null);

  const [cancelId, setCancelId] = useState('');
  const [cancelResult, setCancelResult] = useState<Reservation | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const [sweepMessage, setSweepMessage] = useState<string | null>(null);

  async function handleReserve(e: FormEvent) {
    e.preventDefault();
    setReserveError(null);
    setReserveResult(null);
    try {
      const reservation = await createReservation(Number(bookId), Number(memberId));
      setReserveResult(reservation);
    } catch (err) {
      setReserveError(extractErrorMessage(err));
    }
  }

  async function handleCancel(e: FormEvent) {
    e.preventDefault();
    setCancelError(null);
    setCancelResult(null);
    try {
      const reservation = await cancelReservation(Number(cancelId));
      setCancelResult(reservation);
    } catch (err) {
      setCancelError(extractErrorMessage(err));
    }
  }

  async function handleSweep() {
    setSweepMessage(null);
    try {
      const result = await sweepHolds();
      setSweepMessage(`Yoxlama tamamlandı: ${result.processed} saxlama müddəti bitmiş rezerv emal olundu`);
    } catch (err) {
      setSweepMessage(extractErrorMessage(err));
    }
  }

  return (
    <section>
      <h2>Rezerv növbəsi</h2>

      <form className="card" onSubmit={handleReserve}>
        <h3>Rezerv növbəsinə yazılmaq (US-7)</h3>
        <p className="hint">
          R5: FIFO növbə · R7: bir kitaba yalnız bir aktiv rezerv, boş nüsxə varsa rezerv rədd olunur.
        </p>
        <div className="form-row">
          <input placeholder="Oxucu ID" value={memberId} onChange={(e) => setMemberId(e.target.value)} required />
          <input placeholder="Kitab ID" value={bookId} onChange={(e) => setBookId(e.target.value)} required />
          <button type="submit">Rezerv et</button>
        </div>
        {reserveError && <Alert kind="error" message={reserveError} />}
        {reserveResult && (
          <Alert
            kind="success"
            message={`Rezerv yaradıldı (#${reserveResult.id}). Növbədə yeriniz: ${reserveResult.queuePosition}`}
          />
        )}
      </form>

      <form className="card" onSubmit={handleCancel}>
        <h3>Rezervi ləğv etmək (US-8)</h3>
        <div className="form-row">
          <input placeholder="Rezerv ID" value={cancelId} onChange={(e) => setCancelId(e.target.value)} required />
          <button type="submit">Ləğv et</button>
        </div>
        {cancelError && <Alert kind="error" message={cancelError} />}
        {cancelResult && <Alert kind="success" message={`Rezerv #${cancelResult.id} ləğv olundu`} />}
      </form>

      <div className="card">
        <h3>Saxlama müddətinin yoxlanması (R6)</h3>
        <p className="hint">
          48 saatlıq saxlama müddəti bitmiş rezervləri tapıb növbəti oxucuya keçirir. Normalda bu, planlaşdırılmış
          (cron) tapşırıqla avtomatik işləyir.
        </p>
        <button type="button" onClick={handleSweep}>
          İndi yoxla
        </button>
        {sweepMessage && <Alert kind="success" message={sweepMessage} />}
      </div>
    </section>
  );
}
