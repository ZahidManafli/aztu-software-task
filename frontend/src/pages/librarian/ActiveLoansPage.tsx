import { useEffect, useMemo, useState } from 'react';
import { extractErrorMessage, Loan, listActiveLoans } from '../../api/client';
import Alert from '../../components/Alert';

export default function ActiveLoansPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setLoans(await listActiveLoans());
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const now = Date.now();
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return loans
      .filter((l) => {
        if (!q) return true;
        const haystack = `${l.member?.firstName ?? ''} ${l.member?.lastName ?? ''} ${l.copy?.book.title ?? ''} ${l.copy?.book.author ?? ''}`.toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());
  }, [loans, query]);

  return (
    <section>
      <h2>Aktiv verilmələr</h2>
      <p className="hint">Hansı kitab hansı oxucudadır və nə vaxt qaytarılmalıdır — hələ qaytarılmamış bütün verilmələr.</p>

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
        </div>
        {error && <Alert kind="error" message={error} />}
        {!loading && rows.length === 0 && !error && <p className="hint">Heç bir aktiv verilmə tapılmadı</p>}
        {rows.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Oxucu</th>
                <th>Kitab</th>
                <th>Verildiyi tarix</th>
                <th>Son qaytarma tarixi</th>
                <th>Vəziyyət</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => {
                const overdue = new Date(l.dueAt).getTime() < now;
                return (
                  <tr key={l.id} className={overdue ? 'row-overdue' : undefined}>
                    <td>
                      {l.member ? `${l.member.firstName} ${l.member.lastName}` : `#${l.memberId}`}
                      {l.member && <div className="hint" style={{ margin: 0 }}>{l.member.email}</div>}
                    </td>
                    <td>
                      {l.copy?.book.title ?? `nüsxə #${l.copyId}`}
                      {l.copy && <div className="hint" style={{ margin: 0 }}>{l.copy.book.author}</div>}
                    </td>
                    <td>{new Date(l.loanedAt).toLocaleDateString('az-AZ')}</td>
                    <td>{new Date(l.dueAt).toLocaleDateString('az-AZ')}</td>
                    <td>
                      {overdue ? <span className="badge badge-overdue">Gecikib</span> : <span className="badge badge-ok">Vaxtında</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
