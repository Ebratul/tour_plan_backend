export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public errorCode = 'ERROR',
    public errors: { path: string; message: string }[] = [],
  ) {
    super(message);
  }
}
