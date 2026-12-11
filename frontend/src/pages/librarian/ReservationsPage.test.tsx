import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ReservationsPage from './ReservationsPage';
import * as client from '../../api/client';

describe('ReservationsPage (US-7: rezerv növbəsinə yazılmaq)', () => {
  it('shows the queue position returned by the API', async () => {
    vi.spyOn(client, 'createReservation').mockResolvedValue({
      id: 7,
      bookId: 3,
      memberId: 2,
      status: 'WAITING',
      queuePosition: 2,
    });

    render(<ReservationsPage />);
    fireEvent.change(screen.getByPlaceholderText('Oxucu ID'), { target: { value: '2' } });
    fireEvent.change(screen.getByPlaceholderText('Kitab ID'), { target: { value: '3' } });
    fireEvent.click(screen.getByText('Rezerv et'));

    await waitFor(() => expect(screen.getByText(/Növbədə yeriniz: 2/)).toBeInTheDocument());
  });

  // R7: eyni kitaba ikinci aktiv rezerv rədd olunur
  it('shows the rejection reason for a duplicate reservation', async () => {
    vi.spyOn(client, 'createReservation').mockRejectedValue(
      new Error('Bu kitaba artıq aktiv rezerviniz var'),
    );

    render(<ReservationsPage />);
    fireEvent.change(screen.getByPlaceholderText('Oxucu ID'), { target: { value: '2' } });
    fireEvent.change(screen.getByPlaceholderText('Kitab ID'), { target: { value: '3' } });
    fireEvent.click(screen.getByText('Rezerv et'));

    await waitFor(() =>
      expect(screen.getByText('Bu kitaba artıq aktiv rezerviniz var')).toBeInTheDocument(),
    );
  });
});
