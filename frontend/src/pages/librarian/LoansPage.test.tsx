import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import LoansPage from './LoansPage';
import * as client from '../../api/client';

const MEMBER = {
  id: 2,
  firstName: 'Aynur',
  lastName: 'Məmmədova',
  email: 'oxucu@kitabxana.az',
  fineBalance: 0,
};

const BOOK = {
  id: 3,
  title: '1984',
  author: 'Corc Oruell',
  isbn: '9780451524935',
  availableCopies: 2,
};

function mockLookups() {
  vi.spyOn(client, 'listMembers').mockResolvedValue([MEMBER]);
  vi.spyOn(client, 'searchBooks').mockResolvedValue([BOOK]);
  vi.spyOn(client, 'listActiveLoans').mockResolvedValue([]);
}

async function pickMemberAndBook() {
  const memberInput = await screen.findByPlaceholderText('Oxucu axtar (ad və ya e-poçt)');
  fireEvent.click(memberInput);
  fireEvent.change(memberInput, { target: { value: 'Aynur' } });
  fireEvent.mouseDown(await screen.findByText('Aynur Məmmədova'));

  const bookInput = screen.getByPlaceholderText('Kitab axtar (ad və ya müəllif)');
  fireEvent.click(bookInput);
  fireEvent.change(bookInput, { target: { value: '1984' } });
  fireEvent.mouseDown(await screen.findByText('1984'));
}

describe('LoansPage (US-4: kitab vermək)', () => {
  it('shows the due date after a successful checkout', async () => {
    mockLookups();
    vi.spyOn(client, 'checkoutBook').mockResolvedValue({
      id: 1,
      copyId: 5,
      memberId: 2,
      loanedAt: '2026-01-01T00:00:00.000Z',
      dueAt: '2026-01-15T00:00:00.000Z',
      returnedAt: null,
      extended: false,
      fineAmount: 0,
    });

    render(<LoansPage />);
    await pickMemberAndBook();
    fireEvent.click(screen.getByText('Ver'));

    await waitFor(() => expect(screen.getByText(/Verildi:/)).toBeInTheDocument());
    expect(client.checkoutBook).toHaveBeenCalledWith(2, 3);
  });

  // S1: oxucunun limiti dolubsa, səbəb istifadəçiyə göstərilir
  it('shows the rejection reason when the loan limit is reached (S1)', async () => {
    mockLookups();
    vi.spyOn(client, 'checkoutBook').mockRejectedValue(
      new Error('Oxucunun 3 aktiv kitab limiti dolub'),
    );

    render(<LoansPage />);
    await pickMemberAndBook();
    fireEvent.click(screen.getByText('Ver'));

    await waitFor(() =>
      expect(screen.getByText('Oxucunun 3 aktiv kitab limiti dolub')).toBeInTheDocument(),
    );
  });
});
