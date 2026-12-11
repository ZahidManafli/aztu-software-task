import {
  canApproveRequest,
  canCancelRequest,
  canCreateRequest,
  canFulfillRequest,
  canRejectRequest,
} from '../../src/requests/decision';

describe('canCreateRequest', () => {
  it('rejects a request when the book has no available copy', () => {
    expect(
      canCreateRequest({ hasAvailableCopy: false, hasActiveRequest: false, hasActiveLoan: false }),
    ).toEqual({
      allowed: false,
      reason: 'NO_AVAILABLE_COPY',
    });
  });

  it('rejects a second active request for the same book', () => {
    expect(
      canCreateRequest({ hasAvailableCopy: true, hasActiveRequest: true, hasActiveLoan: false }),
    ).toEqual({
      allowed: false,
      reason: 'DUPLICATE_REQUEST',
    });
  });

  it('rejects a request when the reader already holds an active loan of the book', () => {
    expect(
      canCreateRequest({ hasAvailableCopy: true, hasActiveRequest: false, hasActiveLoan: true }),
    ).toEqual({
      allowed: false,
      reason: 'ALREADY_BORROWED',
    });
  });

  it('allows the request when a copy is available and none is already active or borrowed', () => {
    expect(
      canCreateRequest({ hasAvailableCopy: true, hasActiveRequest: false, hasActiveLoan: false }),
    ).toEqual({ allowed: true });
  });
});

describe('canApproveRequest / canRejectRequest', () => {
  it('allows approval only while the request is PENDING', () => {
    expect(canApproveRequest('PENDING')).toEqual({ allowed: true });
    expect(canApproveRequest('APPROVED')).toEqual({ allowed: false, reason: 'NOT_PENDING' });
    expect(canApproveRequest('FULFILLED')).toEqual({ allowed: false, reason: 'NOT_PENDING' });
  });

  it('allows rejection only while the request is PENDING', () => {
    expect(canRejectRequest('PENDING')).toEqual({ allowed: true });
    expect(canRejectRequest('REJECTED')).toEqual({ allowed: false, reason: 'NOT_PENDING' });
  });
});

describe('canFulfillRequest', () => {
  it('rejects fulfilling a request that has not been approved yet', () => {
    expect(canFulfillRequest('PENDING')).toEqual({ allowed: false, reason: 'NOT_APPROVED' });
  });

  it('allows fulfilling an approved request', () => {
    expect(canFulfillRequest('APPROVED')).toEqual({ allowed: true });
  });

  it('rejects fulfilling an already fulfilled or cancelled request', () => {
    expect(canFulfillRequest('FULFILLED')).toEqual({ allowed: false, reason: 'NOT_APPROVED' });
    expect(canFulfillRequest('CANCELLED')).toEqual({ allowed: false, reason: 'NOT_APPROVED' });
  });
});

describe('canCancelRequest', () => {
  it('allows cancelling a pending or approved request', () => {
    expect(canCancelRequest('PENDING')).toEqual({ allowed: true });
    expect(canCancelRequest('APPROVED')).toEqual({ allowed: true });
  });

  it('rejects cancelling a request that is already resolved', () => {
    expect(canCancelRequest('FULFILLED')).toEqual({ allowed: false, reason: 'REQUEST_NOT_ACTIVE' });
    expect(canCancelRequest('REJECTED')).toEqual({ allowed: false, reason: 'REQUEST_NOT_ACTIVE' });
    expect(canCancelRequest('CANCELLED')).toEqual({ allowed: false, reason: 'REQUEST_NOT_ACTIVE' });
  });
});
