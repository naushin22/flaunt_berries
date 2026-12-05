export function getAuthReturnPath(value: string | null) {
  if (!value) return '/profile';
  if (
    value === '/profile' ||
    value === '/admin' ||
    value === '/fashion' ||
    value === '/fashion/wishlist' ||
    /^\/fashion\/[a-z\d_-]+$/i.test(value)
  ) {
    return value;
  }
  return '/profile';
}
