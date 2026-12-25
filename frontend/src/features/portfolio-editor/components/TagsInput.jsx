import { useState } from 'react';

const toTags = (text) => text.split(',').map((t) => t.trim()).filter(Boolean);

/** A comma-separated list. Keeps the text as it is typed, so a comma or space at the end is not removed. */
export default function TagsInput({ value, onChange, placeholder }) {
  const tags = value || [];
  const [text, setText] = useState(tags.join(', '));
  const shown = toTags(text).join('|') === tags.join('|') ? text : tags.join(', '); // the list was changed elsewhere
  return (
    <input className="form-input" value={shown} placeholder={placeholder}
      onChange={(e) => { setText(e.target.value); onChange(toTags(e.target.value)); }} />
  );
}
