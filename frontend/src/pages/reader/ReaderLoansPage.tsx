import { FormEvent, useEffect, useState } from 'react';
import { extendLoan, extractErrorMessage, getMember, getMemberLoans, Loan, Member, payFine } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import Alert from '../../components/Alert';

export default function ReaderLoansPage() {
  const { user } = useAuth();
  const memberId = user!.sub;

  const [member, setMember] = useState<Member | null>(null);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [amount, setAmount] = useState('');
  const [payMessage, setPayMessage] = useState<string | null>(null);

  async function refresh() {
    setError(null);
    try {
      const [memberData, loansData] = await Promise.all([getMember(memberId), getMemberLoans(memberId)]);
      setMember(memberData);
      setLoans(loansData);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleExtend(loanId: number) {
    setMessage(null);
    setError(null);
    try {
      const loan = await extendLoan(loanId);
      setMessage(`Uzadıldı. Yeni qaytarma tarixi: ${new Date(loan.dueAt).toLocaleDateString('az-AZ')}`);
      await refresh();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function handlePayFine(e: FormEvent) {
    e.preventDefault();
    setPayMessage(null);
    try {
      const updated = await payFine(memberId, Number(amount));
      setMember(updated);
      setAmount('');
      setPayMessage(`Ödəniş qəbul olundu. Qalan balans: ${updated.fineBalance} AZN`);
    } catch (err) {
      setPayMessage(extractErrorMessage(err));
    }
  }

  const activeLoans = loans.filter((l) => !l.returnedAt);
  const pastLoans = loans.filter((l) => l.returnedAt);

  return (
    <section>
      <h2>Mənim kitablarım</h2>

      {error && <Alert kind="error" message={error} />}
      {message && <Alert kind="success" message={message} />}

      <div className="card">
        <h3>Aktiv verilmələr (US-6: uzatma)</h3>
        <p className="hint">R8: bir dəfə 7 gün uzadıla bilər. Rezerv növbəsi olan və ya vaxtı keçmiş kitab uzadıla bilməz.</p>
        <table>
          <thead>
            <tr>
              <th>Kitab</th>
              <th>Qaytarma tarixi</th>
              <th>Uzadılıb?</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {activeLoans.length === 0 && (
              <tr>
                <td colSpan={4}>Aktiv kitabınız yoxdur</td>
              </tr>
            )}
            {activeLoans.map((loan) => (
              <tr key={loan.id}>
                <td>{loan.copy?.book.title ?? `Nüsxə #${loan.copyId}`}</td>
                <td>{new Date(loan.dueAt).toLocaleDateString('az-AZ')}</td>
                <td>{loan.extended ? 'Bəli' : 'Xeyr'}</td>
                <td>
                  <button type="button" disabled={loan.extended} onClick={() => handleExtend(loan.id)}>
                    Uzat
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pastLoans.length > 0 && (
        <div className="card">
          <h3>Qaytarılmış kitablar</h3>
          <table>
            <thead>
              <tr>
                <th>Kitab</th>
                <th>Qaytarıldı</th>
                <th>Cərimə (AZN)</th>
              </tr>
            </thead>
            <tbody>
              {pastLoans.map((loan) => (
                <tr key={loan.id}>
                  <td>{loan.copy?.book.title ?? `Nüsxə #${loan.copyId}`}</td>
                  <td>{loan.returnedAt ? new Date(loan.returnedAt).toLocaleDateString('az-AZ') : '-'}</td>
                  <td>{loan.fineAmount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card">
        <h3>Cərimə (US-9)</h3>
        <p className="hint">R4: ödənilməmiş cərimə 5 AZN və daha çox olduqda yeni kitab götürə bilməzsiniz.</p>
        <p>Ödənilməmiş cərimə: {member?.fineBalance ?? '...'} AZN</p>
        <form onSubmit={handlePayFine} className="form-row">
          <input
            placeholder="Məbləğ (AZN)"
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <button type="submit">Ödə</button>
        </form>
        {payMessage && <Alert kind="success" message={payMessage} />}
      </div>
    </section>
  );
}
