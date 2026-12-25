const { ownedList, text, json } = require('../utils/ownedList');

/** Copies of the resume for different jobs. They are private: visitors and the chatbot only read resume_data. */
module.exports = ownedList({
  table: 'resume_versions',
  one: 'version',
  many: 'versions',
  order: 'LOWER(name)',
  listed: ['name'], // the resume itself comes with getOne
  fields: { name: text('The name', 100, { required: true }), data: json('The resume') },
});
