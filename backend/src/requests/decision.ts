export type RequestStatusLike = 'PENDING' | 'APPROVED' | 'REJECTED' | 'FULFILLED' | 'CANCELLED';

export type RequestDecision = { allowed: true } | { allowed: false; reason: string };

// Yeni: oxucu yalnız boş nüsxəsi olan kitaba sorğu göndərə bilər (boş nüsxə yoxdursa
// rezerv növbəsinə yazılmalıdır), eyni kitaba iki aktiv sorğu ola bilməz və oxucunun
// əlində artıq həmin kitabdan aktiv nüsxəsi varsa sorğu göndərə bilməz (əks halda
// kitabxanaçı sonradan "götürdü" edəndə DUPLICATE_BOOK_LOAN xətası alır).
export function canCreateRequest(params: {
  hasAvailableCopy: boolean;
  hasActiveRequest: boolean;
  hasActiveLoan: boolean;
}): RequestDecision {
  if (!params.hasAvailableCopy) {
    return { allowed: false, reason: 'NO_AVAILABLE_COPY' };
  }
  if (params.hasActiveRequest) {
    return { allowed: false, reason: 'DUPLICATE_REQUEST' };
  }
  if (params.hasActiveLoan) {
    return { allowed: false, reason: 'ALREADY_BORROWED' };
  }
  return { allowed: true };
}

// Sorğu yalnız gözləmədədirsə (PENDING) təsdiqlənə və ya rədd edilə bilər.
export function canApproveRequest(status: RequestStatusLike): RequestDecision {
  if (status !== 'PENDING') {
    return { allowed: false, reason: 'NOT_PENDING' };
  }
  return { allowed: true };
}

export function canRejectRequest(status: RequestStatusLike): RequestDecision {
  if (status !== 'PENDING') {
    return { allowed: false, reason: 'NOT_PENDING' };
  }
  return { allowed: true };
}

// Oxucu kitabı yalnız əvvəlcə təsdiqlənmiş (APPROVED) sorğu üzrə götürə bilər.
export function canFulfillRequest(status: RequestStatusLike): RequestDecision {
  if (status !== 'APPROVED') {
    return { allowed: false, reason: 'NOT_APPROVED' };
  }
  return { allowed: true };
}

export function canCancelRequest(status: RequestStatusLike): RequestDecision {
  if (status !== 'PENDING' && status !== 'APPROVED') {
    return { allowed: false, reason: 'REQUEST_NOT_ACTIVE' };
  }
  return { allowed: true };
}
