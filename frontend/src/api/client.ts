import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000',
});

const TOKEN_KEY = 'kitabxana_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export type Role = 'LIBRARIAN' | 'MEMBER';

export interface AuthUser {
  sub: number;
  role: Role;
  email: string;
  firstName: string;
  lastName: string;
}

export interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string;
  description?: string | null;
  coverUrl?: string | null;
  totalCopies?: number;
  availableCopies?: number;
  copies?: { id: number; inventoryNumber: string; status: string }[];
}

export interface Member {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  fineBalance: string | number;
}

export interface Loan {
  id: number;
  copyId: number;
  memberId: number;
  loanedAt: string;
  dueAt: string;
  returnedAt: string | null;
  extended: boolean;
  fineAmount: string | number;
  copy?: { id: number; inventoryNumber: string; book: Book };
  member?: Member;
}

export interface Reservation {
  id: number;
  bookId: number;
  memberId: number;
  status: 'WAITING' | 'HELD' | 'FULFILLED' | 'CANCELLED' | 'EXPIRED';
  queuePosition?: number;
  book?: Book;
}

export interface BookRequest {
  id: number;
  bookId: number;
  memberId: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'FULFILLED' | 'CANCELLED';
  createdAt: string;
  book?: Book;
  member?: Member;
}

// --- Auth: kitabxanaçı və oxucu üçün ayrı giriş ---
export async function loginLibrarian(email: string, password: string) {
  const res = await api.post<{ token: string; user: AuthUser }>('/auth/librarian/login', { email, password });
  return res.data;
}

export async function loginMember(email: string, password: string) {
  const res = await api.post<{ token: string; user: AuthUser }>('/auth/member/login', { email, password });
  return res.data;
}

// US-1 (kitabxanaçı)
export async function addBook(data: {
  title: string;
  author: string;
  isbn: string;
  inventoryNumbers: string[];
  description?: string;
  coverUrl?: string;
}) {
  const res = await api.post<Book>('/books', data);
  return res.data;
}

// US-2
export async function searchBooks(q: string) {
  const res = await api.get<Book[]>('/books', { params: q ? { q } : {} });
  return res.data;
}

// Kitabın detallı baxış səhifəsi üçün
export async function getBook(id: number) {
  const res = await api.get<Book>(`/books/${id}`);
  return res.data;
}

// US-3 (kitabxanaçı, oxucuya ilkin parol təyin edir)
export async function registerMember(data: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}) {
  const res = await api.post<Member>('/members', data);
  return res.data;
}

export async function listMembers() {
  const res = await api.get<Member[]>('/members');
  return res.data;
}

export async function getMember(id: number) {
  const res = await api.get<Member>(`/members/${id}`);
  return res.data;
}

export async function getMemberLoans(id: number) {
  const res = await api.get<Loan[]>(`/members/${id}/loans`);
  return res.data;
}

export async function getMemberReservations(id: number) {
  const res = await api.get<Reservation[]>(`/members/${id}/reservations`);
  return res.data;
}

// US-9
export async function payFine(memberId: number, amount: number) {
  const res = await api.post<Member>(`/members/${memberId}/pay-fine`, { amount });
  return res.data;
}

// US-4 (kitabxanaçı)
export async function checkoutBook(memberId: number, bookId: number) {
  const res = await api.post<Loan>('/loans', { memberId, bookId });
  return res.data;
}

// Kitabxanaçı panelində "Qaytar" / "Uzat" formaları üçün axtarıla bilən siyahı
export async function listActiveLoans() {
  const res = await api.get<Loan[]>('/loans/active');
  return res.data;
}

// US-5 (kitabxanaçı)
export async function returnLoan(loanId: number) {
  const res = await api.post<Loan>(`/loans/${loanId}/return`);
  return res.data;
}

// US-6 (oxucu özü və ya kitabxanaçı)
export async function extendLoan(loanId: number) {
  const res = await api.post<Loan>(`/loans/${loanId}/extend`);
  return res.data;
}

// US-7 (oxucu özü üçün memberId göndərmir, kitabxanaçı istənilən oxucu üçün göndərir)
export async function createReservation(bookId: number, memberId?: number) {
  const res = await api.post<Reservation>('/reservations', { bookId, memberId });
  return res.data;
}

// US-8
export async function cancelReservation(reservationId: number) {
  const res = await api.post<Reservation>(`/reservations/${reservationId}/cancel`);
  return res.data;
}

// S7: saxlama müddəti bitmiş rezervləri yoxlayır (kitabxanaçı)
export async function sweepHolds() {
  const res = await api.post<{ processed: number }>('/reservations/sweep');
  return res.data;
}

// Yeni: oxucu boş nüsxəsi olan kitaba sorğu göndərir ("bu kitabı istəyirəm").
export async function createBookRequest(bookId: number) {
  const res = await api.post<BookRequest>('/book-requests', { bookId });
  return res.data;
}

// Kitabxanaçı panelində sorğuların siyahısı (defolt: PENDING + APPROVED).
export async function listBookRequests(status?: 'PENDING' | 'APPROVED' | 'ALL') {
  const res = await api.get<BookRequest[]>('/book-requests', { params: status ? { status } : {} });
  return res.data;
}

// Oxucunun öz sorğuları ("Sorğularım").
export async function listMyBookRequests() {
  const res = await api.get<BookRequest[]>('/book-requests/mine');
  return res.data;
}

// Sorğunu təsdiqləmək (yalnız kitabxanaçı).
export async function approveBookRequest(id: number) {
  const res = await api.post<BookRequest>(`/book-requests/${id}/approve`);
  return res.data;
}

// Sorğunu rədd etmək (yalnız kitabxanaçı).
export async function rejectBookRequest(id: number) {
  const res = await api.post<BookRequest>(`/book-requests/${id}/reject`);
  return res.data;
}

// Oxucu gəlib kitabı götürəndə "götürdü" etmək (yalnız kitabxanaçı, yalnız təsdiqlənmiş sorğular üçün).
export async function fulfillBookRequest(id: number) {
  const res = await api.post<Loan>(`/book-requests/${id}/fulfill`);
  return res.data;
}

// Sorğunu ləğv etmək.
export async function cancelBookRequest(id: number) {
  const res = await api.post<BookRequest>(`/book-requests/${id}/cancel`);
  return res.data;
}

export function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; code?: string } | undefined;
    if (data?.message) return data.message;
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return 'Naməlum xəta baş verdi';
}
