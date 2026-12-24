/** Name and initials to show for the logged-in user ("Super Admin" is shown as the owner's own name). */
export const shownUser = (user) => {
  const name = user?.fullName?.trim();
  const fullName = !name || name.toLowerCase().includes('super') ? 'Shivakumar Bommineni' : name;
  const words = fullName.split(/\s+/);
  return { fullName, firstName: words[0], initials: words.map((w) => w[0]).join('').toUpperCase().slice(0, 2) };
};
