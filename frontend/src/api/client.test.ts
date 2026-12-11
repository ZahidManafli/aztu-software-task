import { AxiosError } from 'axios';
import { describe, expect, it } from 'vitest';
import { extractErrorMessage } from './client';

describe('extractErrorMessage', () => {
  it('extracts the backend message from an Axios error response body', () => {
    const err = new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
      data: { code: 'LOAN_LIMIT_REACHED', message: 'Oxucunun 3 aktiv kitab limiti dolub' },
      status: 409,
      statusText: 'Conflict',
      headers: {},
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      config: {} as any,
    });
    expect(extractErrorMessage(err)).toBe('Oxucunun 3 aktiv kitab limiti dolub');
  });

  it('falls back to the Axios error message when there is no response body message', () => {
    const err = new AxiosError('Network Error');
    expect(extractErrorMessage(err)).toBe('Network Error');
  });

  it('extracts the message from a generic Error', () => {
    expect(extractErrorMessage(new Error('boom'))).toBe('boom');
  });

  it('falls back to a generic message for unknown error shapes', () => {
    expect(extractErrorMessage('not an error')).toBe('Naməlum xəta baş verdi');
  });
});
