/** Opens the search (SearchDialog.jsx), which listens for this on every workspace page. */
export const openSearch = () => window.dispatchEvent(new Event('app:search'));
