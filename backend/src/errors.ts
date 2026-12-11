export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (what: string) => new ApiError(404, 'NOT_FOUND', `${what} tapılmadı`);
export const conflict = (code: string, message: string) => new ApiError(409, code, message);
export const badRequest = (message: string) => new ApiError(400, 'BAD_REQUEST', message);
