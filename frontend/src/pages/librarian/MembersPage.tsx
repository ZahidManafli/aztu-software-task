import { FormEvent, useEffect, useState } from 'react';
import { extractErrorMessage, getMember, listMembers, Member, payFine, registerMember } from '../../api/client';
import Alert from '../../components/Alert';

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [listError, setListError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [registered, setRegistered] = useState<Member | null>(null);
  const [registerError, setRegisterError] = useState<string | null>(null);

  const [lookupId, setLookupId] = useState('');
  const [member, setMember] = useState<Member | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [payMessage, setPayMessage] = useState<string | null>(null);

  async function refreshMembers() {
    try {
      setMembers(await listMembers());
    } catch (err) {
      setListError(extractErrorMessage(err));
    }
  }

  useEffect(() => {
    refreshMembers();
  }, []);

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setRegisterError(null);
    try {
      const result = await registerMember({ firstName, lastName, email, password });
      setRegistered(result);
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('');
      await refreshMembers();
    } catch (err) {
      setRegisterError(extractErrorMessage(err));
    }
  }

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    setLookupError(null);
    setPayMessage(null);
    try {
      const result = await getMember(Number(lookupId));
      setMember(result);
    } catch (err) {
      setLookupError(extractErrorMessage(err));
      setMember(null);
    }
  }

  async function handlePayFine(e: FormEvent) {
    e.preventDefault();
    if (!member) return;
    setPayMessage(null);
    try {
      const updated = await payFine(member.id, Number(amount));
      setMember(updated);
      setAmount('');
      setPayMessage(`Ödəniş qeydə alındı. Qalan balans: ${updated.fineBalance} AZN`);
      await refreshMembers();
    } catch (err) {
      setPayMessage(extractErrorMessage(err));
    }
  }

  return (
    <section>
      <h2>Oxucular</h2>

      <form className="card" onSubmit={handleRegister}>
        <h3>Oxucu qeydiyyatı (US-3)</h3>
        <p className="hint">Giriş üçün ilkin parol da bu formada təyin olunur, oxucu sonradan bu parolla daxil olur.</p>
        <div className="form-row">
          <input placeholder="Ad" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
          <input placeholder="Soyad" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
          <input
            placeholder="E-poçt"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            placeholder="İlkin parol (ən azı 6 simvol)"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
          <button type="submit">Qeydiyyatdan keçir</button>
        </div>
        {registerError && <Alert kind="error" message={registerError} />}
        {registered && (
          <Alert kind="success" message={`Oxucu qeydə alındı: #${registered.id} ${registered.firstName} ${registered.lastName}`} />
        )}
      </form>

      <form className="card" onSubmit={handleLookup}>
        <h3>Oxucunu axtar (ID ilə)</h3>
        <div className="form-row">
          <input placeholder="Oxucu ID" value={lookupId} onChange={(e) => setLookupId(e.target.value)} required />
          <button type="submit">Axtar</button>
        </div>
        {lookupError && <Alert kind="error" message={lookupError} />}
      </form>

      {member && (
        <div className="card">
          <h3>
            #{member.id} {member.firstName} {member.lastName}
          </h3>
          <p>E-poçt: {member.email}</p>
          <p>Ödənilməmiş cərimə: {member.fineBalance} AZN</p>

          <form onSubmit={handlePayFine} className="form-row">
            <h4 style={{ margin: 0 }}>Cərimənin ödənilməsi (US-9)</h4>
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
      )}

      {listError && <Alert kind="error" message={listError} />}
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Ad Soyad</th>
            <th>E-poçt</th>
            <th>Cərimə (AZN)</th>
          </tr>
        </thead>
        <tbody>
          {members.length === 0 && (
            <tr>
              <td colSpan={4}>Hələ oxucu yoxdur</td>
            </tr>
          )}
          {members.map((m) => (
            <tr key={m.id}>
              <td>{m.id}</td>
              <td>
                {m.firstName} {m.lastName}
              </td>
              <td>{m.email}</td>
              <td>{m.fineBalance}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
