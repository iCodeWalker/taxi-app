export const getClerkErrorMessage = (err: unknown): string => {
  const error = err as any;
  if (Array.isArray(error?.errors) && error.errors.length > 0) {
    return error.errors[0]?.longMessage || error.errors[0]?.message;
  }
  if (Array.isArray(error?.cause) && error.cause.length > 0) {
    return (
      error.cause[0]?.longMessage ||
      error.cause[0]?.message ||
      String(error.cause[0])
    );
  }
  return (
    error?.cause?.longMessage ||
    error?.cause?.message ||
    error?.longMessage ||
    error?.message ||
    "Something went wrong. Please try again."
  );
};
