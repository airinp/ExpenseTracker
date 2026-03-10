/**
 * Returns a stable Tailwind CSS class pair (bg + text) for a category name.
 *
 * Works for both system categories and any custom user-created category:
 * the colour is derived by hashing the name, so every distinct name
 * always maps to the same colour across sessions.
 */
const PALETTE = [
  'bg-orange-100 text-orange-800',
  'bg-pink-100 text-pink-800',
  'bg-purple-100 text-purple-800',
  'bg-blue-100 text-blue-800',
  'bg-red-100 text-red-800',
  'bg-yellow-100 text-yellow-800',
  'bg-green-100 text-green-800',
  'bg-teal-100 text-teal-800',
  'bg-indigo-100 text-indigo-800',
  'bg-cyan-100 text-cyan-800',
];

export const getCategoryColor = (name = '') => {
  if (!name) return 'bg-gray-100 text-gray-800';
  const hash = [...name].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return PALETTE[hash % PALETTE.length];
};
