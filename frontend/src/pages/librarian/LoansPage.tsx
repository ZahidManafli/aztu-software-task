import { FormEvent, useEffect, useState } from 'react';
import {
  Book,
  checkoutBook,
  extendLoan,
  extractErrorMessage,
  Loan,
  listActiveLoans,
  listMembers,
  Member,
  returnLoan,
  searchBooks,
} from '../../api/client';
import Alert from '../../components/Alert';
import SearchableSelect, { SearchableSelectOption } from '../../components/SearchableSelect';

function memberOption(m: Member): SearchableSelectOption {
  return { id: m.id, label: `${m.firstName} ${m.lastName}`, sublabel: m.email };
}

function bookOption(b: Book): SearchableSelectOption {
  return { id: b.id, label: b.title, sublabel: `${b.author} · boş nüsxə: ${b.availableCopies ?? '—'}` };
}

function loanOption(l: Loan): SearchableSelectOption {
  const bookTitle = l.copy?.book.title ?? `nüsxə #${l.copyId}`;
  const memberName = l.member ? `${l.member.firstName} ${l.member.lastName}` : `oxucu #${l.memberId}`;
  const due = new Date(l.dueAt).toLocaleDateString('az-AZ');
  return { id: l.id, label: `${memberName} — ${bookTitle}`, sublabel: `son tarix: ${due}` };
}

export default function LoansPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [activeLoans, setActiveLoans] = useState<Loan[]>([]);

  async function refreshLookups() {
    const [m, b, l] = await Promise.all([listMembers(), searchBooks(''), listActiveLoans()]);
    setMembers(m);
    setBooks(b);
    setActiveLoans(l);
  }

  useEffect(() => {
    refreshLookups().catch(() => undefined);
  }, []);

  const [selectedMember, setSelectedMember] = useState<SearchableSelectOption | null>(null);
  const [selectedBook, setSelectedBook] = useState<SearchableSelectOption | null>(null);
  const [checkoutResult, setCheckoutResult] = useState<Loan | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const [selectedReturnLoan, setSelectedReturnLoan] = useState<SearchableSelectOption | null>(null);
  const [returnResult, setReturnResult] = useState<Loan | null>(null);
  const [returnError, setReturnError] = useState<string | null>(null);

  const [selectedExtendLoan, setSelectedExtendLoan] = useState<SearchableSelectOption | null>(null);
  const [extendResult, setExtendResult] = useState<Loan | null>(null);
  const [extendError, setExtendError] = useState<string | null>(null);

  async function handleCheckout(e: FormEvent) {
    e.preventDefault();
    setCheckoutError(null);
    setCheckoutResult(null);
    if (!selectedMember || !selectedBook) {
      setCheckoutError('Oxucu və kitab seçilməlidir');
      return;
    }
    try {
      const loan = await checkoutBook(selectedMember.id, selectedBook.id);
      setCheckoutResult(loan);
      setSelectedMember(null);
      setSelectedBook(null);
      await refreshLookups();
    } catch (err) {
      setCheckoutError(extractErrorMessage(err));
    }
  }

  async function handleReturn(e: FormEvent) {
    e.preventDefault();
    setReturnError(null);
    setReturnResult(null);
    if (!selectedReturnLoan) {
      setReturnError('Verilmə seçilməlidir');
      return;
    }
    try {
      const loan = await returnLoan(selectedReturnLoan.id);
      setReturnResult(loan);
      setSelectedReturnLoan(null);
      await refreshLookups();
    } catch (err) {
      setReturnError(extractErrorMessage(err));
    }
  }

  async function handleExtend(e: FormEvent) {
    e.preventDefault();
    setExtendError(null);
    setExtendResult(null);
    if (!selectedExtendLoan) {
      setExtendError('Verilmə seçilməlidir');
      return;
    }
    try {
      const loan = await extendLoan(selectedExtendLoan.id);
      setExtendResult(loan);
      setSelectedExtendLoan(null);
      await refreshLookups();
    } catch (err) {
      setExtendError(extractErrorMessage(err));
    }
  }

  const memberOptions = members.map(memberOption);
  const bookOptions = books.map(bookOption);
  const loanOptions = activeLoans.map(loanOption);

  return (
    <section>
      <h2>Verilmə / Qaytarma</h2>

      <form className="card" onSubmit={handleCheckout}>
        <h3>Kitab vermək (US-4)</h3>
        <p className="hint">
          R1: 14 gün müddət · R2: 3 aktiv kitab limiti · R4: vaxtı keçmiş kitab / 5+ AZN cərimə verilməni bloklayır.
        </p>
        <div className="form-row">
          <SearchableSelect
            options={memberOptions}
            value={selectedMember}
            onChange={setSelectedMember}
            placeholder="Oxucu axtar (ad və ya e-poçt)"
            emptyText="Oxucu tapılmadı"
          />
          <SearchableSelect
            options={bookOptions}
            value={selectedBook}
            onChange={setSelectedBook}
            placeholder="Kitab axtar (ad və ya müəllif)"
            emptyText="Kitab tapılmadı"
          />
          <button type="submit">Ver</button>
        </div>
        {checkoutError && <Alert kind="error" message={checkoutError} />}
        {checkoutResult && (
          <Alert
            kind="success"
            message={`Verildi: verilmə #${checkoutResult.id}, nüsxə #${checkoutResult.copyId}, qaytarma tarixi: ${new Date(checkoutResult.dueAt).toLocaleDateString('az-AZ')}`}
          />
        )}
      </form>

      <form className="card" onSubmit={handleReturn}>
        <h3>Kitabı qaytarmaq (US-5)</h3>
        <p className="hint">R3: gecikmə üçün gündə 0,50 AZN, bir kitab üzrə maksimum 10 AZN.</p>
        <div className="form-row">
          <SearchableSelect
            options={loanOptions}
            value={selectedReturnLoan}
            onChange={setSelectedReturnLoan}
            placeholder="Verilmə axtar (oxucu və ya kitab adı)"
            emptyText="Aktiv verilmə yoxdur"
          />
          <button type="submit">Qaytar</button>
        </div>
        {returnError && <Alert kind="error" message={returnError} />}
        {returnResult && (
          <Alert kind="success" message={`Qaytarıldı. Hesablanan cərimə: ${returnResult.fineAmount} AZN`} />
        )}
      </form>

      <form className="card" onSubmit={handleExtend}>
        <h3>Kitabı uzatmaq (US-6)</h3>
        <p className="hint">R8: bir dəfə 7 gün. Rezerv növbəsi olan və ya vaxtı keçmiş kitab uzadıla bilməz.</p>
        <div className="form-row">
          <SearchableSelect
            options={loanOptions}
            value={selectedExtendLoan}
            onChange={setSelectedExtendLoan}
            placeholder="Verilmə axtar (oxucu və ya kitab adı)"
            emptyText="Aktiv verilmə yoxdur"
          />
          <button type="submit">Uzat</button>
        </div>
        {extendError && <Alert kind="error" message={extendError} />}
        {extendResult && (
          <Alert
            kind="success"
            message={`Uzadıldı. Yeni qaytarma tarixi: ${new Date(extendResult.dueAt).toLocaleDateString('az-AZ')}`}
          />
        )}
      </form>
    </section>
  );
}
